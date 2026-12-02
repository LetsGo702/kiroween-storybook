# Requirements: performance and release

On cold load, the title spread paints without a loading screen.

While scrolling, the target is 60 fps. If the median moving frame exceeds 25 ms, the system drops
to the low tier automatically.

Deployment publishes `site/` unchanged — no build step — including `.kiro` in the repo.

## Memory
iPhone Safari kills tabs that keep growing ("A problem repeatedly occurred"). To prevent that:

The system keeps exactly one camera stream and one hand landmarker for the whole visit, no matter
how many times the reader chooses hands again.

Every canvas caps its device-pixel ratio at 2 (1.5 on phones; the WebGL tear canvas at 1.25 on
phones).

When a spread is more than one away from the reader, its decoded art and decoded narration are
released. Decoded audio stays within a budget (30 MB on phones).

When the page tear isn't within reach — or the reader has settled into the room after it — the
tear texture and drawing buffer are released. One WebGL context lives for the life of the page.

After all spreads are turned forward and back three times in WebKit with hands on, there's no
growth in decoded images, canvases, WebGL, or wasm memory, and no errors (`tools/memory_qa.py`).
