"""Frame times while actually reading: the whole book, with and without hand tracking (fake camera).

Unlike tools/perf.py (scroll only, camera off) and tools/perf_trace.py (repaint counts on spreads 0-3), this
drives the full book front to back and also times the main-thread stalls the reader feels:
  - frame time median / p95 / p99, and the share of frames over 33 ms ("janky") and over 50 ms ("hitches")
  - Long Tasks: count and worst, and the total blocked time per second
  - hand tracking: detection rate and how long each detection holds the main thread

Headless Chrome with no throttling says little about a phone, so phone profiles run with CPU throttling.
Numbers compare a build against itself on one machine; they are not a real device.

With --soft, Chrome composites in software (no GPU). Frame times then grow with what a weak phone GPU has to do:
layer count, overdraw and filters, which CPU throttling alone never shows.
With --why, every main-thread task over 40 ms is listed with what it spent the time on and the spread it hit.
With --intro, the start-free intro is timed instead of the book (its full-screen blend layers only run there).

usage: python tools/perf_play.py [base_url] [--clip work/depth.y4m] [--only phone-cam,desktop] [--json out.json] [--soft] [--why] [--intro]
"""
import json, os, sys
from playwright.sync_api import sync_playwright

args = sys.argv[1:]
def opt(name, default=None):
    return args[args.index(name) + 1] if name in args else default
BASE = next((a for a in args if a.startswith('http')), 'http://127.0.0.1:8917/')
CLIP = opt('--clip', 'work/depth.y4m')
ONLY = opt('--only'); OUT = opt('--json'); SOFT = '--soft' in args; WHY = '--why' in args; INTRO = '--intro' in args

# name, width, height, scale, mobile, cpu throttle, camera
PROFILES = [
    ('phone', 844, 390, 3, True, 4, False),
    ('phone-cam', 844, 390, 3, True, 4, True),
    ('desktop', 1440, 900, 1, False, 1, False),
    ('desktop-cam', 1440, 900, 1, False, 1, True),
    ('desktop-hi', 2560, 1440, 1, False, 1, False),
]

READ = '''async (seconds) => {
  const B = window.__book, S = B.st.sections, a = S[0].top, z = B.st.end;
  scrollTo(0, a); await new Promise((r) => setTimeout(r, 800));
  const long = []; let po = null;
  try { po = new PerformanceObserver((l) => { for (const e of l.getEntries()) long.push(e.duration); }); po.observe({ entryTypes: ['longtask'] }); } catch (e) {}
  const ch = new MessageChannel(); ch.port1.onmessage = (e) => scrollTo(0, e.data);
  const d = []; const t0 = performance.now(); let last = t0;
  await new Promise((res) => { function f(now) { d.push(now - last); last = now;
    const k = (now - t0) / (seconds * 1000); const y = a + (z - a) * Math.min(1, k);
    ch.port2.postMessage(y);  // after this frame has rendered, as a real scroll is (a scrollTo here would force layout)
    if (k < 1) requestAnimationFrame(f); else res(); } requestAnimationFrame(f); });
  if (po) { for (const e of po.takeRecords()) long.push(e.duration); po.disconnect(); }
  const w = (performance.now() - t0) / 1000; d.shift(); const n = d.length; d.sort((x, y) => x - y);
  const pct = (q) => +d[Math.min(n - 1, Math.floor(n * q))].toFixed(1), H = window.__hands;
  return { frames: n, fps: +(n / w).toFixed(1), median: pct(.5), p95: pct(.95), p99: pct(.99), worst: +d[n - 1].toFixed(1),
    over33_pct: +(100 * d.filter((x) => x > 33.4).length / n).toFixed(1), over50_pct: +(100 * d.filter((x) => x > 50).length / n).toFixed(1),
    long_tasks: long.length, long_worst: Math.round(Math.max(0, ...long)), blocked_ms_per_s: Math.round(long.reduce((s, x) => s + Math.max(0, x - 50), 0) / w),
    tier: B.st.tier, low: !!B.st.low, ...(H && H.status === 'on' ? { detect_hz: +(H.dbg.detFps || 0).toFixed(1), detect_main_ms: +(H.dbg.mainMs ?? H.detectMs).toFixed(1), detect_ms: +H.detectMs.toFixed(1), delegate: H.dbg.delegate, worker: !!H.dbg.worker } : {}) };
}'''


IDLE = '''async (seconds) => {
  const d = []; const t0 = performance.now(); let last = t0;
  await new Promise((res) => { function f(now) { d.push(now - last); last = now; if (now - t0 < seconds * 1000) requestAnimationFrame(f); else res(); } requestAnimationFrame(f); });
  const w = (performance.now() - t0) / 1000; d.shift(); const n = d.length; d.sort((x, y) => x - y);
  const pct = (q) => +d[Math.min(n - 1, Math.floor(n * q))].toFixed(1);
  return { frames: n, fps: +(n / w).toFixed(1), median: pct(.5), p95: pct(.95), p99: pct(.99), worst: +d[n - 1].toFixed(1), over33_pct: +(100 * d.filter((x) => x > 33.4).length / n).toFixed(1), intro: window.__book.Intro.state().active };
}'''


