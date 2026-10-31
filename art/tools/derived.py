"""Derived layers: 03f-h blank house backs (from approved fronts) and 04k/l low-tier fan composites.

usage: python art/tools/derived.py backs|fans
"""
import sys, math, json
from pathlib import Path
import numpy as np
import cv2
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


def _wobble(d, pts, rng, fill, width=1, jit=0.8, seg=6):
    """Hand-drawn pencil polyline: subdivide and jitter."""
    out = []
    for (xa, ya), (xb, yb) in zip(pts, pts[1:]):
        n = max(2, int(math.hypot(xb - xa, yb - ya) / seg))
        for k in range(n):
            t = k / n
            out.append((xa + (xb - xa) * t + rng.normal(0, jit), ya + (yb - ya) * t + rng.normal(0, jit)))
    out.append(pts[-1])
    d.line(out, fill=fill, width=width, joint="curve")


def backs():
    """03f-h: finished blank card backs registered to the approved fronts (mount on the rotateY(180deg) face).
    Blank cream reverse + paper fibres, faint mirrored bleed-through of the front ink (file is unmirrored, the
    3D flip mirrors it), darker torn core on the cut edge, graphite score line on the hinge side, construction
    lines, a glue tab with dotted fold at the foot, printer's registration marks, and one tiny pencil scribble."""
    src = P.PROC / "shared/card-back-2.png"
    tex = Image.open(src if src.exists() else P.PROC / "shared/card-back.png").convert("RGB")
    scribbles = {"back-A": "window", "back-B": "arms", "back-C": "knocks"}
    for n, (front, back) in enumerate([("house-A", "back-A"), ("house-B", "back-B"), ("house-C", "back-C")]):
        rng = np.random.default_rng(11 + n)
        f = Image.open(P.PROC / "03" / f"{front}.png").convert("RGBA")
        W, H = f.size
        K = 2  # supersample
        WW, HH = W * K, H * K
        fa = f.resize((WW, HH), Image.LANCZOS)
        a = np.asarray(fa.getchannel("A"), np.float32) / 255
        frgb = np.asarray(fa.convert("RGB"), np.float32) / 255
        # base stock: tile, offset per house so the grain differs
        base = tile(tex.rotate(90 * n), WW + 512, HH + 512).crop((97 * n, 53 * n, 97 * n + WW, 53 * n + HH))
        arr = np.asarray(base, np.float32) / 255
        # low-frequency tone so it is not a flat fill
        lf = cv2.GaussianBlur(rng.random((HH, WW)).astype(np.float32), (0, 0), 60)
        lf = (lf - lf.mean()) / (lf.std() + 1e-6)
        arr *= (1 + 0.025 * lf)[..., None]
        # bleed-through of the front: faint plum ghost of the ink, warm ghost of the amber window
        lum = frgb @ np.array([0.3, 0.59, 0.11], np.float32)
        ink = cv2.GaussianBlur(np.clip(0.85 - lum, 0, 1), (0, 0), 3.5)
        arr = arr * (1 - 0.13 * ink[..., None]) + np.array([0.32, 0.27, 0.37]) * 0.13 * ink[..., None]
        warm = np.clip((frgb[..., 0] - frgb[..., 2]) - 0.35, 0, 1) * (frgb[..., 0] > 0.6)
        warm = cv2.GaussianBlur(warm.astype(np.float32), (0, 0), 6)
        arr = arr * (1 - 0.18 * warm[..., None]) + np.array([0.93, 0.70, 0.36]) * 0.18 * warm[..., None]
        # darker torn core on the cut edge, with fibrous noise
        core = cv2.erode((a > 0.5).astype(np.uint8), np.ones((9, 9), np.uint8)).astype(np.float32)
        rim = np.clip(a - cv2.GaussianBlur(core, (0, 0), 1.5), 0, 1)
        fib = cv2.GaussianBlur(rng.random((HH, WW)).astype(np.float32), (0, 0), 1.2)
        rim = rim * (0.6 + 0.8 * fib)
        arr = arr * (1 - 0.5 * rim[..., None]) + np.array([0.52, 0.44, 0.37]) * 0.5 * rim[..., None]
        img = Image.fromarray((np.clip(arr, 0, 1) * 255).astype(np.uint8)).convert("RGBA")
        ov = Image.new("RGBA", (WW, HH), (0, 0, 0, 0))
        d = ImageDraw.Draw(ov)
        x0, y0, x1, y1 = P.bbox(a)
        inside = lambda x, y: 0 <= int(y) < HH and 0 <= int(x) < WW and a[int(y), int(x)] > 0.9
        # paper fibres
        for _ in range(140):
            x, y = rng.uniform(x0, x1), rng.uniform(y0, y1)
            if not inside(x, y):
                continue
            ang, L = rng.uniform(0, math.pi), rng.uniform(6, 22)
            c = (250, 244, 230, 90) if rng.random() < 0.6 else (150, 135, 120, 55)
            _wobble(d, [(x, y), (x + L * math.cos(ang), y + L * math.sin(ang))], rng, c, 1, 0.9, 4)
        pencil = (95, 90, 98, 120)
        faint = (110, 104, 112, 60)
        hinge = row("03", back)[6]
        # graphite score line on the hinge side (dashed, ruler-ish)
        # x of the score line: a straight ruler line 30px inside the hinge-side edge (median edge over the walls)
        rows_ = [np.nonzero(a[yy] > 0.9)[0] for yy in range(int(y0 + (y1 - y0) * 0.35), int(y1 - 80), 8)]
        edges = [r_[0] if hinge == "L" else r_[-1] for r_ in rows_ if len(r_)]
        sx = (np.percentile(edges, 90) + 30) if hinge == "L" else (np.percentile(edges, 10) - 30)
        y = y0 + (y1 - y0) * 0.25
        while y < y1 - 70:
            L = rng.uniform(14, 22)
            if inside(sx, y) and inside(sx, y + L):
                _wobble(d, [(sx, y), (sx + rng.normal(0, 0.6), y + L)], rng, (80, 76, 86, 150), 3, 0.4)
            y += L + rng.uniform(6, 9)
        # construction lines: centre line + two floor lines + a diagonal brace, very faint, overshooting
        cx = (x0 + x1) / 2
        _wobble(d, [(cx, y0 + 40), (cx + 3, y1 - 40)], rng, faint, 1, 0.5, 10)
        for fy in (0.42, 0.68):
            yy = y0 + (y1 - y0) * fy
            _wobble(d, [(x0 + 20, yy), (x1 - 20, yy + rng.normal(0, 3))], rng, faint, 1, 0.5, 10)
        _wobble(d, [(x0 + 40, y1 - 120), (x1 - 60, y0 + (y1 - y0) * 0.45)], rng, (110, 104, 112, 40), 1, 0.6, 10)
        # glue tab at the foot: dotted fold line + slightly glossy, hatched glue patch
        ty = y1 - 58
        tw = (x1 - x0) * 0.42
        tx0, tx1 = cx - tw / 2, cx + tw / 2
        for xx in np.arange(tx0, tx1, 9):
            if inside(xx, ty):
                d.line([(xx, ty), (xx + 4, ty)], fill=pencil, width=2)
        poly = [(tx0 + 6, ty + 4), (tx1 - 6, ty + 4), (tx1 - 18, y1 - 14), (tx0 + 18, y1 - 14)]
        d.polygon(poly, fill=(205, 178, 122, 120))
        for k in range(int(tx0) + 10, int(tx1) - 10, 11):
            _wobble(d, [(k, ty + 8), (k + 12, y1 - 18)], rng, (140, 112, 76, 110), 1, 0.4)
        _wobble(d, poly + [poly[0]], rng, (95, 86, 88, 160), 2, 0.6)
        # printer's registration marks (soot, with a slightly mis-registered vermilion twin)
        for (mx, my) in [(x0 + 34, y0 + (y1 - y0) * 0.2), (x1 - 34, y0 + (y1 - y0) * 0.2), (x1 - 34, y1 - 110)]:
            if not inside(mx, my) or not inside(mx, my - 22):
                mx = cx + (mx - cx) * 0.6
            for off, col in [((0, 0), (40, 34, 44, 120)), ((2.5, -1.5), (182, 64, 55, 95))]:
                ox, oy = mx + off[0], my + off[1]
                d.ellipse([ox - 9, oy - 9, ox + 9, oy + 9], outline=col, width=2)
                d.line([(ox - 16, oy), (ox + 16, oy)], fill=col, width=2)
                d.line([(ox, oy - 16), (ox, oy + 16)], fill=col, width=2)
        # one small hidden pencil scribble that fits the story
        kind = scribbles[back]
        sx0, sy0 = cx - 40 + rng.normal(0, 6), y0 + (y1 - y0) * 0.55
        sc = (85, 80, 90, 105)
        if kind == "window":  # the little square window, scribbled in
            _wobble(d, [(sx0, sy0), (sx0 + 38, sy0 - 2), (sx0 + 40, sy0 + 36), (sx0 + 1, sy0 + 38), (sx0, sy0)], rng, sc, 2)
            _wobble(d, [(sx0 + 20, sy0), (sx0 + 21, sy0 + 37)], rng, sc, 1)
            _wobble(d, [(sx0, sy0 + 18), (sx0 + 40, sy0 + 19)], rng, sc, 1)
            for k in range(6):
                _wobble(d, [(sx0 + 3 + k * 6, sy0 + 3), (sx0 + 3 + k * 6 - 4, sy0 + 15)], rng, (85, 80, 90, 60), 1)
        elif kind == "arms":  # the arms-raised figure from every upstairs window
            hx, hy = sx0 + 20, sy0
            d.ellipse([hx - 6, hy - 6, hx + 6, hy + 6], outline=sc, width=2)
            _wobble(d, [(hx, hy + 6), (hx, hy + 34)], rng, sc, 2)
            _wobble(d, [(hx - 16, hy - 10), (hx, hy + 14), (hx + 16, hy - 10)], rng, sc, 2)
            _wobble(d, [(hx - 10, hy + 52), (hx, hy + 34), (hx + 10, hy + 52)], rng, sc, 2)
        else:  # three knocks: three tally strokes with a small arc each
            for k in range(3):
                bx = sx0 + k * 16
                _wobble(d, [(bx, sy0), (bx + 2, sy0 + 26)], rng, sc, 2)
                d.arc([bx - 7, sy0 - 12, bx + 9, sy0 - 2], 200, 340, fill=(85, 80, 90, 70), width=1)
        img.alpha_composite(ov)
        img = img.resize((W, H), Image.LANCZOS)
        out = Image.merge("RGBA", (*img.convert("RGB").split(), f.getchannel("A")))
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


