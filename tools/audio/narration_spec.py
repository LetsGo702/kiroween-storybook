"""Narration and voice lines. Story text is copied verbatim from site/js/story.js (audio tags in [] are v3
performance cues, not spoken). Variation lines get several takes so the engine can rotate them."""
import json, os, re, sys

VOICE = 'vflhOcwDlonnVFj3wJqz'  # Voice Library "Sam - Dark and Scary" (owner's pick, 2026-10-31); was Declan 1BfrkuYXmEwp8AWqSLWk
MODEL = 'eleven_v3'

HERE = os.path.dirname(os.path.abspath(__file__))
STORY_JS = os.path.join(HERE, '..', '..', 'site', 'js', 'story.js')

# per-paragraph performance cue, keyed (spread, index); default is the owner-approved [scary] read (Sam)
CUES = {
    ('01', 0): '[scary, slowly]', ('01', 1): '[whispers]', ('01', 3): '[ominous, slow]',
    ('02', 1): '[in a small frightened child voice]', ('02', 3): '[in a small urgent child whisper]',
    ('03', 1): '[slowly]', ('03', 2): '[in a small child voice]',
    ('04', 1): '[whispers, childlike]', ('04', 3): '[ominous]', ('04', 4): '[pleading child voice]',
    ('05', 2): '[slowly, ominous]', ('05', 3): '[nervous child voice]', ('05', 4): '[whispers]',
    ('06', 1): '[in a hopeful child voice]', ('06', 4): '[softly]',
    ('07', 3): '[sad, sincere child voice]', ('07', 4): '[slowly]', ('07', 5): '[whispers, chilling]',
    ('08', 3): '[strained]', ('08', 4): '[whispers]', ('08', 5): '[sweet, bright child voice]',
}


def story():
    js = open(STORY_JS, encoding='utf-8').read()
    out = []
    for m in re.finditer(r"id: '(\d\d)'.*?paras: \[(.*?)\],\s*(?:margin: '(.*?)',)?", js, re.S):
        sid, body, margin = m.group(1), m.group(2), m.group(3)
        paras = [p.replace("\\'", "'") for p in re.findall(r"'((?:[^'\\]|\\.)*)'", body)]
        out.append((sid, paras, margin))
    return out


def clips():
    """[(clip_id, kind, spread, passage_index, text_spoken, display_text, takes)]"""
    items = []
    for sid, paras, margin in story():
        for i, p in enumerate(paras):
            cue = CUES.get((sid, i), '[scary]')
            items.append((f'n{sid}-{i + 1:02d}', 'narration', sid, i, f'{cue} {p}', p, 1))
        if margin:
            items.append((f'm{sid}', 'margin', sid, None, f'[whispers] {margin}', margin, 3))
    short = [
        ('w-turn', 'whisper', 'Turn the page...', '[whispers] Turn the page...'),
        ('w-higher', 'whisper', 'A little higher.', '[whispers, childlike] A little higher.'),
        ('w-keeper', 'whisper', 'Before the Keeper comes.', '[urgent whisper] Before the Keeper comes.'),
        ('w-knock', 'whisper', 'Knock... knock... knock.', '[whispers, slow] Knock... knock... knock.'),
        ('w-trick', 'whisper', 'Trick or treat?', '[sweet child voice] Trick or treat?'),
        ('w-back', 'whisper', 'Turn back...', '[whispers] Turn back...'),
    ]
    for cid, kind, disp, spoken in short:
        items.append((cid, kind, None, None, spoken, disp, 3))
    intro = [
        ('i-visitor', 'Ah... a visitor. Come closer, dearie. The book has been waiting for you.', '[scary, delighted] '),
        ('i-storm', 'Dreadful night for reading. Perfect night for it, too.', '[chuckles darkly] '),
        ('i-key', 'Turn the key... if you dare.', '[whispers] '),
        ('i-lock', 'Mind the lock. It bites. Only a little.', '[scary, amused] '),
        ('i-hear', 'Shh. Do you hear it? Something inside is knocking.', '[whispers] '),
        ('i-paper', "Don't be frightened. It's only paper. Mostly.", '[sly] '),
        ('i-welcome', 'Welcome... to the Last House on the Page.', '[scary, slow, grand] '),
        ('i-begin', 'Heh heh heh... let us begin.', '[cackles softly] '),
    ]
    for cid, line, cue in intro:
        items.append((cid, 'intro', 'intro', None, cue + line, line, 2))
    return items


if __name__ == '__main__':
    it = clips()
    print(len(it), 'clips,', sum(t for *_, t in it), 'takes,', sum(len(s) * t for _, _, _, _, s, _, t in it), 'chars')
    for c in it[:6]:
        print(c)
