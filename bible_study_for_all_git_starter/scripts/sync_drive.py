#!/usr/bin/env python3
"""
Bible Study For All — Resilient Parallel Google Drive Sync Script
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
    if mode ==
