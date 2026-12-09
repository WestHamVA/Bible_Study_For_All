import json
import pathlib
import sys

MAX_RECORDS = 10


def classify_files(paths):
    ux, debug, cicd, other = [], [], [], []
    for p in paths:
        low = p.lower()
        matched = False
        if any(k in low for k in ("index.html", "sw.js", "manifest.webmanifest", ".css", "icons/", "assets/")):
            ux.append(p)
            matched = True
        if any(k in low for k in ("sync_drive.py", "test_sync_unit.py", "check_manifest_gate.py", "/data/")):
            debug.append(p)
            matched = True
        if any(k in low for k in (".github/workflows/", "wrangler.jsonc", "tests/ci/")):
            cicd.append(p)
            matched = True
        if not matched:
            other.append(p)
    return ux, debug, cicd, other


def fmt_list(items, empty_msg):
    if not items:
        return f"- {empty_msg}"
    return "\n".join(f"- `{item}`" for item in items)


def main():
    pr_json_path = pathlib.Path(sys.argv[1])
    out_dir = pathlib.Path(sys.argv[2])
    out_dir.mkdir(parents=True, exist_ok=True)

    pr = json.loads(pr_json_path.read_text(encoding="utf-8"))
    number = pr.get("number", "0")
    title = pr.get("title", "Untitled Update").strip()
    body = (pr.get("body") or "No PR description provided.").strip()
    merged_at = pr.get("mergedAt") or "unknown"
    url = pr.get("url", "")
    files = [f.get("path", "") for f in pr.get("files", []) if f.get("path")]
    commits = [
        c.get("messageHeadline", "").strip()
        for c in pr.get("commits", [])
        if c.get("messageHeadline")
    ]

    ux, debug, cicd, other = classify_files(files)
    stamp = (
        merged_at.replace("-", "").replace(":", "").replace("T", "-").replace("Z", "")[:15]
        if merged_at != "unknown"
        else "00000000-000000"
    )
    filename = f"{stamp}_PR-{number}.md"

    content = f"""# Main Update — PR #{number}: {title}

- **Merged (UTC):** {merged_at}
- **PR Link:** {url}
- **Total Files Changed:** {len(files)}

## Copy-Paste Summary for Team Chats
> **New `main` Update (PR #{number} — {title}):** Merged `{merged_at}`. UX files touched: {len(ux)} | Debug/Sync files touched: {len(debug)} | CI/CD files touched: {len(cicd)}.

## What Changed (PR Notes)
{body}

## Department Impact Breakdown

### UX Department (Frontend / PWA)
{fmt_list(ux, "No UX or frontend files changed in this PR.")}

### Debug & QA Department (Sync / Parsing / Data)
{fmt_list(debug, "No Debug, sync, or data files changed in this PR.")}

### CI/CD Engineering Department (Workflows / Gates / Hosting)
{fmt_list(cicd, "No CI/CD or infrastructure files changed in this PR.")}
"""
    if other:
        content += f"\n### Other Files\n{fmt_list(other, 'None')}\n"

    if commits:
        commit_lines = "\n".join(f"- {c}" for c in commits)
        content += f"\n## Commits Included\n{commit_lines}\n"

    (out_dir / filename).write_text(content, encoding="utf-8")

    # Enforce rolling 10-PR window (delete oldest beyond 10)
    records = sorted(out_dir.glob("*_PR-*.md"))
    if len(records) > MAX_RECORDS:
        for old_file in records[:-MAX_RECORDS]:
            old_file.unlink()
        records = records[-MAX_RECORDS:]

    # Rebuild newest-first INDEX.md
    index_lines = [
        "# Rolling 10 Main Updates (Team Handoff Index)",
        "",
        "Automatically updated on every merge to `main`. Keeps the 10 most recent PR handoffs and prunes older records.",
        "",
        "| # | Handoff File |",
        "|---|---|",
    ]
    for idx, rec in enumerate(reversed(records), start=1):
        index_lines.append(f"| {idx} | [{rec.name}](./{rec.name}) |")

    (out_dir / "INDEX.md").write_text("\n".join(index_lines) + "\n", encoding="utf-8")
    print(f"Generated {filename}. Active rolling records: {len(records)}/{MAX_RECORDS}.")


if __name__ == "__main__":
    main()
