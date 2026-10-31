# Design: hands and VFX

- `hands.js`: getUserMedia 320x240 (256x192 phone), MediaPipe HandLandmarker VIDEO mode, GPU delegate
  with CPU fallback, detection throttled and adaptive. Landmarks mirrored and smoothed with a
  speed-adaptive exponential filter. Pinch = thumb-index distance / palm size with hysteresis
  (0.38 on, 0.55 off). First 0.07 of motion decides swipe vs pull.
- `fx.js`: one 2D canvas; moth = spring-follow orbit with drawn bezier wings and a blurred page shadow
  cast away from the light; embers = ink trails with cooling heads; blooms = noisy polygons with
  multiply wash and dark edge; crawling ink = branching random walkers on a half-res pool canvas that
  slowly fades.
- Test: `tools/fakecam/make_y4m.py` composes open/pinch hand photos into a Y4M clip;
  `tools/fakecam/test_hands.py` launches Chrome with the fake camera and logs gesture state.