def nibback():
    """07c-back: Nib from behind, scaled/placed onto nib-free's content box (same height, baseline, centre)."""
    img, _ = P.prepare(P.SRC / "07/nib-back.png", "cut", P.OVERRIDES.get("07/nib-back", {}), fit_it=False)
    a = np.asarray(img.getchannel("A"), np.float32) / 255
    img = img.crop(P.bbox(a))
    fx, fy, fw, fh = json.loads((P.PROC / "07/nib-free.json").read_text())["content"]
    s = fh / img.height
    img = img.resize((round(img.width * s), fh), Image.LANCZOS)
    can = Image.new("RGBA", (512, 768), (0, 0, 0, 0))
    can.alpha_composite(img, (max(0, round(fx + fw / 2 - img.width / 2)), fy))
    can.save(P.PROC / "07/nib-back.png")
    P.finish("07", row("07", "nib-back"), can, True)


def moths():
    """G13: split the generated row of four moths into a 512x128 sheet of 128x128 frames (same scale for all)."""
    img, _ = P.prepare(P.SRC / "shared/moths.png", "cut", P.OVERRIDES.get("shared/moths", {}), fit_it=False)
    q = img.width // 4
    crops = []
    for i in range(4):
        c = img.crop((i * q, 0, (i + 1) * q, img.height))
        a = np.asarray(c.getchannel("A"), np.float32) / 255
        crops.append(c.crop(P.bbox(a)))
    s = min(116 / max(c.width, c.height) for c in crops)
    sheet = Image.new("RGBA", (512, 128), (0, 0, 0, 0))
    for i, c in enumerate(crops):
        c = c.resize((max(1, round(c.width * s)), max(1, round(c.height * s))), Image.LANCZOS)
        sheet.alpha_composite(c, (i * 128 + (128 - c.width) // 2, (128 - c.height) // 2))
    sheet.save(P.PROC / "shared/moths.png")
    P.finish("shared", row("shared", "moths"), sheet, True)


SHEETS = {  # stem: (spread, n frames, cell w, cell h, unused, anchor)  anchor: 'bottom' = feet on a shared baseline
    "moths": ("shared", 4, 128, 128, "cut", "center"),
    "bats": ("hw", 4, 128, 128, "cut", "center"),
    "crow-perched": ("hw", 3, 256, 256, "cut", "bottom"),
    "crow-flying": ("hw", 3, 256, 256, "cut", "center"),
    "ghost-wisp": ("hw", 3, 192, 192, "cut", "center"),
    "flame": ("hw", 3, 64, 96, "cut", "bottom"),
    "cat": ("hw", 3, 192, 256, "cut", "bottom"),
    "leaves": ("hw", 6, 96, 96, "cut", "center"),
    "dust": ("intro", 3, 256, 256, "cut", "center"),
}
SHEET_PAD = 8  # minimum empty px around every figure inside its cell


def _blobs(alpha, n):
    m = cv2.dilate((alpha > 0.15).astype(np.uint8), np.ones((7, 7), np.uint8))
    k, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
    ids = sorted(range(1, k), key=lambda i: -st[i, cv2.CC_STAT_AREA])[:n]
    return lab, st, sorted(ids, key=lambda i: st[i, cv2.CC_STAT_LEFT])


def sheet(stem):
    """Row of n poses -> strip of n fixed cells (cell i at x = i*cellW). Each figure is isolated on its own with
    rembg birefnet-massive (run per figure crop, masked to that figure's blob so no neighbour can leak in),
    edge colour unmixed from the white/transparent ground, one shared scale for all frames, >= SHEET_PAD px
    empty padding inside every cell, and the anchor (baseline or centre) at the same cell position each frame."""
    sp, n, fw, fh, _mode, anchor = SHEETS[stem]
    raw = Image.open(P.SRC / sp / f"{stem}.png").convert("RGBA")
    ra = np.asarray(raw.getchannel("A"), np.float32) / 255
    white = Image.new("RGBA", raw.size, (255, 255, 255, 255)); white.alpha_composite(raw)
    rgbw = white.convert("RGB")
    if ra.min() < 0.5:   # generator gave real alpha: find figures from it
        locate = ra
    else:                # opaque on white: find figures with a quick general pass
        locate = P.rembg_alpha(rgbw, "birefnet-general")
    lab, st, ids = _blobs(locate, n)
    if len(ids) < n:
        raise SystemExit(f"{stem}: found {len(ids)} of {n} figures")
    crops = []
    for i in ids:
        x, y, w, h = st[i, :4]
        mg = 40
        x0, y0 = max(0, x - mg), max(0, y - mg)
        x1, y1 = min(raw.width, x + w + mg), min(raw.height, y + h + mg)
        sub = rgbw.crop((x0, y0, x1, y1))
        am = P.rembg_alpha(sub, "birefnet-massive")
        own = cv2.dilate((lab[y0:y1, x0:x1] == i).astype(np.uint8), np.ones((9, 9), np.uint8)).astype(np.float32)
        a = am * own
        a = np.where(a < 0.04, 0, a)
        if ra.min() < 0.5:  # generator alpha: intersect, and keep its straight (un-matted) colours
            a = np.minimum(a, ra[y0:y1, x0:x1])
            rgb = np.asarray(raw.crop((x0, y0, x1, y1)).convert("RGB"), np.float32) / 255
        else:
            rgb = P.unmix(np.asarray(sub, np.float32) / 255, a, np.array([1.0, 1.0, 1.0]))
        rgb = P.bleed(rgb, a)
        c = P.to_rgba(rgb, a)
        crops.append(c.crop(P.bbox(a)))
    pad = max(SHEET_PAD, round(min(fw, fh) * 0.06))
    s = min(min((fw - 2 * pad) / c.width, (fh - 2 * pad) / c.height) for c in crops)
    out = Image.new("RGBA", (fw * n, fh), (0, 0, 0, 0))
    frames = []
    for j, c in enumerate(crops):
        c = c.resize((max(1, round(c.width * s)), max(1, round(c.height * s))), Image.LANCZOS)
        cx = j * fw + (fw - c.width) // 2
        cy = fh - pad - c.height if anchor == "bottom" else (fh - c.height) // 2
        out.alpha_composite(c, (cx, cy))
        frames.append({"cell": [j * fw, 0, fw, fh], "content": [cx, cy, c.width, c.height]})
    # hard guarantee: nothing inside the padding band of any cell
    oa = np.asarray(out)[..., 3]
    for j in range(n):
        cell = oa[:, j * fw:(j + 1) * fw]
        band = np.ones_like(cell, bool); band[pad:fh - pad, pad:fw - pad] = False
        assert cell[band].max() == 0, f"{stem} frame {j} touches its padding"
    (P.PROC / sp).mkdir(parents=True, exist_ok=True)
    out.save(P.PROC / sp / f"{stem}.png")
    ap = [fw / 2, fh - pad] if anchor == "bottom" else [fw / 2, fh / 2]
    meta = {"count": n, "cellWidth": fw, "cellHeight": fh, "padding": pad, "anchor": anchor, "anchorInCell": ap,
            "layout": "horizontal strip, frame i occupies [i*cellWidth, 0, cellWidth, cellHeight]; no overlap",
            "frames": frames}
    (P.PROC / sp / f"{stem}.frames.json").write_text(json.dumps(meta))
    P.finish(sp, row(sp, stem), out, True)


if __name__ == "__main__":
    if sys.argv[1] == "sheets":
        for s_ in (sys.argv[2:] or list(SHEETS)):
            sheet(s_)
        sys.exit()
    {"backs": backs, "fans": fans, "split01": split01, "nibback": nibback, "moths": moths}[sys.argv[1]]()
