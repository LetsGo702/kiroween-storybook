# Design: story and assets

- `story.js` holds copy, headings and plot-essential visual descriptions (used by the article, the
  verso and `read.html`).
- `assets.js` resolves ledger ids (`01c`) or `spread/stem` keys against `assets/manifest.json`.
- `sceneview.js` sizes each face to the art's content box and keeps the hinge edge fixed, so padded
  canvases never shift a fold.
- Art lands incrementally; `hydrate()` swaps placeholders for decoded art one spread ahead.
