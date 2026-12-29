#!/usr/bin/env python3
"""
Bible Study For All — Maeil Bible (매일성경 / Scripture Union Korea) Daily Passage Fetcher
Fetches passage metadata (date, book, chapter/verse ranges, title) from:
  https://sum.su.or.kr:8888/bible/today
  https://sum.su.or.kr:8888/Ajax/Bible/BodyTop
Outputs: bible_study_for_all_git_starter/data/maeil_bible.json
Schema matches data/living_life.json 1-to-1.
"""
import datetime
import json
import re
import sys
from pathlib import Path
import requests
from bs4 import BeautifulSoup

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from fetch_living_life import translate_title_ko_to_en

BASE_URL = "https://sum.su.or.kr:8888"
TODAY_URL = f"{BASE_URL}/bible/today"
BODY_TOP_URL = f"{BASE_URL}/Ajax/Bible/BodyTop"
OUT_PATH = SCRIPT_DIR.parent / "data" / "maeil_bible.json"
USER_AGENT = "Mozilla/5.0 (compatible; Google-Agent; +https://developers.google.com/crawling/docs/crawlers-fetchers/google-agent)"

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
# Common aliases used by Scripture Union Korea
BOOK_LOOKUP["psalm"] = BOOK_LOOKUP["psalms"]
BOOK_LOOKUP["song of songs"] = BOOK_LOOKUP["song of solomon"]
BOOK_LOOKUP["애가"] = BOOK_LOOKUP["예레미야애가"]
BOOK_LOOKUP["계시록"] = BOOK_LOOKUP["요한계시록"]


def resolve_book(raw_text: str):
    """Find matching canonical (bookOrder, bookKo, bookEn) from a Korean/English Bible reference string."""
    txt = (raw_text or "").strip()
    low = txt.lower()
    # Try longest book names first so '예레미야애가' matches before '예레미야'
    for key in sorted(BOOK_LOOKUP.keys(), key=len, reverse=True):
        if key in low:
            return BOOK_LOOKUP[key]
    return None


def parse_passage_ranges(ref_text: str):
    """
    Parse strings like:
      '본문 : 이사야(Isaiah) 49:1 - 49:13 찬송가 171장'
      '이사야(Isaiah) 49:1 - 50:3'
      '시편 23:1~6'
    Returns list of {chapter, start, end} dicts and normalized chapter/verse string.
    """
    # Strip hymn tail if present
    cleaned = re.split(r"찬송가|hymn", ref_text or "", flags=re.I)[0]

    # Case 1: ch1:v1 - ch2:v2
    m = re.search(r"(\d+)\s*:\s*(\d+)\s*[-~–]\s*(\d+)\s*:\s*(\d+)", cleaned)
    if m:
        c1, v1, c2, v2 = map(int, m.groups())
        if c1 == c2:
            return [{"chapter": c1, "start": v1, "end": v2}], f"{c1}:{v1}~{v2}", f"{c1}:{v1}-{v2}"
        ranges = [{"chapter": c1, "start": v1, "end": 200}]
        for mid in range(c1 + 1, c2):
            ranges.append({"chapter": mid, "start": 1, "end": 200})
        ranges.append({"chapter": c2, "start": 1, "end": v2})
        return ranges, f"{c1}:{v1}~{c2}:{v2}", f"{c1}:{v1}-{c2}:{v2}"

    # Case 2: ch:v1 - v2
    m = re.search(r"(\d+)\s*:\s*(\d+)\s*[-~–]\s*(\d+)", cleaned)
    if m:
        c1, v1, v2 = map(int, m.groups())
        return [{"chapter": c1, "start": v1, "end": v2}], f"{c1}:{v1}~{v2}", f"{c1}:{v1}-{v2}"

    # Case 3: single verse ch:v
    m = re.search(r"(\d+)\s*:\s*(\d+)", cleaned)
    if m:
        c1, v1 = map(int, m.groups())
        return [{"chapter": c1, "start": v1, "end": v1}], f"{c1}:{v1}", f"{c1}:{v1}"

    return [], "", ""


def build_entry(date_str: str, title_ko: str, bible_ref_raw: str, existing_entry: dict | None = None):
    book_info = resolve_book(bible_ref_raw)
    ranges, span_ko, span_en = parse_passage_ranges(bible_ref_raw)
    if not book_info or not ranges:
        return None
    book_order, book_ko, book_en = book_info
    clean_ko = (title_ko or "").strip()
    return {
        "date": date_str,
        "bookOrder": book_order,
        "bookKo": book_ko,
        "bookEn": book_en,
        "refKo": f"{book_ko} {span_ko}".strip(),
        "refEn": f"{book_en} {span_en}".strip(),
        "titleKo": clean_ko,
        "titleEn": translate_title_ko_to_en(clean_ko, existing_entry=existing_entry),
        "ranges": ranges,
        "sourceUrl": TODAY_URL,
    }


