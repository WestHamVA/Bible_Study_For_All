#!/usr/bin/env python3
"""
Generate bible_study_for_all_git_starter/data/release.json on main deploys.

Separates User-Facing deploys (bumps version, sets userFacing=true, writes clean KO/EN notes)
from Internal-Facing deploys (preserves previous version & notes, sets userFacing=false).
Never falls back to raw Git commit subjects.
"""
import datetime
import hashlib
import json
import os
import pathlib
import re
import subprocess
import urllib.request

APP_DIR = pathlib.Path("bible_study_for_all_git_starter")
OUT_PATH = APP_DIR / "data" / "release.json"
MANIFEST_PATH = APP_DIR / "data" / "manifest.json"
STATE_PATH = APP_DIR / "data" / ".release_state.json"
LIVE_RELEASE_URL = "https://westhamva.github.io/Bible_Study_For_All/data/release.json"

DEFAULT_KO = "새로운 성경공부 업데이트와 앱 개선 사항이 반영되었습니다."
DEFAULT_EN = "New Bible study updates and app improvements are now available."

USER_EXACT_PATHS = {
    "index.html",
    "sw.js",
    "manifest.webmanifest",
    "data/release.json",
    "data/manifest.json",
}
USER_PREFIXES = (
    "icons/",
    "data/bible/",
    "data/studies/",
)
VOLATILE_MANIFEST_KEYS = {"generatedAt", "updatedAt", "syncedAt", "timestamp", "buildTime"}


def run_git(args):
    return subprocess.check_output(["git", *args], text=True).strip()


def get_commit_info():
    sha = os.getenv("GITHUB_SHA", "")[:7] or run_git(["rev-parse", "--short=7", "HEAD"])
    body = run_git(["log", "-1", "--pretty=%B"])
    changed = run_git(
        ["diff-tree", "--no-commit-id", "--name-only", "-r", "-m", "--first-parent", "HEAD"]
    )
    files = [line.strip().replace("\\", "/") for line in changed.splitlines() if line.strip()]
    return sha, body, files


def normalize_app_path(path: str) -> str:
    low = path.strip().replace("\\", "/").lower()
    prefix = "bible_study_for_all_git_starter/"
    return low[len(prefix):] if low.startswith(prefix) else low


def is_user_facing_path(path: str) -> bool:
    rel = normalize_app_path(path)
    if rel in USER_EXACT_PATHS:
        return True
    return any(rel.startswith(p) for p in USER_PREFIXES)


def extract_note(body: str, label: str):
    match = re.search(rf"(?im)^{re.escape(label)}\s*:\s*(.+)$", body)
    return match.group(1).strip() if match else None


def extract_base_version(prev_version: str) -> str:
    if not prev_version or prev_version == "starter":
        return ""
    return prev_version.split("+", 1)[0].strip()


def load_previous_release() -> dict:
    local_data = {}
    if OUT_PATH.is_file():
        try:
            local_data = json.loads(OUT_PATH.read_text(encoding="utf-8"))
        except Exception:
            local_data = {}

    if local_data.get("version") and local_data.get("version") != "starter":
        return local_data

    # Fallback to live production release.json if cache missed and only starter exists locally
    try:
        req = urllib.request.Request(
            LIVE_RELEASE_URL, headers={"User-Agent": "bsfa-release-note-bot"}
        )
        with urllib.request.urlopen(req, timeout=5) as resp:
            if resp.status == 200:
                live_data = json.loads(resp.read().decode("utf-8"))
                if live_data.get("version"):
                    return live_data
    except Exception:
        pass

    return local_data


