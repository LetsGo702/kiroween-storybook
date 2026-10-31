"""Halloween SFX + music specs for gen_sfx.py / gen_music.py.
SFX: id -> (prompt, seconds or None, loop?, target LUFS, takes kept)"""

SFX = {
    # storm / intro
    'thunder-crack': ('A close, sharp thunder crack splitting the sky followed by a heavy rolling boom, stormy night, no rain music', 5.0, False, -16, 2),
    'thunder-roll': ('Distant rolling thunder rumbling slowly across the sky on a stormy night', 6.0, False, -20, 2),
    'rain-window': ('Steady rain pattering against an old window pane at night with soft gusts, seamless ambience', 12.0, True, -26, 1),
    'wind-howl': ('Low howling wind whistling around an old house at night, eerie, seamless ambience', 12.0, True, -26, 1),
    'lock-clunk': ('An old heavy brass padlock on a book cover unlocking: a key scraping in, a stiff turn and a deep metal clunk', 2.5, False, -18, 2),
    'key-insert': ('A small old iron key sliding into a brass lock with a metallic scrape', 1.2, False, -20, 2),
    'cover-creak': ('The thick leather cover of a huge ancient book slowly creaking open, stiff old spine cracking, dusty', 3.5, False, -18, 2),
    'dust-puff': ('A soft puff of dust blowing off an old book with a faint papery whoosh', 1.5, False, -24, 1),
    'moth-flutter': ('A few small moths fluttering their wings close by, soft papery flutter', 2.0, False, -24, 1),
    'match-strike': ('A wooden match striking and flaring, then a candle wick catching with a soft whoosh', 2.0, False, -20, 1),
    # house / book
    'door-creak': ('A small wooden door slowly creaking open on rusty hinges in a quiet haunted house', 3.0, False, -18, 2),
    'knock-three': ('Three soft hollow knocks from inside a small wooden box, slow and deliberate', 2.5, False, -18, 2),
    'page-turn': ('A single thick paper page of an old book being turned, close and crisp', 1.0, False, -22, 3),
    'paper-fold': ('A stiff paper pop-up card folding up with a crisp papery snap', 0.8, False, -22, 3),
    'thread-pull': ('A thread being pulled tight through thick paper with a soft zipping rasp', 1.2, False, -22, 2),
    'heart-thump': ('One slow muffled low heartbeat thump like a knock on hollow wood, soft', 1.5, False, -20, 2),
    'ghost-whoosh': ('A soft airy ghostly whoosh passing by with a faint breathy moan, playful not scary', 2.0, False, -22, 2),
    # creatures
    'crow-caw': ('A single crow cawing twice from a rooftop at night, outdoor', 2.0, False, -20, 3),
    'crows-flock': ('A small flock of crows taking off together, wings flapping and cawing', 3.0, False, -20, 1),
    'bats-flutter': ('A few bats fluttering past quickly with leathery wing flaps and tiny squeaks', 2.0, False, -22, 2),
    'cat-meow': ('A black cat giving a low, drawn-out eerie meow in a quiet house', 2.0, False, -20, 2),
    'owl-hoot': ('An owl hooting twice in the distance on a quiet night', 2.5, False, -22, 1),
    'candle-flicker': ('A candle flame fluttering in a draft, faint soft crackle, very quiet ambience', 6.0, True, -30, 1),
}

MUSIC = {
    'bgm-musicbox': ('Eerie slow music box lullaby in a minor key, slightly detuned and warbly like an old wind-up toy, sparse, '
                     'gentle and haunting, soft felt piano underneath, no drums, no vocals, Halloween storybook, loopable', 60),
    'bgm-strings': ('Low sustained dark strings and cello drones, slow tremolo swells, suspenseful and mysterious Halloween '
                    'storybook underscore, sparse plucked pizzicato, no drums, no vocals, loopable', 60),
    'bgm-choir': ('Distant ghostly wordless choir ooh and aah pads drifting in a vast cold church, faint chimes, slow and eerie, '
                  'Halloween storybook ambience, no drums, no lyrics, loopable', 60),
    'bgm-storm': ('Dark stormy night ambience score: low rumbling drones, distant thunder textures, howling wind pads, a few '
                  'creaking wood tones and very soft bell, ominous Halloween intro, no drums, no vocals, loopable', 60),
}
