"""Flat fallbacks F01-F08: deterministic composites of the approved layers, fully open.

usage: python art/tools/compose.py [01 ...]
Each placement: (layer, cx, bottom, content_height[, flipx]) in 2048x1024 design px, by the layer's opaque content box.
'full' places a 2048x1024 layer edge to edge. Output: art/processed/flat/F0n.png (2048x1024 master),
site/assets/flat/F0n.webp (1024x512) and F0n-portrait.webp (768x1024 crop of the right leaf + gutter).
"""
import json, sys
from pathlib import Path
from PIL import Image, ImageFilter
sys.path.insert(0, str(Path(__file__).parent))
import process as P

S = "shared"
L = {
    "01": [("01/parcel-ground", "full"), ("01/night-cutout", 1560, 560, 330), ("shared/title-lettering", 520, 470, 330),
           ("01/window-glow", 1540, 470, 120), ("01/house-left", "houseL", 1540, 930, 740), ("01/house-right", "houseR", 1540, 930, 740),
           ("01/roof", 1540, 470, 330), ("01/door", 1556, 930, 205), ("01/orange-sleeve", 1500, 900, 70), ("01/seam", 1024, 1000, 980)],
    "02": [("02/hall-ground", "full"), ("02/hall-back", 1500, 760, 560), ("02/keeper-shadow", 1640, 760, 470),
           ("02/door-frame", 1440, 930, 700), ("02/door-leaf", 1270, 920, 560), ("02/nib-body", 1500, 900, 400),
           ("02/nib-forearm", 1610, 760, 70), ("02/reader-shadow", 1790, 1024, 380), ("02/red-stitch", 1700, 990, 60)],
    "03": [("03/street-ground", "full"), ("03/sky", 1500, 420, 300), ("03/house-A", 1240, 760, 500),
           ("03/house-B", 1540, 780, 520), ("03/house-C", 1830, 820, 520), ("03/nib", 1420, 960, 300), ("03/seam", 1500, 1000, 50)],
    "04": [("04/stair-ground", "full"), ("04/tall-back", 1500, 760, 720), ("04/chimney", 1720, 300, 260),
           ("04/fan-L-low", 1260, 900, 640), ("04/fan-R-low", 1760, 900, 640), ("stairs", 1500, 990, 0), ("04/heart", 1500, 520, 200),
           ("04/spine-thread", 1500, 980, 520), ("04/nib", 1350, 990, 260)],
    "05": [("05/gallery-ground", "full"), ("05/portraits-back", 1500, 520, 300), ("05/portraits-mid", 1340, 760, 320),
           ("05/portraits-front", 1700, 900, 320), ("05/empty-frame", 1260, 990, 380), ("05/shutter-left", 1190, 850, 170),
           ("05/shutter-right", 1330, 850, 170), ("05/nib", 1060, 1000, 280), ("05/seam", 1600, 1010, 40)],
    "06": [("06/floor", "full"), ("06/outside", 1500, 860, 560), ("06/wall-left", 1180, 990, 760), ("06/wall-right", 1820, 990, 760),
           ("06/roof", 1500, 380, 380), ("06/threshold", 1500, 880, 40), ("06/tightening-thread", 1500, 880, 620),
           ("06/nib-shadow", 1560, 905, 40), ("06/nib-step-3", 1560, 900, 290)],
    "07": [("07/outside-wide", "full"), ("07/gate", 1330, 900, 230), ("07/ground-shadow", 1450, 905, 50),
           ("07/nib-free", 1390, 900, 380), ("07/seam-loop", 1024, 1010, 980), ("06/wall-left", 140, 1060, 1100),
           ("06/wall-right", 1910, 1060, 1100), ("06/roof", 1024, 300, 360), ("07/gutter-remnant", 1024, 1010, 900)],
    "08": [("08/street-ground", "full"), ("08/neighbors", 1500, 640, 380), ("01/window-glow", 1560, 440, 70),
           ("01/house-left", "houseL", 1560, 760, 430), ("01/house-right", "houseR", 1560, 760, 430), ("01/roof", 1560, 480, 190),
           ("01/door", 1569, 760, 120), ("01/seam", 1560, 770, 420), ("08/gate", 1420, 900, 150), ("08/child", 1320, 960, 190),
           ("08/binding-tail", 1800, 1010, 80)],
}


