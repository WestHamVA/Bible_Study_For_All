#!/usr/bin/env python3
"""
Bible Study For Me — Authenticated Incremental Google Drive Sync Script
- Uses Google Service Account OAuth2 (GOOGLE_SERVICE_ACCOUNT_JSON) for full Drive API quota with zero CAPTCHA blocks
- Falls back to GOOGLE_DRIVE_API_KEY if no Service Account is configured
- Unwraps intermediate for_sharing_* wrapper folders dynamically
- Incremental caching via Drive file id + modifiedTime + parsed metadata
- Strict canonical 66-book ordering & natural numeric (chapter, startVerse, endVerse) sorting
"""
import concurrent.futures
import json
import os
import random
import re
import sys
import threading
import time
from collections import Counter
from pathlib import Path
import requests
from bs4 import BeautifulSoup

ROOT_FOLDER_ID = os.environ.get("DRIVE_ROOT_ID", "1gesIVYSsOpSf-9SXpeZeaUBDYhjEL3ec")
SERVICE_ACCOUNT_JSON = os.environ.get("GOOGLE_SERVICE_ACCOUNT_JSON", "").strip()
API_KEY = os.environ.get("GOOGLE_DRIVE_API_KEY", "").strip()
OUT_DIR = Path(__file__).resolve().parent.parent / "data"
STUDIES_DIR = OUT_DIR / "studies"
HYMNS_DIR = OUT_DIR / "hymns"
MAX_WORKERS = int(os.environ.get("SYNC_WORKERS", "8"))
FOLDER_MIME = "application/vnd.google-apps.folder"
HYMN_EDITIONS = {
    "km": "21세기 새찬송가 (1장–645장)",
    "em": "Trinity Hymnal (1–730)",
}

CANONICAL_BOOKS = [
    ("창세기", "Genesis"), ("출애굽기", "Exodus"), ("레위기", "Leviticus"), ("민수기", "Numbers"),
    ("신명기", "Deuteronomy"), ("여호수아", "Joshua"), ("사사기", "Judges"), ("룻기", "Ruth"),
    ("사무엘상", "1 Samuel"), ("사무엘하", "2 Samuel"), ("열왕기상", "1 Kings"), ("열왕기하", "2 Kings"),
    ("역대상", "1 Chronicles"), ("역대하", "2 Chronicles"), ("에스라", "Ezra"), ("느헤미야", "Nehemiah"),
    ("에스더", "Esther"), ("욥기", "Job"), ("시편", "Psalms"), ("잠언", "Proverbs"),
    ("전도서", "Ecclesiastes"), ("아가", "Song of Solomon"), ("이사야", "Isaiah"), ("예레미야", "Jeremiah"),
    ("예레미야애가", "Lamentations"), ("에스겔", "Ezekiel"), ("다니엘", "Daniel"), ("호세아", "Hosea"),
    ("요엘", "Joel"), ("아모스", "Amos"), ("오바댜", "Obadiah"), ("요나", "Jonah"),
    ("미가", "Micah"), ("나훔", "Nahum"), ("하박국", "Habakkuk"), ("스바냐", "Zephaniah"),
    ("학개", "Haggai"), ("스가랴", "Zechariah"), ("말라기", "Malachi"), ("마태복음", "Matthew"),
    ("마가복음", "Mark"), ("누가복음", "Luke"), ("요한복음", "John"), ("사도행전", "Acts"),
    ("로마서", "Romans"), ("고린도전서", "1 Corinthians"), ("고린도후서", "2 Corinthians"),
    ("갈라디아서", "Galatians"), ("에베소서", "Ephesians"), ("빌립보서", "Philippians"),
    ("골로새서", "Colossians"), ("데살로니가전서", "1 Thessalonians"), ("데살로니가후서", "2 Thessalonians"),
    ("디모데전서", "1 Timothy"), ("디모데후서", "2 Timothy"), ("디도서", "Titus"), ("빌레몬서", "Philemon"),
    ("히브리서", "Hebrews"), ("야고보서", "James"), ("베드로전서", "1 Peter"), ("베드로후서", "2 Peter"),
    ("요한일서", "1 John"), ("요한이서", "2 John"), ("요한삼서", "3 John"), ("유다서", "Jude"),
    ("요한계시록", "Revelation"),
]

BOOK_LOOKUP = {}
for idx, (ko, en) in enumerate(CANONICAL_BOOKS, start=1):
    BOOK_LOOKUP[ko.lower()] = (idx, ko, en)
    BOOK_LOOKUP[en.lower()] = (idx, ko, en)


