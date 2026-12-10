#!/usr/bin/env python3
"""
Fetch public Living Life (생명의 삶) passage metadata ONLY from Duranno
(no copyrighted Bible text, hymns, or prayers) for Bible Study For All v8.0.

Rolling window keyed by America/New_York (EST/EDT):
  - Yesterday (EST)
  - Today (EST)
  - Tomorrow (EST, already published on Duranno in KST)

Output: bible_study_for_all_git_starter/data/living_life.json
"""
import datetime
import json
import pathlib
import re
import sys
import time
from zoneinfo import ZoneInfo

import requests
from bs4 import BeautifulSoup

BASE_URL = "https://www.duranno.com/qt/view/bible.asp"
OUT_PATH = pathlib.Path(__file__).resolve().parent.parent / "data" / "living_life.json"
EST_TZ = ZoneInfo("America/New_York")

# Canonical 66-book mapping: (bookOrder, bookKo, bookEn)
BIBLE_BOOKS = [
    (1, "창세기", "Genesis"),
    (2, "출애굽기", "Exodus"),
    (3, "레위기", "Leviticus"),
    (4, "민수기", "Numbers"),
    (5, "신명기", "Deuteronomy"),
    (6, "여호수아", "Joshua"),
    (7, "사사기", "Judges"),
    (8, "룻기", "Ruth"),
    (9, "사무엘상", "1 Samuel"),
    (10, "사무엘하", "2 Samuel"),
    (11, "열왕기상", "1 Kings"),
    (12, "열왕기하", "2 Kings"),
    (13, "역대상", "1 Chronicles"),
    (14, "역대하", "2 Chronicles"),
    (15, "에스라", "Ezra"),
    (16, "느헤미야", "Nehemiah"),
    (17, "에스더", "Esther"),
    (18, "욥기", "Job"),
    (19, "시편", "Psalms"),
    (20, "잠언", "Proverbs"),
    (21, "전도서", "Ecclesiastes"),
    (22, "아가", "Song of Solomon"),
    (23, "이사야", "Isaiah"),
    (24, "예레미야", "Jeremiah"),
    (25, "예레미야애가", "Lamentations"),
    (26, "에스겔", "Ezekiel"),
    (27, "다니엘", "Daniel"),
    (28, "호세아", "Hosea"),
    (29, "요엘", "Joel"),
    (30, "아모스", "Amos"),
    (31, "오바댜", "Obadiah"),
    (32, "요나", "Jonah"),
    (33, "미가", "Micah"),
    (34, "나훔", "Nahum"),
    (35, "하박국", "Habakkuk"),
    (36, "스바냐", "Zephaniah"),
    (37, "학개", "Haggai"),
    (38, "스가랴", "Zechariah"),
    (39, "말라기", "Malachi"),
    (40, "마태복음", "Matthew"),
    (41, "마가복음", "Mark"),
    (42, "누가복음", "Luke"),
    (43, "요한복음", "John"),
    (44, "사도행전", "Acts"),
    (45, "로마서", "Romans"),
    (46, "고린도전서", "1 Corinthians"),
    (47, "고린도후서", "2 Corinthians"),
    (48, "갈라디아서", "Galatians"),
    (49, "에베소서", "Ephesians"),
    (50, "빌립보서", "Philippians"),
    (51, "골로새서", "Colossians"),
    (52, "데살로니가전서", "1 Thessalonians"),
    (53, "데살로니가후서", "2 Thessalonians"),
    (54, "디모데전서", "1 Timothy"),
    (55, "디모데후서", "2 Timothy"),
    (56, "디도서", "Titus"),
    (57, "빌레몬서", "Philemon"),
    (58, "히브리서", "Hebrews"),
    (59, "야고보서", "James"),
    (60, "베드로전서", "1 Peter"),
    (61, "베드로후서", "2 Peter"),
    (62, "요한일서", "1 John"),
    (63, "요한이서", "2 John"),
    (64, "요한삼서", "3 John"),
    (65, "유다서", "Jude"),
    (66, "요한계시록", "Revelation"),
]

SINGLE_CHAPTER_BOOKS = {31, 57, 63, 64, 65}

BOOK_BY_ORDER = {order: (order, ko, en) for order, ko, en in BIBLE_BOOKS}
ALIAS_TO_ORDER = {ko: order for order, ko, _ in BIBLE_BOOKS}
ALIAS_TO_ORDER.update(
    {
        "예레미야 애가": 25,
        "애가": 25,
        "아가서": 22,
        "요한1서": 62,
        "요한2서": 63,
        "요한3서": 64,
        "계시록": 66,
    }
)

