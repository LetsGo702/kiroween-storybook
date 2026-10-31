"""Derived layers: 03f-h blank house backs (from approved fronts) and 04k/l low-tier fan composites.

usage: python art/tools/derived.py backs|fans
"""
import sys, math
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, str(Path(__file__).parent))
from layers import SPREADS
import process as P

REPO = P.REPO


def row(spread, stem):
    return next(r for r in SPREADS[spread] if r[1] == stem)


def tile(tex, W, H):
    can = Image.new("RGB", (W, H))
    for y in range(0, H, tex.height):
        for x in range(0, W, tex.width):
            can.paste(tex, (x, y))
    return can


def backs():
    tex = Image.open(P.PROC / "shared/card-back.png").convert("RGB")
    rng = np.random.default_rng(3)
    for front, back in [("house-A", "back-A"), ("house-B", "back-B"), ("house-C", "back-C")]:
        f = Image.open(P.PROC / "03" / f"{front}.png").convert("RGBA")
        W, H = f.size
        a = f.getchannel("A")
        base = tile(tex, W, H)
        # soft tonal variation + darker torn edge rim
        arr = np.asarray(base, np.float32) / 255
        edge = np.asarray(a.filter(ImageFilter.MinFilter(5)), np.float32) / 255
        rim = np.clip(np.asarray(a, np.float32) / 255 - edge, 0, 1)
        arr = arr * (1 - 0.35 * rim[..., None]) + np.array([0.13, 0.11, 0.14]) * 0.35 * rim[..., None]
        img = Image.fromarray((np.clip(arr, 0, 1) * 255).astype(np.uint8))
        d = ImageDraw.Draw(img)
        x0, y0, w, h = map(int, np.array(P.bbox(np.asarray(a, np.float32) / 255)) * [1, 1, 1, 1])
        x1, y1 = w, h  # bbox returns x0,y0,x1,y1
        # graphite score line along hinge side + glue tab outline at foot
        hinge = row("03", back)[6]
        sx = x0 + 10 if hinge == "L" else x1 - 10
        for i in range(y0 + 20, y1 - 12, 6):
            j = rng.integers(-1, 2)
            d.line([(sx + j, i), (sx + j, i + 4)], fill=(120, 112, 118), width=1)
        tw = (x1 - x0) // 3
        tx = (x0 + x1) // 2 - tw // 2
        d.polygon([(tx, y1 - 22), (tx + tw, y1 - 22), (tx + tw - 8, y1 - 6), (tx + 8, y1 - 6)], outline=(110, 100, 104))
        out = Image.merge("RGBA", (*img.split(), a))
        out.save(P.PROC / "03" / f"{back}.png")
        P.finish("03", row("03", back), out, True)


def fans():
    angles = [12, 28, 44, 60, 76]  # degrees from the page plane, blade 1..5
    for side, stem in [("L", "fan-L-low"), ("R", "fan-R-low")]:
        W = H = 1024
        can = Image.new("RGBA", (3 * W, 3 * H), (0, 0, 0, 0))
        pivot = (1.5 * W, 1.5 * H)
        for i, ang in enumerate(angles, 1):
            b = Image.open(P.PROC / "04" / f"rib-{side}{i}.png").convert("RGBA")
            a = np.asarray(b.getchannel("A"), np.float32) / 255
            x0, y0, x1, y1 = P.bbox(a)
            b = b.crop((x0, y0, x1, y1))
            s = (0.55 + 0.07 * i) * H / b.height
            b = b.resize((max(1, round(b.width * s)), round(b.height * s)), Image.LANCZOS)
            # blade root = centroid of the lowest 7% of the blade (the punched pivot disc)
            ba = np.asarray(b.getchannel("A"), np.float32) / 255
            y0r = int(b.height * 0.93)
            ys, xs = np.nonzero(ba[y0r:] > 0.5)
            rx, ry = float(xs.mean()), float(ys.mean() + y0r)
            # rotate about the root; left fan leans left, right fan leans right
            # chord (root -> tip) set to the authored angle, so differently curved blades fan evenly
            ty, tx = np.nonzero(ba[: max(2, int(b.height * 0.05))] > 0.5)
            cx_, cy_ = float(tx.mean()), float(ty.mean())
            chord = math.degrees(math.atan2(rx - cx_, ry - cy_))  # + = tip leans left of vertical
            target = (90 - ang) * (1 if side == "L" else -1)  # + = lean left
            tilt = target - chord
            R = int(b.height * 1.1)
            pad = Image.new("RGBA", (2 * R, 2 * R), (0, 0, 0, 0))
            pad.paste(b, (round(R - rx), round(R - ry)))  # root at pad centre
            r = pad.rotate(tilt, resample=Image.BICUBIC)
            can.alpha_composite(r, (round(pivot[0] - R), round(pivot[1] - R)))
        a = np.asarray(can.getchannel("A"), np.float32) / 255
        x0, y0, x1, y1 = P.bbox(a)
        can = can.crop((x0, y0, x1, y1))
        out, _ = P.fit(can, W, H, "bottom")
        out.save(P.PROC / "04" / f"{stem}.png")
        P.finish("04", row("04", stem), out, True)


