"""Stack character sheets with red cell lines: python art/tools/preview_chars.py out.png [prefix ...]"""
import sys, json
from pathlib import Path
from PIL import Image, ImageDraw
sys.path.insert(0, str(Path(__file__).parent))
import process as P

out, pre = sys.argv[1], sys.argv[2:]
fs = [f for f in sorted((P.OUT / "chars").glob("*.webp")) if "@phone" not in f.name and (not pre or any(f.stem.startswith(p) for p in pre))]
W = 1600
rows = []
for f in fs:
    im = Image.open(f).convert("RGBA")
    fj = P.PROC / "chars" / f"{f.stem}.frames.json"
    c = Image.new("RGBA", im.size, (233, 217, 181, 255)); c.alpha_composite(im)
    if fj.exists():
        cw = json.loads(fj.read_text())["cellWidth"]
        d = ImageDraw.Draw(c)
        for x in range(cw, im.width, cw):
            d.line([(x, 0), (x, im.height)], fill=(220, 0, 0, 255))
    if c.width > W:
        c = c.resize((W, round(c.height * W / c.width)))
    rows.append(c)
sheet = Image.new("RGB", (W, sum(r.height + 6 for r in rows)), (80, 80, 80))
y = 0
for r in rows:
    sheet.paste(r.convert("RGB"), (0, y)); y += r.height + 6
sheet.save(out)
