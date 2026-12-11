import argparse
import json
import os
import re
import sys
from collections import defaultdict

DATA_DIR = os.environ.get("DATA_DIR", os.path.join("bible_study_for_all_git_starter", "data"))
MANIFEST_PATH = os.environ.get("MANIFEST_PATH", os.path.join(DATA_DIR, "manifest.json"))
STRICT_DISECT_CHAPTER = os.environ.get("STRICT_DISECT_CHAPTER", "false").lower() == "true"
STRICT_QT_GATE = os.environ.get("STRICT_QT_GATE", "false").lower() == "true"

EXPECTED_BUCKETS = [
    ("km", "full"),
    ("km", "chapter"),
    ("km", "disect"),
    ("em", "chapter"),
    ("em", "disect"),
]

QT_FEEDS = [
    ("living_life.json", "duranno_living_life"),
    ("maeil_bible.json", "su_maeil_bible"),
]
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def append_summary(markdown_text):
    step_summary = os.environ.get("GITHUB_STEP_SUMMARY")
    if step_summary:
        with open(step_summary, "a", encoding="utf-8") as f:
            f.write("\n" + markdown_text)


def load_studies(path):
    with open(path, "r", encoding="utf-8") as f:
        raw = json.load(f)
    if isinstance(raw, list):
        return raw
    if isinstance(raw, dict):
        return raw.get("studies") or raw.get("items") or []
    return []


def check_manifest():
    if not os.path.exists(MANIFEST_PATH):
        print(f"ERROR: Manifest not found at {MANIFEST_PATH}")
        return False

    studies = load_studies(MANIFEST_PATH)
    buckets = defaultdict(list)
    for s in studies:
        lang = str(s.get("lang") or "").lower()
        mode = str(s.get("mode") or "").lower()
        buckets[(lang, mode)].append(s)

    failures = []
    summary_rows = [
        "### Post-Sync Manifest Gate Summary",
        "",
        "| Bucket | Studies | Unique Books | Missing Book # | Status |",
        "| :--- | ---: | :---: | :--- | :---: |",
    ]

    for lang, mode in EXPECTED_BUCKETS:
        items = buckets.get((lang, mode), [])
        unique_books = {
            int(s["bookOrder"])
            for s in items
            if s.get("bookOrder") is not None and 1 <= int(s["bookOrder"]) <= 66
        }
        missing = sorted(set(range(1, 67)) - unique_books)
        label = f"{lang.upper()}/{mode}"

        if len(unique_books) != 66:
            failures.append(
                f"{label}: expected 66 unique books, found {len(unique_books)} (missing: {missing})"
            )
            status = "FAIL"
        else:
            status = "PASS"

        if STRICT_DISECT_CHAPTER and mode == "disect":
            bad_ch = [s.get("id") for s in items if not s.get("chapter")]
            if bad_ch:
                failures.append(
                    f"{label}: {len(bad_ch)} disect entries missing chapter (sample: {bad_ch[:5]})"
                )
                status = "FAIL"

        missing_str = ", ".join(str(m) for m in missing[:10]) + ("..." if len(missing) > 10 else "")
        summary_rows.append(
            f"| `{label}` | {len(items)} | **{len(unique_books)}/66** | {missing_str or 'None'} | {status} |"
        )

    summary_md = "\n".join(summary_rows) + "\n"
    print(summary_md)
    append_summary(summary_md)

    if failures:
        print("MANIFEST GATE FAILED:")
        for err in failures:
            print(" -", err)
        return False

    print("MANIFEST GATE PASSED: All 5 active buckets have 66/66 unique books.")
    return True


def validate_qt_file(file_path, expected_source):
    errors = []
    if not os.path.exists(file_path):
        return 0, [f"File not found: {file_path}"]
    try:
        with open(file_path, "r", encoding="utf-8") as f:
            data = json.load(f)
    except Exception as exc:
        return 0, [f"Invalid JSON: {exc}"]

    if not isinstance(data, dict):
        return 0, ["Root payload must be a JSON object"]
    if data.get("source") != expected_source:
        errors.append(f"source={data.get('source')!r} (expected {expected_source!r})")
    for req_field in ("sourceUrl", "updatedAt"):
        if not isinstance(data.get(req_field), str) or not data.get(req_field).strip():
            errors.append(f"Missing or invalid {req_field}")

    entries = data.get("entries")
    if not isinstance(entries, dict) or not entries:
        errors.append("entries must be a non-empty object")
        return 0, errors

    for date_key, entry in entries.items():
        if not DATE_RE.match(str(date_key)):
            errors.append(f"Invalid date key: {date_key!r}")
            continue
        if not isinstance(entry, dict):
            errors.append(f"{date_key}: entry is not an object")
            continue
        book_order = entry.get("bookOrder")
        if not isinstance(book_order, int) or not (1 <= book_order <= 66):
            errors.append(f"{date_key}: invalid bookOrder={book_order!r}")
        for field in ("bookKo", "bookEn", "refKo", "refEn"):
            if not isinstance(entry.get(field), str) or not entry.get(field).strip():
                errors.append(f"{date_key}: missing {field}")
        ranges = entry.get("ranges")
        if not isinstance(ranges, list) or not ranges:
            errors.append(f"{date_key}: ranges must be a non-empty list")
        else:
            for r in ranges:
                ch, st, en = r.get("chapter"), r.get("start"), r.get("end")
                if not (isinstance(ch, int) and ch >= 1 and isinstance(st, int) and st >= 1 and isinstance(en, int) and en >= st):
                    errors.append(f"{date_key}: invalid range {r!r}")

    return len(entries), errors


def check_qt_feeds():
    failures = []
    rows = [
        "### Daily QT Feed Schema Gate",
        "",
        "| Feed | Entries | Status | Notes |",
        "| :--- | ---: | :---: | :--- |",
    ]
    for filename, expected_source in QT_FEEDS:
        path = os.path.join(DATA_DIR, filename)
        count, errs = validate_qt_file(path, expected_source)
        if errs:
            failures.extend(f"{filename}: {e}" for e in errs)
            rows.append(f"| `{filename}` | {count} | FAIL | {errs[0]} |")
        else:
            rows.append(f"| `{filename}` | {count} | PASS | Valid schema |")

    summary_md = "\n".join(rows) + "\n"
    print(summary_md)
    append_summary(summary_md)

    if failures:
        level = "::error::" if STRICT_QT_GATE else "::warning::"
        for err in failures:
            print(f"{level}QT schema check: {err}")
        return not STRICT_QT_GATE

    print("QT SCHEMA GATE PASSED: living_life.json & maeil_bible.json are valid.")
    return True


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--qt-only", action="store_true", help="Validate only living_life.json and maeil_bible.json")
    parser.add_argument("--include-qt", action="store_true", help="Validate both manifest.json and QT feeds")
    args = parser.parse_args()

    ok = True
    if args.qt_only:
        ok = check_qt_feeds()
    else:
        ok = check_manifest()
        if ok and args.include_qt:
            ok = check_qt_feeds()

    if not ok:
        sys.exit(1)


if __name__ == "__main__":
    main()
