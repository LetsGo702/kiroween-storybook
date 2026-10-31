# Ending: Kiroween at the last window

This plays after spread 08's final beat (the three knocks and "Trick or treat?"). Everything is optional and
button-free, and it never covers the story text. Assets are in `site/assets/chars/` (see manifest `characters` and `kiroween`).

1. **Sign:** `chars/kiroween-sign` (768x512) hangs from the new house's eave or gate on its two strings. Pivot it at the
   top centre and swing it gently (±3°, 4 s period). It sits just above the gate, so it doesn't cover the window.
2. **Gathering:** the Kiro ghost (`chars/kiro-stir`) arrives at the gate side with its cauldron. The five mini ghosts
   drift in with their `float` loops and gather around the last warm window in a loose arc, at the window's height
   or just under it. The trick-or-treater gang (`chars/gang-walk`, 4-frame cycle) walks in along the path and stops by the gate.
3. **Last knock:** on the third knock every mini ghost plays one frame of its `held` sheet as a startle (frame 1, 150 ms),
   then goes back to floating. The final line stays "Trick or treat?".
4. **Interaction:** every character can be picked up and dropped (`held` loop while grabbed, `land` once on drop).
   The ending holds and never auto-restarts. `chars/kiroween-mono` can sit in the colophon above the credits as a small card.