def detect_drive_content_change() -> bool:
    if not MANIFEST_PATH.is_file():
        return False

    try:
        raw = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
        if isinstance(raw, dict):
            cleaned = {k: v for k, v in raw.items() if k not in VOLATILE_MANIFEST_KEYS}
        else:
            cleaned = raw
        canonical = json.dumps(cleaned, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
        current_hash = hashlib.sha256(canonical.encode("utf-8")).hexdigest()
    except Exception:
        return False

    prev_hash = None
    if STATE_PATH.is_file():
        try:
            prev_hash = json.loads(STATE_PATH.read_text(encoding="utf-8")).get("manifestHash")
        except Exception:
            prev_hash = None

    STATE_PATH.parent.mkdir(parents=True, exist_ok=True)
    STATE_PATH.write_text(
        json.dumps({"manifestHash": current_hash}, indent=2) + "\n",
        encoding="utf-8",
    )

    # Only flag a Drive change when we have a prior baseline hash to compare against
    return bool(prev_hash and prev_hash != current_hash)


def build_user_facing_notes(user_files, drive_changed: bool, note_ko, note_en):
    rels = [normalize_app_path(f) for f in user_files]
    changes_ko, changes_en = [], []

    if any(r == "index.html" or r.startswith("icons/") for r in rels):
        changes_ko.append("화면 디자인과 성경공부 읽기 편의 기능을 개선했습니다.")
        changes_en.append("Improved reading layout and study screen controls.")
    if any(r in {"sw.js", "manifest.webmanifest"} for r in rels):
        changes_ko.append("앱 로딩 속도와 오프라인 새로고침 안정성을 개선했습니다.")
        changes_en.append("Improved app loading speed and offline refresh reliability.")
    if any(r.startswith("data/bible/") for r in rels):
        changes_ko.append("성경 본문 데이터(개역한글 / KJV)를 업데이트했습니다.")
        changes_en.append("Updated offline Bible text (KRV / KJV).")
    if drive_changed or any(r == "data/manifest.json" or r.startswith("data/studies/") for r in rels):
        changes_ko.append("새로운 성경공부 가이드 및 장·절 구성을 반영했습니다.")
        changes_en.append("Added or updated Bible study guides and chapter organization.")

    if note_ko:
        changes_ko.insert(0, note_ko)
    if note_en:
        changes_en.insert(0, note_en)

    msg_ko = note_ko or (changes_ko[0] if len(changes_ko) == 1 else DEFAULT_KO)
    msg_en = note_en or (changes_en[0] if len(changes_en) == 1 else DEFAULT_EN)

    if not changes_ko:
        changes_ko = [msg_ko]
    if not changes_en:
        changes_en = [msg_en]

    return msg_ko, msg_en, changes_ko, changes_en


def main():
    sha, body, files = get_commit_info()
    prev = load_previous_release()

    note_ko = extract_note(body, "User Note (KO)")
    note_en = extract_note(body, "User Note (EN)")
    user_files = [f for f in files if is_user_facing_path(f)]
    drive_changed = detect_drive_content_change()

    is_user_facing = bool(note_ko or note_en or user_files or drive_changed)
    now_utc = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    if not is_user_facing:
        prev_version = prev.get("version") or sha
        payload = {
            "version": prev_version,
            "userFacing": False,
            "messageKo": prev.get("messageKo") or DEFAULT_KO,
            "messageEn": prev.get("messageEn") or DEFAULT_EN,
            "changesKo": prev.get("changesKo") or [prev.get("messageKo") or DEFAULT_KO],
            "changesEn": prev.get("changesEn") or [prev.get("messageEn") or DEFAULT_EN],
            "updatedAt": prev.get("updatedAt") or now_utc,
        }
        status_label = f"INTERNAL (preserved version={prev_version})"
    else:
        base_ver = extract_base_version(prev.get("version", ""))
        new_version = f"{base_ver}+{sha}" if base_ver else sha
        msg_ko, msg_en, changes_ko, changes_en = build_user_facing_notes(
            user_files, drive_changed, note_ko, note_en
        )
        payload = {
            "version": new_version,
            "userFacing": True,
            "messageKo": msg_ko,
            "messageEn": msg_en,
            "changesKo": changes_ko,
            "changesEn": changes_en,
            "updatedAt": now_utc,
        }
        status_label = f"USER-FACING (bumped version={new_version})"

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"Wrote {OUT_PATH}: {status_label}")


if __name__ == "__main__":
    main()
