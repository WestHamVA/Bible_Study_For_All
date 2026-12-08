```python
#!/usr/bin/env python3
"""
Bible Study For All — Incremental, Rate-Limit-Safe Google Drive Sync Script
- Unwraps intermediate for_sharing_* wrapper folders dynamically
- Incremental caching via Drive file id + modifiedTime (skips unchanged files)
- Global cooldown + exponential backoff on Google Drive 403/429/5xx throttling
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
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter
from pathlib import Path
from bs4 import BeautifulSoup

ROOT_FOLDER_ID = os.environ.get("DRIVE_ROOT_ID", "1gesIVYSsOpSf-9SXpeZeaUBDYhjEL3ec")
API_KEY = os.environ.get("GOOGLE_DRIVE_API_KEY", "")
OUT_DIR = Path(__file__).resolve().parent.parent / "data"
STUDIES_DIR = OUT_DIR / "studies"
MAX_WORKERS = int(os.environ.get("SYNC_WORKERS", "4"))
REQUEST_DELAY = float(os.environ.get("SYNC_DELAY", "0.12"))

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

MODE_PRIORITY = {"full": 0, "chapter": 1, "disect": 2}

_cooldown_lock = threading.Lock()
_cooldown_until = 0.0


def wait_for_cooldown():
    now = time.monotonic()
    with _cooldown_lock:
        target = _cooldown_until
    if target > now:
        time.sleep(target - now)


def trigger_global_cooldown(seconds: float):
    global _cooldown_until
    with _cooldown_lock:
        _cooldown_until = max(_cooldown_until, time.monotonic() + seconds)


def http_get_text(url: str, label: str = "", retries: int = 7):
    for attempt in range(retries):
        wait_for_cooldown()
        if REQUEST_DELAY > 0:
            time.sleep(REQUEST_DELAY)
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "BibleStudyForAll-Sync/2.0"})
            with urllib.request.urlopen(req, timeout=30) as resp:
                return resp.read().decode("utf-8", errors="replace")
        except urllib.error.HTTPError as e:
            body = ""
            try:
                body = e.read().decode("utf-8", errors="replace")[:2000]
            except Exception:
                pass
            low = body.lower()
            is_not_found_or_private = e.code == 404 or (
                e.code == 403 and any(k in low for k in ("cannotdownloadfile", "forbidden", "insufficientfilepermissions"))
                and not any(k in low for k in ("ratelimit", "quota", "userratelimit", "too many", "automated"))
            )
            retryable = (
                e.code in (429, 500, 502, 503, 504)
                or (e.code == 403 and not is_not_found_or_private)
            )
            if retryable and attempt < retries - 1:
                wait = min(60.0, (2 ** (attempt + 1)) + random.uniform(0.5, 2.5))
                if e.code in (403, 429):
                    trigger_global_cooldown(min(20.0, wait * 0.6))
                print(f"  [retry {attempt+1}/{retries}] {label} HTTP {e.code}, cooling down {wait:.1f}s...", flush=True)
                time.sleep(wait)
                continue
            snippet = re.sub(r"\s+", " ", body)[:180]
            print(f"  [skip] {label} HTTP {e.code}: {snippet}", flush=True)
            return None
        except Exception as e:
            if attempt < retries - 1:
                wait = min(30.0, (2 ** (attempt + 1)) + random.uniform(0.2, 1.0))
                time.sleep(wait)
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
            "key": API_KEY,
        }
        if page_token:
            params["pageToken"] = page_token
        url = "https://www.googleapis.com/drive/v3/files?" + urllib.parse.urlencode(params)
        raw = http_get_text(url, label=f"list:{parent_id}")
        if not raw:
            break
        data = json.loads(raw)
        items.extend(data.get("files", []))
        page_token = data.get("nextPageToken")
        if not page_token:
            break
    return items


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


def parse_filename(mode: str, book_name: str, filename: str, lang: str):
    stem = re.sub(r"\.html?$", "", filename, flags=re.IGNORECASE).rstrip("_")
    nums = re.findall(r"\d+", stem)
    if mode == "full":
        label = f"{book_name} 전체 개요" if lang == "km" else f"{book_name} Full Overview"
        return 0, "", label
    if mode == "chapter":
        ch = int(nums[-1]) if nums else 0
        label = f"{book_name} {ch}장" if lang == "km" else f"{book_name} Chapter {ch}"
        return ch, "", label
    if len(nums) >= 3:
        ch, v1, v2 = int(nums[-3]), int(nums[-2]), int(nums[-1])
        vr = f"{ch}:{v1}-{v2}"
        return ch, vr, f"{book_name} {vr}"
    return 0, "", stem


def sort_key(entry):
    vr = str(entry.get("verseRange") or "")
    nums = [int(n) for n in re.findall(r"\d+", vr)]
    v1 = nums[1] if len(nums) >= 3 else (nums[0] if len(nums) == 2 else 0)
    v2 = nums[2] if len(nums) >= 3 else (nums[1] if len(nums) == 2 else 0)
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

    # Incremental fast path: reuse unchanged local file without hitting Drive API
    if cached_entry and cached_entry.get("modifiedTime") == mod_time:
        return ("cached", cached_entry)

    url = f"https://www.googleapis.com/drive/v3/files/{f['id']}?alt=media&key={API_KEY}"
    raw = http_get_text(url, label=f"{lang}/{mname}/{book_display}/{f['name']}")
    if not raw:
        # Fallback to public direct-download endpoint if API key media endpoint throttled
        fb_url = f"https://drive.google.com/uc?export=download&id={f['id']}"
        raw = http_get_text(fb_url, label=f"fallback:{lang}/{mname}/{book_display}/{f['name']}", retries=3)
    if not raw:
        if cached_entry:
            return ("cached", cached_entry)
        return ("skipped", None)

    title, main_html, leader_html = repair_and_split(raw)
    ch, vr, label = parse_filename(mname, book_display, f["name"], lang)
    slug = re.sub(r"[^a-z0-9]+", "-", f"{lang}-{mname}-{en_name}-{ch}-{vr}".lower()).strip("-")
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
        "mainHtml": main_html,
        "leaderHtml": leader_html,
        "driveFileId": f["id"],
        "modifiedTime": mod_time,
    }
    (STUDIES_DIR / f"{slug}.json").write_text(
        json.dumps(record, ensure_ascii=False), encoding="utf-8"
    )
    return ("synced", make_manifest_entry(record))


def main():
    if not API_KEY:
        print("GOOGLE_DRIVE_API_KEY not set.", file=sys.stderr)
        sys.exit(1)

    STUDIES_DIR.mkdir(parents=True, exist_ok=True)
    existing_cache = load_existing_cache()
    print(f"Loaded {len(existing_cache)} cached guides for incremental sync.", flush=True)

    tasks = []
    for lf in drive_list(ROOT_FOLDER_ID):
        lname = lf["name"].lower()
        lang = "km" if "km" in lname else ("em" if "em" in lname else None)
        if not lang:
            continue
        for mf in drive_list(lf["id"]):
            mname = mf["name"].strip().lower()
            if mname not in ("full", "chapter", "disect"):
                continue
            children = [c for c in drive_list(mf["id"]) if c["mimeType"] == "application/vnd.google-apps.folder"]
            if len(children) == 1 and children[0]["name"].strip().lower() not in BOOK_LOOKUP:
                book_folders = [c for c in drive_list(children[0]["id"]) if c["mimeType"] == "application/vnd.google-apps.folder"]
            else:
                book_folders = children
            print(f"[{lang.upper()}/{mname}] Found {len(book_folders)} book folders", flush=True)
            for bf in book_folders:
                book_order, ko_name, en_name = BOOK_LOOKUP.get(bf["name"].strip().lower(), (999, bf["name"], bf["name"]))
                book_display = ko_name if lang == "km" else en_name
                files = [f for f in drive_list(bf["id"]) if f["name"].lower().endswith(".html")]
                for f in files:
                    tasks.append((lang, mname, book_order, book_display, en_name, f, existing_cache.get(f["id"])))

    # Order tasks so Full -> Chapter -> Disect and canonical book order sync first
    tasks.sort(key=lambda t: (MODE_PRIORITY.get(t[1], 9), t[0], t[2], t[5]["name"]))
    print(f"Total HTML guides queued: {len(tasks)}", flush=True)

    manifest = []
    counts = Counter()
    with concurrent.futures.ThreadPoolExecutor(max_workers=MAX_WORKERS) as pool:
        for idx, (status, entry) in enumerate(pool.map(process_file, tasks), start=1):
            counts[status] += 1
            if entry:
                manifest.append(entry)
            if idx % 100 == 0 or idx == len(tasks):
                print(
                    f"Progress: {idx}/{len(tasks)} | synced={counts['synced']} cached={counts['cached']} skipped={counts['skipped']}",
                    flush=True,
                )

    manifest.sort(key=sort_key)
    (OUT_DIR / "manifest.json").write_text(
        json.dumps({"rootFolderId": ROOT_FOLDER_ID, "studies": manifest}, ensure_ascii=False),
        encoding="utf-8",
    )

    by_bucket = Counter((m["lang"], m["mode"]) for m in manifest)
    print("Breakdown by (lang, mode):", dict(sorted(by_bucket.items())), flush=True)
    print(
        f"Done! Total in manifest: {len(manifest)}/{len(tasks)} "
        f"(newly synced: {counts['synced']}, cached: {counts['cached']}, skipped: {counts['skipped']})",
        flush=True,
    )


if __name__ == "__main__":
    main()
```