#!/usr/bin/env python3
"""
Bible Study For All - Resilient Parallel Google Drive Sync Script
"""
import concurrent.futures
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from bs4 import BeautifulSoup

ROOT_FOLDER_ID = os.environ.get("DRIVE_ROOT_ID", "1gesIVYSsOpSf-9SXpeZeaUBDYhjEL3ec")
API_KEY = os.environ.get("GOOGLE_DRIVE_API_KEY", "")
OUT_DIR = Path(__file__).resolve().parent.parent / "data"
STUDIES_DIR = OUT_DIR / "studies"
MAX_WORKERS = 6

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


def http_get_text(url: str, label: str = "", retries: int = 5):
    for attempt in range(retries):
        try:
            with urllib.request.urlopen(url, timeout=25) as resp:
                return resp.read().decode("utf-8", errors="replace")
        except urllib.error.HTTPError as e:
            body = ""
            try:
                body = e.read().decode("utf-8", errors="replace")[:200]
            except Exception:
                pass
            retryable = e.code in (429, 500, 502, 503, 504) or (
                e.code == 403 and any(k in body.lower() for k in ("ratelimit", "quota", "userratelimit"))
            )
            if retryable and attempt < retries - 1:
                wait = 2 ** (attempt + 1)
                print(f"  [retry {attempt+1}/{retries}] {label} HTTP {e.code}, waiting {wait}s...", flush=True)
                time.sleep(wait)
                continue
            print(f"  [skip] {label} HTTP {e.code}: {body}", flush=True)
            return None
        except Exception as e:
            if attempt < retries - 1:
                time.sleep(2 ** (attempt + 1))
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
            "fields": "nextPageToken, files(id, name, mimeType)",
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


def process_file(task):
    lang, mname, book_order, book_display, en_name, f = task
    url = f"https://www.googleapis.com/drive/v3/files/{f['id']}?alt=media&key={API_KEY}"
    raw = http_get_text(url, label=f"{lang}/{mname}/{book_display}/{f['name']}")
    if not raw:
        return None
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
    }
    (STUDIES_DIR / f"{slug}.json").write_text(
        json.dumps(record, ensure_ascii=False), encoding="utf-8"
    )
    return {k: record[k] for k in ("id", "lang", "mode", "bookOrder", "book", "bookEn", "chapter", "verseRange", "label", "subtitle")}


def main():
    if not API_KEY:
        print("GOOGLE_DRIVE_API_KEY not set.", file=sys.stderr)
        sys.exit(1)

    STUDIES_DIR.mkdir(parents=True, exist_ok=True)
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
            if len(children) == 1 and children[0]["name"].lower() not in BOOK_LOOKUP:
                book_folders = [c for c in drive_list(children[0]["id"]) if c["mimeType"] == "application/vnd.google-apps.folder"]
            else:
                book_folders = children
            print(f"[{lang.upper()}/{mname}] Found {len(book_folders)} book folders", flush=True)
            for bf in book_folders:
                book_order, ko_name, en_name = BOOK_LOOKUP.get(bf["name"].strip().lower(), (999, bf["name"], bf["name"]))
                book_display = ko_name if lang == "km" else en_name
                files = [f for f in drive_list(bf["id"]) if f["name"].lower().endswith(".html")]
                for f in files:
                    tasks.append((lang, mname, book_order, book_display, en_name, f))

    print(f"Total HTML guides queued: {len(tasks)}", flush=True)
    manifest = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=MAX_WORKERS) as pool:
        for idx, res in enumerate(pool.map(process_file, tasks), start=1):
            if res:
                manifest.append(res)
            if idx % 100 == 0 or idx == len(tasks):
                print(f"Progress: {idx}/{len(tasks)} processed ({len(manifest)} synced)", flush=True)

    manifest.sort(key=lambda x: (x["lang"], x["mode"], x["bookOrder"], x["chapter"], x["verseRange"]))
    (OUT_DIR / "manifest.json").write_text(
        json.dumps({"rootFolderId": ROOT_FOLDER_ID, "studies": manifest}, ensure_ascii=False),
        encoding="utf-8",
    )
    print(f"Done! Synced {len(manifest)} of {len(tasks)} study guides.", flush=True)


if __name__ == "__main__":
    main()