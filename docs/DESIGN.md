# THE LAST HOUSE ON THE PAGE

Creative direction and technical blueprint · 30 October 2026 · Design only

**Pitch:** A hand-drawn Halloween pop-up book asks you to rescue a paper child. Every page you unfold rebuilds his haunted house. On the last page, he escapes—and you discover you have been assembling your own replacement body.

**The experience:** eight spreads, about four minutes at an unhurried reading pace, one continuous scroll, no navigation buttons. Paper mechanics are the storytelling language. A staircase becomes a ribcage. Windows become eyes. The book's final house closes around the reader's viewpoint. Everything remains legibly ink, watercolor, thread, and cut paper.

This document is the complete pre-build proposal. It specifies the intended product, production assets, Kiro workflow, and verification gates. Nothing here claims a working renderer, completed production art, a measured performance result, or actual Kiro development history. The two linked mockups are flattened concept illustrations, not runtime screenshots or separable production layers.

## 1. Five concepts, scored before choosing

Scores are creative estimates out of ten, not measured probabilities of winning. Novelty means how distinctive the interaction/story combination feels; no responsible pitch can guarantee that nobody has ever attempted something similar. Winning potential weighs feasibility, audience value, the Costume Contest fit, Kiro evidence, and how clearly the idea reads in a short demo.

| Concept | Distinctive premise and physical interaction | Signature image / ending | Novelty | Winning potential | Main weakness |
|---|---|---|---:|---:|---|
| **The Last House on the Page** | You unfold a missing child's house to free him; each apparently helpful gesture constructs the body that will keep you there instead. Cursor-light and paper hinges teach the same rules later used against you. | A staircase erects a cathedral-sized paper ribcage; the last spread turns the entire viewport into the house looking out. | **9.5** | **9.6** | Requires rigorous continuity between props, folds, and the final reveal. |
| **The Orchard of Uncarved Faces** | A pumpkin orchard grows faces from blank pages. Sweeping a light across a fruit reveals a different layer of an erased town; swiping rolls the orchard downhill into the next spread. | The moon is the last uncarved pumpkin, and the town's missing faces have been watching from its seeds. | 8.7 | 8.9 | Multiple faces and transformations multiply art costs; less immediate personal consequence. |
| **The Funeral for Tomorrow** | You deliver invitations to a funeral for a day that has not happened. Scroll folds a paper calendar into streets; moving the light changes which date casts a shadow. | A coffin opens into tomorrow's sunrise; its mourners are the days you crossed out. | 9.3 | 8.5 | Temporal rules are harder to explain without interface labels; risks becoming abstract. |
| **The Choir Beneath the Wallpaper** | A silent house contains a choir cut into wallpaper. Peeling layers through scroll exposes singers, then their rooms, then a town built inside the wall. Sound enriches it but visible ink vibrations tell the whole story silently. | The wallpaper becomes an enormous paper throat; the reader's final page turn is the missing note. | 9.0 | 8.7 | Sound is its strongest sales image, but judges may start muted; expensive audio synchronization. |
| **The Costume That Borrowed Halloween** | A blank paper costume travels through a carnival collecting folds from every creature it passes. Sideways drag reveals that each costume's back contains a little human room. | The costume unfolds into the entire carnival; the child inside is merely its name tag. | 8.9 | 9.0 | Can read as a transformation gallery unless the character arc is unusually tight. |

**Choose The Last House on the Page.** Its rules can be understood before a word of explanation: scroll opens paper; opening paper helps someone. Its twist reinterprets that familiar action. It supports a recognizable physical hero object for screenshots, an emotional four-minute read, and a compelling ten-second demo. One hinge system can serve houses, stairs, doors, portraits, and the final enclosure, making implementation depth visible without a large engine.

**Audience and useful outcome:** Halloween readers aged roughly 10+, families reading together, and people who enjoy illustrated interactive fiction but do not want game controls. Give them a complete, free, short story that rewards touch and looking, with an equally complete quiet reading version. The practical design problem is turning a richly animated web story into something readable and accessible on an ordinary phone. A reusable declarative spread format is a useful byproduct; a platform, editor, accounts, or AI story generator would dilute this entry.

**Original identity:** borrow the pacing of a spooky middle-grade paperback—ordinary detail, escalating wrongness, a fair but nasty final reversal. Do not reproduce Goosebumps lettering, characters, covers, stories, or logos. The book's own visual signature is a black paper house with a vermilion seam and one amber square window.

### Current competition implications

The newly published rules supersede the brief's provisional 2025 judging assumptions: five equal criteria cover impact, technical implementation, design, innovation, and presentation. The planned entry is Costume Contest; its public application, public licensed GitHub repository including `.kiro`, Kiro-use explanation, and public YouTube demo under three minutes are submission deliverables. The published deadline is 4 December 2026, 2 pm Pacific. These are planning facts checked today, not an eligibility determination. Keep the final entry aligned with the [official rules](https://kiroween.devpost.com/rules) and [event overview](https://kiroween.devpost.com/).

## 2. Full story: eight spreads, one fair trap

**Cast:** Nib, a child cut from cream paper, wearing a pumpkin-orange raincoat, pointed hood, striped socks, and carrying a square black candy bag. One triangular notch is missing from his left sleeve. No other human character appears. The Keeper is initially a long shadow with window-shaped gaps; its true identity is an occupied house. The reader is addressed as “you,” never named or photographed.

**Rules planted early:** the house needs an outside hand to raise its folds; Nib cannot turn a page himself; every successful action leaves a red seam; the Keeper's windows follow the same light as the reader. No secret sensor, typing trick, branching choice, camera feed, or microphone is involved.

**Reading layout:** a short paragraph on the lower-left cream margin, a final emphasized line under it, the main paper action in the upper/right two-thirds. Copy remains still while the construction rises. Each spread below contains its full display copy; quotes belong to the book, and production should retain the wording unless an editorial revision is agreed.

### Spread 01 — The parcel / title

**Display copy:**

> THE LAST HOUSE ON THE PAGE
>
> Every Halloween, one house goes missing.
>
> Tonight, it arrived at your door.
>
> There was no address on the parcel. Only a little square window, warm as a sweet in somebody else's hand.
>
> Something inside knocked three times.

**Beats:** an already visible open title spread waits on a dark desk; a flat house drawing raises its roof a few millimeters; three small dents travel outward from under the paper. Scroll raises a miniature house directly from the gutter. Its amber window turns toward the reader's light. A tiny orange sleeve appears behind the door at the end of the reveal.

**Paper action:** two V-fold wall panels, an attached roof flap, and one door flap. The gutter is visible through the construction, making depth convincing immediately. The title is lettered on the left page; a torn marginal sentence says “Draw the paper upward.” A subtle curling lower page edge models the gesture without a floating arrow.

**Emotional job:** curiosity before fear. **Clue:** the window behaves like an eye, long before the house has a face. **Transition:** the door's black interior expands into the next spread's hall.

### Spread 02 — The boy behind the door

**Display copy:**

> A boy in a pumpkin coat pressed his cheek against the window.
>
> “I'm Nib. I came for sweets. The house kept me.”
>
> His little paper fingers could not reach the edge of the page.
>
> “The Keeper comes at midnight. Help me put the house back together before it does.”
>
> You opened the door. A red stitch appeared across your shadow.

**Beats:** the door rises into a freestanding frame; Nib unfolds sideways behind it; his extended hand stops just short of the outer page. In the rear hall a shadow crosses in the opposite direction to the light. Continued scroll opens the flap he cannot reach. The first red seam draws across an abstract, generic pool of shadow near the reader.

**Paper action:** parallel-fold door surround; Nib is a single bottom-hinged figure with a separate forearm; a small sleeve notch remains visible. The “reader shadow” is an illustrated shape, never a likeness. **Clue:** Nib talks about putting the house together instead of simply leaving. **Transition:** a striped floor runner stretches into the street's path.

### Spread 03 — The street with no backs

**Display copy:**

> Outside, the street stood in a row like birthday cards.
>
> You leaned to look behind it. There was no behind. Only white paper.
>
> “It needs walls,” Nib said. “It gets cold without walls.”
>
> You lifted the houses. In every upstairs window, the same shadow lifted its arms.
>
> Another red stitch joined the first.

**Beats:** three flat terraced houses concertina upward in sequence; parallax exposes their blank cream reverse faces. Cursor-light glances across their backs. Three window shadows take the same pose. Nib pretends not to notice. The seam extends under the path.

**Paper action:** three nested accordion panels, alternating folds; each frontage and its reverse are separate textures on the same plane. This is the teachable “look around the cutout” moment. Scroll alone exposes enough of a reverse to make the sentence true on touch devices. **Clue:** every house contains one common occupant. **Transition:** street windows become stairwell landings.

### Spread 04 — The staircase that breathed (hero spread)

**Display copy:**

> The stairs had been folded flat.
>
> “A little higher,” Nib whispered.
>
> You raised the first step. Six more followed. The banisters spread like ribs, and a warm orange light began to beat between them.
>
> Somewhere above you, a chimney breathed.
>
> “It needs a heart,” said Nib. “Please. Before the Keeper comes.”

**Beats:** seven stairs rise as a continuous accordion; two great banister fans open around an amber paper heart; roof ribs tower beyond the top paper edge. The staircase has quietly become anatomy. Nib waits at its foot with his black bag. The red seam climbs the central spine.

