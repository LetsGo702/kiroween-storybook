# Requirements: paper engine

## R1 Scroll owns the story
WHEN the scroll position changes THE SYSTEM SHALL derive every fold, page turn and copy state from that
position alone.
WHEN scrolling reverses THE SYSTEM SHALL reverse the same transforms without losing narrative state.
WHEN the reader stops scrolling inside a page turn THE SYSTEM SHALL finish the turn (or settle back) by
itself after 320 ms of stillness, and SHALL cancel that on any wheel, touch or key input.

## R2 Real pop-up construction
WHEN a spread unfolds THE SYSTEM SHALL raise rigid paper planes about authored hinges (bottom, side,
V-fold, concertina, fan), with card backs, contact shadows and projected cast shadows.
WHEN a page turns THE SYSTEM SHALL collapse the outgoing pop-ups over the first 20% and rotate a
double-sided leaf about the gutter over the remaining 80%, with the next spread's left page printed on
the verso.

## R3 Light and parallax
WHILE the pointer, a finger, device tilt or a tracked hand moves THE SYSTEM SHALL move the reader's
candle-light and apply band-limited parallax (max 18 design px) without advancing the story.

## R4 Resilience
IF CSS 3D, images or JavaScript fail THEN THE SYSTEM SHALL still present all eight spreads' text.
