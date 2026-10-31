"""Generate B4TTL3B0TS sound effects (and the tavern music loop) with ElevenLabs.

python tools/audio/gen_sfx.py [--only stem1,stem2] [--cands 3] [--force] [--no-music]
Raw candidates   -> tools/audio/raw/<stem>__cN.pcm   (git-ignored scratch)
Masters (48 kHz) -> assets/audio/sfx/<stem>.wav, assets/audio/music/music_tavern.mp3
Web copies       -> prototype/audio/<stem>.mp3 (small mono MP3s the demo embeds)
The API key is read from HKCU\\Environment by el.py and never printed.
"""
import argparse, json, os, shutil, subprocess, sys, wave
import concurrent.futures as cf
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import el                 # noqa: E402
from sfx_spec import C, MUSIC, MUSIC_TRACKS  # noqa: E402

REPO = os.path.normpath(os.path.join(HERE, '..', '..'))
RAW = os.path.join(HERE, 'raw')
SFX_OUT = os.path.join(REPO, 'assets', 'audio', 'sfx')
MUS_OUT = os.path.join(REPO, 'assets', 'audio', 'music')
WEB_OUT = os.path.join(REPO, 'prototype', 'audio')
SR = 48000
FFMPEG = shutil.which('ffmpeg') or r'C:\Users\Jaron\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.0.2-full_build\bin\ffmpeg.exe'


def load(p):
    return np.frombuffer(open(p, 'rb').read(), dtype='<i2').astype(np.float32) / 32768.0


def analyse(x, kind, maxlen):
    """Trim and score one candidate. Returns (score, clip) or (None, reason)."""
    if len(x) < SR * 0.05:
        return None, 'empty'
    peak = float(np.max(np.abs(x)))
    if peak < 0.03:
        return None, 'silent (peak %.3f)' % peak
    win = int(SR * 0.005)
    n = len(x) // win
    env = np.sqrt(np.mean(x[:n * win].reshape(n, win) ** 2, axis=1) + 1e-12)
    db = 20 * np.log10(env / (env.max() + 1e-12))
    on = np.nonzero(db > -30)[0]
    if not len(on):
        return None, 'no onset'
    start = max(0, on[0] - 1) * win
    loud = np.nonzero(db > (-50 if kind == 'loop' else -45))[0]
    end = min(len(x), (loud[-1] + 2) * win)
    clip = x[start:end][:int(maxlen * SR)]
    dur = len(clip) / SR
    if dur < 0.06:
        return None, 'too short (%.2fs)' % dur
    e2 = env[on[0]:]
    crest = peak / (np.sqrt(np.mean(clip ** 2)) + 1e-9)
    if kind == 'impact':
        first = e2[:int(0.08 / 0.005)].max() if len(e2) else 0
        score = float(first / (e2.mean() + 1e-9)) + min(crest, 12) * 0.3 - max(0, dur - maxlen * 0.8) * 3
    else:
        score = float(np.log10(np.sum(clip ** 2) + 1e-9)) + min(dur, maxlen) * 0.5
    return score, clip


def finish(clip, kind):
    y = clip * (10 ** (-1 / 20) / (np.max(np.abs(clip)) + 1e-9))
    fi = int(SR * (0.02 if kind == 'loop' else 0.002))
    fo = min(int(SR * (0.06 if kind != 'impact' else 0.02)), len(y) // 3)
    y[:fi] *= np.linspace(0, 1, fi)
    y[-fo:] *= np.linspace(1, 0, fo)
    return (np.clip(y, -1, 1) * 32767).astype('<i2')


def write_wav(path, pcm):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())


def to_mp3(src, dst, kbps):
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    subprocess.run([FFMPEG, '-y', '-loglevel', 'error', '-i', src, '-ac', '1', '-b:a', '%dk' % kbps, dst], check=True)


def gen_one(c, i, force):
    p = os.path.join(RAW, '%s__c%d.pcm' % (c['stem'], i))
    if os.path.exists(p) and not force:
        return p, 0
    hdr = el.sfx(c['prompt'], p, c['dur'], influence=0.5)
    return p, int(hdr.get('character-cost', hdr.get('Character-Cost', 0)) or 0)


def run_sfx(cues, cands, force):
    os.makedirs(RAW, exist_ok=True)
    report, cost = {}, 0
    with cf.ThreadPoolExecutor(max_workers=4) as ex:
        futs = {ex.submit(gen_one, c, i, force): (c, i) for c in cues for i in range(cands)}
        raw = {}
        for f in cf.as_completed(futs):
            c, i = futs[f]
            try:
                p, k = f.result(); cost += k
                raw.setdefault(c['stem'], []).append(p)
            except Exception as err:
                print('[sfx] %s c%d failed: %s' % (c['stem'], i, err))
    for c in cues:
        best = None
        notes = []
        for p in sorted(raw.get(c['stem'], [])):
            score, clip = analyse(load(p), c['kind'], c['maxlen'])
            if score is None:
                notes.append('%s: %s' % (os.path.basename(p), clip)); continue
            if best is None or score > best[0]:
                best = (score, clip, p)
        if not best:
            print('[sfx] %s: no usable take (%s)' % (c['stem'], '; '.join(notes))); report[c['stem']] = {'ok': False, 'notes': notes}; continue
        wav = os.path.join(SFX_OUT, c['stem'] + '.wav')
        write_wav(wav, finish(best[1], c['kind']))
        to_mp3(wav, os.path.join(WEB_OUT, c['stem'] + '.mp3'), 64)
        report[c['stem']] = {'ok': True, 'from': os.path.basename(best[2]), 'seconds': round(len(best[1]) / SR, 2), 'rejected': notes}
        print('[sfx] %-8s %.2fs from %s' % (c['stem'], len(best[1]) / SR, os.path.basename(best[2])))
    return report, cost


def run_music(force, track=MUSIC):
    os.makedirs(MUS_OUT, exist_ok=True)
    master = os.path.join(MUS_OUT, track['stem'] + '.mp3')
    if not os.path.exists(master) or force:
        data, hdr = el.call('/v1/music', {'prompt': track['prompt'], 'music_length_ms': track['ms']},
                            query={'output_format': 'mp3_44100_128'})
        open(master, 'wb').write(data)
    to_mp3(master, os.path.join(WEB_OUT, track['stem'] + '.mp3'), 72)
    print('[music] %s' % master)
    return {'ok': True, 'file': os.path.relpath(master, REPO)}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--only', default='')
    ap.add_argument('--cands', type=int, default=3)
    ap.add_argument('--force', action='store_true')
    ap.add_argument('--no-music', action='store_true')
    a = ap.parse_args()
    only = set(s for s in a.only.split(',') if s)
    cues = [c for c in C if not only or c['stem'] in only]
    report, cost = run_sfx(cues, a.cands, a.force)
    for tr in ([] if a.no_music else MUSIC_TRACKS):
        if only and tr['stem'] not in only:
            continue
        try:
            report[tr['stem']] = run_music(a.force, tr)
        except Exception as err:
            print('[music] failed:', tr['stem'], err); report[tr['stem']] = {'ok': False, 'error': str(err)[:300]}
    json.dump({'credits_reported': cost, 'cues': report}, open(os.path.join(HERE, 'report.json'), 'w'), indent=1)
    print('[done] %d cues, credits reported %d' % (len(report), cost))


if __name__ == '__main__':
    main()
