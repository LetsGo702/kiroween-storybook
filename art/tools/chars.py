"""Pick-up-and-place Halloween characters + Kiro ghosts: spec, Codex prompt batches and sheet processing.

python art/tools/chars.py prompts            -> art/prompts/chars_<char>.txt (one Codex batch per character)
python art/tools/chars.py build [char ...]    -> site/assets/chars/<char>-<anim>.webp (+@phone), frames meta
Each animation is generated as ONE image with the poses in a single row; frames are split by empty column gaps
(so separate bits like stars, bubbles, '!' puffs or loose bones stay with their pose), isolated with rembg
birefnet-massive per frame, and laid into fixed cells (>= 8 px padding, one shared scale). Vertical positions are
kept relative to the shared ground line of the source row, so hops, bobs and collapses survive; cells share a
baseline at cellHeight - padding.
"""
import json, sys
from pathlib import Path
import numpy as np
import cv2
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
import process as P

SP = "chars"
STYLE_NOTE = ("Same hand-drawn cut-paper storybook style as the attached references: crow-quill ink contour, "
              "watercolour wash, cream hand-cut paper edge around each figure. Cute and eerie (Goosebumps), no gore.")
ROW = ("CUTOUT landscape 1536x1024: exactly {n} poses of the SAME character in ONE horizontal row, left to right, "
       "evenly spaced with clear empty space between poses (poses never touch or overlap), all standing on the same "
       "invisible ground line, same size in every pose. {what}")

