---
inclusion: fileMatch
fileMatchPattern: ["site/js/main.js", "site/js/hands.js", "site/js/audio.js", "site/css/**", "site/*.html"]
---
# Interaction and accessibility

- Never cancel wheel/touch scrolling; `touch-action: pan-y pinch-zoom` on the stage. Zoom stays enabled.
- Inputs: scroll (story), page-corner drag (scrolls), cursor/finger/tilt/hand (reader-light, parallax),
  horizontal drag (parallax), pinch-swipe (turn), pinch-pull (pop). Every clue also appears by scroll.
- The camera is invited by an ink line on the title page and requested only by a tap on that page;
  refusal is answered in the margin and never asked again. Video never leaves the device.
- Sound starts on the first deliberate tap/click/key (never on scroll); the ribbon is a real range input
  with a label, focus ring and 44 px target; `M` mutes when focus is not in a field.
- Reduced motion: stationary open spreads, instant page swaps, no parallax, no particles.
- No-JS and `read.html` carry the complete story; the 3D stage is aria-hidden; one heading per spread.