**Paper action:** seven linked rectangular tread/riser units and two independent five-blade paper rib fans. This is visibly manufactured paper, with fold tabs, rough edges, and a shallow card thickness. No rendered flesh or realistic skeleton. Scroll drives the opening; at full extension the heart gives one slow, optional ambient pulse, then rests. **Clue:** the house has biological needs. **Transition:** the heart's rectangular glow resolves into a portrait frame.

### Spread 05 — The family of open windows

**Display copy:**

> Seven portraits waited upstairs.
>
> Each showed a child holding a book. Each book showed a house. Each house had a face at its window.
>
> The eighth frame was empty.
>
> “Don't look at that,” Nib said. But he was already stepping away from it.
>
> In the glass, the Keeper moved whenever you did.

**Beats:** a gallery rises in three ranks; seven tiny portraits are printed into three reusable panels, not seven separately animated characters. An eighth, blank oval pivots forward. Its “reflection” consists of a pair of shutters moving with the cursor-light—not a fake webcam or real reflection. At the mandatory scroll checkpoint those shutters also open, so the clue survives without pointer movement.

**Paper action:** three stepped easels and one forward-hinged empty frame. The tiny books and houses echo the title composition. **Clue:** a chain of replacements; the viewer has a reserved place. **Transition:** the empty frame becomes the outside doorway.

### Spread 06 — The last piece

**Display copy:**

> At the back door, the whole house shook.
>
> “One last fold,” Nib said. “Hold it open, and I can go home.”
>
> You lifted the roof. The walls stood straight. The red stitches pulled tight around the doorway.
>
> Nib slipped through the light.
>
> For the first time, his shadow followed him.

**Beats:** a roof rises overhead; two large wall flats swing toward the camera to make a doorway. Nib, formerly almost shadowless, walks through it in three paper poses. His carried bag unfolds into a normal candy bag outside. The footsteps stop. The house becomes absolutely still.

**Paper action:** roof ridge and two hinged sidewalls; a single continuous threshold, with Nib crossing its plane only once. His emerging shadow grows from the threshold. Do not let foreground walls hide the sentence about his shadow. **Clue paid:** the outside hand has completed a living body. **Transition:** hold on the empty opening; its bright exterior becomes the final view outward.

### Spread 07 — Who the Keeper was

**Display copy:**

> You tried to follow.
>
> The doorway did not move nearer. It moved with you.
>
> Outside, Nib turned. His coat was cloth now. The notch in its sleeve had become a neat little tear.
>
> “I'm sorry,” he said. “The house always needs someone to hold it open.”
>
> You had not been running from the Keeper.
>
> You had been making room for it to leave.

**Beats:** the desk and book slide down out of sight; the house frame expands beyond the viewport. Reader-light now illuminates the outside world from inside the house. Roof/wall silhouettes occupy the viewport's edges and respond as one body. Nib stands outside with ordinary paper-illustrated cloth shading, still drawn in the same medium. There is no literal photoreal transformation.

**Paper action:** reuse the last spread's roof and walls in a viewport-aligned assembly; perform the transfer under a passing paper leaf, not a sudden camera cut. The world shifts within the frame while the frame stays with the reader. **Twist:** Nib was the current Keeper; he needed a replacement, not a rescuer. **Transition:** the left window shutter folds down into an endpaper.

### Spread 08 — A very warm window

**Display copy:**

> By morning, the street was ordinary again.
>
> At its end stood one new house, with a red seam down the middle and a very warm window.
>
> A child stopped at the gate.
>
> You tried to shout, DON'T OPEN IT.
>
> From somewhere deep inside you came three small knocks.
>
> The child smiled. “Trick or treat?”

**Beats:** pull back to a miniature version of spread 01's house on a quiet Halloween street; the reader's light still controls its single window. A new child's tiny silhouette approaches, with no detailed face. Three knocks deform the paper outward. The red seam becomes binding thread at the final page edge. Stop on the window; do not restart automatically or erase the ending with credits.

**Paper action:** reverse of title V-fold; the final book remains partly open like a mouth. Native scrolling upward lets the reader revisit the evidence. A final marginal line, outside the story paragraph, reads “Turn back. The clues were there.” A small colophon below the last leaf holds credits and source/license links as text links. **Last feeling:** the reader has become the invitation they first accepted.

## 3. Presentation bible

### Line, paint, paper, light

Draw with an irregular 0.7–1.6 mm crow-quill contour at the 2048 px master scale; interior cross-hatching is finer and directionally follows the folds. Let graphite construction lines and dry-brush wobble survive. Architectural verticals lean by 2–4 degrees. Avoid perfectly smooth vector outlines, plastic bevels, game inventory styling, neon gradients, and glossy CGI.

| Role | Color | Use |
|---|---|---|
| Warm unbleached paper | `#E9D9B5` | Dominant page, figure reverse sides, breathing room for prose |
| Soot ink | `#201D25` | Outlines, desk, interior voids; never pure featureless black everywhere |
| Bruised plum | `#51445F` | Night washes, far architecture, shadow separation |
| Oxidized teal | `#54716C` | Cold walls and faded wallpaper, restrained counterpoint |
| Pumpkin amber | `#E7A13F` | Nib, window, heart; the seductive safe color |
| Binding vermilion | `#B64037` | Red seam, tiny warning marks, final continuity clue |

Paper is visibly toothy, approximately 250 gsm watercolor stock, with a lighter torn core on cut edges. Glue tabs are intentionally visible. Ink registration is slightly imperfect, but text remains crisp. The desk is ink-washed wood, not a stock photo. A fixed warm pool of lamplight from upper left establishes the physical book; a smaller cool reader-light sweeps the illustration with restrained amber responses at windows. Cast shadows articulate gaps between layers. Warmth is the lure, not proof of safety.

Keep 60% of an average spread cream/quiet, 30% dark architecture, 10% amber/teal/red emphasis. Spread 04 may invert this proportion around its central void. Each spread has one dominant silhouette; decorative pumpkins and bats are subordinate, never wallpaper filler.

### Typography and copy geometry

Title: original hand-lettered condensed capitals, stacked “THE LAST HOUSE / ON THE PAGE,” slightly rising baseline, uneven ink fill, a small vermilion underline shaped like thread. Commission/generate the lettering, then clean as needed; accessible title is real HTML. Never bake story paragraphs into artwork.

Body: self-hosted **Literata**, regular and italic only, with a system Georgia fallback; carry the font license. Target 21 px desktop / 18–20 px phone, line-height 1.5, maximum 38 characters per line in the book and 60 in the reading fallback. Main prose is soot on cream with at least 4.5:1 contrast; test actual values and painted backgrounds. Handwritten marginal cues use a small original lettering texture for visual flavor with equivalent HTML text, minimum 16 px. Decorative artwork is `aria-hidden`.

Desktop composition: a 16:10 stage with an open 2:1 book centered in its lower 75%; main pop-up can break the page's upper silhouette. Text safe zone on the left leaf: x=8–40%, y=38–84% of spread coordinates. Keep it outside the center 8% gutter. Spread 01 title uses x=8–43%, y=12–58%; its prose sits underneath.

Phone composition: do not shrink an entire desktop spread to postage-stamp size. Reposition the same cutouts into a portrait theater occupying about 55–60 svh; put the real text on a cream leaf immediately below it, in normal document flow. Every paragraph receives enough page height; longer spreads may exceed the nominal scroll length. Keep the gutter as a vertical seam in the theater. Test 360×800 and 390×844 portrait, 844×390 landscape, and desktop 1440×900. Safe-area insets protect ribbons and text.

### Motion language

All movement has a material cause: hinge, pull-tab, concertina, rocking paper weight, or reader-light. Main folds are reversible and tied to scroll. Use a cubic ease with a slow start and decisive paper tension; one small 2-degree settle is allowed after a completed fold. No rubbery overshoot or camera flight. The ink does not constantly boil; move silhouette edges only during action. Dust is at most six slow paper flecks, disabled on low tier.

Folds rise before they travel. A blank reverse must be visible when a panel passes edge-on. A 1–2 px cream edge and contact shadow make card thickness legible. Ambient heart and window changes are very slow (6–8 seconds), stop after two cycles, and never pulse the full screen. No strobes, rapid flashes, involuntary jumps, or loud jump-scare peaks.

Reduced motion means stationary illustrated spreads and ordinary reading order, with optional short opacity changes under 100 ms; no parallax, forced sticky camera, time-based breathing, or folding. All eight spreads and the ending remain present.

### Sound as paper, not a haunted-house loop

Silence is the default. A visible sewn ribbon is a continuous, keyboard-operable volume range, labeled in marginal prose “Pull the ribbon for sound.” Its first deliberate touch starts/resumes the AudioContext; touching elsewhere never unexpectedly starts audio. This honors the brief's first-touch sound unlock without assuming consent from an incidental scroll. Use a second, clearly labeled continuous ribbon for optional narration only after sound is enabled. Neither is a button; both have native range semantics, an obvious thumb/knot, focus rings, and an accessible name. `M` mutes when the book owns keyboard focus; it never steals typing or screen-reader commands globally.

Sound palette: close-miked card bends, a fingernail on a hollow door, binding thread drawn through paper, a distant dry wind, and three soft knocks. The stairs sound like stiff card unfolding, not cracking bones. Original music is only three detuned felt-piano notes with a bowed paper-like texture. Avoid recognizable soundtrack references. All recordings and composition need provenance and distribution rights.

