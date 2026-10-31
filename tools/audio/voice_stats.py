"""Rough voice descriptors for WAVs: median F0 and an autocorrelation HNR proxy (lower = breathier/raspier)."""
import sys, wave
import numpy as np

for p in sys.argv[1:]:
    w = wave.open(p); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768; sr = w.getframerate()
    f0s, rs = [], []
    N = int(0.04 * sr)
    for i in range(0, len(x) - N, N // 2):
        fr = x[i:i + N] * np.hanning(N)
        if np.sqrt((fr ** 2).mean()) < 0.02:
            continue
        ac = np.correlate(fr, fr, 'full')[N - 1:]
        ac /= ac[0] + 1e-9
        lo, hi = int(sr / 400), int(sr / 60)
        k = lo + np.argmax(ac[lo:hi])
        if ac[k] > 0.3:
            f0s.append(sr / k); rs.append(ac[k])
    r = np.median(rs)
    print(f'{p}: F0 {np.median(f0s):.0f} Hz, voicing {r:.2f}, HNR~{10*np.log10(r/(1-r)):.1f} dB, voiced frames {len(f0s)}')
