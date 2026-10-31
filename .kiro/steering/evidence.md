---
inclusion: always
---
# Evidence rules

Record what actually ran, separately from targets. Do not invent device measurements, Kiro sessions or
hook executions. Keep this file short and current.

Status 2026-10-31:
- The first build pass was written by Claude Code agents (engine) and Codex image generation (art),
  working from these specs and steering files; the hooks call the same checkers that were run by hand.
- Checks actually run (headless Chrome 156 via Playwright, Windows 11): `tools/check_timeline.py`
  (87 pieces x 300 random progress samples per spread: finite, in range, deterministic),
  `tools/check_assets.py`, `tools/qa.py` (1440x900 and 390x844: no console errors, every spread reachable,
  median 16.7 ms frames during a scripted full-book scroll), `tools/fakecam/test_hands.py` with Chrome's
  fake camera fed a Y4M hand clip (pinch-swipe turned pages 0 -> 3; pinch-pull pop reached 0.99).
- Not yet measured: a physical phone, Safari/iOS, real webcams, a screen-reader pass.
