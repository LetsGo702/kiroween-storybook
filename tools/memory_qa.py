"""Memory soak: with hands on, turn all 8 spreads forward and back 3 times at 844x390 (phone, landscape),
in WebKit (mobile emulation) and in Chromium. After every pass, record the page's own memory estimate
(window.__mem(): decoded images, canvases, WebGL, decoded audio, wasm heap, JS heap) and, in Chromium,
the JS heap from the DevTools protocol. Passes when nothing grows pass over pass and no errors occur.

usage: python tools/memory_qa.py <out_dir> <hand_clip.y4m> <frames_dir> [base_url] [--only webkit|chromium]
WebKit has no fake camera (and no captureStream / webm on Windows): the frames (f0001.jpg..., e.g.
ffmpeg -i clip.y4m -vf fps=15,scale=320:240 f%04d.jpg) are drawn into a canvas the hand tracker reads.
"""
import json, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

OUT = Path(sys.argv[1]); Y4M = sys.argv[2]; FRAMES = Path(sys.argv[3])
BASE = next((a for a in sys.argv[4:] if a.startswith('http')), 'http://127.0.0.1:8917/')
ONLY = sys.argv[sys.argv.index('--only') + 1] if '--only' in sys.argv else None
OUT.mkdir(parents=True, exist_ok=True)
W, H, PASSES = 844, 390, 3

FAKE_CAM = '''
(() => {
  // a canvas that looks enough like a playing <video> for the hand tracker (hands.js checks for it)
  const c = document.createElement('canvas'); c.width = 320; c.height = 240;
  Object.assign(c, { readyState: 4, videoWidth: 320, videoHeight: 240, play() { return Promise.resolve(); } });
  const frames = []; let k = 0;
  for (let i = 1; i <= N_FRAMES; i++) { const im = new Image(); im.src = '/__cam/f' + String(i).padStart(4, '0') + '.jpg'; frames.push(im); }
  setInterval(() => { const im = frames[k++ % frames.length]; if (im.complete) c.getContext('2d').drawImage(im, 0, 0); }, 66);
  window.__lhotpFakeCam = c;
})();
'''


def soak(pw, engine):
    errs = []
    if engine == 'webkit':
        b = pw.webkit.launch(headless=True)
        c = b.new_context(viewport={'width': W, 'height': H}, has_touch=True, is_mobile=True, device_scale_factor=3,
                          user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1')
        c.add_init_script(FAKE_CAM.replace('N_FRAMES', str(len(list(FRAMES.glob('f*.jpg'))))))
        c.route('**/__cam/*', lambda r: r.fulfill(path=str(FRAMES / r.request.url.rsplit('/', 1)[1]), content_type='image/jpeg'))
    else:
        b = pw.chromium.launch(channel='chrome', headless=True, args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream',
                                                                      f'--use-file-for-fake-video-capture={Y4M}', '--autoplay-policy=no-user-gesture-required', '--enable-precise-memory-info'])
        c = b.new_context(viewport={'width': W, 'height': H}, has_touch=True, is_mobile=True, device_scale_factor=3)
        c.grant_permissions(['camera'], origin=BASE.split('/', 3)[0] + '//' + BASE.split('/', 3)[2])
    pg = c.new_page()
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' and 'favicon' not in m.text else None)
    cdp = c.new_cdp_session(pg) if engine == 'chromium' else None
    pg.goto(BASE + '?nostart&nointro&cam=1'); pg.wait_for_function('window.__book'); pg.wait_for_timeout(800)
    pg.evaluate('localStorage.removeItem("lhotp.errors")')
    pg.touchscreen.tap(W * 0.7, H * 0.35)   # the one tap: camera (and, being a gesture, the sound may start)
    pg.wait_for_timeout(300)
    pg.evaluate("(() => { const r = document.querySelector('#sound'); r.value = 70; r.dispatchEvent(new Event('input', { bubbles: true })); window.__book.Audio.start(); })()")
    try: pg.wait_for_function('window.__book.Hands.status === "on"', timeout=60000)
    except Exception: pass
    hands = pg.evaluate('window.__book.Hands.status')
    audio_state = pg.evaluate('(() => { const A = window.__book.Audio; return A.ctx ? A.ctx.state : (window.AudioContext || window.webkitAudioContext ? "not started" : "no Web Audio"); })()')
    pg.wait_for_timeout(2500)
    snaps = [{'pass': 0, **pg.evaluate('window.__mem()')}]
    t0 = time.time()

    def heap():
        if not cdp: return None
        cdp.send('HeapProfiler.collectGarbage')
        m = {x['name']: x['value'] for x in cdp.send('Performance.getMetrics')['metrics']}
        return round(m.get('JSHeapUsedSize', 0) / 1048576, 1)
    if cdp: cdp.send('Performance.enable')
    per_spread = []
    for k in range(1, PASSES + 1):
        for direction in (1, -1):
            for _ in range(7):
                pg.evaluate(f'window.__book.turnBy({direction})')
                pg.wait_for_timeout(300)
                try: pg.wait_for_function('!window.__book.st.tween', timeout=8000)
                except Exception: pass
                pg.wait_for_timeout(900)
                if k == 1 and direction == 1:
                    e = pg.evaluate('window.__mem()'); e['spread'] = pg.evaluate('window.__book.locate(scrollY).i') + 1; per_spread.append(e)
        pg.wait_for_timeout(1500)
        snaps.append({'pass': k, 'spread': pg.evaluate('window.__book.locate(scrollY).i') + 1, 'cdpHeapAfterGC': heap(), **pg.evaluate('window.__mem()')})
    logged = pg.evaluate('JSON.parse(localStorage.getItem("lhotp.errors") || "[]")')
    pg.screenshot(path=str(OUT / f'mem_{engine}.png'))
    c.close(); b.close()
    keys = ['images', 'canvases', 'webgl', 'audio', 'wasm', 'total']
    growth = {k: round(snaps[-1][k] - snaps[1][k], 1) for k in keys}
    peak = max(s['total'] for s in snaps + per_spread)
    return {'run': 'memory-' + engine, 'viewport': f'{W}x{H}@3x', 'hands': hands, 'audio': audio_state, 'seconds': round(time.time() - t0),
            'passes': snaps, 'per_spread_first_pass': [{'spread': e['spread'], 'images': e['images'], 'audio': e['audio'], 'total': e['total']} for e in per_spread],
            'growth_pass1_to_last_MB': growth, 'peak_MB': peak,
            # decoded audio is held to a budget (30 MB on phones): it may move within it, never past it
            'no_growth': all(growth[k] <= 2 for k in ('images', 'canvases', 'webgl', 'wasm')) and max(s['audio'] for s in snaps) <= 31,
            'errors': errs[:8], 'logged_errors': logged[:8]}


