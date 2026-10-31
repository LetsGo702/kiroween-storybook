"""Re-encode mastered WAVs at delivery bitrates and write site/assets/audio/manifest.json.
python tools/audio/build_manifest.py
voice + sfx: MP3 48 kbps mono (voice mastered to -16 LUFS, SFX -16..-30 per cue)
music: Ogg Opus 48 kbps stereo + MP3 64 kbps fallback, -24 LUFS, seamless loops"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import master as M
from narration_spec import VOICE

HERE = os.path.dirname(os.path.abspath(__file__))
W = os.path.join(HERE, 'work')
A = os.path.join(HERE, '..', '..', 'site', 'assets', 'audio')


def load(p):
    return json.load(open(p)) if os.path.exists(p) else {}


voice, sfx, music = load(f'{W}/voice/meta.json'), load(f'{W}/sfx/meta.json'), load(f'{W}/music/meta.json')
for name, m in voice.items():
    M.encode_mp3(f'{W}/voice/{name}_n.wav', f'{A}/voice/{name}.mp3', 48)
for name, m in sfx.items():
    M.encode_mp3(f'{W}/sfx/{name}_n.wav', f'{A}/sfx/{name}.mp3', 48)
for name, m in music.items():
    M.encode_opus(f'{W}/music/{name}_n.wav', f'{A}/music/{name}.ogg', 48)
    M.encode_mp3(f'{W}/music/{name}_n.wav', f'{A}/music/{name}.mp3', 64, mono=False)

narr = {}
for m in sorted(voice.values(), key=lambda m: m['id']):
    if m['kind'] == 'narration':
        narr.setdefault(m['spread'], []).append({'passage': m['passage'], 'file': m['file'], 'duration': m['duration'], 'text': m['text']})
groups = {}
for m in sorted(voice.values(), key=lambda m: m['id']):
    if m['kind'] != 'narration':
        g = groups.setdefault(m['clip'], {'kind': m['kind'], 'spread': m['spread'], 'text': m['text'], 'takes': []})
        g['takes'].append({'file': m['file'], 'duration': m['duration']})
sg = {}
for m in sorted(sfx.values(), key=lambda m: m['id']):
    g = sg.setdefault(m['sfx'], {'loop': m['loop'], 'lufs': m['lufs'], 'takes': []})
    g['takes'].append({'file': m['file'], 'duration': m['duration']})

size = lambda d: sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(d) for f in fs)
man = {
    'version': 1,
    'notes': ('Paths are relative to site/assets/audio/. narration[spread] = one clip per story paragraph in order '
              '(passage = index into story.js paras). lines = recurring whispers / margin lines / intro one-liners with '
              'several takes to rotate. Voice mastered to -16 LUFS integrated (TP -1.5), music -24 LUFS, SFX per cue. '
              'Music files are seamless loops: loop the whole decoded buffer (Ogg Opus first, MP3 fallback may carry '
              'encoder padding, so prefer Web Audio loopStart=0/loopEnd=duration).'),
    'voice': {'id': VOICE, 'name': 'Declan - Horror, Narrator (ElevenLabs Voice Library)', 'model': 'eleven_v3'},
    'narration': narr,
    'lines': groups,
    'music': {k: {kk: v[kk] for kk in ('file', 'fallback', 'loop', 'duration', 'lufs')} for k, v in sorted(music.items())},
    'sfx': sg,
    'bytes': size(A),
}
json.dump(man, open(f'{A}/manifest.json', 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
print('narration clips', sum(len(v) for v in narr.values()), '| lines', len(groups), '| sfx', len(sg), '| music', len(music),
      f'| {man["bytes"] / 1e6:.2f} MB')
