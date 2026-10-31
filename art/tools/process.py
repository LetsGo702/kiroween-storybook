"""Cut, clean, fit and export ledger layers.

usage: python art/tools/process.py <spread> [stem ...]      (spread: shared, 01..08)
raw:     art/source/<spread>/<stem>.png
master:  art/processed/<spread>/<stem>.png  (lossless, straight alpha)
export:  site/assets/<spread>/<stem>.webp and <stem>@phone.webp
meta:    art/processed/<spread>/<stem>.json (read by manifest.py)
"""
import json, os, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
import cv2

sys.path.insert(0, str(Path(__file__).parent))
from layers import SPREADS

REPO = Path(__file__).resolve().parents[2]
SRC, PROC, OUT = REPO / "art/source", REPO / "art/processed", REPO / "site/assets"
OVERRIDES = json.loads((Path(__file__).parent / "overrides.json").read_text()) if (Path(__file__).parent / "overrides.json").exists() else {}

_sess = {}
def rembg_alpha(img, model="birefnet-general"):
    from rembg import remove, new_session
    if model not in _sess:
        os.environ["U2NET_HOME"] = str(Path.home() / ".rembg/models" / model)
        _sess[model] = new_session(model)
    out = remove(img.convert("RGB"), session=_sess[model], only_mask=True, post_process_mask=False)
    return np.asarray(out.convert("L"), dtype=np.float32) / 255.0


def border_bg(rgb):
    b = np.concatenate([rgb[:8].reshape(-1, 3), rgb[-8:].reshape(-1, 3), rgb[:, :8].reshape(-1, 3), rgb[:, -8:].reshape(-1, 3)])
    return np.median(b, axis=0)


def color_to_alpha(rgb, bg):
    """GIMP-style colour-to-alpha against bg (0..1 floats)."""
    eps = 1e-4
    a = np.zeros(rgb.shape[:2], np.float32)
    for c in range(3):
        x, b = rgb[..., c], bg[c]
        ac = np.where(x < b, (b - x) / max(b, eps), (x - b) / max(1 - b, eps))
        a = np.maximum(a, ac)
    a = np.clip(a, 0, 1)
    col = (rgb - bg) / np.maximum(a, eps)[..., None] + bg
    return np.clip(col, 0, 1), a


def key_alpha(rgb, bg, lo=0.035, hi=0.10):
    """Opaque art with near-background areas keyed out (soft ramp on colour distance)."""
    d = np.abs(rgb - bg).max(axis=2)
    return np.clip((d - lo) / (hi - lo), 0, 1)


def unmix(rgb, a, bg):
    """Remove background colour bleeding from semi-transparent edge pixels."""
    am = np.maximum(a, 1e-3)[..., None]
    out = (rgb - (1 - am) * bg) / am
    m = (a > 0.02) & (a < 0.98)
    rgb = rgb.copy()
    rgb[m] = np.clip(out[m], 0, 1)
    return rgb


def bleed(rgb, a, iters=6):
    """Dilate colour into transparent area so filtering never shows halos."""
    rgb = rgb.copy()
    known = a > 0.5
    for _ in range(iters):
        k = known.astype(np.float32)
        s = cv2.blur(rgb * k[..., None], (5, 5))
        w = cv2.blur(k, (5, 5))
        fill = (~known) & (w > 0)
        rgb[fill] = s[fill] / w[fill][:, None]
        known = known | fill
    return rgb


def bbox(a, t=0.03):
    ys, xs = np.where(a > t)
    if len(xs) == 0:
        return 0, 0, a.shape[1], a.shape[0]
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def cover(img, W, H):
    w, h = img.size
    s = max(W / w, H / h)
    img = img.resize((round(w * s), round(h * s)), Image.LANCZOS)
    x, y = (img.width - W) // 2, (img.height - H) // 2
    return img.crop((x, y, x + W, y + H))


