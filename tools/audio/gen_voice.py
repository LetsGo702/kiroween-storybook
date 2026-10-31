"""Generate narration / voice lines from narration_spec.py.

python tools/audio/gen_voice.py [--only prefix] [--cands 2]
raw takes: tools/audio/work/voice/<clip>_<take>_c<k>.wav (gitignored)
final:     site/assets/audio/voice/<clip>[_<take>].mp3   + work/voice/meta.json
For each take, `cands` candidates are generated; the one whose length is closest to the expected
storytelling pace (and not near-silent) wins.
"""
import json, os, sys, concurrent.futures as cf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import el, master as M
from narration_spec import clips, VOICE, MODEL

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(HERE, 'work', 'voice')
OUT = os.path.join(HERE, '..', '..', 'site', 'assets', 'audio', 'voice')
os.makedirs(WORK, exist_ok=True); os.makedirs(OUT, exist_ok=True)
META = os.path.join(WORK, 'meta.json')
SETTINGS = {'stability': 0.5, 'similarity_boost': 0.75}  # owner's UI settings
cost = {'chars': 0}


def one(clip, take, cands):
    cid, kind, spread, idx, spoken, disp, _ = clip
    name = cid if clip[6] == 1 else f'{cid}_{take + 1}'
    expect = max(1.2, len(disp) / 11.0)  # slow raspy read, ~11 chars/s
    best = None
    for k in range(cands):
        pcm = os.path.join(WORK, f'{name}_c{k}.pcm'); wav = pcm[:-4] + '.wav'
        if not os.path.exists(wav):
            h = el.tts(VOICE, spoken, pcm, model=MODEL, settings=SETTINGS)
            cost['chars'] += int(h.get('character-cost') or h.get('Character-Cost') or 0)
            M.pcm_to_wav(pcm, wav); os.remove(pcm)
        tw = wav[:-4] + '_t.wav'
        M.trim(wav, tw)
        if M.peak(tw) < 0.05:
            continue
        d = M.duration(tw)
        score = abs(d - expect) / expect
        if best is None or score < best[0]:
            best = (score, tw, d)
    if best is None:
        return name, None
    nw = os.path.join(WORK, f'{name}_n.wav')
    M.loudnorm(best[1], nw, I=-16)
    mp3 = os.path.join(OUT, f'{name}.mp3')
    M.encode_mp3(nw, mp3, 64)
    return name, {'id': name, 'clip': cid, 'kind': kind, 'spread': spread, 'passage': idx, 'take': take + 1,
                  'text': disp, 'file': f'voice/{name}.mp3', 'duration': round(M.duration(nw), 2)}


def main():
    only = sys.argv[sys.argv.index('--only') + 1] if '--only' in sys.argv else ''
    cands = int(sys.argv[sys.argv.index('--cands') + 1]) if '--cands' in sys.argv else 2
    meta = json.load(open(META)) if os.path.exists(META) else {}
    jobs = [(c, t) for c in clips() if c[0].startswith(only) for t in range(c[6])]
    with cf.ThreadPoolExecutor(3) as ex:
        for name, m in ex.map(lambda j: one(j[0], j[1], cands), jobs):
            if m:
                meta[name] = m
                print('ok', name, m['duration'], 's')
            else:
                print('FAILED', name)
    json.dump(meta, open(META, 'w'), indent=1)
    print('character cost this run:', cost['chars'])


if __name__ == '__main__':
    main()
