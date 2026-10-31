---
inclusion: always
---
# Product: The Last House on the Page

A hand-drawn Halloween pop-up book on the web (Kiroween 2026, Costume Contest track). Eight spreads,
about four minutes. Before the book: one drawn start screen ("how will you read tonight?": your hands
in front of the camera (recommended), a finger, or a mouse), a haunted intro in which the Kiro ghost
unlocks the book, and four narrated practice steps on the real book. No story narration before the book opens. You "help" a paper boy, Nib, rebuild a haunted house; on the
last page you discover you were building your own replacement. The interface is the costume: the book
has no UI buttons, and every interaction is paper (scroll unfolds, the corner turns, the reader's
candle-light looks back, a pinch in the air lifts the page).

Rules that must not drift:
- No UI-looking buttons, menus, progress bars or modals. The start screen offers drawn objects, not
  buttons; optional controls are diegetic: the sound ribbon (a native range input), ink lines, the page corner.
- Phones play in landscape only; an upright phone shows the hand-drawn turn-sideways card.
- Users are non-developers: first-use clarity beats cleverness. Every input method (hands, finger, mouse,
  plain scroll, arrow keys) always reaches the ending.
- All page text is IM Fell English; prose is inked onto the left page and follows the narrator (no cut-out
  cards). Nothing is code-drawn where generated art exists.
- The complete story is present as real HTML text; the art is decoration (aria-hidden).
- Original identity: no Goosebumps lettering, characters, logos or covers.
- Scope stays a single complete book. No accounts, editor, platform or runtime AI.
- Story copy is fixed by docs/DESIGN.md section 2 (site/js/story.js). Edit only with an agreed revision.