def book_slug(en_name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", en_name.lower()).strip("-")


def lookup_book(folder_name: str):
    raw = folder_name.strip().lower()
    if raw in BOOK_LOOKUP:
        return BOOK_LOOKUP[raw]
    # Also match numbered book folders like "01. Genesis", "01_창세기", "01 - Genesis"
    cleaned = re.sub(r"^\d+\s*[._\-)]*\s*", "", raw).strip()
    if cleaned in BOOK_LOOKUP:
        return BOOK_LOOKUP[cleaned]
    return None


MODE_PRIORITY = {"full": 0, "chapter": 1, "disect": 2}

_auth_lock = threading.Lock()
_credentials = None
_auth_request = None
_session = requests.Session()
_adapter = requests.adapters.HTTPAdapter(pool_connections=MAX_WORKERS * 2, pool_maxsize=MAX_WORKERS * 2)
_session.mount("https://", _adapter)


def init_auth():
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
        email = info.get("client_email", "service-account")
        print(f"Auth mode: Google Service Account OAuth2 ({email})", flush=True)
        return "oauth"
    if API_KEY:
        print("Auth mode: Public API Key (consider setting GOOGLE_SERVICE_ACCOUNT_JSON for large libraries)", flush=True)
        return "apikey"
    print("Neither GOOGLE_SERVICE_ACCOUNT_JSON nor GOOGLE_DRIVE_API_KEY is set.", file=sys.stderr)
    sys.exit(1)


def get_auth_headers_and_params(params=None):
    headers = {"User-Agent": "BibleStudyForAll-Sync/3.0"}
    p = dict(params or {})
    if _credentials is not None:
        with _auth_lock:
            if not _credentials.valid or _credentials.expired:
                _credentials.refresh(_auth_request)
            token = _credentials.token
        headers["Authorization"] = f"Bearer {token}"
    else:
        p["key"] = API_KEY
    return headers, p


def http_get_text(url: str, params=None, label: str = "", retries: int = 6):
    for attempt in range(retries):
        try:
            headers, q = get_auth_headers_and_params(params)
            resp = _session.get(url, headers=headers, params=q, timeout=30)
            if resp.status_code == 200:
                resp.encoding = "utf-8"
                return resp.text
            if resp.status_code == 401 and _credentials is not None and attempt < retries - 1:
                with _auth_lock:
                    _credentials.refresh(_auth_request)
                continue
            body = resp.text[:1000]
            low = body.lower()
            retryable = resp.status_code in (429, 500, 502, 503, 504) or (
                resp.status_code == 403 and any(k in low for k in ("ratelimit", "quota", "userratelimit", "sorry"))
            )
            if retryable and attempt < retries - 1:
                wait = min(30.0, (2 ** attempt) + random.uniform(0.3, 1.2))
                print(f"  [retry {attempt+1}/{retries}] {label} HTTP {resp.status_code}, waiting {wait:.1f}s...", flush=True)
                time.sleep(wait)
                continue
            snippet = re.sub(r"\s+", " ", body)[:180]
            print(f"  [skip] {label} HTTP {resp.status_code}: {snippet}", flush=True)
            return None
        except Exception as e:
            if attempt < retries - 1:
                time.sleep(min(20.0, (2 ** attempt) + random.uniform(0.2, 0.8)))
                continue
            print(f"  [skip] {label} error: {e}", flush=True)
            return None
    return None


def drive_list(parent_id: str):
    items = []
    page_token = None
    while True:
        params = {
            "q": f"'{parent_id}' in parents and trashed = false",
            "fields": "nextPageToken, files(id, name, mimeType, modifiedTime)",
            "pageSize": 1000,
            "supportsAllDrives": "true",
            "includeItemsFromAllDrives": "true",
        }
        if page_token:
            params["pageToken"] = page_token
        raw = http_get_text("https://www.googleapis.com/drive/v3/files", params=params, label=f"list:{parent_id}")
        if not raw:
            break
        data = json.loads(raw)
        items.extend(data.get("files", []))
        page_token = data.get("nextPageToken")
        if not page_token:
            break
    return items


_VOID_HTML_TAGS = frozenset({
    "area", "base", "br", "col", "embed", "hr", "img", "input",
    "link", "meta", "param", "source", "track", "wbr",
})
_HTML_TAG_RE = re.compile(r"</?([a-z][a-z0-9]*)\b[^>]*?/?>", re.IGNORECASE)
_NUMBERED_LINE_RE = re.compile(r"^\s*(?:<(?:strong|b)\b[^>]*>)?\s*(?:Q\s*)?(\d{1,2})\.\s+", re.IGNORECASE)
_MD_BULLET_RE = re.compile(r"^\s*[\*\-]\s{1,}(.+)$")


def _balance_html_chunks(chunks):
    open_stack = []
    balanced = []
    for chunk in chunks:
        prefix = "".join(item[1] for item in open_stack)
        for m in _HTML_TAG_RE.finditer(chunk):
            full = m.group(0)
            tag = m.group(1).lower()
            if tag in _VOID_HTML_TAGS or full.endswith("/>"):
                continue
            if full.startswith("</"):
                for i in range(len(open_stack) - 1, -1, -1):
                    if open_stack[i][0] == tag:
                        del open_stack[i:]
                        break
            else:
                open_stack.append((tag, full))
        suffix = "".join(f"</{item[0]}>" for item in reversed(open_stack))
        balanced.append(prefix + chunk + suffix)
    return balanced


def _append_fragment_html(parent_tag, html_fragment):
    frag = BeautifulSoup(html_fragment, "html.parser")
    for node in list(frag.contents):
        parent_tag.append(node)


def normalize_glued_paragraphs(soup, body):
    def copy_p_attrs(src, dst):
        for k, v in src.attrs.items():
            if k.lower() != "id":
                dst.attrs[k] = list(v) if isinstance(v, list) else v

    # Pass 1 (Rule A): Split glued numbered lines inside <p> that do not already contain <br>
    for p in list(body.find_all("p")):
        if p.parent is None or p.find("br") is not None:
            continue
        inner = p.decode_contents()
        if "\n" not in inner:
            continue
        lines = [line.strip() for line in re.split(r"\r?\n", inner) if line.strip()]
        if len(lines) < 2:
            continue

        matched = []
        for idx, line in enumerate(lines):
            m = _NUMBERED_LINE_RE.match(line)
            if m:
                matched.append((idx, int(m.group(1))))
        if len(matched) < 2:
            continue

        has_sequential_pair = any(
            matched[i + 1][1] == matched[i][1] + 1
            for i in range(len(matched) - 1)
        )
        if not has_sequential_pair:
            continue

        raw_chunks = []
        first_idx = matched[0][0]
        if first_idx > 0:
            raw_chunks.append("\n".join(lines[:first_idx]))
        for i, (start, _) in enumerate(matched):
            end = matched[i + 1][0] if i + 1 < len(matched) else len(lines)
            raw_chunks.append("\n".join(lines[start:end]))

        balanced_chunks = _balance_html_chunks(raw_chunks)
        for chunk_html in balanced_chunks:
            new_p = soup.new_tag("p")
            copy_p_attrs(p, new_p)
            _append_fragment_html(new_p, chunk_html)
            p.insert_before(new_p)
        p.decompose()

    # Pass 2 (Rule B): Convert raw Markdown bullets (\n* ... or \n- ...) inside <p> into <ul><li>
    for p in list(body.find_all("p")):
        if p.parent is None:
            continue
        inner = p.decode_contents()
        if "\n" not in inner:
            continue
        lines = [line.strip() for line in re.split(r"\r?\n", inner) if line.strip()]
        if not lines:
            continue

        parsed = []
        has_bullet = False
        for line in lines:
            m = _MD_BULLET_RE.match(line)
            if m and m.group(1).strip():
                parsed.append(("bullet", m.group(1).strip()))
                has_bullet = True
            else:
                parsed.append(("text", line))
        if not has_bullet:
            continue

        groups = []
        for kind, content in parsed:
            if kind == "bullet":
                if not groups or groups[-1][0] != "list":
                    groups.append(("list", []))
                groups[-1][1].append(content)
            else:
                if not groups or groups[-1][0] != "text":
                    groups.append(("text", []))
                groups[-1][1].append(content)

        flat_chunks = []
        for kind, items in groups:
            if kind == "text":
                flat_chunks.append("\n".join(items))
            else:
                flat_chunks.extend(items)
        balanced = _balance_html_chunks(flat_chunks)

        cursor = 0
        for kind, items in groups:
            if kind == "text":
                new_p = soup.new_tag("p")
                copy_p_attrs(p, new_p)
                _append_fragment_html(new_p, balanced[cursor])
                cursor += 1
                p.insert_before(new_p)
            else:
                ul = soup.new_tag("ul")
                for _ in items:
                    li = soup.new_tag("li")
                    _append_fragment_html(li, balanced[cursor])
                    cursor += 1
                    ul.append(li)
                p.insert_before(ul)
        p.decompose()


def repair_and_split(raw_html: str):
    raw_html = raw_html.replace("\u00f0\u009f\u0092\u00a1", "\U0001f4a1")
    soup = BeautifulSoup(raw_html, "html.parser")
    for bad in soup.find_all(["script", "style", "iframe", "object", "embed", "link", "meta"]):
        bad.decompose()
    body = soup.body or soup
    for el in body.find_all(True):
        for attr in list(el.attrs.keys()):
            if attr.lower().startswith("on") or attr.lower() == "style":
                del el.attrs[attr]
    normalize_glued_paragraphs(soup, body)
    h1s = body.find_all("h1")
    title = h1s[-1].get_text(" ", strip=True) if h1s else ""
    main_nodes, leader_nodes, in_leader = [], [], False
    for child in list(body.children):
        name = getattr(child, "name", None)
        txt = child.get_text(" ", strip=True).lower() if name else ""
        if not in_leader and name in ("h1", "h2", "h3", "h4") and (
            "리더용 해설" in txt or ("leader" in txt and ("commentary" in txt or "answer" in txt))
        ):
            in_leader = True
            while main_nodes and (
                (isinstance(main_nodes[-1], str) and not main_nodes[-1].strip())
                or getattr(main_nodes[-1], "name", "") == "hr"
            ):
                main_nodes.pop()
            leader_nodes.append(child)
        elif in_leader:
            leader_nodes.append(child)
        else:
            main_nodes.append(child)
    return title, "".join(str(n) for n in main_nodes).strip(), "".join(str(n) for n in leader_nodes).strip()

# Chair-approved intentional multi-range Disect guides (do NOT flag as verse gaps):
# Discontinuous same-chapter (5 pairs):
#   - Isaiah 38:1-8, 21-22     (이사야_38_1_8_21_22.html / Isaiah_38_1_8_21_22.html)
#   - Daniel 8:1-8, 20-22      (다니엘_8_1_8_20_22.html / Daniel_8_1_8_20_22.html)
#   - Daniel 8:9-14, 23-25     (다니엘_8_9_14_23_25.html / Daniel_8_9_14_23_25.html)
#   - Daniel 8:15-19, 26-27    (다니엘_8_15_19_26_27.html / Daniel_8_15_19_26_27.html)
#   - Matthew 26:1-5, 14-16    (마태복음_26_1_5_14_16.html / Matthew_26_1_5_14_16.html)
# Cross-chapter (2 pairs):
#   - Isaiah 3:16-4:1          (이사야_3_16_4_1.html / Isaiah_3_16_4_1.html)
#   - 2 Corinthians 6:14-7:1   (고린도후서_6_14_7_1.html / 2_Corinthians_6_14_7_1.html)


def parse_filename(mode: str, book_name: str, filename: str, lang: str):
    stem = re.sub(r"\.html?$", "", filename, flags=re.IGNORECASE).rstrip("_")
    after_book = stem.split("_", 1)[1] if "_" in stem else stem
    nums = re.findall(r"\d+", after_book)
    if mode == "full":
        label = f"{book_name} 전체 개요" if lang == "km" else f"{book_name} Full Overview"
        return 0, "", label
    if mode == "chapter":
        ch = int(nums[-1]) if nums else 0
        label = f"{book_name} {ch}장" if lang == "km" else f"{book_name} Chapter {ch}"
        return ch, "", label
    if len(nums) == 3:
        ch, v1, v2 = int(nums[0]), int(nums[1]), int(nums[2])
        vr = f"{ch}:{v1}-{v2}"
        return ch, vr, f"{book_name} {vr}"
    if len(nums) == 4:
        ch1, v1, ch2, v2 = int(nums[0]), int(nums[1]), int(nums[2]), int(nums[3])
        vr = f"{ch1}:{v1}-{ch2}:{v2}"
        return ch1, vr, f"{book_name} {vr}"
    if len(nums) >= 5:
        ch, v1, v2, v3, v4 = int(nums[0]), int(nums[1]), int(nums[2]), int(nums[3]), int(nums[4])
        vr = f"{ch}:{v1}-{v2}, {v3}-{v4}"
        return ch, vr, f"{book_name} {vr}"
    if len(nums) == 2:
        ch, v = int(nums[0]), int(nums[1])
        vr = f"{ch}:{v}"
        return ch, vr, f"{book_name} {vr}"
    return 0, "", stem


def sort_key(entry):
    vr = str(entry.get("verseRange") or "")
    nums = [int(n) for n in re.findall(r"\d+", vr)]
    if len(nums) >= 3:
        v1, v2 = nums[1], nums[2]
    elif len(nums) == 2:
        v1, v2 = nums[1], nums[1]
    else:
        v1, v2 = 0, 0
    return (
        entry.get("lang", ""),
        MODE_PRIORITY.get(entry.get("mode", ""), 9),
        int(entry.get("bookOrder", 999)),
        int(entry.get("chapter", 0)),
        v1,
        v2,
        entry.get("label", ""),
    )


def load_existing_cache():
    cache = {}
    manifest_path = OUT_DIR / "manifest.json"
    if manifest_path.exists():
        try:
            data = json.loads(manifest_path.read_text(encoding="utf-8"))
            for item in data.get("studies", []):
                fid = item.get("driveFileId")
                sid = item.get("id")
                if fid and sid and (STUDIES_DIR / f"{sid}.json").exists():
                    cache[fid] = item
        except Exception:
            pass
    return cache


def make_manifest_entry(record):
    keys = (
        "id", "lang", "mode", "bookOrder", "book", "bookEn",
        "chapter", "verseRange", "label", "subtitle", "driveFileId", "modifiedTime"
    )
    return {k: record.get(k, "") for k in keys}


def process_file(task):
    lang, mname, book_order, book_display, en_name, f, cached_entry = task
    mod_time = f.get("modifiedTime", "")
    ch, vr, label = parse_filename(mname, book_display, f["name"], lang)
    slug = re.sub(r"[^a-z0-9]+", "-", f"{lang}-{mname}-{en_name}-{ch}-{vr}".lower()).strip("-")

    if (
        cached_entry
        and cached_entry.get("modifiedTime") == mod_time
        and cached_entry.get("id") == slug
        and cached_entry.get("chapter") == ch
        and cached_entry.get("verseRange") == vr
        and cached_entry.get("label") == label
    ):
        return ("cached", cached_entry)

    raw = http_get_text(
        f"https://www.googleapis.com/drive/v3/files/{f['id']}",
        params={"alt": "media", "supportsAllDrives": "true"},
        label=f"{lang}/{mname}/{book_display}/{f['name']}",
    )
    if not raw:
        if cached_entry:
            return ("cached", cached_entry)
        return ("skipped", None)

    title, main_html, leader_html = repair_and_split(raw)
    record = {
        "id": slug,
        "lang": lang,
        "mode": mname,
        "bookOrder": book_order,
        "book": book_display,
        "bookEn": en_name,
        "chapter": ch,
        "verseRange": vr,
        "label": label,
        "subtitle": title or label,
        "title": title or label,
        "mainHtml": (re.sub(r'<blockquote>\s*<p>\s*(?:<em>|<strong>)?\s*(?:힌트|Hint)\s*[:：].*?</p>\s*</blockquote>', '', main_html, flags=re.I | re.S).strip() if (leader_html and leader_html.strip()) else main_html),
        "leaderHtml": leader_html,
        "driveFileId": f["id"],
        "modifiedTime": mod_time,
    }
    (STUDIES_DIR / f"{slug}.json").write_text(
        json.dumps(record, ensure_ascii=False), encoding="utf-8"
    )
    return ("synced", make_manifest_entry(record))


def main():
    init_auth()
    STUDIES_DIR.mkdir(parents=True, exist_ok=True)
    existing_cache = load_existing_cache()
    print(f"Loaded {len(existing_cache)} cached guides for incremental sync.", flush=True)

    root_items = drive_list(ROOT_FOLDER_ID)
    if not root_items:
        print(
            "No items returned from root folder. Ensure the Bible Study folder is shared (Viewer) with the Service Account email.",
            file=sys.stderr,
        )
        sys.exit(1)

    MODE_ALIASES = {
        "full": "full", "book": "full", "books": "full",
        "chapter": "chapter", "chapters": "chapter",
        "disect": "disect", "dissect": "disect", "direct": "disect",
    }

    def collect_html_recursive(folder_id: str, visited=None):
        if visited is None:
            visited = set()
        if folder_id in visited:
            return []
        visited.add(folder_id)
        found = []
        for item in drive_list(folder_id):
            if item.get("mimeType") == FOLDER_MIME:
                found.extend(collect_html_recursive(item["id"], visited))
            elif item.get("name", "").lower().endswith((".html", ".htm")):
                found.append(item)
        return found

    tasks = []
    for lf in root_items:
        if lf.get("mimeType") != FOLDER_MIME:
            continue
        lname = lf["name"].lower()
        lang = "km" if "km" in lname else ("em" if "em" in lname else None)
        if not lang:
            continue
        for mf in drive_list(lf["id"]):
            if mf.get("mimeType") != FOLDER_MIME:
                continue
            mname = MODE_ALIASES.get(mf["name"].strip().lower())
            if not mname:
                continue
            book_folders = collect_book_folders_recursive(mf["id"])
            print(f"[{lang.upper()}/{mname}] Found {len(book_folders)} book folders (recursive)", flush=True)
            for bf in book_folders:
                book_order, ko_name, en_name = lookup_book(bf["name"]) or (999, bf["name"], bf["name"])
                book_display = ko_name if lang == "km" else en_name
                files = collect_html_recursive(bf["id"])
                for f in files:
                    tasks.append((lang, mname, book_order, book_display, en_name, f, existing_cache.get(f["id"])))

    tasks.sort(key=lambda t: (MODE_PRIORITY.get(t[1], 9), t[0], t[2], t[5]["name"]))
    print(f"Total HTML guides queued: {len(tasks)}", flush=True)

    manifest = []
    counts = Counter()
    with concurrent.futures.ThreadPoolExecutor(max_workers=MAX_WORKERS) as pool:
        for idx, (status, entry) in enumerate(pool.map(process_file, tasks), start=1):
            counts[status] += 1
            if entry:
                manifest.append(entry)
            if idx % 200 == 0 or idx == len(tasks):
                print(
                    f"Progress: {idx}/{len(tasks)} | synced={counts['synced']} cached={counts['cached']} skipped={counts['skipped']}",
                    flush=True,
                )

    manifest.sort(key=sort_key)
    (OUT_DIR / "manifest.json").write_text(
        json.dumps({"rootFolderId": ROOT_FOLDER_ID, "studies": manifest}, ensure_ascii=False),
        encoding="utf-8",
    )

    valid_ids = {m["id"] for m in manifest}
    if len(valid_ids) >= 100:
        pruned = 0
        for old_file in STUDIES_DIR.glob("*.json"):
            if old_file.stem not in valid_ids:
                old_file.unlink()
                pruned += 1
        if pruned:
            print(f"Pruned {pruned} stale study file(s) from {STUDIES_DIR}", flush=True)

    by_bucket = Counter((m["lang"], m["mode"]) for m in manifest)
    print("Breakdown by (lang, mode):", dict(sorted(by_bucket.items())), flush=True)
    print(
        f"Done! Total in manifest: {len(manifest)}/{len(tasks)} "
        f"(newly synced: {counts['synced']}, cached: {counts['cached']}, skipped: {counts['skipped']})",
        flush=True,
    )

    try:
        sync_hymn_suggestions(root_items)
    except Exception as exc:
        print(f"[warn] Hymn suggestions sync failed (non-fatal): {exc}", flush=True)


def collect_book_folders_recursive(folder_id: str, visited=None):
    """Recursively descend through any number of intermediate folders until reaching canonical Bible book folders."""
    if visited is None:
        visited = set()
    if folder_id in visited:
        return []
    visited.add(folder_id)
    found = []
    for item in drive_list(folder_id):
        if item.get("mimeType") != FOLDER_MIME:
            continue
        if lookup_book(item["name"]) is not None:
            found.append(item)
        else:
            found.extend(collect_book_folders_recursive(item["id"], visited))
    return found


def _to_int_or_none(val):
    if val is None or isinstance(val, bool):
        return None
    if isinstance(val, int):
        return val
    s = str(val).strip()
    if not s:
        return None
    m = re.match(r"^(\d+)", s)
    return int(m.group(1)) if m else None


def normalize_hymn_entry(raw, include_reason: bool = False, include_rank_fields: bool = False):
    """Whitelist ONLY hymn metadata fields (strict Option A: strip any lyrics/text fields)."""
    if not isinstance(raw, dict):
        return None
    chapter = _to_int_or_none(raw.get("chapter") if raw.get("chapter") is not None else raw.get("장"))
    number = _to_int_or_none(raw.get("number"))
    title = str(raw.get("title") or "").strip()
    old_chapter = _to_int_or_none(raw.get("oldChapter"))
    category_ko = str(raw.get("categoryKo") or "").strip()
    category_en = str(raw.get("categoryEn") or "").strip()
    english_title = str(raw.get("englishTitle") or raw.get("english_title") or "").strip()
    youtube_query = str(raw.get("youtubeQuery") or "").strip()
    youtube_query_en = str(raw.get("youtubeQueryEn") or "").strip()

    if not title and chapter is None and number is None:
        return None

    out = {}
    if include_rank_fields:
        rank = _to_int_or_none(raw.get("rank"))
        if rank is not None:
            out["rank"] = rank
        rng = str(raw.get("range") or "").strip()
        if rng:
            out["range"] = rng
        sec_title = str(raw.get("sectionTitle") or raw.get("section_title") or "").strip()
        if sec_title:
            out["sectionTitle"] = sec_title

    if chapter is not None:
        out["chapter"] = chapter
    if number is not None:
        out["number"] = number
    if title:
        out["title"] = title
    if old_chapter is not None:
        out["oldChapter"] = old_chapter
    if category_ko:
        out["categoryKo"] = category_ko
    if category_en:
        out["categoryEn"] = category_en
    if english_title:
        out["englishTitle"] = english_title
    if youtube_query:
        out["youtubeQuery"] = youtube_query
    if youtube_query_en:
        out["youtubeQueryEn"] = youtube_query_en

    if include_reason:
        reason = str(raw.get("reason") or "").strip()
        if reason:
            out["reason"] = reason
    return out


def normalize_hymn_chapter(raw_data: dict) -> dict:
    top3_raw = raw_data.get("top_3_by_section") or raw_data.get("top3") or []
    top3 = []
    for item in top3_raw:
        norm = normalize_hymn_entry(item, include_reason=True, include_rank_fields=True)
        if norm is not None:
            top3.append(norm)

    sections_raw = raw_data.get("sections") or []
    sections = []
    for sec in sections_raw:
        if not isinstance(sec, dict):
            continue
        sec_out = {
            "range": str(sec.get("range") or "").strip(),
            "title": str(sec.get("section_title") or sec.get("title") or "").strip(),
        }
        primary = normalize_hymn_entry(sec.get("primary_hymn") or sec.get("primary"), include_reason=False, include_rank_fields=False)
        if primary is not None:
            sec_out["primary"] = primary
        alts_raw = sec.get("alternate_hymns") or sec.get("alternates") or []
        alternates = []
        for alt in alts_raw:
            norm_alt = normalize_hymn_entry(alt, include_reason=False, include_rank_fields=False)
            if norm_alt is not None:
                alternates.append(norm_alt)
        if alternates:
            sec_out["alternates"] = alternates
        reason = str(sec.get("reason") or "").strip()
        if reason:
            sec_out["reason"] = reason
        sections.append(sec_out)

    return {"top3": top3, "sections": sections}


def compile_hymn_book(lang: str, ko_name: str, en_name: str, slug: str, parsed_files: list) -> dict:
    book_hymn = None
    chapters_map = {}
    for filename, payload in parsed_files:
        if not isinstance(payload, dict):
            continue
        if filename.lower().endswith("_all.json") or "book_hymn" in payload or "bookHymn" in payload:
            bh_raw = payload.get("book_hymn") or payload.get("bookHymn")
            if bh_raw:
                book_hymn = normalize_hymn_entry(bh_raw, include_reason=True, include_rank_fields=False)
        m = re.search(r"_(\d+)\.json$", filename, re.IGNORECASE)
        ch_num = int(m.group(1)) if m else _to_int_or_none(payload.get("meta_chapter") or payload.get("chapter"))
        if ch_num is not None and ("sections" in payload or "top_3_by_section" in payload or "top3" in payload):
            chapters_map[ch_num] = normalize_hymn_chapter(payload)

    compiled = {}
    if lang == "km":
        compiled["bookKo"] = ko_name
    else:
        compiled["bookEn"] = en_name
    compiled["bookSlug"] = slug
    compiled["edition"] = HYMN_EDITIONS.get(lang, "")
    if book_hymn is not None:
        compiled["bookHymn"] = book_hymn
    compiled["chapters"] = {str(ch): chapters_map[ch] for ch in sorted(chapters_map)}
    return compiled


def _collect_json_recursive(folder_id: str, visited=None):
    if visited is None:
        visited = set()
    if folder_id in visited:
        return []
    visited.add(folder_id)
    found = []
    for item in drive_list(folder_id):
        if item.get("mimeType") == FOLDER_MIME:
            found.extend(_collect_json_recursive(item["id"], visited))
        elif item.get("name", "").lower().endswith(".json"):
            found.append(item)
    return found


def _find_folder_by_aliases(items: list, aliases: tuple):
    by_name = {}
    for item in items:
        if item.get("mimeType") == FOLDER_MIME:
            by_name.setdefault(item.get("name", "").strip().lower(), item)
    for alias in aliases:
        if alias in by_name:
            return by_name[alias]
    return None


def sync_hymn_suggestions(root_items: list):
    km_folder = _find_folder_by_aliases(root_items, ("hymm_suggestion", "hymn_suggestion"))
    em_folder = _find_folder_by_aliases(root_items, ("hymm_suggestion_em", "hymn_suggestion_em"))

    if km_folder is None and em_folder is None:
        print("[hymns] No hymm_suggestion folder found in Drive root; skipping hymn sync.", flush=True)
        return

    HYMNS_DIR.mkdir(parents=True, exist_ok=True)
    state_path = HYMNS_DIR / ".sync_state.json"
    sync_state = {}
    if state_path.exists():
        try:
            sync_state = json.loads(state_path.read_text(encoding="utf-8"))
        except Exception:
            sync_state = {}

    index_path = HYMNS_DIR / "index.json"
    existing_index = {}
    if index_path.exists():
        try:
            existing_index = json.loads(index_path.read_text(encoding="utf-8"))
        except Exception:
            existing_index = {}

    synced_books = {"km": [], "em": []}
    hymn_counts = Counter()

    def download_hymn_json(f):
        raw = http_get_text(
            f"https://www.googleapis.com/drive/v3/files/{f['id']}",
            params={"alt": "media", "supportsAllDrives": "true"},
            label=f"hymns/{f['name']}",
        )
        if not raw:
            return None
        try:
            return (f["name"], json.loads(raw))
        except Exception as exc:
            print(f"  [skip] Invalid JSON in hymn file {f['name']}: {exc}", flush=True)
            return None

    for lang, folder in (("km", km_folder), ("em", em_folder)):
        if folder is None:
            prev_books = existing_index.get(lang, {}).get("books", [])
            for slug in prev_books:
                info = lookup_book(slug.replace("-", " "))
                order = info[0] if info else 999
                synced_books[lang].append((order, slug))
            continue

        lang_dir = HYMNS_DIR / lang
        lang_dir.mkdir(parents=True, exist_ok=True)
        # Optional Phase 1 inline YouTube hymn map (authorized/embeddable IDs only)
        yt_map_name = f"yt_map_{lang}.json"
        try:
            root_hymn_items = list_drive_children(folder["id"])
        except Exception:
            root_hymn_items = []
        for item in root_hymn_items:
            if (item.get("name") or "").strip().lower() == yt_map_name:
                yt_sig = f"{item['id']}:{item.get('modifiedTime', '')}"
                yt_out = HYMNS_DIR / yt_map_name
                if sync_state.get(f"yt_map/{lang}") != yt_sig or not yt_out.exists():
                    res = download_hymn_json(item)
                    if res and isinstance(res[1], dict) and isinstance(res[1].get("hymns"), dict):
                        valid_hymns = {}
                        for k, v in res[1]["hymns"].items():
                            if isinstance(v, dict):
                                v_id = (v.get("vocal", {}).get("ytId") if isinstance(v.get("vocal"), dict) else v.get("vocal")) or ""
                                i_id = (v.get("inst", {}).get("ytId") if isinstance(v.get("inst"), dict) else v.get("inst")) or ""
                                top_id = v.get("ytId") or ""
                                ok_v = isinstance(v_id, str) and bool(re.fullmatch(r"[A-Za-z0-9_-]{11}", v_id))
                                ok_i = isinstance(i_id, str) and bool(re.fullmatch(r"[A-Za-z0-9_-]{11}", i_id))
                                ok_t = isinstance(top_id, str) and bool(re.fullmatch(r"[A-Za-z0-9_-]{11}", top_id))
                                if ok_v or ok_i or ok_t:
                                    valid_hymns[str(k)] = v
                            elif isinstance(v, str) and re.fullmatch(r"[A-Za-z0-9_-]{11}", v):
                                valid_hymns[str(k)] = v
                        cleaned_map = dict(res[1])
                        cleaned_map["hymns"] = valid_hymns
                        yt_out.write_text(json.dumps(cleaned_map, ensure_ascii=False, indent=2), encoding="utf-8")
                        sync_state[f"yt_map/{lang}"] = yt_sig
                        print(f"[HYMNS/{lang.upper()}] Synced {yt_map_name} ({len(valid_hymns)} verified embed IDs)", flush=True)
                break

        book_folders = collect_book_folders_recursive(folder["id"])
        print(f"[HYMNS/{lang.upper()}] Found {len(book_folders)} book folders", flush=True)

        for bf in book_folders:
            book_info = lookup_book(bf["name"])
            if not book_info:
                continue
            book_order, ko_name, en_name = book_info
            slug = book_slug(en_name)
            json_files = _collect_json_recursive(bf["id"])
            if not json_files:
                continue

            sig = {f["id"]: f.get("modifiedTime", "") for f in json_files}
            out_path = lang_dir / f"{slug}.json"
            state_key = f"{lang}/{slug}"

            if sync_state.get(state_key) == sig and out_path.exists():
                hymn_counts["cached"] += 1
                synced_books[lang].append((book_order, slug))
                continue

            parsed_files = []
            with concurrent.futures.ThreadPoolExecutor(max_workers=MAX_WORKERS) as pool:
                for res in pool.map(download_hymn_json, json_files):
                    if res is not None:
                        parsed_files.append(res)

            if not parsed_files:
                hymn_counts["skipped"] += 1
                if out_path.exists():
                    synced_books[lang].append((book_order, slug))
                continue

            compiled = compile_hymn_book(lang, ko_name, en_name, slug, parsed_files)
            out_path.write_text(json.dumps(compiled, ensure_ascii=False), encoding="utf-8")
            sync_state[state_key] = sig
            hymn_counts["synced"] += 1
            synced_books[lang].append((book_order, slug))

    state_path.write_text(json.dumps(sync_state, ensure_ascii=False, indent=2), encoding="utf-8")
    index_payload = {
        "version": "1",
        "km": {
            "edition": HYMN_EDITIONS["km"],
            "books": [slug for _, slug in sorted(synced_books["km"])],
        },
        "em": {
            "edition": HYMN_EDITIONS["em"],
            "books": [slug for _, slug in sorted(synced_books["em"])],
        },
    }
    index_path.write_text(json.dumps(index_payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(
        f"[HYMNS] Done! km={len(synced_books['km'])} books, em={len(synced_books['em'])} books "
        f"(synced={hymn_counts['synced']}, cached={hymn_counts['cached']}, skipped={hymn_counts['skipped']})",
        flush=True,
    )


if __name__ == "__main__":
    main()
