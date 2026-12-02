# Design: story and assets

`story.js` holds copy, headings, and plot-essential visual descriptions. The same data feeds the
article, the verso, and `read.html`.

`assets.js` resolves ledger ids (`01c`) or `spread/stem` keys against `assets/manifest.json`.

`sceneview.js` sizes each face to the art's content box and keeps the hinge edge fixed, so padded
canvases never shift a fold.

Art loads incrementally. `hydrate()` swaps procedural placeholders for decoded art one spread
ahead of the reader.