def fit(img, W, H, anchor="bottom", margin=None, hfrac=1.0):
    """Fit RGBA content (already trimmed) into WxH canvas without stretching."""
    m = margin if margin is not None else max(4, round(min(W, H) * 0.025))
    s = min((W - 2 * m) / img.width, (H - 2 * m) * hfrac / img.height)
    nw, nh = max(1, round(img.width * s)), max(1, round(img.height * s))
    img = img.resize((nw, nh), Image.LANCZOS)
    can = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    x = (W - nw) // 2
    y = H - m - nh if anchor == "bottom" else (H - nh) // 2
    if anchor == "br":  # bleeds off the bottom-right corner
        x, y = W - nw, H - nh
    can.paste(img, (x, y))
    return can, (x, y, nw, nh)


def prose_clear(img, left_page=False):
    """Fade any paint out of the left-leaf prose safe zone (x 8-40%, y 38-84% of the spread), with a ragged wash edge."""
    W, H = img.size
    m = np.zeros((H, W), np.float32)
    x0, x1, y0, y1 = int(W * 0.05), int(W * 0.43), int(H * 0.33), int(H * 0.89)
    if left_page:  # clear the whole left leaf, ragged wash edge just left of the gutter
        x0, x1, y0, y1 = -200, int(W * 0.44), -200, H + 200
        m = np.zeros((H + 400, W + 400), np.float32)
        m[0:H + 400, 0:x1 + 200] = 1
        m = m[200:H + 200, 200:W + 200]
    else:
        m[y0:y1, x0:x1] = 1
    rng = np.random.default_rng(7)
    noise = cv2.GaussianBlur(rng.random((H, W)).astype(np.float32), (0, 0), 18)
    noise = (noise - noise.min()) / (noise.max() - noise.min() + 1e-6)
    m = cv2.GaussianBlur(m, (0, 0), 40)
    m = np.clip((m - 0.35 + (noise - 0.5) * 0.5) * 3.0, 0, 1)
    arr = np.asarray(img).astype(np.float32)
    arr[..., 3] *= (1 - m)
    return Image.fromarray(arr.astype(np.uint8), "RGBA")


def to_rgba(rgb, a):
    arr = np.dstack([np.clip(rgb, 0, 1), np.clip(a, 0, 1)])
    return Image.fromarray((arr * 255 + 0.5).astype(np.uint8), "RGBA")


def save_webp(img, path, alpha):
    path.parent.mkdir(parents=True, exist_ok=True)
    if alpha:
        img.save(path, "WEBP", quality=OVERRIDES.get("_quality", 85), method=6, alpha_quality=90, exact=False)
    else:
        img.convert("RGB").save(path, "WEBP", quality=OVERRIDES.get("_quality", 85), method=6)


def process(spread, row):
    lid, stem, W, H, mode, band, hinge, note = row
    ov = OVERRIDES.get(f"{spread}/{stem}", {})
    mode = ov.get("mode", mode)
    src = SRC / spread / f"{stem}.png"
    if mode in ("derived", "split", "sheet"):
        return None
    if not src.exists():
        print("MISSING", src)
        return None
    out, alpha = prepare(src, mode, ov, W, H, hinge)
    mp = PROC / spread / f"{stem}.png"
    mp.parent.mkdir(parents=True, exist_ok=True)
    out.save(mp)
    return finish(spread, row, out, alpha)


