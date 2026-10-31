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
- Hook regression demo (reports/hook-regression-demo.md): an injected divide-by-zero in the 02 door swing made
  `tools/check_timeline.py` (the validate-timeline hook command) fail with non-finite `ry` samples; reverting passed.
- `tools/perf.py` with 4x CPU throttling (headless Chrome, GPU not throttled): phone 390x844 @3x median 16.7 ms,
  p99 33.3 ms; desktop 1440x900 median 16.7 ms, p99 16.8 ms; no fall-back to the low tier.
- Demo video `docs/demo/demo.mp4` (2:48, recorded frame-accurately from the real site by `tools/record_demo.py`;
  sound rendered offline from the engine's own cue log; the hand segment uses Chrome's fake camera).
- 2026-10-31 (round 10): `tools/functional.py` at 844x390, 932x380, 932x430, 1000x460 and 1440x900 (every input
  method finishes the book; practice, prose, captions, characters, swipes, rotate card); `tools/memory_qa.py`
  in WebKit (iPhone UA, 844x390 @3x, hands on): 3 forward/back passes with no growth and no errors, and the
  crash-path replay flat over 5 rounds. Details and judge scores: reports/judge/round10.md.
- Not yet measured: a physical phone, Safari/iOS on a real iPhone, real webcams, unfamiliar readers, a
  screen-reader pass.
