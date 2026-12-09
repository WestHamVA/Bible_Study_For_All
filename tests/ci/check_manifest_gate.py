import json
import os
import sys
from collections import defaultdict

MANIFEST_PATH = os.environ.get(
    "MANIFEST_PATH",
    os.path.join("bible_study_for_all_git_starter", "data", "manifest.json"),
)
STRICT_DISECT_CHAPTER = os.environ.get("STRICT_DISECT_CHAPTER", "false").lower() == "true"
EXPECTED_BUCKETS = [
    ("km", "full"),
    ("km", "chapter"),
    ("km", "disect"),
    ("em", "chapter"),
    ("em", "disect"),
]


def load_studies(path):
    with open(path, "r", encoding="utf-8") as f:
        raw = json.load(f)
    if isinstance(raw, list):
        return raw
    if isinstance(raw, dict):
        return raw.get("studies") or raw.get("items") or []
    return []


def main():
    if not os.path.exists(MANIFEST_PATH):
        print(f"ERROR: Manifest not found at {MANIFEST_PATH}")
        sys.exit(1)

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

    step_summary = os.environ.get("GITHUB_STEP_SUMMARY")
    if step_summary:
        with open(step_summary, "a", encoding="utf-8") as f:
            f.write("\n" + summary_md)

    if failures:
        print("MANIFEST GATE FAILED:")
        for err in failures:
            print(" -", err)
        sys.exit(1)

    print("MANIFEST GATE PASSED: All 5 active buckets have 66/66 unique books.")


if __name__ == "__main__":
    main()
