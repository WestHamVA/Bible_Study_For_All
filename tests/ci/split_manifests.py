import json
import os
import sys
from pathlib import Path

DATA_DIR = Path(os.environ.get("DATA_DIR", "bible_study_for_all_git_starter/data"))
MANIFEST_PATH = DATA_DIR / "manifest.json"


def main():
    if not MANIFEST_PATH.exists():
        print(f"ERROR: {MANIFEST_PATH} not found.")
        sys.exit(1)

    raw = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    if isinstance(raw, list):
        studies = raw
        meta = {}
    elif isinstance(raw, dict):
        studies = raw.get("studies") or raw.get("items") or []
        meta = {k: v for k, v in raw.items() if k not in ("studies", "items")}
    else:
        print("ERROR: Unexpected manifest.json format.")
        sys.exit(1)

    for lang in ("km", "em"):
        subset = [s for s in studies if str(s.get("lang") or "").lower() == lang]
        payload = {**meta, "studies": subset}
        out_path = DATA_DIR / f"manifest_{lang}.json"
        out_path.write_text(
            json.dumps(payload, ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8",
        )
        kb = out_path.stat().st_size / 1024
        print(f"Wrote {out_path} ({len(subset)} studies, {kb:.1f} KB)")

    full_kb = MANIFEST_PATH.stat().st_size / 1024
    print(f"Source {MANIFEST_PATH}: {len(studies)} studies, {full_kb:.1f} KB")


if __name__ == "__main__":
    main()