def load(key):
    sp, stem = key.split("/")
    im = Image.open(P.PROC / sp / f"{stem}.png").convert("RGBA")
    c = json.loads((P.PROC / sp / f"{stem}.json").read_text())["content"]
    return im, c


def place(can, key, cx, bottom, ch, mode=None):
    im, (x, y, w, h) = load(key)
    crop = im.crop((x, y, x + w, y + h))
    s = ch / h
    crop = crop.resize((max(1, round(w * s)), max(1, round(h * s))), Image.LANCZOS)
    if mode == "houseL":
        px = cx - crop.width + 2
    elif mode == "houseR":
        px = cx - 2
    else:
        px = round(cx - crop.width / 2)
    py = round(bottom - crop.height)
    # small soft contact shadow under rising pieces
    sh = Image.new("RGBA", crop.size, (32, 29, 37, 0))
    sh.putalpha(crop.getchannel("A").point(lambda v: v * 0.28))
    sh = sh.filter(ImageFilter.GaussianBlur(6))
    paste_clip(can, sh, px + 6, py + 5)
    paste_clip(can, crop, px, py)


def paste_clip(can, im, px, py):
    x0, y0 = max(px, 0), max(py, 0)
    sub = im.crop((x0 - px, y0 - py, min(im.width, can.width - px), min(im.height, can.height - py)))
    can.alpha_composite(sub, (x0, y0))


def stairs(can, cx, bottom):
    tread = Image.open(P.PROC / "04/tread.png").convert("RGBA")
    riser = Image.open(P.PROC / "04/riser.png").convert("RGBA")
    y = bottom
    for i in range(7):
        w = 420 - i * 38
        rh, th = 52 - i * 3, 26 - i * 2
        r = riser.resize((w, rh))
        t = tread.resize((w, th))
        shade = Image.new("RGBA", (w, rh), (32, 29, 37, 60))
        x = round(cx - w / 2)
        can.alpha_composite(r, (x, y - rh)); can.alpha_composite(shade, (x, y - rh))
        can.alpha_composite(t, (x, y - rh - th))
        edge = Image.new("RGBA", (w, 3), (240, 228, 200, 255))
        can.alpha_composite(edge, (x, y - rh - 1))
        y -= rh + th


def compose(sp):
    can = Image.new("RGBA", (2048, 1024), (233, 217, 181, 255))
    for leaf, x in [("leaf-left", 0), ("leaf-right", 1024)]:
        can.alpha_composite(Image.open(P.PROC / "shared" / f"{leaf}.png").convert("RGBA"), (x, 0))
    for it in L[sp]:
        if it[0] == "stairs":
            stairs(can, it[1], it[2])
            continue
        if it[1] == "full":
            im = Image.open(P.PROC / it[0].split("/")[0] / (it[0].split("/")[1] + ".png")).convert("RGBA")
            can.alpha_composite(im.resize((2048, 1024)))
        elif isinstance(it[1], str):
            place(can, it[0], it[2], it[3], it[4], it[1])
        else:
            place(can, it[0], it[1], it[2], it[3])
    g = Image.open(P.PROC / "shared/gutter-occlusion.png").convert("RGBA")
    can.alpha_composite(g, (1024 - 128, 0))
    out = can.convert("RGB")
    (P.PROC / "flat").mkdir(parents=True, exist_ok=True)
    out.save(P.PROC / "flat" / f"F{sp}.png")
    (P.OUT / "flat").mkdir(parents=True, exist_ok=True)
    small = out.resize((1024, 512), Image.LANCZOS)
    q = 80
    while True:
        small.save(P.OUT / "flat" / f"F{sp}.webp", "WEBP", quality=q, method=6)
        if (P.OUT / "flat" / f"F{sp}.webp").stat().st_size <= 90_000 or q <= 50:
            break
        q -= 5
    por = out.crop((1116, 0, 1884, 1024))
    q = 80
    while True:
        por.save(P.OUT / "flat" / f"F{sp}-portrait.webp", "WEBP", quality=q, method=6)
        if (P.OUT / "flat" / f"F{sp}-portrait.webp").stat().st_size <= 100_000 or q <= 50:
            break
        q -= 5
    print(f"F{sp}: {(P.OUT / 'flat' / f'F{sp}.webp').stat().st_size // 1024}KB, portrait {(P.OUT / 'flat' / f'F{sp}-portrait.webp').stat().st_size // 1024}KB q={q}")


if __name__ == "__main__":
    for sp in (sys.argv[1:] or list(L)):
        compose(sp)
