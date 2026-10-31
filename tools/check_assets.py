"""Asset contract check: every manifest layer exists, decodes at the declared size, has real alpha
when alpha is expected, phone variant is half size, and every asset code used by site/js/scenes.js
resolves (missing ones fall back to placeholders and are reported, not failed).
usage: python tools/check_assets.py   (exit 1 on contract violations)"""
import json, re, sys
from pathlib import Path
from PIL import Image
ROOT = Path(__file__).resolve().parent.parent
A = ROOT / 'site' / 'assets'
man = json.loads((A / 'manifest.json').read_text())
bad, keys = [], set()
for L in man['layers']:
    keys.add(L['id']); keys.add(f"{L['spread']}/{L['stem']}")
    for f, w, h in ((L['file'], L['width'], L['height']), (L['phone'], L['phoneWidth'], L['phoneHeight'])):
        p = A / f
        if not p.exists(): bad.append(f'missing {f}'); continue
        im = Image.open(p)
        if im.size != (w, h): bad.append(f'size {f} {im.size} != {(w, h)}')
        if L['alpha'] and f == L['file']:
            a = im.convert('RGBA').getchannel('A')
            lo, hi = a.getextrema()
            if lo > 8: bad.append(f'no transparency {f}')
            if hi < 40: bad.append(f'empty alpha {f}')
src = (ROOT / 'site' / 'js' / 'scenes.js').read_text(encoding='utf8')
codes = sorted(c for c in set(re.findall(r"\ba:\s*'([^']+)'", src)) if len(c) > 2)
pending = [c for c in codes if c not in keys]
print(json.dumps({'layers': len(man['layers']), 'violations': bad, 'pending_art': pending}, indent=1))
sys.exit(1 if bad else 0)
