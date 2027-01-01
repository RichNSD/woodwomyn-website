#!/usr/bin/env python3
"""Turn full-size photo exports into the web sizes the gallery uses.

    photos/thumb/NNN.jpg   900px long edge   gallery grid
    photos/web/NNN.jpg    2000px long edge   full-screen viewer
    photos/gallery.json   the list the page reads (order, sizes, captions)

Usage:  pip install pillow
        python scripts/build-photos.py path/to/exports

Photos are numbered by the digits at the end of the file name, so
WoodWomyn_036.jpg becomes 036. Existing entries in gallery.json keep their
order, "alt", and "title"; new photos are added to the end. Re-encoding also
strips all metadata, including any GPS location.
"""
import io
import json
import re
import sys
from pathlib import Path

from PIL import Image, ImageCms, ImageOps

ROOT = Path(__file__).resolve().parent.parent
PHOTOS = ROOT / "photos"
SIZES = {"thumb": (900, 80), "web": (2000, 84)}


def load(path):
    img = ImageOps.exif_transpose(Image.open(path))
    profile = img.info.get("icc_profile")
    if profile:
        img = ImageCms.profileToProfile(
            img, ImageCms.ImageCmsProfile(io.BytesIO(profile)),
            ImageCms.createProfile("sRGB"), outputMode="RGB")
    img = img.convert("RGB")
    img.info.clear()
    return img


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    manifest = PHOTOS / "gallery.json"
    entries = json.loads(manifest.read_text("utf-8"))["photos"] if manifest.exists() else []
    by_id = {e["id"]: e for e in entries}

    sources = [p for p in sorted(Path(sys.argv[1]).iterdir())
               if p.suffix.lower() in {".jpg", ".jpeg"} and re.search(r"\d+$", p.stem)]
    if not sources:
        sys.exit("No numbered .jpg files found there.")

    for path in sources:
        pid = re.search(r"\d+$", path.stem).group().zfill(3)
        img = load(path)
        entry = by_id.get(pid)
        if entry is None:
            entry = by_id[pid] = {"id": pid, "alt": "", "title": ""}
            entries.append(entry)
        for name, (edge, quality) in SIZES.items():
            copy = img.copy()
            copy.thumbnail((edge, edge), Image.Resampling.LANCZOS)
            out = PHOTOS / name / f"{pid}.jpg"
            out.parent.mkdir(parents=True, exist_ok=True)
            copy.save(out, quality=quality, optimize=True, progressive=True)
            entry[name] = f"photos/{name}/{pid}.jpg"
        entry["w"], entry["h"] = copy.size
        print(f"{pid}  {copy.size[0]}x{copy.size[1]}")

    manifest.write_text(json.dumps({"photos": entries}, indent=2, ensure_ascii=False) + "\n", "utf-8")
    missing = [e["id"] for e in entries if not e["alt"]]
    if missing:
        print("Still need alt text in gallery.json:", ", ".join(missing))


if __name__ == "__main__":
    main()
