"""Generate, clean and pick sound cues.

python gen.py sfx [--only stem1,stem2] [--cands 4] [--force]
Raw candidates -> raw/<stem>__cN.pcm ; finished takes -> repo <folder>/<stem>[_k].wav ; report -> report.json
"""
import argparse, json, os, sys, subprocess, concurrent.futures as cf
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import el

W = os.path.dirname(os.path.abspath(__file__))
REPO = r'C:\Users\Jaron\HorizonFighter'
RAW = os.path.join(W, 'raw'); os.makedirs(RAW, exist_ok=True)
SR = 48000


def load(p):
    return np.frombuffer(open(p, 'rb').read(), dtype='<i2').astype(np.float32) / 32768.0


def analyse(x, kind, maxlen):
    """Trim, score. Returns (score, clip) or (None, reason)."""
    if len(x) < SR * 0.05:
        return None, 'empty'
    peak = float(np.max(np.abs(x)))
    if peak < 0.03:
        return None, f'silent (peak {peak:.3f})'
    win = int(SR * 0.005)
    n = len(x) // win
    env = np.sqrt(np.mean(x[:n * win].reshape(n, win) ** 2, axis=1) + 1e-12)
    db = 20 * np.log10(env / (env.max() + 1e-12))
    on = np.nonzero(db > -30)[0]
    if not len(on):
        return None, 'no onset'
    start = max(0, on[0] - 1) * win
    loud = np.nonzero(db > -45)[0]
    end = min(len(x), (loud[-1] + 2) * win)
    clip = x[start:end]
    if len(clip) > maxlen * SR:
        clip = clip[:int(maxlen * SR)]
    dur = len(clip) / SR
    if dur < 0.08:
        return None, f'too short ({dur:.2f}s)'
    e2 = env[on[0]:]
    first = e2[:int(0.08 / 0.005)].max() if len(e2) else 0
    rest = e2.mean() if len(e2) else 1
    crest = peak / (np.sqrt(np.mean(clip ** 2)) + 1e-9)
    if kind == 'impact':
        score = float(first / (rest + 1e-9)) + min(crest, 12) * 0.3 - max(0, dur - maxlen * 0.8) * 3
    else:
        score = float(np.log10(np.sum(clip ** 2) + 1e-9)) + min(dur, maxlen) * 0.5
    return score, clip


def finish(clip, kind):
    peak = np.max(np.abs(clip)) + 1e-9
    y = clip * (10 ** (-1 / 20) / peak)
    fi = int(SR * 0.002)
    fo = int(SR * (0.02 if kind == 'impact' else 0.06))
    y[:fi] *= np.linspace(0, 1, fi)
    fo = min(fo, len(y) // 3)
    y[-fo:] *= np.linspace(1, 0, fo)
    return (np.clip(y, -1, 1) * 32767).astype('<i2')


def write_wav(path, pcm):
    import wave
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())


def gen_one(c, i, force):
    p = os.path.join(RAW, f"{c['stem']}__c{i}.pcm")
    if os.path.exists(p) and not force:
        return p
    el.sfx(c['prompt'], p, c['dur'], influence=0.5)
    return p


def run(cues, cands, force, report):
    jobs = []
    with cf.ThreadPoolExecutor(4) as ex:
        for c in cues:
            n = max(cands, c['takes'] + 2)
            for i in range(n):
                jobs.append((c, ex.submit(gen_one, c, i, force)))
        for c, f in jobs:
            try:
                f.result()
            except Exception as e:
                print('ERR', c['stem'], e)
    for c in cues:
        rows = []
        for i in range(max(cands, c['takes'] + 2)):
            p = os.path.join(RAW, f"{c['stem']}__c{i}.pcm")
            if not os.path.exists(p):
                continue
            s, clip = analyse(load(p), c['kind'], c['maxlen'])
            rows.append((s, i, clip if s is not None else None, None if s is not None else clip))
        good = sorted([r for r in rows if r[0] is not None], key=lambda r: -r[0])
        rej = [(r[1], r[3]) for r in rows if r[0] is None]
        picked = good[:c['takes']]
        outs = []
        for k, (s, i, clip, _) in enumerate(picked):
            name = f"{c['stem']}_{k + 1}.wav" if c['takes'] > 1 else f"{c['stem']}.wav"
            path = os.path.join(REPO, c['folder'], name)
            write_wav(path, finish(clip.copy(), c['kind']))
            outs.append({'file': f"{c['folder']}/{name}", 'cand': i, 'score': round(float(s), 2), 'dur': round(len(clip) / SR, 2)})
        report[c['stem']] = {'outs': outs, 'rejected': rej, 'short': len(picked) < c['takes']}
        flag = ' SHORT' if len(picked) < c['takes'] else ''
        print(f"{c['stem']}: {len(good)} usable, rejected {len(rej)} {[r[1] for r in rej]}{flag}")