# char: dict(desc, spreads, scale (display height in design px), anims: [(anim, n, cellW, cellH, fps, loop, role, what)])
CHARS = {
    "skeleton": dict(
        desc="a small friendly cut-paper skeleton kid: cream bone pieces held with visible brass paper-fastener joints, "
             "big round skull with hollow soot eye holes and a goofy grin, tiny orange scarf",
        spreads=["03", "05", "08", "end"], scale=150,
        anims=[("walk", 8, 160, 224, 10, True, "idle", "A full walk cycle: 8 evenly timed walking poses, arms swinging, bones clacking."),
               ("held", 5, 160, 224, 10, True, "held", "Dangling as if lifted by the skull: wriggling and kicking its legs, bones rattling apart slightly with little motion ticks."),
               ("land", 6, 160, 224, 9, False, "land", "Dropped: (1) hits the ground, (2) collapses into a heap of loose bones with the skull on top, (3) heap with skull blinking, (4) bones hopping back together, (5) almost reassembled, (6) standing again with a sheepish grin.")]),
    "witch": dict(
        desc="a little witch in a tall crooked black pointed hat with an orange band, plum dress, striped stockings, "
             "green-grey skin, wild dark hair, on a twig broom",
        spreads=["01", "03", "04", "intro", "end"], scale=150,
        anims=[("fly", 6, 224, 160, 10, True, "idle", "Flying on her broom to the right: 6 poses with cape and hair streaming, broom bobbing up and down."),
               ("stir", 6, 192, 224, 8, True, "idle", "Standing behind a small black cauldron stirring with a long spoon, green bubbles rising and popping above it (bubbles in different spots each pose)."),
               ("held", 5, 192, 224, 8, True, "held", "Dangling by her collar, annoyed: arms crossed, tapping a foot in the air, hat knocked askew, then swatting with her broom."),
               ("land", 4, 192, 224, 8, False, "land", "Dropped: (1) thump on the ground sitting, (2) dizzy with little stars circling her head, (3) straightening her hat, (4) standing with hands on hips, huffy.")]),
    "ghost": dict(
        desc="a small round sheet ghost of cream paper with two big hollow soot eyes and a wavy tail",
        spreads=["02", "04", "05", "06"], scale=130,
        anims=[("float", 6, 160, 192, 6, True, "idle", "Floating and bobbing gently: 6 poses with the tail swishing left and right."),
               ("boo", 4, 160, 192, 8, False, "react", "Saying BOO: (1) puffing up, (2) arms out mouth wide (no letters), (3) biggest scare pose, (4) giggling."),
               ("held", 5, 160, 192, 10, True, "held", "Held up and spooked: eyes very wide, wobbling and shivering, a tiny ink '!' puff above its head in some poses."),
               ("land", 4, 160, 192, 8, False, "land", "Dropped: (1) squashed flat on landing, (2) bouncing up, (3) dizzy with little stars, (4) shaking itself off.")]),
    "cat": dict(
        desc="a skinny black cut-paper cat with glowing amber eyes and a long curly tail",
        spreads=["02", "05", "07", "intro"], scale=110,
        anims=[("walk", 8, 224, 160, 10, True, "idle", "A full side-view walk cycle to the right: 8 poses, tail up and curling."),
               ("hiss", 4, 224, 160, 8, False, "react", "Arched-back hiss: (1) alert, (2) back arching, (3) full arch with fur puffed and hissing mouth, (4) settling."),
               ("held", 5, 224, 160, 10, True, "held", "Lifted by the scruff: (1)-(3) flailing all four legs, (4) going limp, (5) dangling limp and grumpy with flat ears."),
               ("land", 4, 224, 160, 8, False, "land", "Dropped: (1) lands on its feet crouched, (2) shake-off with fur flying, (3) licking a paw, (4) sitting smug.")]),
    "mummy": dict(
        desc="a short chubby mummy wrapped in cream paper bandages with soot ink lines, one amber eye peeking out, arms forward",
        spreads=["05", "06", "08"], scale=150,
        anims=[("walk", 8, 160, 224, 8, True, "idle", "A slow shuffle walk to the right, arms out in front: 8 poses, one loose bandage end trailing."),
               ("held", 5, 160, 224, 8, True, "held", "Dangling by a bandage: the bandage unravels more in each pose, spinning slowly, eye looking worried."),
               ("land", 4, 160, 224, 8, False, "land", "Dropped: (1) plop in a heap of loose bandage, (2) dizzy stars, (3) re-wrapping itself, (4) standing tidy again.")]),
    "pumpkin": dict(
        desc="a small round jack-o'-lantern with a carved cheeky grin, a tiny candle flame glowing inside, curly stem",
        spreads=["01", "03", "07", "08"], scale=90,
        anims=[("hop", 6, 160, 192, 10, True, "idle", "Hopping in place: (1) squash, (2) launch, (3) highest in the air, (4) coming down, (5) landing squash, (6) settle; the inner glow flickers."),
               ("held", 4, 160, 192, 10, True, "held", "Held up, startled: its carved face flips to a big round O mouth with wide eyes, the inner flame flaring up out of the top, wobbling."),
               ("land", 4, 160, 192, 8, False, "land", "Dropped: (1) squashed wide, (2) bounce, (3) dizzy with stars and a crooked grin, (4) back to its grin.")]),
    "zombie-hand": dict(
        desc="a cute pale green-grey zombie hand with stitches and a little cuff of torn cloth, poking out of a mound of soil",
        spreads=["03", "07", "08"], scale=90,
        anims=[("pop", 6, 160, 192, 8, False, "idle", "Popping out of a small soil mound: (1) mound only, (2) fingertips, (3) half the hand, (4) whole hand out waving, (5) waving the other way, (6) giving a thumbs-up."),
               ("held", 4, 160, 192, 10, True, "held", "Pulled up out of the ground (no mound), the hand waves around grabbing at the air, fingers wiggling."),
               ("land", 4, 160, 192, 8, False, "land", "Dropped on its back: (1) flat, fingers up, (2) wiggling to flip, (3) flips onto its fingertips, (4) shakes off soil and stands on its fingers.")]),
    "spider": dict(
        desc="a round fuzzy black cut-paper spider with eight crooked legs and two tiny amber eye dots, hanging from a single fine silk thread",
        spreads=["01", "02", "04", "05"], scale=70,
        anims=[("climb", 6, 128, 256, 8, True, "idle", "Climbing up and down its thread: 6 poses with legs pulling hand over hand; the thread runs from the top of each pose."),
               ("held", 4, 128, 256, 12, True, "held", "Held by its thread, scrambling all eight legs frantically in the air."),
               ("land", 4, 128, 256, 8, False, "land", "Dropped (no thread): (1) lands on its back legs up, (2) flips over, (3) dizzy stars, (4) waves one leg.")]),
    "bat": dict(
        desc="the same small soot-black paper bat with plum wash and amber eye dots as the attached bat sheet",
        spreads=["01", "03", "04", "07"], scale=70,
        anims=[("held", 4, 160, 128, 14, True, "held", "Held by a wingtip, flapping frantically, squeaking (open mouth)."),
               ("land", 4, 160, 128, 8, False, "land", "Dropped: (1) tumbling, (2) upside down on the ground, (3) dizzy stars, (4) shakes and folds its wings.")]),
    "gang": dict(
        desc="a tiny trick-or-treater gang of three children walking together in costumes: a kid in a white bedsheet ghost "
             "costume, a kid in a pumpkin costume and a little kid in a cardboard robot costume, carrying sweet buckets",
        spreads=["07", "08", "end"], scale=140,
        anims=[("walk", 4, 256, 224, 7, True, "idle", "Walk cycle of the group walking to the right together: 4 poses (contact, down, passing, up), buckets swinging."),
               ("held", 4, 256, 224, 10, True, "held", "The group lifted together: giggling, kicking their feet, one waving."),
               ("land", 4, 256, 224, 8, False, "land", "Dropped: (1) tumble in a pile, (2) dizzy stars, (3) helping each other up, (4) cheering.")]),
    # ---- Kiro (intro / end), drawn as paper cutouts of the Kiro Halloween mascots ----
    "kiro": dict(
        desc="Kiro's ghost mascot from the attached KIRO logo reference, redrawn as a hand-cut paper figure: a white "
             "rounded ghost with two tall oval black eyes, a black witch hat with an orange band, next to a small black "
             "cauldron of green brew",
        spreads=["intro", "end"], scale=200,
        anims=[("stir", 6, 256, 256, 8, True, "idle", "Stirring the cauldron with a stick, green bubbles popping in different spots."),
               ("unlock", 6, 256, 256, 8, False, "react", "Floating up holding an old iron key with both hands: (1) holding key, (2) reaching forward, (3)-(4) turning the key, (5) cheering, (6) floating back."),
               ("held", 5, 256, 256, 10, True, "held", "Lifted by its hat: flailing, the cauldron tipping and a big green splash spilling out."),
               ("land", 4, 256, 256, 8, False, "land", "Dropped: (1) plop, (2) dizzy stars with the hat over its eyes, (3) pushing the hat up, (4) happy wave.")]),
}
MINI = {
    "skeleton": "a white ghost wearing a black skeleton costume (big skull face, rib bones) holding an orange pumpkin bucket",
    "mummy": "a white ghost wrapped in mummy bandages with two black eyes peeking out, holding an orange pumpkin bucket",
    "frank": "a pale green Frankenstein ghost with a flat-top and neck bolts, black eyes, holding an orange pumpkin bucket",
    "cat": "a black cat ghost with cat ears and a white face, holding an orange pumpkin bucket",
    "witch": "a white ghost in a little black witch hat riding a twig broom, holding an orange pumpkin bucket",
}
for k, d in MINI.items():
    CHARS[f"mini-{k}"] = dict(
        desc=f"a tiny Kiro mascot ghost from the attached mascot reference, redrawn as a hand-cut paper figure: {d}",
        spreads=["intro", "end"], scale=80,
        anims=[("float", 6, 128, 128, 8, True, "idle", "Floating and bobbing along to the right, the bucket swinging."),
               ("held", 4, 128, 128, 10, True, "held", {
                   "skeleton": "Held up: its bones rattle loose and it shivers, bucket shaking.",
                   "mummy": "Held up: a bandage unravels and flaps, eyes worried.",
                   "frank": "Held up: arms stiff out front, little sparks from its neck bolts.",
                   "cat": "Held by the scruff: hissing with fur puffed, tail bristling.",
                   "witch": "Held up: annoyed, swatting with its broom, hat askew."}[k]),
               ("land", 4, 128, 128, 8, False, "land", "Dropped: (1) bounce, (2) dizzy stars, (3) shake-off, (4) happy again holding its bucket up.")])

