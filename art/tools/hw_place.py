"""Placement hints for the Halloween-life sprites (hw/*) per spread, written into manifest.json "placements".

Coordinates are 2048x1024 spread design px (left leaf 0-1024, right leaf 1024-2048). (x, y) is the anchor point:
anchor 'bottom' = bottom-centre of the sprite's content, 'top' = top-centre, 'center', or 'corner-tl'/'corner-tr'
(the sprite's matching corner sits on the point). h = displayed content height in design px. frame = which frame of
a sheet to show when static. anim = suggested motion. All hints keep clear of the prose safe zone
(x 160-880, y 330-880) and of the main pop-up mechanism.
"""

P = []


def add(spread, sprite, x, y, h, band, anchor="bottom", frame=None, flip=False, anim=None, note=""):
    P.append({"spread": spread, "sprite": f"hw/{sprite}", "x": x, "y": y, "h": h, "band": band, "anchor": anchor,
              "frame": frame, "flipX": flip, "anim": anim, "note": note})


FLAP = {"type": "frames", "frames": [0, 1, 2, 3, 2, 1], "fps": 12}
FLICK = {"type": "frames", "frames": [0, 1, 2, 1], "fps": 7, "jitter": True}
WISP = {"type": "frames+drift", "frames": [0, 1, 2, 1], "fps": 3, "drift": [[-40, 0], [40, -20]], "bob": 8}
CAT = {"type": "frames", "frames": [0, 0, 0, 1, 1, 0, 2, 0], "fps": 1.5, "note": "slow idle; blink (2) when the reader-light passes"}
CROW = {"type": "frames", "frames": [0, 0, 1, 1, 0, 2, 0], "fps": 1.2, "note": "caw frame (2) can sync with sfx/crow-caw"}
FLY = {"type": "frames+path", "frames": [0, 1, 2, 1], "fps": 8}
SPIDER = {"type": "bob", "amp": 18, "period": 4.5, "pivot": "top", "note": "drops 40px when the page settles"}
LEAVES = {"type": "particles", "count": 3, "spawn": "top edge x 1100-2000", "fall": [60, 120], "spin": True,
          "note": "pick random frames; max 3 at once, off on low tier"}

# 01 the parcel / title
add("01", "cloud-moon", 1720, 95, 70, "D2", "center", anim={"type": "drift", "dx": 30, "period": 40})
add("01", "bats", 1500, 150, 46, "D5", "center", frame=0, anim=dict(FLY, path=[[1150, 220], [1900, 90]], once=True), note="cross once after the house rises")
add("01", "web-corner", 2048, 0, 300, "D5", "corner-tr", flip=True)
add("01", "spider", 1930, 0, 250, "D5", "top", anim=SPIDER)
add("01", "pumpkin-grin", 250, 1000, 115, "D4", note="left leaf foot, under the prose")
add("01", "candle-cluster", 95, 1000, 165, "D4", note="glow can drive the warm lamp light")
add("01", "leaves", 0, 0, 40, "D6", anim=LEAVES)

# 02 the boy behind the door
add("02", "web-corner", 1030, 0, 260, "D5", "corner-tl")
add("02", "candle", 1240, 760, 190, "D4", note="wall sconce by the door frame; put hw/flame at the wick")
add("02", "flame", 1240, 600, 34, "D5", frame=1, anim=FLICK)
add("02", "ghost-wisp", 1520, 330, 95, "D2", "center", anim=WISP, note="drifts down the hall, opposite to the light like the Keeper's shadow")
add("02", "cat", 1830, 905, 165, "D4", frame=0, anim=CAT)
add("02", "spider", 1980, 0, 220, "D5", "top", anim=SPIDER)

# 03 the street with no backs
add("03", "cloud-moon", 1350, 110, 60, "D2", "center", anim={"type": "drift", "dx": 40, "period": 50})
add("03", "cloud-small", 1880, 150, 70, "D2", "center", anim={"type": "drift", "dx": -25, "period": 35})
add("03", "crow-perched", 1855, 300, 90, "D4", frame=0, anim=CROW, note="on house-C's chimney once the terraces stand")
add("03", "crow-perched", 1240, 270, 80, "D4", frame=1, flip=True, anim=CROW, note="on house-A's gable")
add("03", "bats", 1650, 120, 40, "D5", "center", anim=dict(FLY, path=[[1500, 160], [2000, 60]], once=True))
add("03", "pumpkin-trio", 1110, 965, 105, "D4")
add("03", "leaves", 0, 0, 36, "D6", anim=LEAVES)

