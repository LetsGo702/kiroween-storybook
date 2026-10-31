"""Shared mastering helpers: PCM->WAV, silence check, trim, two-pass loudnorm, encode."""
import json, os, subprocess, wave, shutil
import numpy as np

FFMPEG = shutil.which('ffmpeg') or 'ffmpeg'


def pcm_to_wav(pcm, wav, sr=48000):
    w = wave.open(wav, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
    w.writeframes(open(pcm, 'rb').read()); w.close()


def read_wav(p):
    w = wave.open(p)
    x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    ch = w.getnchannels()
    return (x.reshape(-1, ch) if ch > 1 else x), w.getframerate()


def peak(p):
    x, _ = read_wav(p)
    return float(np.abs(x).max()) if x.size else 0.0


def trim(wav_in, wav_out, thresh=0.012, pad=0.12):
    """Trim leading/trailing silence, keep `pad` s, 15 ms fades."""
    x, sr = read_wav(wav_in)
    mono = np.abs(x if x.ndim == 1 else x.mean(1))
    env = np.convolve(mono, np.ones(480) / 480, 'same')
    idx = np.nonzero(env > thresh)[0]
    if len(idx) == 0:
        shutil.copy(wav_in, wav_out); return
    a = max(0, idx[0] - int(pad * sr)); b = min(len(x), idx[-1] + int(pad * sr))
    y = x[a:b].copy()
    f = int(0.015 * sr)
    ramp = np.linspace(0, 1, f)
    if y.ndim == 1:
        y[:f] *= ramp; y[-f:] *= ramp[::-1]
    else:
        y[:f] *= ramp[:, None]; y[-f:] *= ramp[::-1, None]
    w = wave.open(wav_out, 'wb'); w.setnchannels(1 if y.ndim == 1 else y.shape[1]); w.setsampwidth(2); w.setframerate(sr)
    w.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()


def loudnorm(wav_in, wav_out, I=-16.0, TP=-1.5, LRA=11):
    r = subprocess.run([FFMPEG, '-hide_banner', '-nostats', '-i', wav_in, '-af',
                        f'loudnorm=I={I}:TP={TP}:LRA={LRA}:print_format=json', '-f', 'null', '-'],
                       capture_output=True, text=True)
    js = r.stderr[r.stderr.rfind('{'):r.stderr.rfind('}') + 1]
    m = json.loads(js)
    af = (f"loudnorm=I={I}:TP={TP}:LRA={LRA}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
          f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    subprocess.run([FFMPEG, '-hide_banner', '-loglevel', 'error', '-y', '-i', wav_in, '-af', af, '-ar', '48000', wav_out], check=True)
    return float(m['input_i'])


def encode_mp3(wav, mp3, kbps=64, mono=True):
    args = [FFMPEG, '-hide_banner', '-loglevel', 'error', '-y', '-i', wav]
    if mono:
        args += ['-ac', '1']
    args += ['-c:a', 'libmp3lame', '-b:a', f'{kbps}k', mp3]
    subprocess.run(args, check=True)


def encode_opus(wav, out, kbps=48):
    subprocess.run([FFMPEG, '-hide_banner', '-loglevel', 'error', '-y', '-i', wav, '-c:a', 'libopus', '-b:a', f'{kbps}k', out], check=True)


def duration(wav):
    w = wave.open(wav)
    return w.getnframes() / w.getframerate()
