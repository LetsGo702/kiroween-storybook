# Grand intro: "The book on the desk"

Plays before spread 01. Art is in `site/assets/intro/` (listed in `site/assets/manifest.json`, spread `intro`).
Audio is in `site/assets/audio/` (see `audio/manifest.json`). Total length about 14 s when nobody touches anything.
**Any scroll, swipe or key skips straight to beat 7**, and the intro never replays on back-scroll. It is still
button-free: the reader turns the key by scrolling or dragging, or it turns itself after the idle timeout.

Reduced motion: show beat 8's end frame (the open title spread) at once, with no flashes.
Lightning is limited to **no more than 3 flashes in any one second**, each ≤ 120 ms, with luminance capped at ~35% over the scene (WCAG 2.3.1).
Audio stays silent until the sound ribbon is touched (existing rule). If sound is on, the cues below apply.

## Layers (bottom to top)

| Layer | File | Notes |
|---|---|---|
| Desk | `shared/desk.webp` | Same desk as the book. Darker during the intro: multiply ~0.7. |
| Rain | `intro/rain.webp` | 512² tile, **screen/lighter** blend, scrolled diagonally (down-left, ~220 px/s), opacity 0.25. Only visible during flashes and at low level otherwise. |
| Lightning plate | `intro/lightning-plate.webp` | 2048×1024 window light on the desk, **screen** blend, opacity 0 except during flashes. |
| Closed book | `intro/book-closed.webp` | 1024² cover face seen from above, centred on the right leaf position of the open book (so the cover hinges on the gutter). |
| Spine edge | `intro/spine-edge.webp` | Cover thickness strip, shown edge-on while the cover turns (at 90°). |
| Lock | `intro/lock-closed.webp` → `intro/lock-open.webp` | Sits on the clasp at the cover's right edge (≈ x 0.93, y 0.48 of book-closed). |
| Key | `intro/key.webp` | Slides in from the right, tip into the keyhole; pivot at the shaft tip (left end of content). |
| Candles | `hw/candle-cluster.webp` (+ `hw/flame` sheet) | On the desk, upper right. This is the only warm light; see `placements` for the `intro` spread. |
| Cat, web, spider | `hw/cat`, `hw/web-corner`, `hw/spider` | Optional desk-life (placements `intro`). The cat blinks (frame 2) on every flash. |
| Inside cover | `intro/cover-inside.webp` | Back face of the turning cover (endpaper with blank bookplate). |
| Dust | `intro/dust.webp` | 3-frame sheet, 256² frames: small puff, mid puff, wide drift. Played along the cover's opening edge. |
| Moths | `shared/moths.webp` | 4-frame flap sheet. 3–5 moths escape from the gutter when the cover passes 60°. |
| Title words | `intro/word-the`, `word-last`, `word-house`, `word-on`, `word-page` | Torn-paper words that rise into the title layout (`THE` is used twice). |
| Lightning bolt | `intro/lightning-bolt.webp` | Optional: a quick 2-frame flicker in the window-light area, screen blend, during beat 2 only. |

## Beats

