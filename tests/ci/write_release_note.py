import datetime
import json
import os
import pathlib
import re
import subprocess

OUT_PATH = pathlib.Path("bible_study_for_all_git_starter/data/release.json")

DEFAULT_KO = "새로운 성경공부 업데이트와 앱 개선 사항이 반영되었습니다."
DEFAULT_EN = "New Bible study updates and app improvements are now available."


def get_commit_info():
    sha = os.getenv("GITHUB_SHA", "")[:7]
    if not sha:
        sha = subprocess.check_output(
            ["git", "rev-parse", "--short=7", "HEAD"], text=True
        ).strip()
    body = subprocess.check_output(
        ["git", "log", "-1", "--pretty=%B"], text=True
    ).strip()
    return sha, body


def extract_note(body: str, label: str, fallback: str) -> str:
    match = re.search(rf"(?im)^{re.escape(label)}\s*:\s*(.+)$", body)
    if match:
        return match.group(1).strip()
    return fallback


def main():
    sha, body = get_commit_info()
    msg_ko = extract_note(body, "User Note (KO)", DEFAULT_KO)
    msg_en = extract_note(body, "User Note (EN)", DEFAULT_EN)

    payload = {
        "version": sha,
        "messageKo": msg_ko,
        "messageEn": msg_en,
        "updatedAt": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    }

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"Wrote {OUT_PATH}: version={sha}")


if __name__ == "__main__":
    main()
