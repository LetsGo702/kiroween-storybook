"""Headless gesture test with Chrome's fake camera fed by a Y4M clip.
usage: python tools/fakecam/test_hands.py clip.y4m [base_url] [shots_dir]"""
import sys, json, time
from playwright.sync_api import sync_playwright
clip = sys.argv[1]
base = sys.argv[2] if len(sys.argv) > 2 else 'http://127.0.0.1:8917/'
shots = sys.argv[3] if len(sys.argv) > 3 else None
with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome', headless=True, args=[
        '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', f'--use-file-for-fake-video-capture={clip}'])
    c = b.new_context(viewport={'width': 1440, 'height': 900})
    c.grant_permissions(['camera'], origin=base.rstrip('/'))
    pg = c.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.goto(base, wait_until='load')
    pg.wait_for_function('window.__book')
    pg.wait_for_timeout(500)
    pg.mouse.click(900, 500)
    log = []
    swipes = 0
    t0 = time.time()
    k = 0
    while time.time() - t0 < 26:
        st = pg.evaluate('''() => { const H = window.__book.Hands, B = window.__book;
            const r = B.locate(scrollY); return {s: H.status, pr: H.present, pa: +H.pinchAmt.toFixed(2), pinch: H.pinch, mode: H.mode,
            pop: +H.pop.toFixed(2), pr: +H.dbg.pinchRaw.toFixed(2), g: H.dbg.gesture, hz: +H.dbg.detFps.toFixed(0), x: +H.x.toFixed(2), y: +H.y.toFixed(2), i: r.i, p: +r.p.toFixed(2), err: H.error || '', ms: +H.detectMs.toFixed(1)}; }''')
        log.append(st)
        if shots and st['pr'] and k < 12 and len(log) % 4 == 0:
            pg.screenshot(path=f'{shots}/hand_{k:02d}.png'); k += 1
        pg.wait_for_timeout(250)
    for x in log[::3]: print(json.dumps(x))
    print(pg.evaluate('window.__book.Hands.dbg.events.map(e=>e.msg).join(" | ")'))
    print('errors', errs[:5])
    b.close()