# Match longest Korean book names first so 예레미야애가 beats 예레미야
BOOK_PATTERN = "|".join(re.escape(name) for name in sorted(ALIAS_TO_ORDER.keys(), key=len, reverse=True))

# Matches e.g.:
#   고린도후서 11 : 1~10
#   고린도후서 11:30~12:10
#   유다서 1:1-10 or 유다서 1~10
REF_RE = re.compile(
    rf"(?P<book>{BOOK_PATTERN})\s*"
    r"(?P<c1>\d+)"
    r"(?:\s*[:장]\s*(?P<v1>\d+))?"
    r"(?:\s*[~\-–—]\s*(?:(?P<c2>\d+)\s*[:장]\s*)?(?P<v2>\d+))?"
    r"(?:\s*절)?"
)

SITE_NOISE_RE = re.compile(
    r"(?:\s*[-|·]\s*(?:두란노|생명의\s*삶|오늘의\s*QT|예수님이\s*좋아요|큐티하면\s*행복해집니다).*$)",
    re.IGNORECASE,
)


def decode_html(raw: bytes, header_encoding: str | None) -> str:
    # Check HTML meta charset first, then try UTF-8 and CP949/EUC-KR
    head = raw[:4096].decode("ascii", errors="ignore").lower()
    candidates = []
    if "euc-kr" in head or "ks_c_5601" in head or "cp949" in head:
        candidates.extend(["cp949", "euc-kr", "utf-8"])
    elif "utf-8" in head:
        candidates.extend(["utf-8", "cp949"])
    else:
        if header_encoding:
            candidates.append(header_encoding)
        candidates.extend(["utf-8", "cp949", "euc-kr"])

    for enc in candidates:
        try:
            text = raw.decode(enc)
            if any(k in text for k in ("생명", "두란노", "QT", "장", ":")):
                return text
        except Exception:
            continue
    return raw.decode("utf-8", errors="replace")


def fetch_page(url: str, retries: int = 3) -> str:
    headers = {
        "User-Agent": (
            "Mozilla/5.0 (compatible; BibleStudyForAllBot/8.0; "
            "+https://westhamva.github.io/Bible_Study_For_All/)"
        ),
        "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.5",
    }
    for attempt in range(1, retries + 1):
        try:
            resp = requests.get(url, headers=headers, timeout=25)
            if resp.status_code == 200 and resp.content:
                return decode_html(resp.content, resp.encoding)
            print(f"  [retry {attempt}/{retries}] HTTP {resp.status_code} for {url}", flush=True)
        except Exception as exc:
            print(f"  [retry {attempt}/{retries}] Request error for {url}: {exc}", flush=True)
        time.sleep(2 ** attempt)
    raise RuntimeError(f"Failed to fetch {url} after {retries} attempts")


def clean_title(text: str) -> str:
    text = re.sub(r"\s+", " ", text or "").strip()
    text = SITE_NOISE_RE.sub("", text).strip()
    text = text.strip(" -|·:()[]\"'‘’“”")
    # Guard against accidentally capturing verse text or hymn sections
    if not text or len(text) > 120:
        return ""
    if any(bad in text for bad in ("오늘의 찬송", "큐티하면 행복해집니다", "생명의삶 : 오늘의 QT")):
        return ""
    return text


def build_ranges_and_refs(book_order: int, book_ko: str, book_en: str, match: re.Match):
    c1 = int(match.group("c1"))
    v1_raw = match.group("v1")
    c2_raw = match.group("c2")
    v2_raw = match.group("v2")

    if v1_raw is None:
        if book_order in SINGLE_CHAPTER_BOOKS:
            # e.g., 유다서 1~10 -> chapter 1, vv. 1-10
            start_ch, start_v = 1, c1
            end_ch = 1
            end_v = int(v2_raw) if v2_raw else start_v
        else:
            # Whole chapter reference, e.g., 시편 23
            start_ch, start_v = c1, 1
            end_ch = int(v2_raw) if v2_raw else c1
            end_v = 999
    else:
        start_ch = c1
        start_v = int(v1_raw)
        if c2_raw is not None:
            end_ch = int(c2_raw)
            end_v = int(v2_raw) if v2_raw else 999
        elif v2_raw is not None:
            end_ch = start_ch
            end_v = int(v2_raw)
        else:
            end_ch = start_ch
            end_v = start_v

    ranges = []
    if end_ch <= start_ch:
        ranges.append({"chapter": start_ch, "start": start_v, "end": max(start_v, end_v)})
        if start_v == end_v:
            ref_ko = f"{book_ko} {start_ch}:{start_v}"
            ref_en = f"{book_en} {start_ch}:{start_v}"
        else:
            ref_ko = f"{book_ko} {start_ch}:{start_v}~{end_v}"
            ref_en = f"{book_en} {start_ch}:{start_v}-{end_v}"
    else:
        ranges.append({"chapter": start_ch, "start": start_v, "end": 999})
        for mid_ch in range(start_ch + 1, end_ch):
            ranges.append({"chapter": mid_ch, "start": 1, "end": 999})
        ranges.append({"chapter": end_ch, "start": 1, "end": end_v})
        ref_ko = f"{book_ko} {start_ch}:{start_v}~{end_ch}:{end_v}"
        ref_en = f"{book_en} {start_ch}:{start_v}-{end_ch}:{end_v}"

    return ranges, ref_ko, ref_en