| Spread | Sound event | Narration performance |
|---|---|---|
| 01 | Three small hollow taps, then a page breath | Quiet invitation; hold after “your door” |
| 02 | Door-card scrape, first thread pull | Nib hurried, not cartoon villainous |
| 03 | Three alternating dry folds, one far window rattle | Slow down at “Only white paper” |
| 04 | Seven soft card clicks, one low wooden heart knock | Warm voice on “a heart,” uneasy pause afterward |
| 05 | Frame creaks; wind drops away | Read the eighth-frame sentence alone |
| 06 | Roof tension, three footsteps, then silence | A full beat after “followed him” |
| 07 | Very close binding stretch; no monster roar | Nib's apology sincere; narrator's reveal calm |
| 08 | Return of the exact opening knocks | New child's final line bright and ordinary |

Pre-record narration of the exact display copy; no runtime speech API or service dependency. Narration is optional and starts each spread only after it becomes current. On rapid scrolling stop the old line with a 100 ms fade and cancel its queue. On reverse travel do not fire every cue backward. Single-fire effects use directional threshold crossings with a 250 ms debounce; a deliberate later revisit can play them again. The story never waits for audio. Backgrounding the tab suspends audio and animation; returning stays muted until the prior sound state can resume safely.

### First ten seconds: judge hook

| Time after first visible frame | What the judge sees / does | Purpose |
|---|---|---|
| 0–1.5 s | Beautiful cream title spread already visible; black house drawing, a single glowing window, no start screen | Establish craft before interaction; HTML title arrives even before image decode |
| 1.5–3 s | Three small dents knock outward under the title paper; visual only unless sound opted in | Impossible physical event in an otherwise believable object |
| 3–6 s | Judge scrolls; the roof peels up and two walls rise out of the actual gutter, casting separated shadows | Show a pop-up construction rather than sliding background art |
| 6–8 s | Moving cursor sweeps a light; the little window deliberately turns toward it | Imply that the book is looking back |
| 8–10 s | A small orange hand appears inside the door; the printed line reads “Tonight, it arrived at your door” | Introduce need, scale, and a reason to continue |

These seconds are a target demo rhythm, not a timed page advance. If the reader does nothing, show the knocking affordance once and hold. A slow reader cannot miss the story. A fast reader remains free to scroll. No audio unlock wall, loading percentage, splash logo, or instructions modal precedes the book.

## 4. Static-site technical architecture

### Deliberate technology choice

Use Vite + TypeScript with semantic HTML and CSS 3D transforms. Use one small requestAnimationFrame scheduler and declarative per-spread data. No React runtime is necessary; no canvas renderer or WebGL context is needed for the MVP. The core scene uses actual rigid planes in CSS perspective, while painted art supplies the depth of the illustrations. This is a **2.5D paper stage**, not a physically simulated paper solver.

Ship a built `site/dist` directory to any static HTTPS host. All assets, fonts, audio, and story text are same-origin. No backend, runtime AI call, analytics, account, CDN font request, or network-dependent secret. Build tools may include an image packer and tests; they do not run in the viewer's browser. Service workers are deferred to avoid stale-asset complexity during judging. The hosted URL must work on a cold visit with no sign-in.

```text
Native scroll / pointer / optional permitted orientation
                         ↓
Input adapter → normalized story position + light position
                         ↓
Pure spread timeline evaluator (state derives from position)
                         ↓
CSS paper scene + stable HTML prose + optional audio cue dispatcher
                         ↑
Asset manifest → decoded current/adjacent art → quality-tier policy
```

Proposed modules: `story.ts` (copy, beats, asset IDs); `timeline.ts` (pure progress functions); `paper.ts` (hinge nodes); `input.ts`; `audio.ts`; `assets.ts`; `quality.ts`; `reader.css`. Keep narration, visual state, and DOM order separate so a rendering failure never erases the story.

### Story position, gestures, and page turns

The browser owns vertical scrolling. Do not cancel wheel/touch events or fake an unbounded scroll position. Each spread has a semantic section with a sticky art stage and normal-flow text. Nominal desktop section length is 220 svh including its transition, extended when text requires it. Compute local `p = clamp((scrollY - sectionStart) / (sectionHeight - viewportHeight), 0, 1)` after layout; recompute bounds on resize without advancing the story unexpectedly. First and last sections get explicit top/bottom padding so the complete 0–1 range is reachable.

Use a continuous global timeline at boundaries; while one section's last 18% turns its leaf, the incoming scene is already staged below it. Do not derive visible section solely from whichever IntersectionObserver callback arrived last. There is one authoritative position and one transition owner. Observers only assist preload and inactive-section culling.

| Input | Mapping | Boundary / fallback |
|---|---|---|
| Wheel / trackpad / vertical swipe | Native scroll determines every mandatory narrative beat | No minimum velocity, hidden swipe trick, or gesture puzzle |
| Desktop cursor | Normalize stage-local x/y to [-1,1]; move a light ±18% stage width and rotate the art assembly ±2.5° | Does not advance the page; pointer exit eases toward center |
| Horizontal drag on art | `touch-action: pan-y pinch-zoom`; inspect parallax up to ±18 px, returning gently on release | Never steals vertical scrolling; all clues also appear during scroll |
| Desktop vertical drag | Optional paper-edge drag writes to native `scrollTo`, 1 CSS px drag → 2 px scroll, only when started on the illustrated leaf edge | Body text selection and ordinary dragging elsewhere are untouched |
| Tilt | Decorative ±2° world lean if orientation events are already available | Never request sensor permission in MVP; cursor/drag/scroll covers the same art. On permission-gated devices there is simply no tilt |
| Keyboard | Native arrows, PageUp/Down, Space, Home/End scroll | Preserve browser behavior, visible focus, and link/range controls |

