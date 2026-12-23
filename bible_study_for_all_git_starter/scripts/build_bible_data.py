#!/usr/bin/env python3
"""
Build static 66-book Bible JSON files for offline Bible Study For All v5 drawer:
  - data/bible/km/{1..66}.json
      * Primary: Official Korean NKRV (성경전서 개역개정) parsed at deploy time
        from the user's private Google Drive folder (never committed to public git).
        Copyright © (재)대한성서공회 (Korean Bible Society), used with permission.
      * Fallback (local / PR CI without Drive credentials): Public-domain KRV (개역한글).
  - data/bible/em/{1..66}.json  (English KJV 1769, Public Domain fallback for ESV)
"""
import concurrent.futures
import json
import os
import pathlib
import random
import re
import sys
import threading
import time
import requests

OUT_BASE = pathlib.Path(__file__).resolve().parent.parent / "data" / "bible"

NKRV_DRIVE_FOLDER_ID = os.environ.get(
    "NKRV_DRIVE_FOLDER_ID", "1NgX7llMyuHqYK3Ufl_1rlZ2xnMBFvGWG"
).strip()
SERVICE_ACCOUNT_JSON = os.environ.get("GOOGLE_SERVICE_ACCOUNT_JSON", "").strip()
API_KEY = os.environ.get("GOOGLE_DRIVE_API_KEY", "").strip()
MAX_WORKERS = int(os.environ.get("BIBLE_BUILD_WORKERS", "8"))

NKRV_COPYRIGHT_KO = (
    "이 웹사이트에서 사용한 '성경전서 개역개정판'의 저작권은 "
    "재단법인 대한성서공회 소유이며 허락을 받고 사용하였음."
)

SOURCES = {
    "km": "https://raw.githubusercontent.com/thiagobodruk/bible/master/json/ko_krv.json",
    "em": "https://raw.githubusercontent.com/thiagobodruk/bible/master/json/en_kjv.json",
}

NKRV_FILE_RE = re.compile(r"^([12])-(\d{2}).*\.txt$", re.IGNORECASE)
NKRV_LINE_RE = re.compile(r"^[가-힣]+\s*(\d+):(\d+)(?:-(\d+))?\s+(.+)$")
NKRV_HEADING_RE = re.compile(r"^\s*<([^>]+)>\s*(.*)$")

_auth_lock = threading.Lock()
_credentials = None
_auth_request = None
_session = requests.Session()
_adapter = requests.adapters.HTTPAdapter(
    pool_connections=MAX_WORKERS * 2, pool_maxsize=MAX_WORKERS * 2
)
_session.mount("https://", _adapter)


def has_drive_creds() -> bool:
    return bool(NKRV_DRIVE_FOLDER_ID and (SERVICE_ACCOUNT_JSON or API_KEY))


def init_drive_auth():
    global _credentials, _auth_request
    if SERVICE_ACCOUNT_JSON:
        from google.oauth2 import service_account
        from google.auth.transport.requests import Request as GoogleAuthRequest

        info = json.loads(SERVICE_ACCOUNT_JSON)
        _credentials = service_account.Credentials.from_service_account_info(
            info, scopes=["https://www.googleapis.com/auth/drive.readonly"]
        )
        _auth_request = GoogleAuthRequest()
        _credentials.refresh(_auth_request)
        print("[KM/NKRV] Drive auth: Service Account OAuth2", flush=True)
        return "oauth"
    if API_KEY:
        print("[KM/NKRV] Drive auth: API Key", flush=True)
        return "apikey"
    return None


def get_drive_headers_and_params(params=None):
    headers = {"User-Agent": "BibleStudyForAll-BibleBuild/2.0"}
    p = dict(params or {})
    if _credentials is not None:
        with _auth_lock:
            if not _credentials.valid or _credentials.expired:
                _credentials.refresh(_auth_request)
            token = _credentials.token
        headers["Authorization"] = f"Bearer {token}"
    elif API_KEY:
        p["key"] = API_KEY
    return headers, p