def replay(pw, engine='webkit', times=5):
    # the owner's crash: "show me how again" -> hands -> intro -> practice, five times over, with a second
    # tab of the site open and its camera running too. Memory of both pages after each round.
    errs = []
    if engine == 'webkit':
        b = pw.webkit.launch(headless=True)
        c = b.new_context(viewport={'width': W, 'height': H}, has_touch=True, is_mobile=True, device_scale_factor=3,
                          user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1')
        c.add_init_script(FAKE_CAM.replace('N_FRAMES', str(len(list(FRAMES.glob('f*.jpg'))))))
        c.route('**/__cam/*', lambda r: r.fulfill(path=str(FRAMES / r.request.url.rsplit('/', 1)[1]), content_type='image/jpeg'))
    else:
        b = pw.chromium.launch(channel='chrome', headless=True, args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream',
                                                                      f'--use-file-for-fake-video-capture={Y4M}', '--autoplay-policy=no-user-gesture-required', '--enable-precise-memory-info'])
        c = b.new_context(viewport={'width': W, 'height': H}, has_touch=True, is_mobile=True, device_scale_factor=3)
        c.grant_permissions(['camera'], origin=BASE.split('/', 3)[0] + '//' + BASE.split('/', 3)[2])
    # the other tab: the book open with the camera on
    other = c.new_page(); other.on('pageerror', lambda e: errs.append('tab2: ' + str(e)))
    other.goto(BASE + '?nostart&nointro&cam=1'); other.wait_for_function('window.__book'); other.touchscreen.tap(W * 0.7, H * 0.35)
    try: other.wait_for_function('window.__book.Hands.status === "on"', timeout=60000)
    except Exception: pass
    pg = c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
    rounds = []
    for k in range(times):
        # (WebKit on Windows rasterises a 3x page in software at a couple of frames a second: the intro is
        # skipped there so the camera + tracker + start screen + practice path can be repeated in time)
        url = BASE + ('?nointro' if engine == 'webkit' else '')
        pg.goto(url); pg.evaluate('localStorage.setItem("lhotp.tutorial.v1", "done")'); pg.goto(url)
        pg.wait_for_function('window.__book'); pg.wait_for_timeout(800)
        pg.touchscreen.tap(W * 0.5, H * 0.08); pg.wait_for_timeout(500)
        if pg.evaluate('!!document.querySelector("#stAgain")'): pg.tap('#stAgain')
        pg.tap('[data-mode="hands"]')
        try: pg.wait_for_function('window.__book.Practice.state().active', timeout=60000); started = True
        except Exception: started = False
        pg.wait_for_timeout(5000)
        m = pg.evaluate('window.__mem()'); m2 = other.evaluate('window.__mem()')
        if k == times - 1: logged = pg.evaluate('JSON.parse(localStorage.getItem("lhotp.errors") || "[]")')
        rounds.append({'round': k + 1, 'practice_started': started, 'hands': pg.evaluate('window.__book.Hands.status'), 'this_tab_MB': m['total'],
                       'wasm': m['wasm'], 'audio': m['audio'], 'images': m['images'], 'other_tab_MB': m2['total'],
                       'logged_errors': pg.evaluate('JSON.parse(localStorage.getItem("lhotp.errors") || "[]").length')})
    pg.screenshot(path=str(OUT / f'replay_{engine}.png'))
    c.close(); b.close()
    return {'run': 'replay-' + engine, 'rounds': rounds, 'errors': errs[:8], 'logged': logged[:6],
            'no_growth': all(rounds[-1][k] - rounds[0][k] <= 2 for k in ('wasm', 'images')) and max(r['audio'] for r in rounds) <= 31}


if __name__ == '__main__':
    res = []
    with sync_playwright() as pw:
        for eng in ('webkit', 'chromium'):
            if ONLY and ONLY not in (eng, 'replay', 'replay-' + eng): continue
            if ONLY != 'replay' and not (ONLY or '').startswith('replay'): r = soak(pw, eng); res.append(r); print(json.dumps(r), flush=True)
            if not ONLY or ONLY.startswith('replay'): r = replay(pw, eng); res.append(r); print(json.dumps(r), flush=True)
    (OUT / 'memory.json').write_text(json.dumps(res, indent=1))
