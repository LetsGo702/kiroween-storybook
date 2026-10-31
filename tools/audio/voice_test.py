"""Generate one short test line per candidate voice (eleven_v3). python tools/audio/voice_test.py id1 id2 ..."""
import sys, os, wave
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import el

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'work', 'voicetest')
os.makedirs(OUT, exist_ok=True)
TEXT = '[raspy] Every Halloween... one house goes missing. [whispers] Tonight, it arrived at your door.'
for vid in sys.argv[1:]:
    p = os.path.join(OUT, f'{vid}.pcm')
    h = el.tts(vid, TEXT, p, settings={'stability': 0.5, 'similarity_boost': 0.8})
    n = os.path.getsize(p) // 2
    w = wave.open(p[:-4] + '.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(48000)
    w.writeframes(open(p, 'rb').read()); w.close()
    print(vid, f'{n / 48000:.1f}s', 'cost', h.get('character-cost') or h.get('Character-Cost'))
