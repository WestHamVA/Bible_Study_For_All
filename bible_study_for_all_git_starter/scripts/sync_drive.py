def parse_filename(mode: str, book_name: str, filename: str, lang: str):
    stem = re.sub(r"\.html?$", "", filename, flags=re.IGNORECASE).rstrip("_")
    after_book = stem.split("_", 1)[1] if "_" in stem else stem
    nums = re.findall(r"\d+", after_book)
    if mode == "full":
        label = f"{book_name} 전체 개요" if lang == "km" else f"{book_name} Full Overview"
        return 0, "", label
    if mode == "chapter":
        ch = int(nums[-1]) if nums else 0
        label = f"{book_name} {ch}장" if lang == "km" else f"{book_name} Chapter {ch}"
        return ch, "", label
    if len(nums) >= 3:
        ch, v1, v2 = int(nums[-3]), int(nums[-2]), int(nums[-1])
        vr = f"{ch}:{v1}-{v2}"
        return ch, vr, f"{book_name} {vr}"
    if len(nums) == 2:
        ch, v = int(nums[0]), int(nums[1])
        vr = f"{ch}:{v}"
        return ch, vr, f"{book_name} {vr}"
    return 0, "", stem


def sort_key(entry):
    vr = str(entry.get("verseRange") or "")
    nums = [int(n) for n in re.findall(r"\d+", vr)]
    if len(nums) >= 3:
        v1, v2 = nums[1], nums[2]
    elif len(nums) == 2:
        v1, v2 = nums[1], nums[1]
    else:
        v1, v2 = 0, 0
    return (
        entry.get("lang", ""),
        MODE_PRIORITY.get(entry.get("mode", ""), 9),
        int(entry.get("bookOrder", 999)),
        int(entry.get("chapter", 0)),
        v1,
        v2,
        entry.get("label", ""),
    )


def load_existing_cache():
    cache = {}
    manifest_path = OUT_DIR / "manifest.json"
    if manifest_path.exists():
        try:
            data = json.loads(manifest_path.read_text(encoding="utf-8"))
            for item in data.get("studies", []):
                fid = item.get("driveFileId")
                sid = item.get("id")
                if fid and sid and (STUDIES_DIR / f"{sid}.json").exists():
                    cache[fid] = item
        except Exception:
            pass
    return cache


def make_manifest_entry(record):
    keys = (
        "id", "lang", "mode", "bookOrder", "book", "bookEn",
        "chapter", "verseRange", "label", "subtitle", "driveFileId", "modifiedTime"
    )
    return {k: record.get(k, "") for k in keys}


def process_file(task):
    lang, mname, book_order, book_display, en_name, f, cached_entry = task
    mod_time = f.get("modifiedTime", "")
    ch, vr, label = parse_filename(mname, book_display, f["name"], lang)
    slug = re.sub(r"[^a-z0-9]+", "-", f"{lang}-{mname}-{en_name}-{ch}-{vr}".lower()).strip("-")

    if (
        cached_entry
        and cached_entry.get("modifiedTime") == mod_time
        and cached_entry.get("id") == slug
        and cached_entry.get("chapter") == ch
        and cached_entry.get("verseRange") == vr
        and cached_entry.get("label") == label
    ):
        return ("cached", cached_entry)

    raw = http_get_text(
        f"https://www.googleapis.com/drive/v3/files/{f['id']}",
        params={"alt": "media", "supportsAllDrives": "true"},
        label=f"{lang}/{mname}/{book_display}/{f['name']}",
    )
    if not raw:
        if cached_entry:
            return ("cached", cached_entry)
        return ("skipped", None)

    title, main_html, leader_html = repair_and_split(raw)
    record = {
        "id": slug,
        "lang": lang,
        "mode": mname,
        "bookOrder": book_order,
        "book": book_display,
        "bookEn": en_name,
        "chapter": ch,
        "verseRange": vr,
        "label": label,
        "subtitle": title or label,
        "title": title or label,
        "mainHtml": main_html,
        "leaderHtml": leader_html,
        "driveFileId": f["id"],
        "modifiedTime": mod_time,
    }
    (STUDIES_DIR / f"{slug}.json").write_text(
        json.dumps(record, ensure_ascii=False), encoding="utf-8"
    )
    return ("synced", make_manifest_entry(record))
