# Design: hands and VFX

`hands.js` opens getUserMedia at 320×240 (256×192 on phones), runs MediaPipe HandLandmarker in
VIDEO mode with GPU delegate and CPU fallback, and throttles detection adaptively. Landmarks are
mirrored and smoothed with a speed-adaptive exponential filter. Pinch is thumb-index distance
divided by palm size with hysteresis (0.38 to engage, 0.55 to release). The first 0.07 of motion
decides swipe vs. pull.

`fx.js` uses one 2D canvas for everything:
- Moth: spring-follow orbit with drawn bezier wings and a blurred page shadow cast away from the light
- Embers: ink trails with cooling heads
- Blooms: noisy polygons with multiply wash and a dark edge
- Crawling ink: branching random walkers on a half-res pool canvas that fades slowly

Testing: `tools/fakecam/make_y4m.py` composes open/pinch hand photos into a Y4M clip;
`tools/fakecam/test_hands.py` launches Chrome with the fake camera and logs gesture state.