def prepare(src, mode, ov, W=None, H=None, hinge="flat", fit_it=True):
    im = Image.open(src)
    has_alpha = im.mode in ("RGBA", "LA") and np.asarray(im.convert("RGBA"))[..., 3].min() < 200
    im = im.convert("RGBA")
    arr = np.asarray(im, dtype=np.float32) / 255.0
    rgb, a0 = arr[..., :3], arr[..., 3]
    bg = np.array(ov["bg"], np.float32) if "bg" in ov else (border_bg(rgb) if not has_alpha else np.array([1.0, 1.0, 1.0]))
    full = (W, H) in [(2048, 1024), (2048, 1536)] or mode == "opaque" or ov.get("cover")
    if not fit_it:
        full = False

    if mode == "opaque":
        out = cover(im.convert("RGB"), W, H).convert("RGBA")
        alpha = False
    else:
        alpha = True
        if mode == "screen":  # light painted on black -> additive layer: alpha = brightness
            a = np.clip((rgb.max(axis=2) - 0.04) / 0.96, 0, 1)
            col = np.clip(rgb / np.maximum(a, 1e-3)[..., None], 0, 1)
        elif mode == "print":
            if bg.min() > 0.95:
                bg = np.array([1.0, 1.0, 1.0], np.float32)
            col, a = color_to_alpha(rgb, bg)
            # paper-grain noise floor measured on the border strips
            strips = [a[:16], a[-16:], a[:, :16], a[:, -16:]]
            noise = min(float(np.percentile(s, 99.5)) for s in strips)  # cleanest side
            fl = ov.get("floor", min(0.15, max(0.04, noise + 0.03)))
            a = cv2.GaussianBlur(a, (0, 0), 0.8) if ov.get("smooth", True) else a
            a = np.clip((a - fl) / (1 - fl), 0, 1)
            print(f"  print floor {fl:.3f}")
        elif mode == "key":
            col, a = rgb, key_alpha(rgb, bg, *ov.get("key", [0.035, 0.10]))
            col = unmix(col, a, bg)
        else:  # cut
            if has_alpha and ov.get("model"):  # re-isolate a generator cutout with a rembg model (halo fix)
                white = Image.new("RGBA", im.size, (255, 255, 255, 255)); white.alpha_composite(im)
                wrgb = np.asarray(white.convert("RGB"), np.float32) / 255
                a = np.minimum(rembg_alpha(white.convert("RGB"), ov["model"]), a0)
                if ov.get("erode"):
                    a = cv2.erode(a, np.ones((3, 3), np.uint8), iterations=int(ov["erode"]))
                col = rgb  # generator colours are straight (un-matted); keep them
            elif has_alpha:
                a = a0
                col = rgb
            else:
                a = rembg_alpha(im, ov.get("model", "birefnet-general"))
                if ov.get("holes", True) and bg.min() > 0.9:  # white bg: also key out pure-white holes
                    a = np.minimum(a, key_alpha(rgb, bg, 0.03, 0.07))
                col = unmix(rgb, a, bg)
            a = np.where(a < 0.04, 0, a)
            # remove tiny islands
            n, lab, stats, _ = cv2.connectedComponentsWithStats((a > 0.1).astype(np.uint8), 8)
            minarea = ov.get("minarea", 0.0005) * a.size
            for i in range(1, n):
                if stats[i, cv2.CC_STAT_AREA] < minarea:
                    a[lab == i] = 0
        col = bleed(col, a)
        img = to_rgba(col, a)
        if ov.get("rot"):
            img = img.rotate(float(ov["rot"]), resample=Image.BICUBIC, expand=True)
            a = np.asarray(img)[..., 3].astype(np.float32) / 255
        if not fit_it:
            return img, alpha
        if full:
            out = cover(img, W, H)
            if (W, H) == (2048, 1024) and ov.get("prose_clear", True):
                out = prose_clear(out, ov.get("left_page", True))
        else:
            x0, y0, x1, y1 = bbox(a)
            img = img.crop((x0, y0, x1, y1))
            anchor = ov.get("anchor", "bottom" if hinge in ("B", "V", "F", "ridge", "elbow") else "center")
            out, _ = fit(img, W, H, anchor, ov.get("margin"), ov.get("hfrac", 1.0))
    return out, alpha


def finish(spread, row, out, alpha):
    lid, stem, W, H, mode, band, hinge, note = row
    (PROC / spread).mkdir(parents=True, exist_ok=True)
    save_webp(out, OUT / spread / f"{stem}.webp", alpha)
    ph = out.resize((max(1, W // 2), max(1, H // 2)), Image.LANCZOS)
    save_webp(ph, OUT / spread / f"{stem}@phone.webp", alpha)
    a = np.asarray(out)[..., 3].astype(np.float32) / 255 if alpha else np.ones((H, W))
    x0, y0, x1, y1 = bbox(a)
    meta = {"content": [int(x0), int(y0), int(x1 - x0), int(y1 - y0)]}
    (PROC / spread / f"{stem}.json").write_text(json.dumps(meta))
    print(f"ok {spread}/{stem} {W}x{H} alpha={alpha} content={meta['content']} "
          f"{(OUT / spread / f'{stem}.webp').stat().st_size // 1024}KB")
    return meta


if __name__ == "__main__":
    spread = sys.argv[1]
    only = set(sys.argv[2:])
    for row in SPREADS[spread]:
        if only and row[1] not in only:
            continue
        process(spread, row)
