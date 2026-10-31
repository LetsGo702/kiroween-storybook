"""Sprite-sheet frame isolation: every animated sheet in the manifest must have clear (transparent) edges
on each frame, so a frame shown alone can never pick up pixels from its neighbour, at desktop and phone size.
usage: python tools/check_sheets.py"""
import json, sys
from pathlib import Path
from PIL import Image
A = Path(__file__).resolve().parent.parent / 'site' / 'assets'
man = json.loads((A / 'manifest.json').read_text(encoding='utf8'))
frames = dict(man.get('frames', {}))
frames.setdefault('shared/moths', {'count': 4})
bad, report = [], {}
for key, fr in frames.items():
    spread, stem = key.split('/')
    L = next((l for l in man['layers'] if l['spread'] == spread and l['stem'] == stem), None)
    if not L: continue
    for f in (L['file'], L['phone']):
        im = Image.open(A / f).convert('RGBA'); a = im.getchannel('A')
        n = fr['count']; fw = im.width // n
        worst = 0
        for k in range(n):
            for x in (k * fw, k * fw + 1, (k + 1) * fw - 2, (k + 1) * fw - 1):
                col = a.crop((x, 0, x + 1, im.height)); worst = max(worst, max(col.getdata()))
        report[f] = worst
        if worst > 24: bad.append(f'{f}: frame edge alpha {worst} (content touches the frame border)')
print(json.dumps({'sheets': report, 'problems': bad}, indent=1))
sys.exit(1 if bad else 0)
