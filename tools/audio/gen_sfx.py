"""Generate SFX (sfx_spec.SFX): python tools/audio/gen_sfx.py [ids...]
3 candidates per kept take; near-silent ones rejected; trimmed (non-loops), loops get an equal-power
crossfade seam; loudness-normalised to the spec target; MP3 64k mono -> site/assets/audio/sfx/."""
import json, os, sys, wave, concurrent.futures as cf
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import el, master as M
from sfx_spec import SFX

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(HERE, 'work', 'sfx')
OUT = os.path.join(HERE, '..', '..', 'site', 'assets', 'audio', 'sfx')
os.makedirs(WORK, exist_ok=True); os.makedirs(OUT, exist_ok=True)
META = os.path.join(WORK, 'meta.json')
cost = {'n': 0}


def loopify(wav_in, wav_out, xf=1.0):
    x, sr = M.read_wav(wav_in)
    n = int(xf * sr)
    body, tail = x[:-n].copy(), x[-n:]
    t = np.linspace(0, np.pi / 2, n)
    body[:n] = body[:n] * np.sin(t) + tail * np.cos(t)
    w = wave.open(wav_out, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
    w.writeframes((np.clip(body, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()


def one(sid, take):
    prompt, secs, loop, lufs, keep = SFX[sid]
    name = sid if keep == 1 else f'{sid}_{take + 1}'
    best = None
    for k in range(3):
        pcm = os.path.join(WORK, f'{name}_c{k}.pcm'); wav = pcm[:-4] + '.wav'
        if not os.path.exists(wav):
            el.sfx(prompt, pcm, duration=secs, influence=0.5)
            cost['n'] += 1
            M.pcm_to_wav(pcm, wav); os.remove(pcm)
        p = M.peak(wav)
        if p < 0.05:
            continue
        x, _ = M.read_wav(wav)
        rms = float(np.sqrt((x ** 2).mean()))
        if best is None or rms > best[0]:
            best = (rms, wav)
        if k >= 1 and best:  # two usable candidates is enough to choose from
            break
    if best is None:
        return name, None
    tw = os.path.join(WORK, f'{name}_t.wav')
    loopify(best[1], tw) if loop else M.trim(best[1], tw, thresh=0.006, pad=0.05)
    nw = os.path.join(WORK, f'{name}_n.wav')
    M.loudnorm(tw, nw, I=lufs, TP=-1.0)
    M.encode_mp3(nw, os.path.join(OUT, f'{name}.mp3'), 64)
    return name, {'id': name, 'sfx': sid, 'take': take + 1, 'loop': loop, 'lufs': lufs,
                  'file': f'sfx/{name}.mp3', 'duration': round(M.duration(nw), 2), 'prompt': prompt}


if __name__ == '__main__':
    ids = sys.argv[1:] or list(SFX)
    meta = json.load(open(META)) if os.path.exists(META) else {}
    jobs = [(s, t) for s in ids for t in range(SFX[s][4])]
    with cf.ThreadPoolExecutor(3) as ex:
        for name, m in ex.map(lambda j: one(*j), jobs):
            if m:
                meta[name] = m; print('ok', name, m['duration'])
            else:
                print('FAILED', name)
    json.dump(meta, open(META, 'w'), indent=1)
    print('sfx generations this run:', cost['n'])
