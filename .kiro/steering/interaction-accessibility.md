---
inclusion: fileMatch
fileMatchPattern: ["site/js/main.js", "site/js/hands.js", "site/js/audio.js", "site/css/**", "site/*.html"]
---
# Interaction and accessibility

- Never cancel wheel/touch scrolling; `touch-action: pan-y pinch-zoom` on the stage. Zoom stays enabled.
- Inputs: scroll (story), page-corner drag (scrolls), cursor/finger/tilt/hand (reader-light, parallax),
  horizontal drag (parallax), pinch-swipe (turn), pinch-pull (pop). Every clue also appears by scroll.
- The camera is requested only when the reader chooses "hands" on the start screen (a tap, so iOS allows
  it); refusal falls back to finger/mouse and is never asked again. One camera stream and one hand
  landmarker for the whole visit. Video never leaves the device.
- Memory (iPhone Safari kills tabs that grow): canvas DPR capped at 2 (1.5 on phones), art and decoded
  audio released for spreads more than one away, one WebGL context with the tear texture released away
  from spread 06. `?debug=1` shows the page's own memory estimate and errors.
- Sound starts on the first deliberate tap/click/key (never on scroll); the ribbon is a real range input
  with a label, focus ring and 44 px target; `M` mutes when focus is not in a field.
- Reduced motion: stationary open spreads, instant page swaps, no parallax, no particles.
- No-JS and `read.html` carry the complete story; the 3D stage is aria-hidden; one heading per spread.
