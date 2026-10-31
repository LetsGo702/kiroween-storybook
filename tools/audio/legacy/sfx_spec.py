"""B4TTL3B0TS sound cues for ElevenLabs sound generation.

Each cue: stem (also the in-game sfx name), prompt, generated duration (s), max kept length (s), kind.
kind: 'impact' (front-loaded, trimmed tight), 'fx' (keeps its tail), 'loop' (kept whole, for looping).
"""
STYLE = ('cozy steampunk tabletop game sound effect, small brass and copper clockwork toy robots on a wooden '
         'and brass game table, warm, tactile, crisp, close-miked, dry, no music, no voice')

C = []
def a(stem, prompt, dur, maxlen, kind='fx'):
    C.append(dict(stem=stem, prompt=f'{prompt}. {STYLE}', dur=dur, maxlen=maxlen, kind=kind))

# interface
a('click',   'a soft brass button press: a small tight mechanical click with a tiny spring', 0.5, 0.25, 'impact')
a('tick',    'one single tiny ratchet tooth click, very short and light', 0.5, 0.15, 'impact')
a('lift',    'a little clockwork robot picked up off the table: a quick rising servo whir with a puff of steam', 0.8, 0.6)
a('clank',   'a small metal toy robot set down onto a brass plate: a solid little clunk with a short steam puff', 0.6, 0.45, 'impact')
a('lock',    'a heavy brass latch snapping shut into a notch: a satisfying chunky mechanical clack', 0.6, 0.4, 'impact')
# the board
a('ratchet', 'a large brass gear ring on a game table turning one notch: a quick run of heavy ratchet clicks ending in a deep clunk', 1.0, 0.9)
a('iris',    'a mechanical iris shutter of brass blades sliding open with a whirr and a soft final clunk', 1.0, 0.9)
# moving
a('roll',    'small metal wheels of a toy robot rolling quickly across a brass and wood table with a light gear whir', 1.2, 1.1, 'loop')
a('rumble',  'small tank treads of a heavy toy robot rumbling a short distance over a brass table, clanking tread links', 1.2, 1.1, 'loop')
a('hop',     'a small two-legged clockwork robot taking one springy hop and landing with a tinny tap', 0.6, 0.4, 'impact')
a('rotor',   'a tiny brass propeller robot flying a short hop: a fast whirring rotor buzz that rises and falls', 1.2, 1.1)
# combat
a('saw',     'a small buzzsaw on a toy robot revving up from slow to a high spinning whine', 0.9, 0.8)
a('hit',     'two small metal toy robots crashing together: a sharp clang with a thud and a spray of sparks', 0.7, 0.5, 'impact')
a('punch',   'a steam piston fist punching forward hard: a pneumatic hiss-thrust then a heavy metal bonk', 0.7, 0.55, 'impact')
a('rivet',   'a pneumatic rivet gun firing one rivet: a sharp pop with a short hiss', 0.5, 0.35, 'impact')
a('ko',      'a toy steam robot running out of steam: a long hissing steam release while its gears wind down and it tips over with a clunk', 1.6, 1.5)
# tricks
a('steam',   'a burst of steam blasting from a small brass boiler valve, a big soft hiss', 1.0, 0.8)
a('swap',    'a strong magnet pulling two metal objects past each other: a warbling magnetic hum that swoops and snaps', 1.0, 0.8)
a('anchor',  'a heavy iron anchor dropped onto a brass table with a rattling chain and a deep thunk', 1.1, 0.9)
a('heal',    'a small wrench quickly tightening a bolt on a toy robot, two ratchet clicks then a bright little chime', 0.9, 0.7)
# results
a('crown',   'a small brass bell ding with a warm shimmer, a point scored', 1.0, 0.9)
a('win',     'a short cheerful victory flourish played on a steam whistle and small brass bells, about two seconds', 2.2, 2.2)
a('lose',    'a short gentle descending steam whistle sigh, a friendly "oh well", soft and not sad', 1.4, 1.3)

MUSIC = dict(stem='music_tavern', ms=60000, prompt=(
    'Cozy steampunk tavern board-game background music: warm and playful, a light accordion and plucked banjo with '
    'soft brass, a ticking clockwork percussion groove, gentle upbeat swing tempo around 100 BPM, low intensity so it '
    'sits under game sounds, no vocals, loops smoothly'))

MUSIC_TRACKS = [MUSIC,
    dict(stem='music_title', ms=45000, prompt=(
        'Title-screen theme for a cozy steampunk clockwork battlebot board game: a warm, inviting, slightly '
        'mischievous waltz-like melody on music box, accordion and soft brass, ticking clock percussion, gentle '
        'steam-whistle accents, medium tempo, hopeful and charming, no vocals, loops smoothly')),
    dict(stem='music_battle', ms=60000, prompt=(
        'Playful but driving battle music for a steampunk clockwork robot duel on a tabletop: bouncy upright bass, '
        'snappy brass stabs, banjo and accordion, mechanical clank and ratchet percussion, 120 BPM, confident and '
        'fun rather than dark, low enough intensity to sit under sound effects, no vocals, loops smoothly')),
    dict(stem='music_tension', ms=45000, prompt=(
        'Tense countdown music for the final turns of a steampunk board game duel: a ticking clock pulse, rising '
        'pizzicato strings, low brass swells and a steady gear-click rhythm, 128 BPM, suspenseful but cozy, no '
        'vocals, loops smoothly')),
]
