# Requirements: performance and release

WHEN loaded cold THE SYSTEM SHALL paint the title spread without a loading screen.
WHILE scrolling THE SYSTEM SHALL target 60 fps and SHALL drop to the low tier if the median moving frame
exceeds 25 ms.
WHEN deploying THE SYSTEM SHALL publish `site/` unchanged (no build) including `.kiro` in the repo.

## Memory (iPhone Safari kills a tab that keeps growing: "A problem repeatedly occurred")
WHILE the reader moves through the book THE SYSTEM SHALL keep exactly one camera stream and one hand
landmarker for the whole visit, however often hands are chosen again.
THE SYSTEM SHALL cap every canvas's device-pixel ratio at 2 (1.5 on phones; the WebGL tear 1.25 on phones).
WHEN a spread is more than one away from the reader THE SYSTEM SHALL release its decoded art and its
decoded narration; decoded audio SHALL stay within a budget (30 MB on phones).
WHEN the page tear is not within reach (or the reader has settled in the room after it) THE SYSTEM SHALL
release its texture and drawing buffer, keeping one WebGL context for the life of the page.
WHEN all spreads are turned forward and back three times in WebKit with hands on THE SYSTEM SHALL show no
growth in decoded images, canvases, WebGL or wasm memory and no errors (`tools/memory_qa.py`).