# 04 the staircase that breathed
add("04", "candle", 1300, 995, 170, "D4", note="left foot of the stairs")
add("04", "flame", 1300, 852, 30, "D5", frame=0, anim=FLICK)
add("04", "candle", 1700, 995, 150, "D4")
add("04", "flame", 1700, 868, 28, "D5", frame=2, anim=FLICK)
add("04", "web-span", 1500, 40, 110, "D5", "top", note="between the two roof peaks")
add("04", "ghost-wisp", 1500, 420, 80, "D5", "center", anim=dict(WISP, note="orbits the heart slowly once it lights"))
add("04", "bats", 1730, 230, 38, "D5", "center", anim=dict(FLY, path=[[1720, 260], [2000, 40]], once=True), note="burst out of the chimney when it breathes")

# 05 the family of open windows
add("05", "web-corner", 2048, 0, 280, "D5", "corner-tr", flip=True)
add("05", "spider", 1265, 0, 240, "D5", "top", anim=SPIDER, note="dangles above the empty frame")
add("05", "candle-cluster", 1905, 1000, 160, "D4")
add("05", "cat", 1830, 1000, 140, "D4", frame=0, flip=True, anim=CAT)
add("05", "ghost-wisp", 1600, 300, 80, "D2", "center", anim=WISP, note="slides behind the portrait easels")

# 06 the last piece
add("06", "vine-corner", 1120, 995, 620, "D3", note="creeps up the left wall")
add("06", "pumpkin-tall", 1760, 905, 110, "D4", note="just outside the threshold, catching dawn")
add("06", "crow-flying", 1500, 420, 55, "D2", "center", anim=dict(FLY, path=[[1420, 480], [1650, 380]]), note="in the dawn street beyond the door")
add("06", "leaves", 0, 0, 36, "D6", anim=LEAVES)

# 07 who the Keeper was
add("07", "crow-perched", 1330, 690, 80, "D3", frame=0, anim=CROW, note="on the open gate post")
add("07", "pumpkin-grin", 1720, 760, 80, "D3", note="on the garden wall")
add("07", "cat", 1220, 905, 120, "D3", frame=2, anim=CAT, note="watches Nib leave")
add("07", "bats", 1400, 160, 34, "D2", "center", anim=dict(FLY, path=[[1200, 200], [1800, 60]], once=True), note="leaving at dawn")
add("07", "leaves", 0, 0, 34, "D6", anim=LEAVES)

# 08 a very warm window
add("08", "pumpkin-trio", 1460, 905, 85, "D4", note="by the new gate")
add("08", "pumpkin-grin", 1650, 770, 60, "D4", note="on the new house's step")
add("08", "crow-perched", 1300, 300, 70, "D3", frame=0, anim=CROW, note="on the neighbour's roof; caws on the third knock")
add("08", "cloud-small", 1800, 130, 60, "D2", "center", anim={"type": "drift", "dx": -20, "period": 40})
add("08", "window-shadow-hands", 1560, 440, 70, "D4", "center", note="optional end beat: overlays the house window after the three knocks")
add("08", "vine-strip", 520, 1012, 70, "D3", note="left leaf foot, under the prose")
add("08", "leaves", 0, 0, 30, "D6", anim=LEAVES)

# intro (desk, closed book) -- see docs/INTRO.md
add("intro", "candle-cluster", 1820, 300, 240, "D4", note="on the desk beside the closed book; the only warm light")
add("intro", "flame", 0, 0, 0, "D5", note="re-use with candle-cluster if the baked flames should flicker (mask them)")
add("intro", "web-corner", 0, 0, 360, "D5", "corner-tl", note="desk corner")
add("intro", "spider", 300, 0, 300, "D5", "top", anim=SPIDER)
add("intro", "cat", 1900, 1000, 220, "D4", frame=0, anim=CAT, note="sits on the desk edge, blinks at lightning")
