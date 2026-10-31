"""Contact sheet of exported layers: python art/tools/preview.py <spread> <out.png> [bg: cream|magenta|dark] [stems...]"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw
sys.path.insert(0, str(Path(__file__).parent))
import process as P

spread, out = sys.argv[1], sys.argv[2]
bgname = sys.argv[3] if len(sys.argv) > 3 else "cream"
stems = set(sys.argv[4:])
bg = {"cream": (233, 217, 181), "magenta": (255, 0, 255), "dark": (32, 29, 37)}[bgname]
files = [f for f in sorted((P.OUT / spread).glob("*.webp")) if "@phone" not in f.name and (not stems or f.stem in stems)]
cell = 400
cols = 4
rows = (len(files) + cols - 1) // cols
sheet = Image.new("RGB", (cols * cell, rows * (cell + 20)), (90, 90, 90))
d = ImageDraw.Draw(sheet)
for i, f in enumerate(files):
    im = Image.open(f).convert("RGBA")
    im.thumbnail((cell - 10, cell - 10))
    c = Image.new("RGBA", im.size, bg + (255,))
    c.alpha_composite(im)
    x, y = (i % cols) * cell, (i // cols) * (cell + 20)
    sheet.paste(c.convert("RGB"), (x + 5, y + 5))
    d.text((x + 5, y + cell + 2), f"{f.stem} {Image.open(f).size}", fill=(255, 255, 255))
sheet.save(out)
