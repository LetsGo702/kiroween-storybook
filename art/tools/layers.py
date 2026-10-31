"""Production art ledger (docs/DESIGN.md section 5) as data for process.py.

Each row: (id, stem, w, h, mode, band, hinge, note)
mode: opaque | cut (true cutout: generator alpha or rembg) | print (ink/wash printed on paper -> colour-to-alpha)
band: D0..D6 / background / surface / turn / receiver / overlay / text / frame / reverse
hinge: flat | B | L | R | V | F | ridge | elbow | linked | none
"""

Z = {"background": -60, "D0": -28, "D1": 0, "D2": 16, "D3": 40, "D4": 78, "D5": 120, "D6": 150}

SPREADS = {
    "shared": [
        ("G01", "desk", 2048, 1536, "opaque", "background", "none", "ink-washed timber desk"),
        ("G02", "book-block", 2048, 1152, "cut", "D0", "none", "open book silhouette, page edges + plum cloth spine"),
        ("G03", "leaf-left", 1024, 1024, "opaque", "D1", "flat", "blank left leaf, gutter wear on right"),
        ("G04", "leaf-right", 1024, 1024, "opaque", "D1", "flat", "blank right leaf, gutter wear on left"),
        ("G05", "card-back", 512, 512, "opaque", "surface", "none", "blank reverse stock, tileable"),
        ("G06", "leaf-verso", 1024, 1024, "opaque", "turn", "none", "back of turning leaf"),
        ("G07", "gutter-occlusion", 256, 1024, "print", "D1", "flat", "gutter shadow, transparent both sides"),
        ("G08", "contact-shadow", 512, 256, "print", "receiver", "flat", "tintable contact shadow"),
        ("G09", "paper-flecks", 256, 256, "cut", "D6", "none", "six fibre scraps"),
        ("G10", "ribbon-sound", 128, 768, "cut", "overlay", "none", "teal ribbon skin for sound range"),
        ("G11", "ribbon-voice", 128, 768, "cut", "overlay", "none", "plum ribbon skin for narration range"),
        ("G05b", "card-back-2", 512, 512, "opaque", "surface", "none", "reverse stock with fold creases; mask to door/shutter/wall/rib silhouettes"),
        ("G13", "moths", 512, 128, "derived", "D6", "none", "moth sheet: 4 frames of 128x128 left to right (open, half up, up, half down)"),
        ("G12", "title-lettering", 1536, 640, "print", "text", "flat", "THE LAST HOUSE / ON THE PAGE lettering"),
    ],
    "01": [
        ("01a", "parcel-ground", 2048, 1024, "print", "D1", "flat", "torn parcel wrapper, open centre, three dents"),
        ("01b", "night-cutout", 1024, 512, "cut", "D2", "B", "moon + two trees silhouette"),
        ("01c", "house-left", 768, 1024, "split", "D3", "V", "left half of house frontage; seam on right edge"),
        ("01d", "house-right", 768, 1024, "split", "D3", "V", "right half; window hole transparent; seam on left edge"),
        ("01e", "roof", 1024, 512, "cut", "D4", "B", "three-peaked roof strip"),
        ("01f", "door", 256, 512, "cut", "D4", "L", "teal front door with knocker"),
        ("01g", "window-glow", 256, 256, "cut", "D2", "flat", "amber glow card behind window hole"),
        ("01h", "orange-sleeve", 256, 256, "cut", "D5", "B", "Nib's sleeve + hand peeking"),
        ("01i", "seam", 256, 768, "print", "D5", "flat", "vertical red binding thread"),
    ],
    "02": [
        ("02a", "hall-ground", 2048, 1024, "print", "D1", "flat", "plank hallway floor + striped runner"),
        ("02b", "hall-back", 1536, 1024, "cut", "D2", "B", "teal wallpaper hall into darkness"),
        ("02c", "keeper-shadow", 512, 1024, "print", "D2", "flat", "tall plum silhouette with two window gaps"),
        ("02d", "door-frame", 1024, 1024, "cut", "D3", "B", "freestanding doorway surround, open centre"),
        ("02e", "door-leaf", 512, 1024, "cut", "D4", "L", "inside of the teal door"),
        ("02f", "nib-body", 512, 768, "cut", "D4", "B", "Nib frightened, left forearm omitted"),
        ("02g", "nib-forearm", 256, 384, "cut", "D5", "elbow", "Nib's reaching left forearm"),
        ("02h", "reader-shadow", 1024, 512, "print", "D1", "flat", "generic reader shadow lower right"),
        ("02i", "red-stitch", 1024, 256, "print", "D5", "flat", "first red stitch"),
    ],
    "03": [
        ("03a", "street-ground", 2048, 1024, "print", "D1", "flat", "crooked street with striped path"),
        ("03b", "sky", 1536, 512, "cut", "D2", "B", "plum night wash, torn clouds, moon"),
        ("03c", "house-A", 512, 768, "cut", "D3", "L", "soot terrace front"),
        ("03d", "house-B", 512, 768, "cut", "D3", "R", "teal terrace front"),
        ("03e", "house-C", 512, 768, "cut", "D4", "L", "plum terrace front with chimney"),
        ("03f", "back-A", 512, 768, "derived", "reverse", "L", "blank reverse of house-A"),
        ("03g", "back-B", 512, 768, "derived", "reverse", "R", "blank reverse of house-B"),
        ("03h", "back-C", 512, 768, "derived", "reverse", "L", "blank reverse of house-C"),
        ("03i", "nib", 384, 640, "cut", "D4", "B", "Nib looking away nervously"),
        ("03j", "seam", 1536, 256, "print", "D5", "flat", "two joined red stitches"),
    ],
    "04": [
        ("04a", "stair-ground", 2048, 1024, "print", "D1", "flat", "crosshatched hall floor + chalk scores"),
        ("04b", "tall-back", 1536, 1024, "cut", "D2", "B", "rear wall of three roof peaks, open centre void"),
        ("04c", "tread", 512, 256, "opaque", "D4", "linked", "stair tread, reused x7"),
        ("04d", "riser", 512, 256, "opaque", "D4", "linked", "stair riser, reused x7"),
    ] + [("04e", f"rib-L{i}", 384, 1024, "cut", "D5", "F", f"left rib blade {i}") for i in range(1, 6)]
      + [("04f", f"rib-R{i}", 384, 1024, "cut", "D5", "F", f"right rib blade {i}") for i in range(1, 6)] + [
        ("04g", "heart", 512, 640, "cut", "D4", "B", "amber folded-paper lantern heart"),
        ("04h", "nib", 384, 640, "cut", "D4", "B", "tiny Nib looking up the stairs"),
        ("04i", "chimney", 512, 640, "cut", "D5", "B", "crooked chimney + paper plume"),
        ("04j", "spine-thread", 256, 1024, "print", "D5", "flat", "vertical red thread, seven holes"),
        ("04k", "fan-L-low", 1024, 1024, "derived", "D5", "F", "low-tier composite of open left fan"),
        ("04l", "fan-R-low", 1024, 1024, "derived", "D5", "F", "low-tier composite of open right fan"),
    ],
    "05": [
        ("05a", "gallery-ground", 2048, 1024, "print", "D1", "flat", "faded wallpaper + gallery floor"),
        ("05b", "portraits-back", 1024, 768, "cut", "D2", "B", "three framed portraits on one easel"),
        ("05c", "portraits-mid", 1024, 768, "cut", "D3", "B", "two framed portraits on easel"),
        ("05d", "portraits-front", 1024, 768, "cut", "D4", "B", "two portraits joined by red thread"),
        ("05e", "empty-frame", 640, 896, "cut", "D5", "B", "eighth empty oval frame, transparent centre"),
        ("05f", "shutter-left", 256, 512, "cut", "D4", "L", "left shutter"),
        ("05g", "shutter-right", 256, 512, "cut", "D4", "R", "right shutter"),
        ("05h", "nib", 384, 640, "cut", "D4", "B", "Nib sidestepping away"),
        ("05i", "seam", 1536, 256, "print", "D5", "flat", "three joined red stitches"),
    ],
    "06": [
        ("06a", "floor", 2048, 1024, "print", "D1", "flat", "hall floor to threshold, thread grooves"),
        ("06b", "outside", 1024, 1024, "opaque", "D0", "flat", "dawn Halloween street beyond doorway"),
        ("06c", "wall-left", 768, 1024, "cut", "D3", "L", "left interior teal wall with window; reused in 07"),
        ("06d", "wall-right", 768, 1024, "cut", "D3", "R", "right interior wall with window; reused in 07"),
        ("06e", "roof", 1536, 768, "cut", "D5", "ridge", "roof underside; reused in 07"),
        ("06f", "threshold", 1024, 256, "cut", "D4", "flat", "teal door sill with red thread"),
        ("06g", "nib-step-1", 384, 640, "cut", "D4", "B", "walk pose 1 (registered)"),
        ("06h", "nib-step-2", 384, 640, "cut", "D4", "B", "walk pose 2 (registered)"),
        ("06i", "nib-step-3", 384, 640, "cut", "D4", "B", "walk pose 3 outside (registered)"),
        ("06j", "nib-shadow", 768, 256, "print", "receiver", "flat", "Nib's elongated shadow from heel"),
        ("06k", "tightening-thread", 1536, 1024, "print", "D5", "flat", "red stitching around doorway"),
    ],
    "07": [
        ("07a", "outside-wide", 2048, 1024, "opaque", "D0", "flat", "wide dawn street seen from inside"),
        ("07b", "gate", 1536, 512, "cut", "D2", "B", "low crooked garden gate"),
        ("07c", "nib-free", 512, 768, "cut", "D3", "B", "Nib outside looking back, cloth coat"),
        ("07c-back", "nib-back", 512, 768, "derived", "D3", "B", "Nib from behind, registered to nib-free (same content box); swap/crossfade UNMIRRORED - tear and bag sides already match the front image"),
        ("07d", "ground-shadow", 1024, 256, "print", "receiver", "flat", "Nib's dawn shadow"),
        ("07e", "seam-loop", 1536, 1024, "print", "frame", "flat", "red stitches outlining viewport doorway"),
        ("07f", "gutter-remnant", 256, 1024, "cut", "D1", "flat", "peeling strip of gutter + loose thread"),
    ],
    "08": [
        ("08a", "street-ground", 2048, 1024, "print", "D1", "flat", "quiet dawn street, path to central house"),
        ("08b", "neighbors", 1536, 768, "cut", "D2", "B", "two neighbouring houses + bare tree"),
        ("08c", "child", 256, 512, "cut", "D4", "B", "new trick-or-treater silhouette, cat-ear hood"),
        ("08d", "gate", 768, 384, "cut", "D5", "B", "miniature gate, one open slat"),
        ("08f", "reader-silhouette", 256, 256, "cut", "D4", "flat", "generic silhouette, palms on the window glass (optional)"),
        ("08e", "binding-tail", 1024, 256, "print", "D6", "flat", "red stitch into loose binding thread"),
    ],
}

REUSE = {
    "07": ["06/wall-left", "06/wall-right", "06/roof", "shared/card-back"],
    "08": ["01/house-left", "01/house-right", "01/roof", "01/door", "01/window-glow", "01/seam"],
}