def parse_passage_metadata(html: str, date_str: str, source_url: str) -> dict:
    soup = BeautifulSoup(html, "html.parser")

    # Gather candidate metadata strings in priority order (never scrape verse body)
    candidates: list[tuple[str, str]] = []

    og_title = soup.find("meta", attrs={"property": "og:title"})
    if og_title and og_title.get("content"):
        candidates.append((og_title["content"], ""))

    if soup.title and soup.title.string:
        candidates.append((soup.title.string, ""))

    for tag in soup.find_all(["h1", "h2", "h3", "h4", "strong", "span", "p", "div", "em"]):
        txt = re.sub(r"\s+", " ", tag.get_text(" ", strip=True))
        if not txt or len(txt) > 160:
            continue
        if REF_RE.search(txt):
            sibling_txt = ""
            nxt = tag.find_next_sibling()
            if nxt:
                sibling_txt = re.sub(r"\s+", " ", nxt.get_text(" ", strip=True))
            candidates.append((txt, sibling_txt))

    for text, sibling_txt in candidates:
        m = REF_RE.search(text)
        if not m:
            continue
        book_order = ALIAS_TO_ORDER[m.group("book")]
        _, book_ko, book_en = BOOK_BY_ORDER[book_order]
        ranges, ref_ko, ref_en = build_ranges_and_refs(book_order, book_ko, book_en, m)

        # Title may immediately follow the reference in the same node or live in the next sibling
        trailing = clean_title(text[m.end():])
        leading = clean_title(text[:m.start()])
        title_ko = trailing or clean_title(sibling_txt) or leading

        return {
            "date": date_str,
            "bookOrder": book_order,
            "bookKo": book_ko,
            "bookEn": book_en,
            "refKo": ref_ko,
            "refEn": ref_en,
            "titleKo": title_ko,
            "ranges": ranges,
            "sourceUrl": source_url,
        }

    raise ValueError(f"Could not locate Bible passage metadata on {source_url}")


def load_existing_entries() -> dict:
    if not OUT_PATH.is_file():
        return {}
    try:
        data = json.loads(OUT_PATH.read_text(encoding="utf-8"))
        entries = data.get("entries", {})
        return entries if isinstance(entries, dict) else {}
    except Exception:
        return {}


def main():
    today_est = datetime.datetime.now(EST_TZ).date()
    target_dates = [
        (today_est + datetime.timedelta(days=offset)).isoformat()
        for offset in (-1, 0, 1)
    ]

    existing = load_existing_entries()
    entries = {}

    # Preserve recent entries within a 7-day rolling window in case of transient fetch error
    cutoff = (today_est - datetime.timedelta(days=7)).isoformat()
    for k, v in existing.items():
        if isinstance(k, str) and k >= cutoff and isinstance(v, dict):
            entries[k] = v

    fetched_count = 0
    for date_str in target_dates:
        url = f"{BASE_URL}?qtDate={date_str}"
        try:
            print(f"[LivingLife] Fetching metadata for {date_str} ({url})...", flush=True)
            html = fetch_page(url)
            entry = parse_passage_metadata(html, date_str, url)
            entries[date_str] = entry
            fetched_count += 1
            print(
                f"  -> {entry['refKo']} ({entry['refEn']}) | {entry['titleKo'] or '(no title)'} | ranges={entry['ranges']}",
                flush=True,
            )
        except Exception as exc:
            print(f"  [WARN] Failed to parse {date_str}: {exc}", flush=True)

    if fetched_count == 0 and not any(d in entries for d in target_dates):
        print("[ERROR] Failed to fetch any Living Life passage metadata.", file=sys.stderr)
        sys.exit(1)

    ordered_entries = {k: entries[k] for k in sorted(entries.keys())}
    payload = {
        "source": "duranno_living_life",
        "sourceUrl": BASE_URL,
        "updatedAt": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "entries": ordered_entries,
    }

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"[LivingLife] Wrote {OUT_PATH} ({len(ordered_entries)} entries)", flush=True)


if __name__ == "__main__":
    main()
