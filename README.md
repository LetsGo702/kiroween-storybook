# The Last House on the Page

A hand-drawn Halloween pop-up book on the web. A paper boy asks you to rebuild his house before the Keeper
comes; every page you unfold helps, and on the last page you find out who the Keeper is. Kiroween 2026,
Costume Contest track.

There are no buttons. You pick how you want to read (your hands in front of the camera, recommended; a
finger; or a mouse), a ghost haunts the closed book and unlocks it, the storyteller walks you through four
short practice steps on the real book, and then the story begins. Swipe or drag to turn the page, pull the
paper up to raise the pop-ups, pick up the characters and carry them around, and listen: every page is read
aloud and the words ink themselves onto the left page as they are spoken.

Phones play in landscape (an upright phone shows a hand-drawn "turn me sideways" card).

## Run it

It is a static site with no build step and no backend. You need Python 3 (any static file server works):

```
python -m http.server 8917 --bind 127.0.0.1 -d site
```

then open http://127.0.0.1:8917/ in Chrome, Edge, Firefox or Safari.

- The webcam only works on `localhost`/`127.0.0.1` or over HTTPS (browsers block cameras elsewhere). The
  video never leaves the device: hand tracking runs in the page (MediaPipe, self-hosted in `site/vendor`).
- To try it on a phone, serve `site/` over HTTPS (any static host, e.g. Cloudflare Pages) and open it in
  landscape.
- `site/read.html` is the plain reading edition (the whole story as text).
- Handy URL flags for testing: `?nostart` (skip the start screen), `?nointro` (skip the ghost intro),
  `?at=4.5` (open at spread 05, half-way), `?debug=1` (memory, errors and hand-tracking overlay),
  `?low` (low-power quality tier), `?mainhands` (hand tracking on the page instead of its worker).

## How it is made

- `site/js/` vanilla ES modules: CSS 3D paper engine (`sceneview.js`, `scenes.js`, `timeline.js`), page
  turns, prose and the spread-07 room (`main.js`), start screen (`start.js`), the haunted intro
  (`intro.js`, `kiro.js`), the narrated practice (`practice.js`), the three.js page tear (`tear.js`),
  canvas effects (`fx.js`), the characters you can pick up (`crowd.js`, `sprites.js`), sound and the
  pre-recorded narration (`audio.js`, `voice.js`), MediaPipe hand tracking (`hands.js`), memory
  diagnostics (`memory.js`).
- `site/assets/` layered art described by `manifest.json` (produced by the pipeline in `art/`);
  `site/assets/audio/` the narration (ElevenLabs, voice "Sam - Dark and Scary"), music and effects.
- `.kiro/` steering, specs (requirements, design, tasks) and hooks: Kiro's game plan for the whole build.
  `tools/` holds the checkers the hooks run and the functional, memory and performance test suites
  (Playwright, fake camera).
- `docs/DESIGN.md` (story, art bible, architecture), `docs/INTRO.md` and `docs/ENDING.md` are the design
  documents the steering and specs refer to.

## Tests

With the site served as above and Playwright installed (`pip install playwright`, Chrome installed,
`python -m playwright install webkit`):

```
CLIP=depth python tools/fakecam/make_y4m.py work/depth.y4m        # fake-camera hand clips; also make
CLIP=practice python tools/fakecam/make_y4m.py work/practice.y4m  # practice.y4m and swipe.y4m next to it
CLIP=swipe python tools/fakecam/make_y4m.py work/swipe.y4m
python tools/functional.py work/func work/depth.y4m --sizes 844x390,932x380,932x430,1000x460,1440x900
ffmpeg -i work/depth.y4m -vf fps=15,scale=320:240 work/frames/f%04d.jpg
python tools/memory_qa.py work/mem work/depth.y4m work/frames      # WebKit + Chromium memory soak
python tools/perf_play.py --why && python tools/perf_trace.py    # frame times over the whole book, camera on and off
python tools/check_timeline.py && python tools/check_assets.py
```

MIT licensed (see `LICENSE`); fonts are SIL OFL, MediaPipe is Apache 2.0, three.js is MIT.
