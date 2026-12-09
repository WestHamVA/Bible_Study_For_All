import json
import os
import re
import subprocess
from datetime import datetime, timezone

RELEASE_PATH = os.environ.get(
    "RELEASE_PATH",
    os.path.join("bible_study_for_all_git_starter", "data", "release.json"),
)


def run_git(args):
    try:
        return subprocess.check_output(["git"] + args, text=True, stderr=subprocess.DEVNULL).strip()
    except Exception:
        return ""


def parse_user_notes(commit_body):
    notes_ko = []
    notes_en = []
    for line in (commit_body or "").splitlines():
        m_ko = re.match(r"^\s*(?:[-*]\s*)?User Note\s*\(KO\)\s*:\s*(.+)$", line, re.IGNORECASE)
        if m_ko:
            notes_ko.append(m_ko.group(1).strip())
            continue
        m_en = re.match(r"^\s*(?:[-*]\s*)?User Note\s*\(EN\)\s*:\s*(.+)$", line, re.IGNORECASE)
        if m_en:
            notes_en.append(m_en.group(1).strip())
    return notes_ko, notes_en


def describe_changed_files(files):
    ko, en = [], []
    if any(f.endswith("index.html") or f.endswith("sw.js") for f in files):
        ko.append("앱 화면(UI) 및 읽기 기능 개선 사항 반영")
        en.append("App interface and reading experience improvements")
    if any("/data/bible/" in f for f in files):
        ko.append("개역한글 / KJV 성경 본문 데이터 업데이트")
        en.append("Updated Korean (KRV) and English (KJV) Bible text data")
    if any("/data/studies/" in f or f.endswith("manifest.json") for f in files):
        ko.append("새로운 성경공부 자료 및 본문 동기화 반영")
        en.append("Synced latest Bible study guides and catalog")
    return ko, en


def main():
    existing = {}
    if os.path.exists(RELEASE_PATH):
        try:
            with open(RELEASE_PATH, "r", encoding="utf-8") as f:
                existing = json.load(f)
        except Exception:
            existing = {}

    sha = run_git(["rev-parse", "--short", "HEAD"]) or datetime.now(timezone.utc).strftime("%Y%m%d%H%M")
    commit_msg = run_git(["log", "-1", "--pretty=format:%B"])
    changed_raw = run_git(["diff-tree", "--no-commit-id", "--name-only", "-r", "-m", "--first-parent", "HEAD"])
    changed_files = [c.strip() for c in changed_raw.splitlines() if c.strip()]

    recent_subjects_raw = run_git(["log", "-n5", "--pretty=format:%s"])
    recent_commits = [
        l.strip() for l in recent_subjects_raw.splitlines()
        if l.strip() and not l.strip().lower().startswith(("merge pull request", "merge branch", "chore: sync"))
    ][:4]

    # Priority 1: Explicit User Note (KO/EN): lines in PR / merge commit body
    user_ko, user_en = parse_user_notes(commit_msg)

    # Priority 2: Curated changes in existing release.json if release.json itself changed in this commit
    release_edited = any(f.endswith("data/release.json") for f in changed_files)
    file_ko, file_en = describe_changed_files(changed_files)

    if user_ko or user_en:
        changes_ko = user_ko or user_en
        changes_en = user_en or user_ko
        msg_ko = changes_ko[0]
        msg_en = changes_en[0]
    elif release_edited and (existing.get("changesKo") or existing.get("changesEn")):
        changes_ko = existing.get("changesKo") or existing.get("changesEn")
        changes_en = existing.get("changesEn") or existing.get("changesKo")
        msg_ko = existing.get("messageKo") or changes_ko[0]
        msg_en = existing.get("messageEn") or changes_en[0]
    else:
        changes_ko = file_ko or recent_commits or ["새로운 성경공부 및 앱 업데이트가 반영되었습니다."]
        changes_en = file_en or recent_commits or ["New Bible study guides and app improvements are live."]
        msg_ko = changes_ko[0]
        msg_en = changes_en[0]

    base_ver = str(existing.get("version") or "7.2.0").split("+")[0]
    payload = {
        "version": f"{base_ver}+{sha}",
        "releasedAt": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        "messageKo": msg_ko,
        "messageEn": msg_en,
        "changesKo": changes_ko,
        "changesEn": changes_en,
    }

    os.makedirs(os.path.dirname(RELEASE_PATH), exist_ok=True)
    with open(RELEASE_PATH, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
    print(f"Wrote {RELEASE_PATH} ({payload['version']}): {len(changes_en)} item(s)")


if __name__ == "__main__":
    main()