def drive_get_bytes(url: str, params=None, label: str = "", retries: int = 5) -> bytes:
    for attempt in range(retries):
        try:
            headers, q = get_drive_headers_and_params(params)
            resp = _session.get(url, headers=headers, params=q, timeout=45)
            if resp.status_code == 200:
                return resp.content
            if resp.status_code == 401 and _credentials is not None and attempt < retries - 1:
                with _auth_lock:
                    _credentials.refresh(_auth_request)
                continue
            retryable = resp.status_code in (429, 500, 502, 503, 504) or (
                resp.status_code == 403 and "rate" in resp.text.lower()
            )
            if retryable and attempt < retries - 1:
                wait = min(20.0, (2 ** attempt) + random.uniform(0.2, 0.8))
                print(
                    f"  [retry {attempt+1}/{retries}] {label} HTTP {resp.status_code}, waiting {wait:.1f}s...",
                    flush=True,
                )
                time.sleep(wait)
                continue
            raise RuntimeError(f"Drive HTTP {resp.status_code} for {label}: {resp.text[:160]}")
        except Exception as e:
            if attempt < retries - 1:
                wait = min(20.0, (2 ** attempt) + random.uniform(0.2, 0.8))
                print(
                    f"  [retry {attempt+1}/{retries}] {label} error: {e}, waiting {wait:.1f}s...",
                    flush=True,
                )
                time.sleep(wait)
                continue
            raise
    raise RuntimeError(f"Exhausted retries for {label}")


def list_nkrv_drive_files(folder_id: str) -> dict:
    """List all 66 NKRV .txt files in Drive folder and map to canonical bookOrder (1..66)."""
    book_files = {}
    page_token = None
    url = "https://www.googleapis.com/drive/v3/files"

    while True:
        params = {
            "q": f"'{folder_id}' in parents and trashed = false",
            "fields": "nextPageToken,files(id,name,size)",
            "pageSize": 100,
            "supportsAllDrives": "true",
            "includeItemsFromAllDrives": "true",
        }
        if page_token:
            params["pageToken"] = page_token
        raw = drive_get_bytes(url, params=params, label="list-nkrv-folder")
        data = json.loads(raw.decode("utf-8"))
        for f in data.get("files", []):
            name = (f.get("name") or "").strip()
            m = NKRV_FILE_RE.match(name)
            if not m:
                continue
            testament = int(m.group(1))
            num = int(m.group(2))
            if testament == 1 and 1 <= num <= 39:
                book_order = num
            elif testament == 2 and 1 <= num <= 27:
                book_order = 39 + num
            else:
                continue
            book_files[book_order] = {"id": f["id"], "name": name}
        page_token = data.get("nextPageToken")
        if not page_token:
            break

    return book_files


def decode_nkrv_bytes(raw: bytes) -> str:
    for enc in ("utf-8-sig", "cp949", "euc-kr"):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            continue
    return raw.decode("cp949", errors="replace")


def parse_nkrv_text(text: str, book_order: int) -> tuple:
    """Parse one NKRV .txt book into canonical chapter -> verse list dict."""
    chapters_out = {}
    total_verses = 0

    for raw_line in text.splitlines():
        line = raw_line.strip()
        if not line:
            continue
        m = NKRV_LINE_RE.match(line)
        if not m:
            # Skip non-verse book headers (e.g., 시1:제일권)
            continue
        ch_num = str(int(m.group(1)))
        v_start = int(m.group(2))
        v_end = int(m.group(3)) if m.group(3) else None
        body = m.group(4).strip()

        heading = None
        hm = NKRV_HEADING_RE.match(body)
        if hm:
            heading = hm.group(1).strip()
            body = hm.group(2).strip()

        # Collapse accidental double spaces
        body = re.sub(r"\s+", " ", body).strip()
        if not body:
            continue

        entry = {"v": v_start, "text": body}
        if v_end and v_end > v_start:
            entry["vLabel"] = f"{v_start}-{v_end}"
        if heading:
            entry["heading"] = heading

        chapters_out.setdefault(ch_num, []).append(entry)
        total_verses += 1

    payload = {
        "bookOrder": book_order,
        "translation": "NKRV",
        "copyright": NKRV_COPYRIGHT_KO,
        "chapters": chapters_out,
    }
    return payload, total_verses


def is_complete(lang_dir: pathlib.Path, require_translation: str = None) -> bool:
    if not all((lang_dir / f"{i}.json").is_file() for i in range(1, 67)):
        return False
    if require_translation:
        try:
            first = json.loads((lang_dir / "1.json").read_text(encoding="utf-8"))
            return first.get("translation") == require_translation
        except Exception:
            return False
    return True


