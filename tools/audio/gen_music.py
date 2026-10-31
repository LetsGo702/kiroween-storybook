"""BGM via the ElevenLabs music API (sfx_spec.MUSIC). python tools/audio/gen_music.py [ids...]
Each track: generate ~len+5 s, cut a seamless loop with a 4 s equal-power crossfade of the tail into the head,
normalise to -24 LUFS (under the -16 LUFS voice), export stereo Opus (.ogg, 64k) + MP3 (96k)."""
import json, os, sys, subprocess, wave
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import el, master as M
from sfx_spec import MUSIC

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(HERE, 'work', 'music')
OUT = os.path.join(HERE, '..', '..', 'site', 'assets', 'audio', 'music')
os.makedirs(WORK, exist_ok=True); os.makedirs(OUT, exist_ok=True)
META = os.path.join(WORK, 'meta.json')


def make(mid):
    prompt, secs = MUSIC[mid]
    raw = os.path.join(WORK, f'{mid}.mp3')
    if not os.path.exists(raw):
        data, hdr = el.call('/v1/music', {'prompt': prompt, 'music_length_ms': int((secs + 5) * 1000), 'model_id': 'music_v1'},
                            query={'output_format': 'mp3_44100_192'})
        open(raw, 'wb').write(data)
        print(mid, 'cost header:', hdr.get('character-cost') or hdr.get('Character-Cost'))
    wav = os.path.join(WORK, f'{mid}.wav')
    subprocess.run([M.FFMPEG, '-hide_banner', '-loglevel', 'error', '-y', '-i', raw, '-ar', '48000', '-ac', '2', wav], check=True)
    x, sr = M.read_wav(wav)
    # skip the first 0.5 s (attack) and loop the rest with a 4 s crossfade
    x = x[int(0.5 * sr):]
    n = int(4.0 * sr)
    body, tail = x[:-n].copy(), x[-n:]
    t = np.linspace(0, np.pi / 2, n)[:, None]
    body[:n] = body[:n] * np.sin(t) + tail * np.cos(t)
    lw = os.path.join(WORK, f'{mid}_loop.wav')
    w = wave.open(lw, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr)
    w.writeframes((np.clip(body, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()
    nw = os.path.join(WORK, f'{mid}_n.wav')
    M.loudnorm(lw, nw, I=-24, TP=-2.0, LRA=15)
    M.encode_opus(nw, os.path.join(OUT, f'{mid}.ogg'), 64)
    M.encode_mp3(nw, os.path.join(OUT, f'{mid}.mp3'), 96, mono=False)
    d = M.duration(nw)
    return {'id': mid, 'file': f'music/{mid}.ogg', 'fallback': f'music/{mid}.mp3', 'loop': True,
            'duration': round(d, 3), 'loopSamples48k': int(round(d * 48000)), 'lufs': -24, 'prompt': prompt}


if __name__ == '__main__':
    meta = json.load(open(META)) if os.path.exists(META) else {}
    for mid in (sys.argv[1:] or list(MUSIC)):
        try:
            meta[mid] = make(mid); print('ok', mid, meta[mid]['duration'])
        except Exception as e:
            print('FAILED', mid, str(e)[:300])
        json.dump(meta, open(META, 'w'), indent=1)
