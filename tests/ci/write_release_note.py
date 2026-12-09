import json
import os
import subprocess
from datetime import datetime, timezone

RELEASE_PATH = os.path.join("bible_study_for_all_git_starter", "data", "release.json")


def get_recent_commits(limit=5):
    try:
        out = subprocess.check_output(
            ["git", "log", f"-n{limit}", "--pretty=format:%s"],
            text=True,
        ).strip()
        lines = [line.strip() for line in out.splitlines() if line.strip()]
        # Skip noisy automated merge/sync commit lines
        cleaned = [
            l for l in lines
            if not l.lower().startswith(("merge pull request", "merge branch", "chore: sync"))
        ]
        return cleaned[:4] or lines[:3]
    except Exception:
        return []


def get_short_sha():
    try:
        return subprocess.check_output(["git", "rev-parse", "--short", "HEAD"], text=True).strip()
    except Exception:
        return datetime.now(timezone.utc).strftime("%Y%m%d%H%M")


def main():
    existing = {}
    if os.path.exists(RELEASE_PATH):
        try:
            with open(RELEASE_PATH, "r", encoding="utf-8") as f:
                existing = json.load(f)
        except Exception:
            existing = {}

    sha = get_short_sha()
    base_ver = str(existing.get("version") or "7.1.0").split("+")[0]
    commits = get_recent_commits()

    # Keep curated release notes if already present in data/release.json; otherwise use git commits
    changes_en = existing.get("changesEn") or commits
    changes_ko = existing.get("changesKo") or commits

    payload = {
        "version": f"{base_ver}+{sha}",
        "releasedAt": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        "messageKo": existing.get("messageKo") or (commits[0] if commits else "새로운 업데이트가 반영되었습니다."),
        "messageEn": existing.get("messageEn") or (commits[0] if commits else "New updates are now live."),
        "changesKo": changes_ko,
        "changesEn": changes_en,
    }

    os.makedirs(os.path.dirname(RELEASE_PATH), exist_ok=True)
    with open(RELEASE_PATH, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
    print(f"Wrote {RELEASE_PATH} ({payload['version']}) with {len(changes_en)} change(s).")


if __name__ == "__main__":
    main()
