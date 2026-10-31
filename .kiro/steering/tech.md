---
inclusion: always
---
# Tech

- Static site in `site/`, vanilla ES modules, no bundler, no backend, no runtime CDN (fonts, MediaPipe
  and art are self-hosted). Any static HTTPS host works; GitHub Pages workflow in
  `.github/workflows/pages.yml`. (DESIGN.md proposed Vite + TypeScript; the build machine had no Node,
  so the shipped engine is zero-build ES modules with the same module split.)
- Rendering: CSS 3D transforms for the paper construction (one `preserve-3d` rig, rigid planes with
  hinges), a 2D canvas for VFX (moth, ink embers, watercolour blooms, crawling ink, ghost hand), and a
  viewport-aligned CSS 3D room for spread 07. Never put opacity/filter on a `preserve-3d` ancestor.
- State is a pure function of scroll position: `locate(scrollY) -> {i, p}`; each piece's `anim(s)`
  returns hinge angles/offsets from `s.p`. Light, drag, tilt, time and hand "pop" are decorative inputs
  layered on top. Reversing scroll reverses everything.
- Per-spread phases: 0-.12 establish, .12-.48 unfold, .48-.68 clue, .68-.82 settle, .82-1 turn
  (collapse 20%, rotate 80%). When scrolling stops mid-turn the book finishes (or undoes) the turn itself.
- Webcam hand tracking (MediaPipe Tasks Vision, vendored) loads only after the reader taps the title
  page. Low-res video, throttled detection (24 Hz desktop / 14 Hz phone, adaptive), smoothed landmarks.
- Quality tiers: `phone` (half-size art, no shade layers, fewer particles) and `low` (auto when median
  moving frame > 25 ms). Reduced motion: open stills, no parallax, no folds, instant page swaps.
- Budgets: 60 fps target on phones; critical JS < 90 KB gzip; art hydrated lazily one spread ahead.