PLATES = [
    ("kiroween-drip", 1024, 384, "CUTOUT landscape 1536x1024. The single word \"Kiroween\" (spelled K-i-r-o-w-e-e-n) in the dripping "
     "bubble-letter style of the attached KIRO wordmark: heavy rounded letters with a thick orange outline, black fill and "
     "orange paint drips running down from the bottom, redrawn in hand-inked watercolour on a torn cream paper plate with "
     "cut edges. Nothing else."),
    ("kiroween-mono", 1024, 384, "CUTOUT landscape 1536x1024. The single word \"Kiroween\" (spelled K-i-r-o-w-e-e-n) in the rounded "
     "monospace lettering of the attached purple Kiroween tile, white letters on a rounded purple paper card with a hand-cut "
     "cream edge, a tiny cut-paper ghost peeking from one corner. Nothing else."),
    ("kiroween-sign", 768, 512, "CUTOUT landscape 1536x1024. A small crooked wooden sign hanging from two strings, painted with the "
     "word \"Kiroween\" (spelled K-i-r-o-w-e-e-n) in dripping orange bubble letters, a tiny paper pumpkin nailed to one corner, "
     "ink and watercolour cut paper. Nothing else."),
]


def prompts():
    out = Path(__file__).parents[1] / "prompts"
    for c, d in CHARS.items():
        lines = []
        for k, (anim, n, cw, ch, fps, loop, role, what) in enumerate(d["anims"]):
            same = "" if k == 0 else " Use the first image you generated in this batch as the exact model sheet for this character."
            lines.append(f"{c}-{anim} -> art/source/chars/{c}-{anim}.png | {ROW.format(n=n, what=what)} The character: "
                         f"{d['desc']}. {STYLE_NOTE}{same}")
        (out / f"chars_{c}.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
    (out / "chars_plates.txt").write_text("\n".join(f"{s} -> art/source/chars/{s}.png | {p}" for s, _, _, p in PLATES) + "\n",
                                          encoding="utf-8")


def split_columns(a, n):
    """x-ranges of n figures separated by empty columns (smallest gaps merged first)."""
    col = (a > 0.08).any(axis=0)
    runs, x = [], 0
    while x < len(col):
        if col[x]:
            s = x
            while x < len(col) and col[x]:
                x += 1
            runs.append([s, x])
        x += 1
    runs = [r for r in runs if r[1] - r[0] > 2]
    while len(runs) > n:
        gaps = [runs[i + 1][0] - runs[i][1] for i in range(len(runs) - 1)]
        sizes = [r[1] - r[0] for r in runs]
        # merge across the smallest gap, preferring to absorb tiny runs (stars, bubbles)
        i = min(range(len(gaps)), key=lambda i: gaps[i] * (0.3 if min(sizes[i], sizes[i + 1]) < 25 else 1))
        runs[i:i + 2] = [[runs[i][0], runs[i + 1][1]]]
    return runs


def assign_figures(a, n):
    """Ownership masks for n figures in a row. Connected pieces (stars, bubbles, loose bones included) are
    assigned whole to the nearest of n figure centres found by weighted 1-D k-means on piece centroids; a piece
    much wider than one figure (two touching poses) is cut at the emptiest column between the two centres."""
    fg = (a > 0.08).astype(np.uint8)
    k, lab, st, cen = cv2.connectedComponentsWithStats(cv2.dilate(fg, np.ones((3, 3), np.uint8)), 8)
    lab = lab * fg
    ids = [i for i in range(1, k) if st[i, cv2.CC_STAT_AREA] > 30]
    xs, ws = np.array([cen[i][0] for i in ids]), np.array([st[i, cv2.CC_STAT_AREA] for i in ids], float)
    x0, x1 = min(st[i, 0] for i in ids), max(st[i, 0] + st[i, 2] for i in ids)
    c = np.array([x0 + (x1 - x0) * (j + 0.5) / n for j in range(n)])
    runs = split_columns(a, n)
    if len(runs) == n:  # clean empty-column gaps between poses: use their centres and skip clustering
        c = np.array([(r0 + r1) / 2 for r0, r1 in runs], float)
    for _ in range(0 if len(runs) == n else 30):
        asg = np.argmin(np.abs(xs[:, None] - c[None]), 1)
        for j in range(n):
            if (asg == j).any():
                c[j] = np.average(xs[asg == j], weights=ws[asg == j])
        c = np.sort(c)
    figw = (x1 - x0) / n
    masks = [np.zeros(a.shape, bool) for _ in range(n)]
    colsum = (a > 0.08).sum(0)
    for i in ids:
        piece = lab == i
        w = st[i, cv2.CC_STAT_WIDTH]
        inside = [j for j in range(n) if st[i, 0] <= c[j] <= st[i, 0] + w]
        if w > 1.3 * figw and len(inside) >= 2:  # touching poses: cut between each pair of centres
            cuts = []
            for j0, j1 in zip(inside, inside[1:]):
                lo, hi = int(c[j0] + figw * 0.25), int(c[j1] - figw * 0.25)
                cuts.append(lo + int(np.argmin(colsum[lo:hi])) if hi > lo else int((c[j0] + c[j1]) / 2))
            edges = [0] + cuts + [a.shape[1]]
            for j, l, r in zip(inside, edges, edges[1:]):
                m = np.zeros(a.shape, bool); m[:, l:r] = True
                masks[j] |= piece & m
        else:
            masks[int(np.argmin(np.abs(c - cen[i][0])))] |= piece
    return masks

def build_anim(c, anim, n, cw, ch):
    src = P.SRC / SP / f"{c}-{anim}.png"
    raw = Image.open(src).convert("RGBA")
    ra = np.asarray(raw.getchannel("A"), np.float32) / 255
    has = ra.min() < 0.5
    white = Image.new("RGBA", raw.size, (255, 255, 255, 255)); white.alpha_composite(raw)
    rgbw = white.convert("RGB")
    locate = ra if has else P.rembg_alpha(rgbw, "birefnet-general")
    masks = assign_figures(locate, n)
    figs = []
    for own_full in masks:
        ys, xs = np.nonzero(own_full)
        m = 24
        X0, X1 = max(0, xs.min() - m), min(raw.width, xs.max() + 1 + m)
        sub = rgbw.crop((X0, 0, X1, raw.height))
        am = P.rembg_alpha(sub, "birefnet-massive")
        own = cv2.dilate(own_full[:, X0:X1].astype(np.uint8), np.ones((5, 5), np.uint8)).astype(np.float32)
        a = am * own  # only this figure's own pixels: nothing from a neighbour can enter the cell
        if has:
            a = np.minimum(a, ra[:, X0:X1])
            rgb = np.asarray(raw.crop((X0, 0, X1, raw.height)).convert("RGB"), np.float32) / 255
        else:
            rgb = P.unmix(np.asarray(sub, np.float32) / 255, a, np.array([1.0, 1.0, 1.0]))
        a = np.where(a < 0.04, 0, a)
        rgb = P.bleed(rgb, a)
        figs.append((P.to_rgba(rgb, a), X0))    # shared frame of reference: union vertical extent; per-figure horizontal centring
    boxes = [P.bbox(np.asarray(f.getchannel("A"), np.float32) / 255) for f, _ in figs]
    top = min(b[1] for b in boxes); bot = max(b[3] for b in boxes)
    maxw = max(b[2] - b[0] for b in boxes)
    pad = max(8, round(min(cw, ch) * 0.06))
    s = min((cw - 2 * pad) / maxw, (ch - 2 * pad) / (bot - top))
    out = Image.new("RGBA", (cw * n, ch), (0, 0, 0, 0))
    frames = []
    base = ch - pad  # source ground line (bottom of the union) maps here
    for j, ((f, _), b) in enumerate(zip(figs, boxes)):
        fc = f.crop(b)
        fc = fc.resize((max(1, round(fc.width * s)), max(1, round(fc.height * s))), Image.LANCZOS)
        x = j * cw + (cw - fc.width) // 2
        y = round(base - (bot - b[1]) * s)
        out.alpha_composite(fc, (x, y))
        frames.append({"cell": [j * cw, 0, cw, ch], "content": [x, y, fc.width, fc.height]})
    oa = np.asarray(out)[..., 3]
    for j in range(n):
        cell = oa[:, j * cw:(j + 1) * cw]
        band = np.ones_like(cell, bool); band[pad:ch - pad, pad:cw - pad] = False
        assert cell[band].max() == 0, f"{c}-{anim} frame {j} touches its padding"
    stem = f"{c}-{anim}"
    (P.PROC / SP).mkdir(parents=True, exist_ok=True)
    out.save(P.PROC / SP / f"{stem}.png")
    meta = {"count": n, "cellWidth": cw, "cellHeight": ch, "padding": pad, "anchor": "bottom",
            "anchorInCell": [cw / 2, ch - pad], "layout": "horizontal strip, frame i occupies [i*cellWidth, 0, cellWidth, cellHeight]; no overlap",
            "frames": frames}
    (P.PROC / SP / f"{stem}.frames.json").write_text(json.dumps(meta))
    P.finish(SP, (stem, stem, cw * n, ch, "sheet", "D4", "B", ""), out, True)


def build_plate(stem, W, H):
    img, _ = P.prepare(P.SRC / SP / f"{stem}.png", "cut", {"model": "birefnet-massive"}, fit_it=False)
    a = np.asarray(img.getchannel("A"), np.float32) / 255
    out, _ = P.fit(img.crop(P.bbox(a)), W, H, "center")
    out.save(P.PROC / SP / f"{stem}.png")
    P.finish(SP, (stem, stem, W, H, "cut", "D5", "none", ""), out, True)


def build(names):
    for c in names:
        if c == "plates":
            for s, W, H, _ in PLATES:
                if (P.SRC / SP / f"{s}.png").exists():
                    build_plate(s, W, H)
            continue
        for (anim, n, cw, ch, *_r) in CHARS[c]["anims"]:
            if (P.SRC / SP / f"{c}-{anim}.png").exists():
                try:
                    build_anim(c, anim, n, cw, ch)
                except Exception as e:
                    print("FAILED", c, anim, e)
            else:
                print("missing", c, anim)


def manifest_section():
    chars = {}
    for c, d in CHARS.items():
        an = {}
        for (anim, n, cw, ch, fps, loop, role, what) in d["anims"]:
            fj = P.PROC / SP / f"{c}-{anim}.frames.json"
            if not fj.exists():
                continue
            an[anim] = {"file": f"{SP}/{c}-{anim}.webp", "phone": f"{SP}/{c}-{anim}@phone.webp", "role": role,
                        "fps": fps, "loop": loop, **{k: v for k, v in json.loads(fj.read_text()).items() if k != "layout"}}
        if not an:
            continue
        idle = next((k for k, v in an.items() if v["role"] == "idle"), None)
        chars[c] = {"spreads": d["spreads"], "displayHeight": d["scale"], "idle": idle,
                    "held_frames": "held" if "held" in an else None, "land_frames": "land" if "land" in an else None,
                    "anims": an}
    plates = {s: {"file": f"{SP}/{s}.webp", "phone": f"{SP}/{s}@phone.webp", "width": W, "height": H}
              for s, W, H, _ in PLATES if (P.OUT / SP / f"{s}.webp").exists()}
    return chars, plates


if __name__ == "__main__":
    if sys.argv[1] == "prompts":
        prompts()
    else:
        build(sys.argv[2:] or list(CHARS) + ["plates"])
