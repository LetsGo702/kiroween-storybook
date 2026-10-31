"""Write site/assets/manifest.json from the ledger + processed meta. usage: python art/tools/manifest.py"""
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from layers import SPREADS, Z, REUSE
import process as P
from derived import SHEETS
from hw_place import P as PLACE
from chars import manifest_section as chars_section

FOLD = {
    "flat": "printed flat on the receiving plane; no fold",
    "none": "no hinge (shared texture / skin)",
    "B": "bottom-centre hinge: lies flat on the page, rises to upright with scroll (angle -82deg * smoothstep)",
    "L": "left-edge hinge: swings about a vertical axis at the content's left edge",
    "R": "right-edge hinge: swings about a vertical axis at the content's right edge",
    "V": "V-fold half: hinge is the central seam edge, bottom glue tab fixed to the leaf",
    "F": "rib-fan blade: rotates about the shared low root pivot to 12/28/44/60/76deg (blade 1..5)",
    "linked": "concertina segment: tread/riser chain with alternating hinge direction, reused x7",
    "ridge": "roof ridge: hinges along the top centre line, rises overhead",
    "elbow": "limb: pivot at the elbow end that overlaps the body",
}
SPECIAL_PIVOT = {
    "01/house-left": ("right", "bottom"), "01/house-right": ("left", "bottom"),
    "04/fan-L-low": ("right", "bottom"), "04/fan-R-low": ("left", "bottom"),
    "06/roof": ("center", "top"), "02/nib-forearm": ("left", "top"),
}


def pivot(key, hinge, c, W, H):
    x, y, w, h = c
    px, py = {"B": ("center", "bottom"), "F": ("center", "bottom"), "L": ("left", "center"),
              "R": ("right", "center"), "ridge": ("center", "top"), "elbow": ("left", "top")}.get(hinge, ("center", "center"))
    px, py = SPECIAL_PIVOT.get(key, (px, py))
    fx = {"left": x, "center": x + w / 2, "right": x + w}[px] / W
    fy = {"top": y, "center": y + h / 2, "bottom": y + h}[py] / H
    return [round(fx, 4), round(fy, 4)]


def main():
    CH, PL = chars_section()
    layers, total, phone = [], 0, 0
    for spread, rows in SPREADS.items():
        for lid, stem, W, H, mode, band, hinge, note in rows:
            key = f"{spread}/{stem}"
            meta_p = P.PROC / spread / f"{stem}.json"
            f = P.OUT / spread / f"{stem}.webp"
            fp = P.OUT / spread / f"{stem}@phone.webp"
            if not (meta_p.exists() and f.exists()):
                continue
            meta = json.loads(meta_p.read_text())
            total += f.stat().st_size
            phone += fp.stat().st_size
            alpha = mode != "opaque"
            layers.append({
                "spread": spread, "id": lid, "stem": stem,
                "file": f"{spread}/{stem}.webp", "phone": f"{spread}/{stem}@phone.webp",
                "width": W, "height": H, "phoneWidth": W // 2, "phoneHeight": H // 2,
                "alpha": alpha, "band": band, "z": Z.get(band),
                "hinge": hinge, "fold": FOLD.get(hinge, "back face: same registration as its front; mount on the rotateY(180deg) side") if band != "reverse" else
                    "reverse face of " + {"back-A": "house-A", "back-B": "house-B", "back-C": "house-C"}[stem] + ": same canvas registration as the front; mount on the rotateY(180deg) back face",
                "pivot": pivot(key, hinge, meta["content"], W, H),
                "content": meta["content"],
                "bytes": f.stat().st_size, "phoneBytes": fp.stat().st_size,
                "note": note,
            })
    man = {
        "version": 1,
        "designSpace": [2048, 1024],
        "notes": "Canvas sizes follow docs/DESIGN.md section 5. 'content' is the opaque bounding box [x,y,w,h] in canvas px; "
                 "'pivot' is normalised [x,y] in canvas space derived from the hinge type; 'z' is the D-band depth in design px. "
                 "Phone files are exactly half size. Layer order within a spread = ledger row order (back to front).",
        "reuse": REUSE,
        "totals": {"desktopBytes": total, "phoneBytes": phone, "layers": len(layers)},
        "layers": layers,
        "frames": {f"{sp}/{st}": json.loads((P.PROC / sp / f"{st}.frames.json").read_text())
                   for st, (sp, *_r) in SHEETS.items() if (P.PROC / sp / f"{st}.frames.json").exists()},
        "placements": PLACE,
        "characters": CH,
        "kiroween": {"plates": PL, "intro": ["kiro", "mini-skeleton", "mini-mummy", "mini-frank", "mini-cat", "mini-witch"],
                     "end": ["kiro", "mini-skeleton", "mini-mummy", "mini-frank", "mini-cat", "mini-witch"],
                     "note": "see docs/INTRO.md (Kiro beats) and docs/ENDING.md"},
        "flat": [{"spread": f"0{i}", "file": f"flat/F0{i}.webp", "width": 1024, "height": 512,
                  "portrait": f"flat/F0{i}-portrait.webp", "portraitWidth": 768, "portraitHeight": 1024,
                  "note": "fully open composite for no-JS / loading / low tier / reduced motion; portrait = right-leaf crop centred on the pop-up"}
                 for i in range(1, 9) if (P.OUT / f"flat/F0{i}.webp").exists()],
    }
    (P.OUT / "manifest.json").write_text(json.dumps(man, indent=1))
    print(f"{len(layers)} layers, desktop {total/1e6:.2f} MB, phone {phone/1e6:.2f} MB")


if __name__ == "__main__":
    main()
