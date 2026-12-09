import json
import os
import pathlib
import sys
from collections import Counter

MANIFEST_PATH = pathlib.Path("bible_study_for_all_git_starter/data/manifest.json")
MIN_TOTAL_GUIDES = 10000
STRICT_DISECT_CHAPTER = os.getenv("STRICT_DISECT_CHAPTER", "false").lower() == "true"


def load_entries(data):
    if isinstance(data, list):
        return data
    for key in ("studies", "guides", "items", "entries"):
        if isinstance(data.get(key), list):
            return data[key]
    return []


def main():
    if not MANIFEST_PATH.exists():
        print(f"GATE FAILED: {MANIFEST_PATH} not found.")
        sys.exit(1)

    raw = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    entries = load_entries(raw)
    total = len(entries)

    unmapped = [e for e in entries if e.get("bookOrder") == 999]
    disect_zero = [
        e for e in entries
        if str(e.get("mode", "")).lower() == "disect" and int(e.get("chapter", 0) or 0) == 0
    ]

    counts = Counter(
        (str(e.get("lang", "unknown")).upper(), str(e.get("mode", "unknown")))
        for e in entries
    )

    summary_lines = [
        "### Post-Sync Manifest Gate Summary",
        f"- **Total Synced Guides:** {total:,}",
        f"- **Unmapped Books (`bookOrder == 999`):** {len(unmapped)}",
        f"- **Disect `chapter == 0`:** {len(disect_zero)}",
        "",
        "| Language | Mode | Guide Count |",
        "|---|---|---|",
    ]
    for (lang, mode), count in sorted(counts.items()):
        summary_lines.append(f"| {lang} | {mode} | {count:,} |")

    summary_text = "\n".join(summary_lines) + "\n"
    print(summary_text)

    summary_file = os.getenv("GITHUB_STEP_SUMMARY")
    if summary_file:
        with open(summary_file, "a", encoding="utf-8") as fh:
            fh.write(summary_text)

    failures = []
    if total < MIN_TOTAL_GUIDES:
        failures.append(f"Total guides ({total}) dropped below minimum threshold ({MIN_TOTAL_GUIDES}).")
    if len(unmapped) > 0:
        failures.append(f"Found {len(unmapped)} unmapped book(s) with bookOrder == 999.")
    if len(disect_zero) > 0:
        msg = f"Found {len(disect_zero)} Disect guide(s) with chapter == 0."
        if STRICT_DISECT_CHAPTER:
            failures.append(msg)
        else:
            print(f"WARNING (non-blocking until 46-guide fix ships): {msg}")

    if failures:
        print("POST-SYNC MANIFEST GATE FAILED — Deployment aborted; live site preserved:")
        for err in failures:
            print(f"- {err}")
        sys.exit(1)

    print("PASS: Post-Sync Manifest Gate cleared. Safe to deploy.")


if __name__ == "__main__":
    main()