def layer_stats(cdp, pg):
    snaps = []
    cdp.on('LayerTree.layerTreeDidChange', lambda e: snaps.append(e.get('layers')))
    cdp.send('LayerTree.enable'); pg.wait_for_timeout(600)
    L = [x for x in snaps if x]
    cdp.send('LayerTree.disable')
    if not L: return None
    drawn = [l for l in L[-1] if l.get('drawsContent')]
    return {'layers': len(drawn), 'layer_mpx': round(sum(l['width'] * l['height'] for l in drawn) / 1e6, 1)}


def why(chunks):
    # top-level main-thread tasks over 40 ms, with their biggest direct causes
    main = {}
    for e in chunks:
        if e.get('name') == 'thread_name' and e.get('args', {}).get('name') == 'CrRendererMain': main[(e['pid'], e['tid'])] = True
    ev = [e for e in chunks if (e.get('pid'), e.get('tid')) in main and e.get('ph') == 'X' and 'dur' in e]
    tasks = sorted((e for e in ev if e['name'] in ('RunTask', 'ThreadControllerImpl::RunTask') and e['dur'] > 40000), key=lambda e: -e['dur'])[:12]
    out = []
    for t in tasks:
        a, z = t['ts'], t['ts'] + t['dur']; parts = {}
        for e in ev:
            if a <= e['ts'] < z and e is not t and e['name'] in ('FunctionCall', 'Layout', 'UpdateLayoutTree', 'PrePaint', 'Paint', 'Layerize', 'Commit', 'EvaluateScript', 'MajorGC', 'MinorGC', 'ParseHTML', 'Decode Image', 'Decode LazyPixelRef', 'ImageDecodeTask', 'CompileScript', 'v8.compile', 'FireAnimationFrame', 'ParseAuthorStyleSheet'):
                d = e.get('args', {}).get('data', {}) or {}
                k = e['name'] + (':' + (d.get('functionName') or d.get('url', '').rsplit('/', 1)[-1])[:24] if e['name'] in ('FunctionCall', 'EvaluateScript') else '')
                parts[k] = parts.get(k, 0) + e['dur']
        top = sorted(parts.items(), key=lambda x: -x[1])[:5]
        out.append({'ms': round(t['dur'] / 1000), 'causes': {k: round(v / 1000) for k, v in top}})
    return out


def run():
    res = {}
    with sync_playwright() as pw:
        for name, w, h, dpr, mob, rate, cam in PROFILES:
            if ONLY and name not in ONLY.split(','): continue
            flags = ['--disable-gpu'] if SOFT else ['--enable-gpu-rasterization', '--ignore-gpu-blocklist', '--use-angle=d3d11']
            if cam: flags += ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', f'--use-file-for-fake-video-capture={os.path.abspath(CLIP)}']
            b = pw.chromium.launch(channel='chrome', headless=True, args=flags)
            c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dpr, is_mobile=mob, has_touch=mob, permissions=['camera'] if cam else [])
            pg = c.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            cdp = c.new_cdp_session(pg)
            if rate > 1: cdp.send('Emulation.setCPUThrottlingRate', {'rate': rate})
            pg.goto(BASE + ('?nostart' if INTRO else '?nostart&nointro') + ('' if cam else '&nocam=1'))
            pg.wait_for_function('window.__book', timeout=120000); pg.wait_for_timeout(2500)
            if cam:
                # hands.js starts from a gesture in the real flow; start it directly here
                pg.evaluate("async (phone) => { const m = await import('./js/hands.js'); window.__hands = m.default; await m.start({ phone }); }", mob)
                pg.wait_for_function("window.__hands.status === 'on' || window.__hands.status === 'unavailable' || window.__hands.status === 'denied'", timeout=120000)
                pg.wait_for_timeout(3000)
            chunks, done = [], []
            if WHY:
                cdp.on('Tracing.dataCollected', lambda e: chunks.extend(e['value'])); cdp.on('Tracing.tracingComplete', lambda e: done.append(1))
                cdp.send('Tracing.start', {'categories': 'toplevel,devtools.timeline,disabled-by-default-devtools.timeline,v8', 'transferMode': 'ReportEvents'})
            r = pg.evaluate(IDLE, 25) if INTRO else pg.evaluate(READ, 45 if mob else 30)
            if WHY:
                cdp.send('Tracing.end')
                while not done: pg.wait_for_timeout(100)
                r['why'] = why(chunks)
            if SOFT or not INTRO: r['layer_stats'] = layer_stats(cdp, pg)
            r['errors'] = errs[:3]; r['soft'] = SOFT
            res[name] = r
            print(name, json.dumps(r), flush=True)
            c.close(); b.close()
    if OUT:
        with open(OUT, 'w') as f: json.dump(res, f, indent=1)


if __name__ == '__main__':
    run()
