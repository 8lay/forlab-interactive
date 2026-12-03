#!/usr/bin/env python3
"""Small pictures for a cinema unit's case board (09-case-board.js).

The board shows every section's picture as a photograph about 90-130 px wide, so it loads
subjects/<id>/art/thumb/<name>.webp (640 px wide) instead of the 1600 px picture, and only the photograph the
camera flies to loads the full picture. The board's old-photograph look (CSS sepia .35, contrast 1.05,
brightness .82) is baked into the small picture, so the page no longer runs 14 filters inside a 3D scene.

Run after adding or changing a section picture:  python3 tools/board-thumbs.py 3400100
Only the section pictures (sNN.webp) are made smaller; their foregrounds (-front) are not used on the board.
Needs Pillow (pip install pillow)."""
import sys, pathlib, re
from PIL import Image

subject = sys.argv[1] if len(sys.argv) > 1 else sys.exit("usage: python3 tools/board-thumbs.py <subject id>")
art = pathlib.Path(__file__).resolve().parent.parent / "subjects" / subject / "art"
out = art / "thumb"
out.mkdir(exist_ok=True)

# CSS sepia(a), then contrast(c), then brightness(b), as one colour matrix with an offset
a, c, b = 0.35, 1.05, 0.82
k = 1 - a
sep = [[0.393 + 0.607 * k, 0.769 - 0.769 * k, 0.189 - 0.189 * k],
       [0.349 - 0.349 * k, 0.686 + 0.314 * k, 0.168 - 0.168 * k],
       [0.272 - 0.272 * k, 0.534 - 0.534 * k, 0.131 + 0.869 * k]]
off = b * 0.5 * (1 - c) * 255
matrix = tuple(v for row in sep for v in [x * b * c for x in row] + [off])

for src in sorted(art.glob("*.webp")):
    if not re.fullmatch(r"s\d+\.webp", src.name):
        continue
    im = Image.open(src).convert("RGB")
    im = im.resize((640, round(640 * im.height / im.width)), Image.LANCZOS).convert("RGB", matrix)
    dst = out / src.name
    im.save(dst, "WEBP", quality=80, method=6)
    print(f"{dst.relative_to(art.parent.parent.parent)}  {dst.stat().st_size // 1024} KB")