def fetch_via_body_top(session: requests.Session, date_str: str, existing_entry: dict | None = None):
    headers = {
        "User-Agent": USER_AGENT,
        "Content-Type": "application/json; charset=utf-8",
        "X-Requested-With": "XMLHttpRequest",
        "Referer": TODAY_URL,
    }
    try:
        resp = session.post(
            BODY_TOP_URL,
            json={"qt_ty": "QT1", "Base_de": date_str},
            headers=headers,
            timeout=15,
        )
        if resp.status_code != 200:
            return None
        data = resp.json()
        if not isinstance(data, dict):
            return None
        title = (data.get("Bible_name") or "").strip()
        chapter_info = (data.get("Bible_chapter") or "").strip()
        if not chapter_info:
            return None
        return build_entry(date_str, title, chapter_info, existing_entry=existing_entry)
    except Exception as e:
        print(f"  [BodyTop {date_str}] warning: {e}", file=sys.stderr)
        return None


def fetch_via_today_html(session: requests.Session, existing_entries: dict | None = None):
    try:
        resp = session.get(TODAY_URL, headers={"User-Agent": USER_AGENT}, timeout=15)
        if resp.status_code != 200:
            return None
        resp.encoding = "utf-8"
        soup = BeautifulSoup(resp.text, "html.parser")
        info_el = soup.find(id="dailybible_info")
        title_el = soup.find(id="bible_text")
        box_el = soup.find(id="bibleinfo_box")
        info_txt = info_el.get_text(" ", strip=True) if info_el else ""
        title_txt = title_el.get_text(" ", strip=True) if title_el else ""
        box_txt = box_el.get_text(" ", strip=True) if box_el else ""
        m_date = re.search(r"(\d{4})[.\-/](\d{2})[.\-/](\d{2})", info_txt)
        date_str = (
            f"{m_date.group(1)}-{m_date.group(2)}-{m_date.group(3)}"
            if m_date
            else datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")
        )
        prior = (existing_entries or {}).get(date_str)
        return build_entry(date_str, title_txt, box_txt, existing_entry=prior)
    except Exception as e:
        print(f"  [TodayHTML] warning: {e}", file=sys.stderr)
        return None


def main():
    existing_entries = {}
    if OUT_PATH.exists():
        try:
            old = json.loads(OUT_PATH.read_text(encoding="utf-8"))
            if isinstance(old.get("entries"), dict):
                existing_entries = old["entries"]
        except Exception:
            pass

    now_utc = datetime.datetime.now(datetime.timezone.utc)
    kst_today = (now_utc + datetime.timedelta(hours=9)).date()
    target_dates = [
        (kst_today + datetime.timedelta(days=delta)).strftime("%Y-%m-%d")
        for delta in (-2, -1, 0, 1, 2)
    ]

    session = requests.Session()
    entries = {}
    for k, v in existing_entries.items():
        if isinstance(v, dict):
            preserved = dict(v)
            if not preserved.get("titleEn") and preserved.get("titleKo"):
                preserved["titleEn"] = translate_title_ko_to_en(preserved["titleKo"], existing_entry=preserved)
            entries[k] = preserved

    # First try today's HTML page (always works even if AJAX changes)
    html_entry = fetch_via_today_html(session, existing_entries=entries)
    if html_entry:
        entries[html_entry["date"]] = html_entry
        print(
            f"  [HTML] {html_entry['date']} -> {html_entry['refKo']} ({html_entry['titleKo']} | EN: {html_entry['titleEn'] or 'none'})",
            flush=True,
        )

    # Then fetch surrounding dates via BodyTop JSON endpoint for EST/PST/KST parity
    for dt in target_dates:
        ent = fetch_via_body_top(session, dt, existing_entry=entries.get(dt))
        if ent:
            entries[dt] = ent
            print(
                f"  [API]  {dt} -> {ent['refKo']} ({ent['titleKo']} | EN: {ent['titleEn'] or 'none'})",
                flush=True,
            )

    # Keep the most recent 60 days (2 months) of Q.T. history (~31 KB uncompressed)
    sorted_dates = sorted(entries.keys())[-60:]
    pruned = {d: entries[d] for d in sorted_dates}

    if not pruned:
        print("Error: Could not fetch any Maeil Bible entries.", file=sys.stderr)
        sys.exit(1)

    payload = {
        "source": "su_maeil_bible",
        "sourceUrl": TODAY_URL,
        "updatedAt": now_utc.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "entries": pruned,
    }
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Saved {len(pruned)} Maeil Bible entries to {OUT_PATH}", flush=True)


if __name__ == "__main__":
    main()
