#!/usr/bin/env python3
"""
Generate bible_study_for_all_git_starter/data/release.json on main deploys.

Chair Policy:
- Reads Git-committed data/release.json via `git show HEAD:...` so actions/cache@v4
  restoring bible_study_for_all_git_starter/data never clobbers curated release notes.
- Every PR merged to main is USER-FACING by default (userFacing: true).
- When data/release.json was edited in HEAD or carries a newer semver (e.g. 7.4.0),
  preserves its semver base (`7.4.0+{sha}`), messageKo/messageEn, and changesKo/changesEn.
- To ship a silent hotfix, post `user-facing:false` in any PR comment,
  the PR description, or the commit message -> preserves previous live version
  and release notes untouched (userFacing: false).
- Scheduled 06:00 UTC Drive syncs are ALWAYS silent (userFacing: false).
- Never falls back to raw Git commit subjects.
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
GIT_RELEASE_PATH = "bible_study_for_all_git_starter/data/release.json"
OUT_PATH = APP_DIR / "data" / "release.json"
MANIFEST_PATH = APP_DIR / "data" / "manifest.json"
STATE_PATH = APP_DIR / "data" / ".release_state.json"
LIVE_RELEASE_URL = "https://westhamva.github.io/Bible_Study_For_All/data/release.json"

DEFAULT_KO = "새로운 성경공부 업데이트와 앱 개선 사항이 반영되었습니다."
DEFAULT_EN = "New Bible study updates and app improvements are now available."

VOLATILE_MANIFEST_KEYS = {"generatedAt", "updatedAt", "syncedAt", "timestamp", "buildTime"}
SILENT_FLAG_RE = re.compile(r"(?i)\buser[-_\s]*facing\s*:\s*false\b")
SEMVER_RE = re.compile(r"^v?(\d+)\.(\d+)(?:\.(\d+))?$")


def run_git(args):
    return subprocess.check_output(["git", *args], text=True).strip()


def get_commit_info():
    sha = os.getenv("GITHUB_SHA", "") or run_git(["rev-parse", "HEAD"])
    short_sha = sha[:7]
    body = run_git(["log", "-1", "--pretty=%B"])
    changed = run_git(
        ["diff-tree", "--no-commit-id", "--name-only", "-r", "-m", "--first-parent", "HEAD"]
    )
    files = [line.strip().replace("\\", "/") for line in changed.splitlines() if line.strip()]
    return sha, short_sha, body, files


def load_git_committed_release() -> dict:
    """Read data/release.json straight from Git HEAD so actions/cache@v4 cannot clobber it."""
    try:
        raw = run_git(["show", f"HEAD:{GIT_RELEASE_PATH}"])
        data = json.loads(raw)
        return data if isinstance(data, dict) else {}
    except Exception as exc:
        print(f"Warning: Could not read {GIT_RELEASE_PATH} from Git HEAD: {exc}")
        return {}


def parse_semver(version: str):
    if not version:
        return None
    match = SEMVER_RE.match(version.strip())
    if not match:
        return None
    major, minor, patch = match.group(1), match.group(2), match.group(3) or "0"
    return (int(major), int(minor), int(patch))


def is_newer_semver(candidate_base: str, previous_base: str) -> bool:
    cand = parse_semver(candidate_base)
    if not cand:
        return False
    prev = parse_semver(previous_base)
    if not prev:
        # Any valid semver (e.g. 7.4.0) is newer than a raw commit SHA (e.g. 55db7b6)
        return True
    return cand > prev


def clean_str_list(value) -> list[str]:
    if not isinstance(value, list):
        return []
    return [str(item).strip() for item in value if str(item).strip()]


def github_api_get(url: str, token: str):
    req = urllib.request.Request(
        url,
        headers={
            "Accept": "application/vnd.github+json",
            "Authorization": f"Bearer {token}",
            "User-Agent": "bsfa-release-note-bot",
            "X-GitHub-Api-Version": "2022-11-28",
        },
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        return json.loads(resp.read().decode("utf-8"))


def fetch_pr_texts(full_sha: str) -> list[str]:
    """Return PR description and all PR comments (newest first) for the merged commit."""
    repo = os.getenv("GITHUB_REPOSITORY", "")
    token = os.getenv("GITHUB_TOKEN", "")
    if not repo or not token:
        print("Warning: GITHUB_REPOSITORY or GITHUB_TOKEN not set; skipping PR comment check.")
        return []

    texts = []
    try:
        pulls = github_api_get(
            f"https://api.github.com/repos/{repo}/commits/{full_sha}/pulls", token
        )
        for pr in pulls:
            pr_num = pr.get("number")
            if pr_num:
                comments = github_api_get(
                    f"https://api.github.com/repos/{repo}/issues/{pr_num}/comments?per_page=100",
                    token,
                )
                for c in reversed(comments):
                    if c.get("body"):
                        texts.append(c["body"])
            if pr.get("body"):
                texts.append(pr["body"])
    except Exception as exc:
        print(f"Warning: Could not read PR comments from GitHub API: {exc}")
    return texts


def extract_note(texts: list[str], label: str):
    pattern = re.compile(rf"(?im)^{re.escape(label)}\s*:\s*(.+)$")
    for text in texts:
        match = pattern.search(text)
        if match:
            return match.group(1).strip()
    return None


def has_silent_flag(texts: list[str]) -> bool:
    return any(SILENT_FLAG_RE.search(t) for t in texts)


def normalize_app_path(path: str) -> str:
    low = path.strip().replace("\\", "/").lower()
    prefix = "bible_study_for_all_git_starter/"
    return low[len(prefix):] if low.startswith(prefix) else low


def extract_base_version(version_str: str) -> str:
    if not version_str:
        return ""
    base = str(version_str).split("+", 1)[0].strip()
    return "" if base.lower() == "starter" else base


def load_previous_release() -> dict:
    """Load the last deployed release.json (cached on disk or live on GitHub Pages)."""
    local_data = {}
    if OUT_PATH.is_file():
        try:
            local_data = json.loads(OUT_PATH.read_text(encoding="utf-8"))
        except Exception:
            local_data = {}

    if local_data.get("version") and local_data.get("version") != "starter":
        return local_data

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
        cleaned = (
            {k: v for k, v in raw.items() if k not in VOLATILE_MANIFEST_KEYS}
            if isinstance(raw, dict)
            else raw
        )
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
    return bool(prev_hash and prev_hash != current_hash)


def build_user_facing_notes(files, drive_changed: bool, note_ko, note_en):
    rels = [normalize_app_path(f) for f in files]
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


def resolve_curated_notes(git_release: dict, note_ko, note_en):
    curated_msg_ko = str(git_release.get("messageKo") or "").strip()
    curated_msg_en = str(git_release.get("messageEn") or "").strip()
    curated_changes_ko = clean_str_list(git_release.get("changesKo"))
    curated_changes_en = clean_str_list(git_release.get("changesEn"))

    if not (curated_msg_ko or curated_msg_en or curated_changes_ko or curated_changes_en):
        return None

    msg_ko = note_ko or curated_msg_ko or (curated_changes_ko[0] if curated_changes_ko else DEFAULT_KO)
    msg_en = note_en or curated_msg_en or (curated_changes_en[0] if curated_changes_en else DEFAULT_EN)

    changes_ko = list(curated_changes_ko)
    changes_en = list(curated_changes_en)
    if note_ko and note_ko not in changes_ko:
        changes_ko.insert(0, note_ko)
    if note_en and note_en not in changes_en:
        changes_en.insert(0, note_en)

    if not changes_ko:
        changes_ko = [msg_ko]
    if not changes_en:
        changes_en = [msg_en]

    return msg_ko, msg_en, changes_ko, changes_en


def main():
    full_sha, short_sha, commit_body, files = get_commit_info()
    prev = load_previous_release()
    git_release = load_git_committed_release()
    event_name = os.getenv("GITHUB_EVENT_NAME", "push")

    pr_texts = fetch_pr_texts(full_sha)
    all_texts = pr_texts + [commit_body]

    explicit_silent = has_silent_flag(all_texts)
    drive_changed = detect_drive_content_change()

    # Default: every PR merge/push is user-facing unless `user-facing:false` was posted.
    # Scheduled 06:00 UTC Drive syncs are always silent.
    if explicit_silent:
        is_user_facing = False
        reason = "PR comment/body contains user-facing:false"
    elif event_name == "schedule":
        is_user_facing = False
        reason = "scheduled 06:00 UTC sync (always silent)"
    else:
        is_user_facing = True
        reason = "default user-facing deploy"

    now_utc = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    if not is_user_facing:
        prev_version = prev.get("version") or short_sha
        payload = {
            "version": prev_version,
            "userFacing": False,
            "messageKo": prev.get("messageKo") or DEFAULT_KO,
            "messageEn": prev.get("messageEn") or DEFAULT_EN,
            "changesKo": clean_str_list(prev.get("changesKo")) or [prev.get("messageKo") or DEFAULT_KO],
            "changesEn": clean_str_list(prev.get("changesEn")) or [prev.get("messageEn") or DEFAULT_EN],
            "updatedAt": prev.get("updatedAt") or now_utc,
        }
        status_label = f"SILENT ({reason}; preserved version={prev_version})"
    else:
        prev_base = extract_base_version(prev.get("version", ""))
        git_base = extract_base_version(git_release.get("version", ""))
        release_edited_in_head = any(normalize_app_path(f) == "data/release.json" for f in files)
        newer_semver_in_git = is_newer_semver(git_base, prev_base)
        use_curated = bool(git_release and (release_edited_in_head or newer_semver_in_git))

        # Choose version base: prefer curated Git semver when edited/newer, else keep semver base
        if use_curated and git_base:
            base_ver = git_base
        elif parse_semver(prev_base):
            base_ver = prev_base
        elif parse_semver(git_base):
            base_ver = git_base
        else:
            base_ver = prev_base or git_base

        new_version = f"{base_ver}+{short_sha}" if base_ver else short_sha

        note_ko = extract_note(all_texts, "User Note (KO)")
        note_en = extract_note(all_texts, "User Note (EN)")

        curated = resolve_curated_notes(git_release, note_ko, note_en) if use_curated else None
        if curated:
            msg_ko, msg_en, changes_ko, changes_en = curated
            note_source = "curated Git release.json"
        else:
            msg_ko, msg_en, changes_ko, changes_en = build_user_facing_notes(
                files, drive_changed, note_ko, note_en
            )
            note_source = "auto path/PR notes"

        payload = {
            "version": new_version,
            "userFacing": True,
            "messageKo": msg_ko,
            "messageEn": msg_en,
            "changesKo": changes_ko,
            "changesEn": changes_en,
            "updatedAt": now_utc,
        }
        status_label = f"USER-FACING ({reason}; {note_source}; version={new_version})"

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"Wrote {OUT_PATH}: {status_label}")


if __name__ == "__main__":
    main()
