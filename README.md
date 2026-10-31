# The Last House on the Page

A hand-drawn Halloween pop-up book on the web. A paper boy asks you to rebuild his house before the Keeper
comes; every page you unfold helps, and on the last page you find out who the Keeper is. Kiroween 2026,
Costume Contest track.

There are no buttons. Scroll to unfold, stop mid-turn and the book finishes the page, drag or tap the page
corners, move the candle-light with your cursor, finger or by tilting your phone, hold the light over the
margins to read what is written in the dark, and (optionally) hold your hand up to the webcam: pinch and
pull up to raise the paper, pinch and sweep to turn.

## Run it

It is a static site with no build step:

```
python -m http.server 8917 --bind 127.0.0.1 -d site
```

then open http://127.0.0.1:8917/. `site/read.html` is the plain reading edition.

## How it is made

- `site/js/` vanilla ES modules: CSS 3D paper engine (`sceneview.js`, `scenes.js`, `timeline.js`), scroll
  mapping, page turns and the spread-07 room (`main.js`), the three.js page tear (`tear.js`), canvas
  effects (`fx.js`), procedural Web Audio (`audio.js`), MediaPipe hand tracking (`hands.js`).
- `site/assets/` layered art described by `manifest.json` (produced by the pipeline in `art/`).
- `.kiro/` steering, specs (requirements, design, tasks) and hooks; `tools/` the checkers the hooks run,
  headless QA, the fake-camera gesture test, the judge capture and the demo recorder.
- `.github/workflows/pages.yml` deploys `site/` to GitHub Pages once Pages is enabled.

MIT licensed (see `LICENSE`); fonts are SIL OFL, MediaPipe is Apache 2.0, three.js is MIT.