def voice_pick(path, maxlen, kind):
    x = load(path)
    s, clip = analyse(x, 'fx', 99)
    if s is None:
        return None, clip
    dur = len(clip) / SR
    if dur > maxlen * (2.3 if kind == 'grunt' else 1.4):
        return None, f'too long ({dur:.2f}s)'
    over = max(0, dur - maxlen)
    loud = float(np.sqrt(np.mean(clip ** 2)))
    score = loud * 10 - over * 3 - (dur * 0.5 if kind == 'grunt' else 0)
    if dur > maxlen:
        clip = clip[:int(maxlen * SR)]
    return score, clip


def run_lines(lines, cands, force, report):
    import json as _j
    V = _j.load(open(os.path.join(W, 'voices.json')))
    tasks = []
    with cf.ThreadPoolExecutor(4) as ex:
        for l in lines:
            for t, text in enumerate(l['texts']):
                for i in range(cands):
                    p = os.path.join(RAW, f"{l['stem']}__t{t}c{i}.pcm")
                    if os.path.exists(p) and not force:
                        continue
                    tasks.append((l['stem'], ex.submit(el.tts, V[l['voice']], text, p, 'eleven_v4')))
        for stem, f in tasks:
            try:
                f.result()
            except Exception as e:
                print('ERR', stem, str(e)[:200])
    for l in lines:
        outs, notes = [], []
        n = len(l['texts'])
        for t in range(n):
            best = None
            for i in range(cands):
                p = os.path.join(RAW, f"{l['stem']}__t{t}c{i}.pcm")
                if not os.path.exists(p):
                    continue
                s, clip = voice_pick(p, l['maxlen'], l['kind'])
                if s is None:
                    notes.append(f't{t}c{i}: {clip}'); continue
                if best is None or s > best[0]:
                    best = (s, i, clip)
            if best is None:
                notes.append(f't{t}: NO USABLE TAKE'); continue
            name = f"{l['stem']}_{t + 1}.wav" if n > 1 else f"{l['stem']}.wav"
            write_wav(os.path.join(REPO, l['folder'], name), finish(best[2].copy(), 'voice'))
            outs.append({'file': f"{l['folder']}/{name}", 'cand': best[1], 'dur': round(len(best[2]) / SR, 2)})
        report[l['stem']] = {'outs': outs, 'notes': notes}
        print(f"{l['stem']}: {len(outs)}/{n} {notes if notes else ''}")


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('set'); ap.add_argument('--only', default=''); ap.add_argument('--cands', type=int, default=3)
    ap.add_argument('--force', action='store_true')
    a = ap.parse_args()
    import sfx_spec, lines_spec
    cues = sfx_spec.C if a.set == 'sfx' else lines_spec.L
    if a.only:
        keep = set(a.only.split(','))
        cues = [c for c in cues if c['stem'] in keep or any(c['stem'].startswith(k) for k in keep)]
    rp = os.path.join(W, 'report.json')
    report = json.load(open(rp)) if os.path.exists(rp) else {}
    if a.set == 'sfx':
        run(cues, a.cands, a.force, report)
    else:
        run_lines(cues, a.cands, a.force, report)
    json.dump(report, open(rp, 'w'), indent=1)