def build_km_nkrv_from_drive(force: bool = False) -> bool:
    """Fetch and parse all 66 NKRV books from private Google Drive. Returns True on success."""
    lang_dir = OUT_BASE / "km"
    if not force and is_complete(lang_dir, require_translation="NKRV"):
        print(f"[KM/NKRV] All 66 NKRV JSON files already cached in {lang_dir}; skipping.", flush=True)
        return True

    if not has_drive_creds():
        print("[KM/NKRV] No Drive credentials set; will fall back to public-domain KRV.", flush=True)
        return False

    try:
        init_drive_auth()
        book_files = list_nkrv_drive_files(NKRV_DRIVE_FOLDER_ID)
        if len(book_files) != 66:
            missing = [i for i in range(1, 67) if i not in book_files]
            raise RuntimeError(
                f"Expected 66 NKRV .txt files in Drive folder, found {len(book_files)} (missing: {missing[:10]})"
            )

        print(f"[KM/NKRV] Downloading & parsing 66 books from Google Drive...", flush=True)
        parsed_books = {}
        total_verses = 0

        def _fetch_and_parse(item):
            order, meta = item
            dl_url = f"https://www.googleapis.com/drive/v3/files/{meta['id']}"
            raw = drive_get_bytes(
                dl_url,
                params={"alt": "media", "supportsAllDrives": "true"},
                label=meta["name"],
            )
            txt = decode_nkrv_bytes(raw)
            payload, v_count = parse_nkrv_text(txt, order)
            if v_count == 0:
                raise RuntimeError(f"Parsed 0 verses from {meta['name']}")
            return order, payload, v_count

        with concurrent.futures.ThreadPoolExecutor(max_workers=MAX_WORKERS) as ex:
            futures = [ex.submit(_fetch_and_parse, it) for it in sorted(book_files.items())]
            for fut in concurrent.futures.as_completed(futures):
                order, payload, v_count = fut.result()
                parsed_books[order] = payload
                total_verses += v_count

        lang_dir.mkdir(parents=True, exist_ok=True)
        for order in range(1, 67):
            (lang_dir / f"{order}.json").write_text(
                json.dumps(parsed_books[order], ensure_ascii=False, separators=(",", ":")),
                encoding="utf-8",
            )

        print(
            f"[KM/NKRV] Built 66 NKRV books ({total_verses:,} verses) -> {lang_dir}",
            flush=True,
        )
        return True
    except Exception as e:
        print(f"[KM/NKRV] Warning: Drive NKRV build failed ({e}); falling back to KRV.", file=sys.stderr)
        return False


def fetch_json(url: str, retries: int = 4):
    for attempt in range(retries):
        try:
            resp = requests.get(url, timeout=45)
            if resp.status_code == 200:
                return json.loads(resp.content.decode("utf-8-sig"))
            print(f"  [retry {attempt+1}/{retries}] HTTP {resp.status_code} for {url}", flush=True)
        except Exception as e:
            print(f"  [retry {attempt+1}/{retries}] Error fetching {url}: {e}", flush=True)
        time.sleep(2 ** attempt)
    raise RuntimeError(f"Failed to download Bible dataset after {retries} attempts: {url}")


def build_lang(lang: str, url: str, force: bool = False):
    lang_dir = OUT_BASE / lang
    trans_code = "KRV" if lang == "km" else "KJV"
    if not force and is_complete(lang_dir):
        print(f"[{lang.upper()}] All 66 Bible JSON files already cached in {lang_dir}; skipping.", flush=True)
        return

    print(f"[{lang.upper()}] Downloading public-domain Bible data from {url}...", flush=True)
    books = fetch_json(url)
    if not isinstance(books, list) or len(books) != 66:
        raise ValueError(f"[{lang.upper()}] Expected 66 books, got {len(books) if isinstance(books, list) else type(books)}")

    lang_dir.mkdir(parents=True, exist_ok=True)
    total_verses = 0

    for book_order, book in enumerate(books, start=1):
        chapters_out = {}
        for ch_idx, verses in enumerate(book.get("chapters", []), start=1):
            chapters_out[str(ch_idx)] = [
                {"v": v_idx, "text": str(text).strip()}
                for v_idx, text in enumerate(verses, start=1)
            ]
            total_verses += len(verses)

        payload = {
            "bookOrder": book_order,
            "translation": trans_code,
            "chapters": chapters_out,
        }
        (lang_dir / f"{book_order}.json").write_text(
            json.dumps(payload, ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8",
        )

    print(f"[{lang.upper()}] Built 66 books ({total_verses:,} verses) -> {lang_dir}", flush=True)


def main():
    force = "--force" in sys.argv
    if not build_km_nkrv_from_drive(force=force):
        build_lang("km", SOURCES["km"], force=force)
    build_lang("em", SOURCES["em"], force=force)


if __name__ == "__main__":
    main()
