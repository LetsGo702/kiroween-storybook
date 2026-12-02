# Requirements: paper engine

## R1 Scroll owns the story
Scroll position is the single source of truth. Every fold angle, page turn, and copy state derives
from it — nothing else drives the story forward or backward.

When scrolling reverses, the same transforms reverse too. Narrative state doesn't get lost.

When the reader stops mid-turn, the turn finishes (or settles back) on its own after 320 ms of
stillness. Any wheel, touch, or key input cancels that timer.

## R2 Real pop-up construction
When a spread opens, rigid paper planes rise about their authored hinges — bottom, side, V-fold,
concertina, fan. Pieces have card backs, contact shadows at the hinge line, and projected cast
shadows on the receiving plane.

When a page turns, the outgoing pop-ups collapse over the first 20% of the turn, then a
double-sided leaf rotates about the gutter for the remaining 80%. The next spread's left page
is printed on the verso.

## R3 Light and parallax
Pointer, finger, device tilt, or tracked hand movement shifts the reader's candle-light and applies
band-limited parallax (max 18 design px). This never advances the story.

## R4 Resilience
If CSS 3D, images, or JavaScript fail, all eight spreads' text is still readable.
