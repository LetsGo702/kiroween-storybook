---
inclusion: always
---
# Structure

- `site/index.html` stage + semantic article; `site/read.html` quiet reading edition.
- `site/js/story.js` copy, `scenes.js` declarative pop-up rigs per spread, `sceneview.js` builds and
  updates the CSS 3D planes, `timeline.js` pure easing/fold helpers, `main.js` scroll mapping, turns,
  copy, input, enclosure, knocks and cues, `audio.js` procedural Web Audio, `hands.js` webcam hand
  tracking + ink ghost hand, `fx.js` canvas VFX, `assets.js` manifest resolution, `placeholders.js`
  SVG stand-ins used until a layer's art exists. Added since: `start.js` start screen (how will you read),
  `intro.js` + `kiro.js` the haunted Kiro-ghost intro, `practice.js` the four narrated practice steps,
  `rotate.js` the landscape-only card, `voice.js` pre-recorded narration/music/SFX (LRU budget, far-spread
  release), `crowd.js` + `sprites.js` characters you can pick up, `tear.js` the three.js page tear,
  `memory.js` memory estimate and error log (`?debug=1`), `handdebug.js` the tracker overlay.
- `site/assets/<spread>/<stem>.webp` + `@phone.webp`, described by `site/assets/manifest.json`
  (written by `art/tools/manifest.py`; fields: spread, id, stem, file, phone, width, height, alpha,
  band, z, hinge, pivot, content [x,y,w,h]). The engine crops each layer to its `content` box.
- `art/` belongs to the art pipeline (prompts, sources, processing). Never edit generated art by hand.
- Checks (serve `site/` on 127.0.0.1:8917 first): `python tools/check_assets.py`,
  `python tools/check_timeline.py`, `python tools/qa.py`, `python tools/fakecam/test_hands.py <clip.y4m>`,
  `python tools/functional.py <out> <depth.y4m> --sizes ...`, `python tools/memory_qa.py <out> <depth.y4m> <frames>`.