Optional orientation support must feature-detect and tolerate zero events. [MDN's orientation permission guidance](https://developer.mozilla.org/en-US/docs/Web/API/DeviceOrientationEvent/requestPermission_static) confirms why tilt cannot be a required path.

**Per-spread progress:** p=0–0.12 establish page and copy; .12–.48 unfold construction; .48–.68 reveal clue; .68–.82 settle/read; .82–1 turn leaf. Intro copy is present immediately; later paragraphs can receive subtle emphasis without being hidden from the reading DOM. No time gate is required to continue. The final spread has no outgoing turn.

**Turn construction:** collapse outgoing pop-ups over the first 20% of the turn; rotate a double-sided right leaf about its gutter from 0° to -180° over the remaining 80%. A painted verso and narrow paper edge prevent a transparent-card appearance. The destination's base is visible below from the start, and its pop-ups remain flat until the next reveal. Use `backface-visibility: hidden` on front/back surfaces; offset surfaces ~0.5 design px to avoid z fighting. At 90° only the edge is prominent, allowing an unobtrusive scene ownership swap. Reversing scroll deterministically reverses the same transforms. Mid-turn screenshots must show both sides and a coherent spine.

**Load failure:** the native scroll position is never locked while art downloads. Keep the next spread's low-res flattened fallback visible until its required images decode. Upgrade only at a matching flat or fully open keyframe; if the reader is already mid-action, keep the fallback for that visit. Text always remains available. A nonessential failure uses a quiet inline colophon note and leaves the rest of the book functional.

### Layer stack and coordinates

Art is authored in a 2048×1024 design spread; runtime fits it to the stage. Dimensions in the asset ledger are actual file canvas dimensions, not CSS layout sizes. Each manifest entry records its bounding rectangle in design coordinates, normalized pivot, parent hinge, depth, texture role, mobile placement, and filename. Never guess pivots from transparent crop edges at runtime.

Depths are small compared with perspective, so the scene reads as paper construction rather than floating collage:

| Band | z in design px | Role | Max decorative lateral parallax |
|---|---:|---|---:|
| D0 | -28 | Painted night/printed backdrop, behind page cutouts | 2 px |
| D1 | 0 | Flat paper leaf / printed floor / seam | 0 px |
| D2 | 16 | Distant cutout, hall, gallery back rank | 4 px |
| D3 | 40 | Midground folding wall or easel | 7 px |
| D4 | 78 | Nib, forward frames, stairs | 11 px |
| D5 | 120 | Raised ribs, front gate, foreground wings | 16 px |
| D6 | 150 | Sparse flecks and foreground thread only | 18 px |

Book rig uses perspective 1400 design px with a fixed 12° tilt away from the viewer on desktop; portrait reduces tilt to 4° for legibility. Hinged parts obtain most of their depth from rotation, not z translation. Parallax is applied to a parent grouping, never independently to the tips of a connected hinge chain. Formula for free-standing group offset: `dx = inputX * bandAmplitude`, `dy = inputY * bandAmplitude * .5`. Ease pointer input with a time-based critically damped approximation; snap to neutral under reduced motion.

At a nominal 960 px displayed book width, all design values scale by 960/2048. Text is not scaled down with this rig: it lives in a separate unrotated DOM layer. Front overlays cannot cover prose safe zones. Scene roots keep `transform-style: preserve-3d`; opacity/filter/masking effects sit on dedicated leaf children or 2D siblings, since grouping properties can flatten a 3D subtree. Verify this on Safari, following [MDN's transform-style reference](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/transform-style).

**Shared bottom-to-top order on every spread:** desk G01 → book edge G02 → left/right leaf G03/G04 → spread ground → backdrop → rear pop-ups → main mechanism → Nib/foreground → physical thread/shadow overlays → independent 2D light and vignette → HTML copy. Specific layer ordering within each spread is the ledger's row order. Painted shadows belong to the intended receiver plane; do not attach a baked shadow to a rising cutout.

### Fold mechanics, with a buildable contract

1. **Simple flap:** a rigid plane with pivot at bottom center or side edge. `angle = -82° * smoothstep(a,b,p)` for a bottom hinge relative to the page. Use a separate back surface with cream stock and a small thickness edge. Door y-axis flap goes 0→-105°. Overscan hidden bases by 12 design px under tabs.
2. **V-fold stand-up:** two cutouts joined along a vertical central hinge, bottom tabs fixed to left and right leaves. For MVP this is a pre-authored kinematic path, sampled at flat/quarter/half/three-quarter/open positions, not an arbitrary fold solver. Interpolate transforms constrained to shared seam endpoints. Approve reference keyframes before coding all spreads. If fixed anchors cannot stay within 2 design px throughout a turn, collapse the pop-up before rotating the leaf, rather than pretending the mechanism remains physically solved.
3. **Concertina street/stairs:** parent/child rectangular segments with alternating hinge directions. For the seven stairs, alternating tread/riser panels use equal rise/depth and mirrored joint angles derived from the same scalar. Parent world transforms propagate to children. The final silhouette must match the rib-fan base anchors; no independent panel springs. No runtime cloth simulation.
4. **Rib fan:** five individually cut paper blades per side rotate around one shared low pivot, opening to authored angles 12°, 28°, 44°, 60°, 76°. Left/right fans mirror positions but keep independently drawn ink. Camera sees staggered front edges; the heart is a separate paper stand at the center. Low tier merges each five-blade group into one painted fan.
5. **Viewport enclosure:** transfer spread 06's roof and sidewall visual identity into a screen-aligned paper frame during the outgoing leaf occlusion. Animate world scale 1→1.6 and frame bounds beyond screen edges; cap parallax so no transparent gaps appear. This is the single deliberately impossible paper event, reserved for the reveal.

Contact shadows are small painted alpha cards; their opacity grows as folds rise and their position follows the receiving plane. Larger soft occlusion uses a static low-resolution texture whose transform changes, not a per-frame blur. Reader-light is a single 2D radial wash plus a small prepainted amber window highlight, not real-time shadow casting. Maximum one composited full-stage effect surface on mobile.

### Performance and delivery budgets

These are **acceptance targets**, not results. Test cold-load and hot-scroll separately on an actual midrange phone. Build-time scripts must report bytes and decoded pixels; compressed download size alone is misleading.

| Resource / behavior | Phone target | Desktop target |
|---|---:|---:|
| Initial transfer: HTML + critical CSS/JS + title fallback + first font | ≤650 KB compressed | ≤850 KB |
| Critical JS | ≤90 KB gzip | Same bundle |
| All CSS | ≤25 KB gzip | Same |
| Font subset, regular + italic WOFF2 | ≤110 KB total | Same |
| Title interactive art after first paint | ≤900 KB additional | ≤1.4 MB additional |
| Each later spread, medium interactive art | ≤1.1 MB | ≤1.6 MB high tier |
| All visual art across a full read, including shared art and flat fallbacks | ≤12 MB | ≤18 MB |
| Optional complete sound pack + narration | ≤4 MB, fetched after opt-in/current spread | Same |
| Active decoded image data, excluding browser compositor overhead | ≤48 MiB; ~12 megapixels RGBA | ≤96 MiB |
| Live transformed cards | ≤28; stairs use merged low-tier fans | ≤48 |
| Sustained animation | Aim 60 fps; stable 30 acceptable on low tier | 60 fps |
| Long tasks while reading | No repeated tasks >50 ms | Same |
| Cold first useful title on simulated mobile 4G | ≤2 s target; measure LCP too, target ≤2.5 s | ≤1.5 s target |

Two decoded 1024×512 fallbacks plus a current-spread medium asset set should fit the phone memory allowance; two full 2048-tier scenes may not. Preload the next spread compressed via normal fetch/cache, but defer most decoding. At transitions retain a flattened outgoing leaf and only the incoming assets needed for its early reveal. Detach unused images and release object URLs/references; browser reclamation is not instantaneous, so measure peak memory where tooling allows and use a conservative pixel estimate elsewhere.

Export masters as lossless PNG with real straight alpha. Deliver opaque art as AVIF with WebP fallback, and transparent cutouts as WebP with alpha (PNG only if target-browser validation requires it). Export 512/1024/1536 px long-edge variants, never upscale a small master. Tiny pieces keep native resolution. Preserve visible edge pigment, dilate RGB behind alpha by 2–4 px before encoding, and inspect against cream, black, and magenta to catch halos. Do not use an atlas that forces all eight spreads into memory. Fonts and art are self-hosted with hashed filenames and long immutable cache headers; HTML gets a short cache lifetime.

Quality tier comes from viewport, reduced-motion/data preference, and observed frame time, not an unreliable device-name list. Begin medium on phones; downshift if median moving-frame duration exceeds 25 ms for two seconds: remove flecks, halve parallax, merge fan blades, then choose flat-turn art. Do not oscillate tiers within a spread. Respect data-saving hints when exposed, with a complete static reading path when they are absent. Zoom remains enabled. No blanket `will-change` on every image.

### Accessibility, quiet reading, and resilience

Ship the complete eight-spread HTML reading order at first response, using an article, one heading per spread, paragraphs, and concise descriptions of plot-essential visual events. The decorative 3D scene is separate and hidden from assistive technology. Do not duplicate prose in a second screen-reader tree or announce every scroll frame. No-JS shows numbered flat illustrations with the same text. A standard underlined “Read as pages” text link goes to the same statically generated reading edition (`read.html`); this is a reading-mode link, not a navigation button or start gate.

Sound and narration ranges have text instructions, ≥44 px touch areas, accessible values, and visible focus. No key-only clue or gesture-only progress. Browser zoom at 200%, a screen reader's reading commands, and the OS reduced-motion preference must all work. Audio failure is silent. A missing font must not cover the page with layout movement. If CSS 3D is unavailable or inconsistent, show the flat illustration at each beat; keep the ending. Every optional control appears on paper as a ribbon or marginal text, with no floating toolbar, button row, progress bar, menu icon, or fake browser chrome.

## 5. Production art ledger: every layer and generator brief

### Generation contract and continuity references

For **each raster row** below, use the following base prompt plus that row's subject, dimensions, alpha, and band. Generate one asset per call, not a sprite sheet or a fully composed book unless explicitly marked as a flat fallback:

> Original Halloween pop-up storybook illustration. Irregular crow-quill ink, fine graphite construction marks, restrained watercolor wash on toothy unbleached cream paper, hand-cut cream edges and visible fold tabs. Soot/plum shadows, oxidized teal architecture, pumpkin amber accents, sparse vermilion binding thread. Tangible flat printed card, never plastic or photoreal CGI. Orthographic front view, neutral even light, no perspective baked into cutout. [SUBJECT FROM ROW]. Canvas [W×H]; [ALPHA INSTRUCTION]. Keep complete silhouette inside canvas with 24 px safe border at 2048 scale; no cropped tips. No lettering, numbers, logos, UI, watermarks, baked cast shadow, desk, or unrelated objects. Match approved house and Nib reference sheets.

For alpha=Y: “isolated cut-paper object on genuinely transparent background; preserve cream paper inside the silhouette, no white/checkerboard rectangle outside.” For alpha=N: “fully opaque edge-to-edge painted rectangle.” The physical pop-up's lighting and camera come from the runtime rig. A cutout may contain ink shading intrinsic to the object, but its shadow onto another layer must be separate. Sizes are width×height px of the PNG master canvas, not a demand that the generator natively produce an unsupported dimension: generate at its supported enclosing size and crop/pad without stretching, preserving the approved silhouette. Use transparent generation first; rembg cleanup only when needed. Inspect hand-drawn holes, thin threads, and watercolor fringe manually rather than trusting bulk background removal.

Create two reference sheets before the asset batches: R01 **Nib**, 1536×1024, opaque cream, front/profile/back plus frightened/relieved poses, sleeve notch always on his anatomical left; R02 **house**, 1536×1024, opaque cream, front/back and flat/open fold diagrams, three crooked roof peaks, single square amber window, central red seam. Reference sheets are production guides, never runtime layers. Approve their identity before generating all eight spreads. Share the approved reference images with subsequent generation calls; prompts alone do not guarantee continuity.

**Ledger conventions:** rows are back-to-front within each spread. `Y` means true external alpha; `N` means opaque. D-bands reference the technical table. `flat` means page-printed and unhinged; `B` is bottom-center pivot; `L/R` is left/right-edge pivot; `V` is paired central seam; `F` is fan-root pivot. All pivot coordinates are recorded in the manifest after visual placement. Sizes include the transparent border. An asset “×2” means two separately named files, not an unspecified future layer. Shared textures are explicitly reused; there are no invisible extra painted layers.

### Shared runtime assets

| ID / filename stem | Master size | Alpha | Band | Generator subject / use |
|---|---:|:---:|---|---|
| G01 desk | 2048×1536 | N | background | Nearly black ink-washed timber, subtle diagonal grain, empty center; desk only |
| G02 book-block | 2048×1152 | Y | D0 | Open clothbound book silhouette, layered cream page edges and plum cloth spine, empty interior reserved for leaf overlays |
| G03 leaf-left | 1024×1024 | N | D1 | Blank warm paper leaf, fine deckled outer edge drawn within canvas, faint gutter wear on right |
| G04 leaf-right | 1024×1024 | N | D1 | Matching blank paper leaf, gutter wear on left; not a mirrored stain pattern |
| G05 card-back | 512×512 | N | surface | Blank reverse stock, graphite fold scuffs, seamless low-contrast tooth |
| G06 leaf-verso | 1024×1024 | N | turn | Blank back of turning leaf, ink ghosting with no readable letters |
| G07 gutter-occlusion | 256×1024 | Y | D1 | Narrow soft plum ink gutter shadow fading to transparent at both sides |
| G08 contact-shadow | 512×256 | Y | receiver | Soft uneven oval watercolor contact shadow, transparent exterior; tintable and reusable |
| G09 paper-flecks | 256×256 | Y | D6 | Six disconnected cream fiber scraps with clear spacing; isolate/crop individual scraps after generation |
| G10 ribbon-sound | 128×768 | Y | overlay | Frayed teal cloth bookmark ribbon with one simple sewn knot, no text |
| G11 ribbon-voice | 128×768 | Y | overlay | Matching plum ribbon with cream stitched edge, distinct from sound ribbon |
| G12 title-lettering | 1536×640 | Y | text | Exact original lettering “THE LAST HOUSE” above “ON THE PAGE”; rough condensed ink capitals, small red thread underline, generous transparent margins |

G12 overrides the no-lettering rule. If its generated typography cannot be cleaned reliably, create the lettering by hand; all long-form text remains HTML. The two ribbons are decorative skins for real range inputs. Procedural CSS supplies light wash, black-to-transparent vignette, and thin card edge strips; no generated images are required for those three effects. Leaf base color fills underneath G03/G04 so opaque rectangular textures never show square edges outside the book's own clip.

### Spread 01 asset stack

| ID | Size | Alpha | Band / hinge | Exact subject supplement |
|---|---:|:---:|---|---|
| 01a parcel-ground | 2048×1024 | Y | D1 flat | Torn brown parcel wrapper surrounding an open cream center; three dents below house position, no address or writing |
| 01b night-cutout | 1024×512 | Y | D2 B | Crooked plum crescent moon and two bare distant trees on one shallow paper silhouette |
| 01c house-left | 768×1024 | Y | D3 V | Left half of reference house frontage, central seam straight, left gable, visible glue tab at bottom |
| 01d house-right | 768×1024 | Y | D3 V | Matching right half, single square window opening cut fully transparent, crooked right gable |
| 01e roof | 1024×512 | Y | D4 B | Three-peaked soot roof strip, score lines and two bottom attachment tabs |
| 01f door | 256×512 | Y | D4 L | Small teal front door with crooked brass knocker, no numerals |
| 01g window-glow | 256×256 | Y | D2 flat | Amber watercolor square on cream card, light fading at edges, behind window hole |
| 01h orange-sleeve | 256×256 | Y | D5 B | Nib's tiny left sleeve and cream hand, triangular sleeve notch, peeking from door |
| 01i seam | 256×768 | Y | D5 flat | One slightly irregular red binding thread with small puncture holes, complete thread visible |

Add G12 on left leaf; G08 under walls/roof; G07 at gutter. Three knock dents are local transforms of 01a's small masked regions, with fixed artwork masks authored from the wrapper's folds; no new painted layer.

### Spread 02 asset stack

| ID | Size | Alpha | Band / hinge | Exact subject supplement |
|---|---:|:---:|---|---|
| 02a hall-ground | 2048×1024 | Y | D1 flat | Ink plank hallway floor with narrow striped runner, lower-left prose area empty |
| 02b hall-back | 1536×1024 | Y | D2 B | Teal wallpaper hall ending in darkness, two warped skirting boards, no door foreground |
| 02c keeper-shadow | 512×1024 | Y | D2 flat | Tall plum silhouette with two square cream window gaps, no eyes or detailed human face |
| 02d door-frame | 1024×1024 | Y | D3 B | Freestanding warped doorway surround, open transparent center, tabs at feet |
| 02e door-leaf | 512×1024 | Y | D4 L | Interior of same teal title door enlarged, knocker absent on inside, cream reverse edge |
| 02f nib-body | 512×768 | Y | D4 B | Nib frightened, standing front three-quarter, left forearm omitted for separate limb, right hand holding black square candy bag |
| 02g nib-forearm | 256×384 | Y | D5 elbow | Anatomical left orange forearm with sleeve notch and reaching cream hand, attachment end overlaps body |
| 02h reader-shadow | 1024×512 | Y | D1 flat | Generic out-of-frame reader shadow entering lower right page, soft simple mass, no gender or face |
| 02i red-stitch | 1024×256 | Y | D5 flat | First horizontal red binding stitch, two needle punctures and loose tail |

### Spread 03 asset stack

| ID | Size | Alpha | Band / hinge | Exact subject supplement |
|---|---:|:---:|---|---|
| 03a street-ground | 2048×1024 | Y | D1 flat | Narrow crooked ink street with striped path echoing runner, no houses; prose zone empty |
| 03b sky | 1536×512 | Y | D2 B | Sparse plum night wash with torn cloud edges and one small moon, no stars-as-icons |
| 03c house-A | 512×768 | Y | D3 L | Narrow soot terrace front, one upper window containing arms-raised shadow printed in amber pane |
| 03d house-B | 512×768 | Y | D3 R | Wider oxidized-teal terrace, matching shadow pose in upper window, lower door blank |
| 03e house-C | 512×768 | Y | D4 L | Leaning plum terrace with crooked chimney, matching upper-window shadow |
| 03f back-A | 512×768 | Y | reverse of 03c | Exact silhouette of house-A, blank cream reverse with graphite score line and glue tab |
| 03g back-B | 512×768 | Y | reverse of 03d | Exact silhouette of house-B, blank cream reverse, same attachment points |
| 03h back-C | 512×768 | Y | reverse of 03e | Exact silhouette of house-C, blank cream reverse, same attachment points |
| 03i nib | 384×640 | Y | D4 B | Nib looking away nervously, candy bag close to chest, same sleeve notch |
| 03j seam | 1536×256 | Y | D5 flat | Two joined red stitches extending under street, loose thread at right |

The three backs must be derived from the approved front silhouettes and blanked/painted accordingly; independent generation must not change their contour. This is a cleanup task, not six incompatible houses.

### Spread 04 asset stack — screenshot hero

| ID | Size | Alpha | Band / hinge | Exact subject supplement |
|---|---:|:---:|---|---|
| 04a stair-ground | 2048×1024 | Y | D1 flat | Crosshatched hall floor and chalk-like construction scores, left prose area clear |
| 04b tall-back | 1536×1024 | Y | D2 B | Rear wall shaped like three crooked roof peaks, open center void, deep plum ink |
| 04c tread | 512×256 | N | D4 linked | One wide paper stair tread, teal stipple and worn cream leading edge, no cast shadow; reused seven times |
| 04d riser | 512×256 | N | D4 linked | Matching vertical stair face, dark crosshatching and visible fold score; reused seven times |
| 04e rib-L1…L5 | each 384×1024 | Y | D5 F | Five separate left curved architectural banister blades, each tapering upward like a paper rib, root shape shared, progressively longer arc; five files |
| 04f rib-R1…R5 | each 384×1024 | Y | D5 F | Five complementary right blades, individually inked rather than mirrored texture; five files |
| 04g heart | 512×640 | Y | D4 B | Small amber folded-paper heart shaped like a house lantern, irregular square facets, no flesh, tab foot |
| 04h nib | 384×640 | Y | D4 B | Tiny Nib at foot of stairs looking upward, bag held still, sleeve notch visible |
| 04i chimney | 512×640 | Y | D5 B | Crooked chimney strip and one attached curling paper plume, hollow cream rim |
| 04j spine-thread | 256×1024 | Y | D5 flat | Red thread through seven visible stitch holes, travels vertically along stair spine |
| 04k fan-L-low | 1024×1024 | Y | D5 F | Cleanup composite of approved five open left blades at final fan angles; no new identity |
| 04l fan-R-low | 1024×1024 | Y | D5 F | Matching cleanup composite of five open right blades |

04k/l are low-tier derivatives, not additional high-tier layers. Crop rib masters tightly into medium variants; never decode ten full 384×1024 masters plus all surrounding high-res art on a phone. Treads/risers use actual edge geometry or CSS strips from G05; they are intentionally rectangular opaque surfaces.

### Spread 05 asset stack

| ID | Size | Alpha | Band / hinge | Exact subject supplement |
|---|---:|:---:|---|---|
| 05a gallery-ground | 2048×1024 | Y | D1 flat | Faded wallpaper and narrow gallery floor, fine frame-shaped dust marks; prose area clear |
| 05b portraits-back | 1024×768 | Y | D2 B | Three small ornate paper frames joined on one easel, each child holds a tiny book showing an amber-window house |
| 05c portraits-mid | 1024×768 | Y | D3 B | Two different framed children, same recursive book/house motif, joined paper easel |
| 05d portraits-front | 1024×768 | Y | D4 B | Two final portraits with same motif, red thread connecting lower corners, joined paper easel |
| 05e empty-frame | 640×896 | Y | D5 B | Eighth ornate oval cream frame, center entirely transparent, soot edge, red hanging loop |
| 05f shutter-left | 256×512 | Y | D4 L | Small dark paper left shutter with slats like folded fingers, no human eye |
| 05g shutter-right | 256×512 | Y | D4 R | Matching right shutter, asymmetrical ink, no human eye |
| 05h nib | 384×640 | Y | D4 B | Nib sidestepping away from empty frame, hood partly turned, black bag behind knee |
| 05i seam | 1536×256 | Y | D5 flat | Three joined red stitches, needle holes more closely spaced |

Do not demand legible tiny lettering or fully nested illustrations beyond one child→book→house level. The seven portraits can remain suggestive faces at final display scale.

### Spread 06 asset stack

| ID | Size | Alpha | Band / hinge | Exact subject supplement |
|---|---:|:---:|---|---|
| 06a floor | 2048×1024 | Y | D1 flat | Hall floor ending at narrow threshold, red thread grooves on both sides, prose zone clear |
| 06b outside | 1024×1024 | N | D0 flat | Cool early dawn Halloween street beyond a doorway, no people, amber near horizon |
| 06c wall-left | 768×1024 | Y | D3 L | Left interior teal wall with square window cutout, scored paper tabs, soot roof attachment edge |
| 06d wall-right | 768×1024 | Y | D3 R | Right interior wall, matching square window opening and red seam holes |
| 06e roof | 1536×768 | Y | D5 ridge | House's three-peaked roof underside, visible fold braces and a central cream ridge |
| 06f threshold | 1024×256 | Y | D4 flat | Worn teal paper door sill with a single red thread stretched across |
| 06g nib-step-1 | 384×640 | Y | D4 B | Nib first walking pose, left foot lifted, black bag in right hand, unchanged notch |
| 06h nib-step-2 | 384×640 | Y | D4 B | Same registered body scale and head position, second walking pose across threshold |
| 06i nib-step-3 | 384×640 | Y | D4 B | Same character final walking pose outside, coat shading suggests cloth, bag now a folded normal bag |
| 06j nib-shadow | 768×256 | Y | receiver | Small child's elongated shadow with bag silhouette, starts at heel contact |
| 06k tightening-thread | 1536×1024 | Y | D5 flat | Vermilion binding stitched around doorway perimeter, transparent center, no words |

Reuse 06c/d/e in spread 07; they must remain the same house. Animate three Nib poses by short registered crossfades and translation, not a newly generated character on every frame.

### Spread 07 asset stack

| ID | Size | Alpha | Band / hinge | Exact subject supplement |
|---|---:|:---:|---|---|
| 07a outside-wide | 2048×1024 | N | D0 flat | Wider version of dawn street, looking outward from inside a house, empty lower-left text reserve |
| 07b gate | 1536×512 | Y | D2 B | Low crooked garden gate seen from house, cream paper edges, open center passage |
| 07c nib-free | 512×768 | Y | D3 B | Nib outside looking back apologetically, orange coat softly cloth-shaded but still hand-drawn, neat tear on left sleeve, normal candy bag |
| 07d ground-shadow | 1024×256 | Y | receiver | Nib's ordinary dawn shadow attached to both feet, same light direction as outside |
| 07e seam-loop | 1536×1024 | Y | frame | Red binding stitches outlining inner viewport doorway, joins aligned to reused wall holes |
| 07f gutter-remnant | 256×1024 | Y | D1 flat | A final strip of book gutter peeling away, cream torn edge, one loose red thread |

Reuse 06c/d/e as the viewport frame and G05 for their exposed backs; do not generate replacement architecture. Frame is a separate rig above the outside world, below readable cream text margins.

### Spread 08 asset stack

| ID | Size | Alpha | Band / hinge | Exact subject supplement |
|---|---:|:---:|---|---|
| 08a street-ground | 2048×1024 | Y | D1 flat | Ordinary quiet street at dawn, small amber leaves, narrow path ending at central house, prose area clear |
| 08b neighbors | 1536×768 | Y | D2 B | Two modest flat neighboring houses and bare tree, muted cream/teal, no figures |
| 08c child | 256×512 | Y | D4 B | New small trick-or-treater silhouette with paper cat-ear hood and empty bag, face unrendered |
| 08d gate | 768×384 | Y | D5 B | Miniature garden gate with one open slat, echo of 07b |
| 08e binding-tail | 1024×256 | Y | D6 flat | Red stitch resolving into loose bookbinding thread across the outer margin, ends fully visible |

Reuse 01c/d/e/f/g/i for the final house and its window. Their exact recurrence sells the ending. The next child's silhouette is the only new human shape.

### Required flat fallbacks and non-raster assets

Export **F01…F08**, each 2048×1024 opaque PNG master: one assembled, fully open, unlettered illustration per spread using its approved layers in the planned composition. These are deterministic composites/render captures after assembly, not eight new illustration generations. Derive 1024×512 WebP versions targeted ≤90 KB each for no-JS, loading, low tier, and reduced motion. Derive eight 768×1024 portrait crops/recompositions too, each ≤100 KB, keeping main plot clue and separate HTML prose. If a crop loses a clue, recompose using the existing layers.

Other production deliverables: eight spread copy records and visual descriptions; two WOFF2 font subsets plus license; a favicon derived from the amber square window; seven short paper-motion SFX plus one shared three-knock motif; one wind bed; one original three-note music stem; eight optional narration files and timing records. Keep source audio WAV 48 kHz/24-bit mono where appropriate; deliver narration/SFX AAC/M4A with tested Opus alternative as useful, not untested browser assumptions. Total delivered optional audio ≤4 MB (narration roughly 3 minutes at 48–64 kbps mono leaves room for SFX).

**Asset acceptance:** exact dimension and filename; nonempty expected alpha; no opaque background around cutouts; no clipped thread or roof tip; no unintended text; approved Nib identity, sleeve side, house geometry; safe prose rectangle; tested edge halos; byte/pixel report; source prompt, tool, reference IDs, date, cleanup recipe, and rights/provenance record. Store untouched originals in `art/source`, cleanup in `art/processed`, optimized exports in `site/public/art`. Never overwrite the original generation. The mockups below are composition references only and must not be treated as a source of separate alpha layers.

## 6. Kiro plan: real build evidence, not decorative config

This is a proposed directory and workflow. Do not create pretend completed specs or hook execution logs during this design pass. The implementation phase must use Kiro on actual feature work and retain real diffs and reports. Use the Kiro IDE for spec-driven work and local hooks; CLI V3 is an optional equivalent after verifying its installed version. The current [spec documentation](https://kiro.dev/docs/specs/) defines requirements/design/tasks artifacts; [steering documentation](https://kiro.dev/docs/steering/) places workspace guidance in `.kiro/steering/`. [Hooks](https://kiro.dev/docs/hooks/) run locally in IDE/CLI, while web sessions do not execute them. A static deployed site has no dependency on Kiro running.

```text
/.kiro/
  steering/
    product.md
    tech.md
    structure.md
    art-bible.md
    interaction-accessibility.md
    evidence.md
  specs/
    01-paper-engine/{requirements.md,design.md,tasks.md}
    02-story-and-assets/{requirements.md,design.md,tasks.md}
    03-sound-and-reading/{requirements.md,design.md,tasks.md}
    04-performance-and-release/{requirements.md,design.md,tasks.md}
  hooks/
    validate-art.json
    validate-timeline.json
    verify-spread.json
```

Braces above describe three real files per feature, not a literal brace-named directory. No `.kiro` files or subdirectories enter `.gitignore`.

### Specs and meaningful acceptance criteria

| Spec | Requirements to write in EARS-style acceptance statements | Design / tasks / proof |
|---|---|---|
| 01 paper engine | When scroll position changes, every fold derives from current position; when travel reverses, no narrative state is lost; when 3D is unavailable, all eight spreads remain readable | Build a single hinge and double-sided leaf, then the seven-step accordion; prove flat/half/open and reverse states before multiplying art |
| 02 story and assets | When any spread is current, its approved copy and visual clue are present; when a cutout is exported, alpha, manifest, pivot, and source provenance exist | Generate approved references; assemble 01 and 04 first; manifest validator; then 02/03/05/06/07/08; continuity contact sheet |
| 03 sound and reading | Until sound is deliberately enabled, no audio plays; when narration is interrupted, old speech stops; when reduced motion/no JS applies, the complete ending is readable | Native range ribbons; controlled AudioContext; eight static illustrations; screen-reader and keyboard reading pass |
| 04 performance and release | When loaded cold on target phone, title reaches the agreed budget; when a spread unloads, its images stop being retained by app code; when deploying, no required asset or `.kiro` evidence is omitted | Image variants and report; real phone profiling; release build; static-host smoke test; video and write-up evidence |

Example properties for Kiro-assisted property-based tests: sampled progress always produces finite transforms; fold values remain within authored limits; crossing boundaries in either direction selects one coherent outgoing/incoming pair; returning to the same progress yields the same visual transforms; assets with alpha-required roles actually contain transparent pixels; every story asset ID resolves. Random progress paths are valuable because direction changes expose bugs a linear demo misses. Tests do not prove artistic quality or accessibility; inspect both separately.

### Steering docs and their exact job

| File | Inclusion proposal | Content that prevents drift |
|---|---|---|
| product.md | Always | Audience, four-minute complete story, eight-spread arc, no button navigation, original Halloween identity, no scope expansion into a platform |
| tech.md | Always | Static Vite/TS, semantic HTML, native scrolling, pure timelines, explicit asset budgets, browser fallbacks, no backend |
| structure.md | Always | Module ownership, asset directories, manifest schema, source preservation, build/test commands once they exist |
| art-bible.md | File match for story/assets/styles | Palette, line quality, Nib sleeve notch, house peaks/window, paper reverse rules, text safe zones; reference this DESIGN and approved sheets |
| interaction-accessibility.md | File match for input/reader/audio/styles | Reduced motion, keyboard, zoom, no sound surprise, no scroll capture, range ribbon semantics, no mandatory tilt |
| evidence.md | Always, kept short | Record what Kiro actually changed and which check actually ran; separate target from measurement; never invent runtime proof or provenance |

Use documented steering frontmatter modes when authoring these files in the installed Kiro version; keep essential product/tech rules always included and avoid loading large binary/art data into every prompt. The document is the creative source of truth; manifests hold implementation details.

### Agent hooks: precise automation and limits

Current hook files use `.kiro/hooks/*.json`, `version: v1`, an event trigger, optional regex matcher, and command or agent action. Use the [current hook reference](https://kiro.dev/docs/hooks/) and [trigger reference](https://kiro.dev/docs/hooks/types/) when implementing, rather than assuming legacy `.kiro.hook` syntax.

| Hook file | Trigger / match | Action and useful artifact | Guard against noise |
|---|---|---|---|
| validate-art.json | `PostFileSave`; manifest JSON or processed art image extension | Command invokes `node tools/check-assets.mjs`; validate referenced files, dimensions, alpha expectation, bytes, pivot bounds; report compact JSON with failing IDs | Read-only checker; debounce changed paths; exclude generated reports and output directory; source PNGs validate only once their manifest record exists |
| validate-timeline.json | `PostFileSave`; timeline/paper/input TS paths | Command runs focused invariants and type checks; persist failure summary under reports/qa | No browser screenshot on every save; no auto-format/save recursion |
| verify-spread.json | `PostTaskExecution`; task completion context | Agent action checks acceptance IDs against actual artifacts, invokes relevant headless snapshots for changed spreads, reports which physical-device checks remain pending | Only at task boundary; never marks phone testing complete from an emulator; skip if implementation commands do not exist yet |

Representative **proposed** hook definition, to install only alongside its actual checker:

```json
{
  "version": "v1",
  "hooks": [
    {
      "name": "Validate story asset contracts",
      "trigger": "PostFileSave",
      "matcher": "(story-manifest\\.json$|art/processed/.*\\.(png|webp|avif)$)",
      "action": {
        "type": "command",
        "command": "node tools/check-assets.mjs"
      }
    }
  ]
}
```

Normalize path separators in the eventual matcher/checker for Windows. Hook context arrives via stdin; consume that structured event rather than concatenating filenames into shell commands. A post-save failure is feedback, not a magical release block. CI must rerun the asset and timeline checks before shipping. Verify all hooks by intentionally introducing and then reverting one local invalid asset/transform, capturing the genuine failure and recovery.

**Optional MCP:** a local browser automation MCP can let Kiro capture deterministic story positions and inspect reading semantics; restrict it to the local build during implementation. It adds no runtime dependency. Do not install an MCP just to list it in the write-up. Image generation in this design pass uses Codex's built-in image tool; describe that honestly, separately from Kiro-authored code/specs/hooks.

### Build order, exit gates, and schedule

| Phase | Scope | Exit evidence | Effort estimate |
|---|---|---|---|
| A: design lock | This document, two concept images, approved reference identities next | Readable arc, agreed visual composition, exact asset ledger | Current design pass + reference review |
| B: one real paper object | Kiro specs/steering; native scroll; title house and basic page turn | Real browser captures at p=0/.5/1; reverse scroll; no-JS text | 1–2 focused days |
| C: hero vertical slice | Spread 04 stairs/ribs, medium phone art, one transition | Actual phone performance, hinge continuity, one alpha audit | 2–3 days |
| D: whole book | Remaining six spreads, all copy, final enclosure | Full story read-through and still contact sheet; continuity pass | 4–6 days |
| E: sound and access | Ribbons, original audio, reading edition, reduced motion | Gesture unlock/mute, keyboard and screen-reader pass | 1–2 days |
| F: polish and entry | Asset budgets, phone/Safari fixes, free URL, real Kiro evidence, demo | Cold hosted smoke test, final checklist, 2:45 video | 2–3 days |

Estimates assume a single creator with AI assistance and approved art; they are not guarantees. Aim to lock a complete flat eight-spread story before adding every fine mechanism. By 27 November reserve the final week for QA and the entry; by 2 December freeze features and verify submission materials. If the paper rig fails on phones, retain all eight spreads and use discrete open-state art there; desktop can keep the full construction.

## 7. Risks, acceptance gates, and demo film

| Risk | Early test / symptom | Response and cut line |
|---|---|---|
| Looks like parallax wallpaper, not a pop-up book | Title house has no visible reverse, tab, contact, or edge-on moment | Fix spread 01 material geometry before generating all scenes; require flat/half/open photos of the rig |
| Stair/rib mechanism exceeds practical CSS complexity | Detached seams, z sorting errors, phone jank | Prove 04 in the vertical slice; merge fan blades, cap geometry; keep the seven-step silhouette and heart |
| Alpha cleanup destroys watercolor or sleeve notch | Dark/white halos, missing thin thread | Transparent generation first, preserve originals, inspect three backing colors; hand-correct local mask; simplify fringe before changing identity |
| Story twist feels arbitrary or cruel without setup | Readers cannot identify an earlier clue after finishing | Keep shadow-following, blank backs, eighth frame, and outside-hand rule; run a five-person silent read and ask for the reveal in their own words |
| No-button concept becomes undiscoverable | First-time phone reader stalls at title | Native scroll always works; visible curling edge and marginal cue; repeat once after idle, no tutorial overlay |
| Beautiful desktop image becomes unreadable phone miniature | Text below 18 px, missed clue, horizontal crop | Portrait theater plus normal-flow prose; recompose existing layers; test minimum viewport before fine art |
| Initial art payload delays hook | Cold title appears after several seconds of black | Inline real title and cream page, ≤90 KB flat fallback, defer full pop-up and all audio |
| Audio/tilt policies create a start wall | Silent context or permission dialog interrupts opening | Explicit sound ribbon only; never require orientation permission; no plot clue relies on audio |
| CSS subtree flattened by effects on Safari | Card depths disappear or leaves sort incorrectly | Keep filters/opacity off rig ancestors; static receiver shadows; flat fallback if necessary |
| Kiro claim exceeds actual use | Only empty config files exist at demo time | Build from real specs, test hook failure and recovery, retain small factual evidence log; show actual diffs, not staged terminal output |
| Scope consumes submission time | Eight scenes still incomplete late November | Complete the flat story first; cut narration, ambient dust, tilt, high-tier individual ribs in that order; never cut the ending |

### Definition of done for the eventual build

- Eight complete spreads, all approved copy, and a fair ending; an uninterrupted scroll from title to last line works on desktop and a real phone.
- Title and hero folds show attachment, reverses, and believable shadows; page turns work in both directions at arbitrary progress.
- No required buttons, accounts, sensor dialogs, sound, cursor-only discoveries, or gesture puzzles. Body text stays selectable and zoomable.
- Reduced motion, no-JS, keyboard, and reading edition each retain the same story. Screen-reader flow is checked with a real reader, not only an automated score.
- Cold-load/network and frame-time budgets are recorded on named hardware/browser versions. Source and browser checks are labeled separately from physical-device observations.
- Assets are alpha-checked and licensed/provenance-recorded; original generations remain intact; public GitHub code can reproduce the deployed build.
- Real Kiro specs, steering, and executed hooks are present and tracked, with a factual usage write-up. Public URL and demo match the actual shipped behavior.

### Demo-video storyboard — 2:45 total

Capture the actual application at a stable frame rate, not animated concept images. Use book sound softly underneath intelligible voiceover. Keep the pointer visible only when demonstrating cause and effect; use a physical phone shot for touch proof. The demo deliberately reveals the ending because judges need proof of a complete story. The public site itself has no spoiler splash.

| Time | Shot / action | Voiceover / message |
|---|---|---|
| 0:00–0:10 | Cold title, three paper knocks, roof rises under one scroll, amber eye follows cursor | “This book asks you to help a child escape. Every page you open makes that possible.” |
| 0:10–0:23 | Title moves into Nib at the doorway; show there is no toolbar | “The Last House on the Page is a complete Halloween story for anyone who wants to read, touch, and look—without learning game controls.” |
| 0:23–0:40 | Slow street concertina; lean to show unpainted house backs and tabs | “The drawings are actual layers. The paper has backs, hinges, depth, and rules.” |
| 0:40–1:00 | Spread 04 flat→half→open, a short reverse scrub, then full ribcage silhouette | Let paper sound carry two seconds. “A staircase becomes a ribcage. The interaction is the foreshadowing.” |
| 1:00–1:15 | Portrait gallery's empty eighth frame; cut to real phone vertical swipe with readable copy | “The same story works in your hand. It doesn't need sound, a mouse, or a sensor permission.” |
| 1:15–1:35 | Nib leaves; paper leaf passes; viewport becomes house interior; final miniature window and three knocks | “You weren't rescuing him from the Keeper. You were becoming its replacement.” Hold last image long enough to read |
| 1:35–1:52 | Real phone sound ribbon and a short quiet narration clip; then reduced-motion reading edition | “Sound is optional. A quiet, reduced-motion reading edition keeps every clue and the ending.” |
| 1:52–2:19 | Kiro IDE spec acceptance criteria → fold implementation diff → real asset hook catches invalid alpha → corrected check | “Kiro turned the paper rules into specifications, kept the art and access requirements in steering, and checked each asset and timeline change with hooks.” Use only features actually used |
| 2:19–2:34 | Genuine QA report, cold hosted page, desktop/phone side by side | State the measured device/load result only after measuring it. One sentence on static hosting and no backend |
| 2:34–2:45 | Hero book silhouette and final title, unobtrusive free URL and public repository URL added in video edit | “A spooky interface earns its place when the way you read becomes the story.” End with the book, not a tool logo |

Record a 2:35 rough cut so natural pauses remain below 2:45; never plan to use the full 2:59. Show working behavior rather than compressing every spread into unreadable cuts. Include no third-party marks or music without rights, per the [video requirements](https://kiroween.devpost.com/rules).

## 8. Concept mockups and exact generation prompts

These images visualize material, silhouette, depth, and composition. They do not prove layer separation, story-text accuracy, interaction, performance, or final phone layout. Mockup 1 is the key spread midway through its pop-out; mockup 2 is the title spread. Both are opaque presentation art, intentionally showing the whole book on its desk. Production cutouts require separate generation under the ledger contract.

### Mockup 1 — staircase / ribcage, midway open

![Concept mockup: the staircase unfolding into paper ribs](mockup_1.png)

**Final prompt for built-in image generation:**

> Use case: illustration-story / ui-mockup. Create one polished landscape 3:2 concept illustration of an original interactive Halloween pop-up storybook titled The Last House on the Page. This is a screenshot-like view of the experience itself: an open handmade book on a nearly black ink-washed wooden desk, three-quarter view from above, book fills 90 percent of image, no browser frame, no devices, no real hands, no interface buttons. It must look entirely hand drawn in irregular crow-quill ink, graphite, restrained watercolor and hand-cut cream paper, with tangible engineered pop-up depth, not glossy CGI or a flat illustrated scene. Central/right page: a seven-step teal paper staircase is caught MID-UNFOLD, half raised, becoming an immense architectural ribcage. Five long soot/plum curved banister-paper blades on each side fan outward from two visible low pivots. Some blades are still partly folded, showing blank cream reverse faces, visible score lines and glue tabs. Three crooked rooflike peaks rise behind it. A small folded amber paper heart-lantern glows between the ribs. Vermilion binding thread climbs the staircase. One tiny frightened paper child in pumpkin-orange pointed-hood raincoat, striped socks, black square candy bag, triangular notch in his anatomical left sleeve, stands at stair foot for scale. Cream torn cut edges, physical attachment points, separated soft cast shadows onto paper and subtle watercolor grain are essential. The whole mechanism rises dramatically beyond the upper book silhouette but stays within image. Preserve a quiet cream left-page area with beautiful dark serif story text, exact and only: “A little higher,” Nib whispered. Then below: “The stairs began to breathe.” Palette: unbleached cream #E9D9B5, soot #201D25, bruised plum #51445F, oxidized teal #54716C, amber #E7A13F, sparse binding red #B64037. Warm desk lamp from upper left, cool plum night wash, amber heart as focal point. Ominous middle-grade Halloween mystery, magnificent rather than gory, original visual identity. No recognizable franchise characters or logos, no neon, no plastic, no pumpkins scattered as filler, no watermark, no arrows, no progress bars. Opaque background.

### Mockup 2 — title / invitation

![Concept mockup: the title spread and its small watchful house](mockup_2.png)

**Final prompt for built-in image generation:**

> Use case: illustration-story / ui-mockup. Create one polished landscape 3:2 title-spread concept illustration for an original interactive Halloween pop-up storybook. The entire scene is handcrafted crow-quill ink, fine graphite, muted watercolor and real-looking cut cream paper. Show the open book on a nearly black ink-washed wooden desk, three-quarter overhead angle, book fills 90 percent of image; its complete lower outer edges and gutter remain visible. On the left cream page, beautiful ORIGINAL irregular condensed ink capitals, stacked clearly and exactly: “THE LAST HOUSE” then “ON THE PAGE”. Add a small vermilion thread underline. Below in generous dark serif lettering, exact two sentences: “Every Halloween, one house goes missing.” and “Tonight, it arrived at your door.” No other text. On the right/gutter a miniature crooked soot-black and faded-teal house physically rises from the page on a V-fold: three uneven roof peaks, two hinged wall panels, visible blank cream reverse surface, deckled card edges, score lines, glue tabs and separated paper contact shadows. One square amber window shines as if watching the viewer. Its tiny front door stands slightly ajar with only a small orange sleeve and cream hand just visible, triangular notch in sleeve; do not show a whole child. A thin vermilion binding seam runs down house and gutter. Two delicate bare-tree paper silhouettes and a small plum crescent moon sit behind the house; sparing atmosphere, lots of quiet cream paper. A tiny corner of the right leaf curls toward viewer as a scroll affordance, no drawn arrow. Warm desk lamplight from upper left, cool bruised-plum paper shadows, amber window brightest detail. Palette: #E9D9B5 cream, #201D25 soot, #51445F plum, #54716C teal, #E7A13F amber, #B64037 red. It should feel like a treasured forbidden pop-up book made by a master paper engineer, sinister but inviting, hand-drawn at every scale. No browser chrome, no actual device, no real hands, no buttons or controls, no start label, no modern UI, no franchise logo or recognizable cover imitation, no glossy CGI, no watermark. Opaque background.

### Generation record and visual review

Generated with the built-in image tool on 30 October 2026. Two initial generations plus one targeted edit to mockup 1; no CLI/API fallback. Original tool outputs remain preserved in the tool's generated-images directory. Selected PNGs have been copied into this repository at the requested paths.

| File | Actual format / dimensions | Selected source output | Review |
|---|---|---|---|
| `docs/mockup_1.png` | PNG, RGB, 1536×1024; 2,892,451 bytes | `exec-00982b90-4932-46d2-8b2f-e400f5150081.png` | Revised to lower/spread the rib fans and bring roof tips into frame; cream reverse faces, pivots, staircase, amber heart, thread, and Nib read clearly. Excerpt lettering is legible. |
| `docs/mockup_2.png` | PNG, RGB, 1536×1024; 3,156,953 bytes | `exec-4be54b5d-c957-4c27-974d-79fbb6930271.png` | Title and both requested sentences are legible; visible gutter, card reverses, amber window, orange sleeve, and curling leaf establish the intended invitation. |

**Honest concept limitations:** the hero image is a stylized partially deployed fan pose, not a mechanically validated half-fold. It depicts more than the specified seven stair treads; exact tread/blade counts, house geometry, sleeve-notch continuity, and hinge constraints belong to the production manifest and rig. Its roof has more decorative windows than the final recurring one-window house. The title window includes decorative muntins. Keep the ledger's simpler production identity rather than copying every generated ornament. Mockup 1's second sentence is visual-development shorthand, not a replacement for spread 04's approved display copy. Both mockups use baked text for composition review; the delivered site must use readable HTML prose. Neither PNG has transparency because these are complete opaque scenes, not production cutouts. These preview files do not consume the runtime asset budgets.

**Exact targeted edit prompt used for the selected mockup 1:**

> Use case: precise-object-edit. Edit this pop-up storybook concept mockup, preserving its beautiful crow-quill ink and watercolor cream-card materials, original palette, warm desk, left-page legible exact text, tiny orange raincoat child with black candy bag, amber heart lantern and vermilion binding thread. Change ONLY the pop-up's deployment and framing: depict the central staircase/rib mechanism unmistakably HALFWAY OPEN, not fully standing. There must be SEVEN broad stair steps total, a shallow partly unfolded accordion near the page, with the bottom three elevated and the remaining four still partly compressed flat toward the rear. On each side FIVE large curved paper rib blades open into a low fan at only about 45 degrees above the page, several visibly still packed together, cream reverse faces exposed. Make the engineered hinge/fold state very clear. The roof backdrop is also partly folded down. Pull the viewpoint back enough that the COMPLETE book and ALL roof and rib tips sit inside the image with a small dark desk margin on every side, especially at the top. The staircase and ribs remain dramatically dimensional and attached by visible glue tabs, but this is a MID-POP-OUT state, not a finished cathedral. Do not add elements, UI, hands, arrows, labels or extra text. Preserve the exact left-page words: “A little higher,” Nib whispered. The stairs began to breathe. Same landscape aspect ratio, opaque background. This is a handmade illustrated pop-up book, never plastic or glossy CGI.

**Completed checks for this design pass:** both PNGs decode at their reported dimensions; both relative image links resolve; the document contains five scored concepts, eight story spreads, eight corresponding asset stacks, and the complete Kiro/demo plan. Both selected images were visually inspected. No site implementation, runtime performance test, physical-phone test, deployment, or Kiro hook execution has been performed in this design-only pass.