def split01():
    """Cut house-full once, split at the red seam into registered V-fold halves (same scale, same baseline)."""
    (P.PROC / "01").mkdir(parents=True, exist_ok=True)
    ov = P.OVERRIDES.get("01/house-full", {})
    img, _ = P.prepare(P.SRC / "01/house-full.png", "cut", ov, fit_it=False)
    arr = np.asarray(img, np.float32) / 255
    a = arr[..., 3]
    # doorway: enclosed hole in the lower half becomes dark interior card (window holes stay transparent)
    import cv2
    n, lab, st, cen = cv2.connectedComponentsWithStats((a < 0.5).astype(np.uint8), 4)
    Hh, Ww = a.shape
    for i in range(1, n):
        x, y, w_, h_, area = st[i]
        if x > 0 and y > 0 and x + w_ < Ww and y + h_ < Hh and cen[i][1] > Hh * 0.5 and area > 2000:
            m = cv2.dilate((lab == i).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
            yy = (np.arange(Hh)[:, None] - y) / max(h_, 1)
            shade = np.clip(0.10 + 0.05 * yy, 0, 1)
            base = np.dstack([shade * 1.05, shade * 0.92, shade * 1.15]) * np.ones((Hh, Ww, 1))
            fill = m & (a < 0.98)
            arr[..., :3][fill] = arr[..., :3][fill] * a[fill][:, None] + base[fill] * (1 - a[fill][:, None])
            a[fill] = 1.0
    arr[..., 3] = a
    img = Image.fromarray((np.clip(arr, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA")
    x0, y0, x1, y1 = P.bbox(a)
    img = img.crop((x0, y0, x1, y1))
    arr = arr[y0:y1, x0:x1]
    w = x1 - x0
    red = (arr[..., 0] > 0.5) & (arr[..., 1] < 0.35) & (arr[..., 2] < 0.32) & (arr[..., 3] > 0.5)
    cols = red.sum(axis=0)
    lo, hi = int(w * 0.35), int(w * 0.65)
    seam = int(ov.get("seam", lo + int(np.argmax(cols[lo:hi]))))
    print("seam at", seam, "of", w)
    W, H, m = 768, 1024, 24
    left = img.crop((0, 0, seam + 3, img.height))
    right = img.crop((seam - 3, 0, w, img.height))
    s = min((W - 2 * m) / max(left.width, right.width), (H - 2 * m) / img.height)
    for half, stem, side in [(left, "house-left", "L"), (right, "house-right", "R")]:
        h2 = half.resize((round(half.width * s), round(half.height * s)), Image.LANCZOS)
        can = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        x = W - m - h2.width if side == "L" else m
        can.paste(h2, (x, H - m - h2.height))
        can.save(P.PROC / "01" / f"{stem}.png")
        P.finish("01", row("01", stem), can, True)


if __name__ == "__main__":
    {"backs": backs, "fans": fans, "split01": split01}[sys.argv[1]]()
