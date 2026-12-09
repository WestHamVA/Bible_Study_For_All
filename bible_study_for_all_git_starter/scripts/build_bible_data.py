#!/usr/bin/env python3
"""
Build static 66-book Bible JSON files for offline Bible Study For All v5 drawer:
  - data/bible/km/{1..66}.json  (Korean 개역한글 / KRV 1961, Public Domain)
  - data/bible/em/{1..66}.json  (English KJV 1769, Public Domain)
"""
import json
import pathlib
import sys
import time
import requests

OUT_BASE = pathlib.Path(__file__).resolve().parent.parent / "data" / "bible"

SOURCES = {
    "km": "https://raw.githubusercontent.com/thiagobodruk/bible/master/json/ko_krv.json",
    "em": "https://raw.githubusercontent.com/thiagobodruk/bible/master/json/en_kjv.json",
}


def is_complete(lang_dir: pathlib.Path) -> bool:
    return all((lang_dir / f"{i}.json").is_file() for i in range(1, 67))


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
            "chapters": chapters_out,
        }
        (lang_dir / f"{book_order}.json").write_text(
            json.dumps(payload, ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8",
        )

    print(f"[{lang.upper()}] Built 66 books ({total_verses:,} verses) -> {lang_dir}", flush=True)


def main():
    force = "--force" in sys.argv
    for lang, url in SOURCES.items():
        build_lang(lang, url, force=force)


if __name__ == "__main__":
    main()