| # | Time | What happens | Art | Audio (if on) | Narration |
|---|---|---|---|---|---|
| 1 | 0.0–2.0 s | Dark desk, rain hiss. The closed book sits under candle light. Dust motes. | desk, book-closed, candles, rain at 0.15 | `music/bgm-storm` fades in to full by 2 s; `sfx/rain-window` loop at −8 dB; `sfx/candle-flicker` loop | — |
| 2 | 2.0–3.2 s | **Lightning**: two fast flashes (90 ms on, 140 ms off, 70 ms on). The window light sweeps across the book, and the cat blinks. | lightning-plate, optional bolt | `sfx/thunder-crack` (either take) starts 0.25 s after the first flash | — |
| 3 | 3.2–5.5 s | A low thunder roll. The book knocks three times from inside: the cover dents up 3 px three times (0.35 s apart). | book-closed (local scale bumps) | `sfx/knock-three`; `sfx/thunder-roll` | `lines.i-visitor` (or `i-storm`) |
| 4 | 5.5–7.5 s | The key slides in from the right and stops at the keyhole. **The reader's scroll/drag turns it** (0 to 90°); idle auto-turn starts at 9 s. | key | `sfx/key-insert` on arrival | `lines.i-key` |
| 5 | 7.5–8.3 s | The key turns. The lock swaps to open with a 2° rattle, and the strap drops. | lock-closed → lock-open | `sfx/lock-clunk` | `lines.i-lock` (optional; a quick quip right after the clunk) |
| 6 | 8.3–11.0 s | **The cover creaks open.** It rotates about the gutter from 0 to −180° with ease-in-out and a slow start. The spine edge shows near 90°, then the inside cover. Dust puffs along the opening edge, and moths escape at 60°. | book-closed / spine-edge / cover-inside, dust sheet, moths | `sfx/cover-creak`; `sfx/dust-puff`; `sfx/moth-flutter` | `lines.i-hear` |
| 7 | 11.0–13.0 s | The title rises in torn paper: words lift off the left leaf one by one (THE, LAST, HOUSE, then ON, THE, PAGE), 120 ms apart. Each one rotates from flat to upright like a small flap, then settles into the hand-lettered title position (G12 layout). A last small flash shows the house drawing on the right leaf. | word-* pieces, then crossfade to `shared/title-lettering` | `sfx/paper-fold` ×6 (rotate the 3 takes); one soft `sfx/thunder-roll` | `lines.i-welcome` |
| 8 | 13.0–14.0 s | Hand-off: storm music crossfades (3 s) into `music/bgm-musicbox`, and the rain fades to 0. Spread 01 is now exactly its normal resting state. | spread 01 | crossfade storm → musicbox | `lines.i-begin` (then spread 01 narration queues as usual) |

The narration lines (`lines.i-*`) have 2 takes each; pick one at random. Never overlap a line with another line or with spread
narration. If a line is still playing when the next beat wants one, skip the newer one.

## Kiroween guests (owner request, built 2026-10-31)

The official Kiroween mascot joins the book (paper cut-out style; inline-SVG stand-ins in `site/js/kiro.js`
until `kiro/*` sheets land):

| When | What |
|---|---|
| Beat 4-5 (4.6-7.6 s) | The **Kiro ghost** (witch hat, little cauldron) floats in from the right holding the key, slides it into the lock and turns it. |
| Beat 5-6 (7.6-9.4 s) | It waves (a quick wobble with the lock rattle) and floats up and away. |
| Beat 6 (9.3-11.5 s) | Five **mini costumed ghosts** (pumpkin, vampire, bat, sheet, witch hat) tumble out of the opening cover in arcs and land on the desk, then fade as the title settles. |
| Beat 7 (11.0-14 s) | A **"Kiroween" plate** in dripping orange lettering rises above the book with the torn-paper title. |
| Spread 01 / 08 | The first characters to emerge on the title and the last page are mini Kiro ghosts; they can be picked up like every other character. |
| Ending (spread 08, p > 0.86) | The mini ghosts gather around the last window, and a Kiroween sign hangs on the house above the door. |

## Spare one-liners

`lines.i-paper` ("Don't be frightened. It's only paper. Mostly.") and `lines.i-storm` can fill an idle pause if the reader
waits at beat 4 for more than 6 s. Use at most one idle line per visit.

## Kiro beats (owner request: Kiroween, official Kiro Halloween style as paper cutouts)

The Kiro ghost and the mini mascot ghosts live in `site/assets/chars/`. Each animation is a strip of fixed cells;
see manifest `characters` and `kiroween`.

- **Beat 1 (0-2 s):** `chars/kiro-stir` (8 fps loop) stands on the desk left of the book, beside the candles. Green bubbles pop.
- **Beat 4-5 (key):** instead of a bare key sliding in, play `chars/kiro-unlock` (6 frames, once). The ghost floats to the
  clasp holding the key. Frames 3-4 are the turn, so sync `sfx/lock-clunk` and the lock swap to frame 4. Then it returns to stir.
- **Beat 6 (cover opens):** the mini ghosts tumble out of the gutter with the moths. Use `mini-skeleton`, `mini-mummy`,
  `mini-frank`, `mini-cat` and `mini-witch`, each with its `float` loop on short arcs, staggered by 150 ms.
  They settle along the desk edge and keep bobbing. Readers can pick them up: the `held` loop plays while held and
  `land` plays once on drop.
- **Beat 7 (title):** `chars/kiroween-drip` (the dripping orange bubble letters) drops in on a thread above the
  rising title words, swings twice and settles over the desk/top margin. `chars/kiroween-mono` is the alternate
  rounded monospace card, for small screens.
