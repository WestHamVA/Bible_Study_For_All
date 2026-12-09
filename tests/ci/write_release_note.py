import datetime
import json
import os
import pathlib
import re
import subprocess

OUT_PATH = pathlib.Path("bible_study_for_all_git_starter/data/release.json")

DEFAULT_KO = "새로운 성경공부 업데이트와 앱 개선 사항이 반영되었습니다."
DEFAULT_EN = "New Bible study updates and app improvements are now available."


def run_git(args):
    return subprocess.check_output(["git", *args], text=True).strip()


def get_commit_info():
    sha = os.getenv("GITHUB_SHA", "")[:7] or run_git(["rev-parse", "--short=7", "HEAD"])
    body = run_git(["log", "-1", "--pretty=%B"])
    changed = run_git(["diff-tree", "--no-commit-id", "--name-only", "-r", "-m", "--first-parent", "HEAD"])
    files = [line.strip().lower() for line in changed.splitlines() if line.strip()]
    return sha, body, files


def extract_note(body: str, label: str):
    match = re.search(rf"(?im)^{re.escape(label)}\s*:\s*(.+)$", body)
    return match.group(1).strip() if match else None


def build_auto_messages(files):
    ko_parts, en_parts = [], []

    if any("index.html" in f or ".css" in f for f in files):
        ko_parts.append("화면 디자인과 읽기 편의 기능")
        en_parts.append("reading layout and screen controls")
    if any("sw.js" in f or "manifest.webmanifest" in f for f in files):
        ko_parts.append("앱 속도 및 오프라인 업데이트 기능")
        en_parts.append("app loading speed and offline refresh")
    if any("sync_drive.py" in f or "/data/" in f for f in files):
        ko_parts.append("성경공부 가이드 목록 및 장·절 분류")
        en_parts.append("study guide library and chapter sorting")

    if not ko_parts:
        return DEFAULT_KO, DEFAULT_EN

    msg_ko = f"{', '.join(ko_parts)}이(가) 업데이트되었습니다."
    msg_en = f"Updated {', '.join(en_parts)}."
    return msg_ko, msg_en


def main():
    sha, body, files = get_commit_info()
    auto_ko, auto_en = build_auto_messages(files)

    msg_ko = extract_note(body, "User Note (KO)") or auto_ko
    msg_en = extract_note(body, "User Note (EN)") or auto_en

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
    print(f"Wrote {OUT_PATH}: version={sha} | ko={msg_ko} | en={msg_en}")


if __name__ == "__main__":
    main()
