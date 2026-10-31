"""Halo check for exported cutouts: share of semi-transparent fringe pixels that are near-white (a white matte halo)
or near-black (dark matte). python art/tools/halo_check.py [spread ...]  -> prints offenders worst first."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
from layers import SPREADS
import process as P

rows = []
for sp in (sys.argv[1:] or list(SPREADS)):
    for r in SPREADS[sp]:
        stem, mode = r[1], r[4]
        if mode in ("opaque", "screen", "print"):
            continue
        f = P.OUT / sp / f"{stem}.webp"
        if not f.exists():
            continue
        x = np.asarray(Image.open(f).convert("RGBA"), np.float32) / 255
        a = x[..., 3]
        fr = (a > 0.05) & (a < 0.6)
        if fr.sum() < 50:
            continue
        mn, mx = x[..., :3].min(2), x[..., :3].max(2)
        white = float(((mn > 0.86) & fr).sum() / fr.sum())
        dark = float(((mx < 0.08) & fr).sum() / fr.sum())
        rows.append((max(white, dark), sp, stem, white, dark, int(fr.sum())))
for s, sp, stem, w, d, n in sorted(rows, reverse=True)[:25]:
    print(f"{sp}/{stem}: white-halo {w:.1%} dark-halo {d:.1%} (fringe px {n})")
