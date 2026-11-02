"""Per-frame rendering work, measured from Chrome's own trace and layer tree (works without a real GPU).

Frame times in a GPU-less container are meaningless, so this measures the work each frame causes instead:
  - which composited layers repaint, and how often (a screen-sized layer repainting every frame is the
    classic cause of lag on phones: at 3x that is millions of pixels re-rasterised per frame)
  - main-thread time per frame (script, style, layout, commit) and raster time per frame
  - style mutations per frame on a still, settled page (should be only the deliberate idle animations)

It FAILS (exit 1) when a layer at least half the screen in size repaints on more than 30% of frames, while
the reader scrolls or while the page is still, or when a still page spends more than 2 ms/frame rasterising.

usage: python tools/perf_trace.py [base_url] [--sizes 844x390m,1440x900d]
"""
import json, sys, collections
from playwright.sync_api import sync_playwright

BASE = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://127.0.0.1:8917/')
SIZES = ['844x390m', '932x430m', '1440x900d']
if '--sizes' in sys.argv: SIZES = sys.argv[sys.argv.index('--sizes') + 1].split(',')
NAMES = ('ProxyMain::BeginMainFrame', 'Commit', 'RasterTask', 'Paint', 'UpdateLayoutTree', 'Layout', 'FireAnimationFrame')

SCROLL = '''async () => { const S = window.__book.st.sections; let y = S[0].top; const e = S[3].top + S[3].h * .7; let n = 0;
  await new Promise((r) => { function f() { n++; y += (e - S[0].top) / 240; scrollTo(0, y); if (y < e) requestAnimationFrame(f); else r(); } requestAnimationFrame(f); }); return n; }'''
IDLE = '''async () => { let n = 0, m = 0; const mo = new MutationObserver((ms) => { m += ms.length; });
  mo.observe(document, { subtree: true, attributes: true }); const t0 = performance.now();
  await new Promise((r) => { (function f(now) { n++; if (now - t0 < 3000) requestAnimationFrame(f); else r(); })(t0); });
  mo.disconnect(); return [n, m]; }'''


def layers(cdp, snaps):
    L = [s for s in snaps if s]
    return {l['layerId']: l for l in L[-1]} if L else {}


def name_of(cdp, l):
    if not l.get('backendNodeId'): return '(anonymous)'
    try:
        n = cdp.send('DOM.describeNode', {'backendNodeId': l['backendNodeId']})['node']
        a = n.get('attributes', []); a = dict(zip(a[::2], a[1::2]))
        return n['nodeName'].lower() + ('#' + a['id'] if a.get('id') else '') + ('.' + '.'.join(a.get('class', '').split()[:2]) if a.get('class') else '')
    except Exception:
        return '(gone)'


def phase(pg, cdp, js, snaps, vw, vh):
    chunks, done = [], []
    h1 = lambda e: chunks.extend(e['value']); h2 = lambda e: done.append(1)
    cdp.on('Tracing.dataCollected', h1); cdp.on('Tracing.tracingComplete', h2)
    a = layers(cdp, snaps)
    cdp.send('Tracing.start', {'categories': 'devtools.timeline,disabled-by-default-devtools.timeline', 'transferMode': 'ReportEvents'})
    r = pg.evaluate(js)
    cdp.send('Tracing.end')
    while not done: pg.wait_for_timeout(100)
    cdp.remove_listener('Tracing.dataCollected', h1); cdp.remove_listener('Tracing.tracingComplete', h2)
    pg.wait_for_timeout(300)
    z = layers(cdp, snaps)
    n, muts = (r if isinstance(r, list) else (r, None))
    agg = collections.Counter()
    for e in chunks:
        if e.get('ph') == 'X' and e['name'] in NAMES: agg[e['name']] += e.get('dur', 0) / 1000
    rep = []
    for k, l in z.items():
        d = l.get('paintCount', 0) - a.get(k, {}).get('paintCount', 0)
        if d > 0: rep.append({'layer': name_of(cdp, l), 'size': f"{int(l['width'])}x{int(l['height'])}", 'paints_per_frame': round(d / n, 2),
                              'big': l['width'] * l['height'] >= 0.5 * vw * vh})
    rep.sort(key=lambda x: -x['paints_per_frame'])
    out = {'frames': n, **{k + '_ms_per_frame': round(agg[k] / n, 2) for k in NAMES}, 'repainting_layers': rep[:8]}
    if muts is not None: out['style_mutations_per_frame'] = round(muts / n, 1)
    return out


def run():
    res, fails = {}, []
    with sync_playwright() as pw:
        b = pw.chromium.launch(channel='chrome', headless=True)
        for sz in SIZES:
            mob = sz.endswith('m'); w, h = [int(v) for v in sz[:-1].split('x')]
            c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=3 if mob else 1, is_mobile=mob, has_touch=mob)
            pg = c.new_page(); cdp = c.new_cdp_session(pg)
            pg.goto(BASE + '?nostart&nointro&nocam=1'); pg.wait_for_function('window.__book'); pg.wait_for_timeout(2500)
            cdp.send('DOM.enable'); cdp.send('DOM.getDocument', {'depth': -1})
            snaps = []; cdp.on('LayerTree.layerTreeDidChange', lambda e: snaps.append(e.get('layers'))); cdp.send('LayerTree.enable')
            pg.wait_for_timeout(500)
            r = {'scroll': phase(pg, cdp, SCROLL, snaps, w, h)}
            pg.wait_for_timeout(4000)   # settle: the camera lands, the text is inked
            r['still'] = phase(pg, cdp, IDLE, snaps, w, h)
            for ph, v in r.items():
                for l in v['repainting_layers']:
                    if l['big'] and l['paints_per_frame'] > 0.3: fails.append(f"{sz} {ph}: screen-sized layer {l['layer']} ({l['size']}) repaints on {l['paints_per_frame']:.0%} of frames")
            if r['still']['RasterTask_ms_per_frame'] > 2: fails.append(f"{sz} still: {r['still']['RasterTask_ms_per_frame']} ms/frame of raster on a still page")
            res[sz] = r
            print(sz, json.dumps(r), flush=True)
            c.close()
        b.close()
    print(json.dumps({'fails': fails}, indent=1))
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    run()
