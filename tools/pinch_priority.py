"""What a hand pinch takes when a character stands in the way: flap first, then pop-up art, then the character.

  python tools/pinch_priority.py http://127.0.0.1:8917/ [path/to/clip.y4m]

Every settled spread at three screen shapes: a character is parked on the flap, the back flap and opaque art
(each must lose, and must not glow), and on open paper or desk (it must be picked up). With a clip, Chrome's
fake camera does a real pinch with the forward flap moved under the hand: the page has to turn.
"""
import json
import sys
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8917/'
CLIP = sys.argv[2] if len(sys.argv) > 2 else None
SIZES = ((1440, 900, False), (844, 390, True), (390, 844, True))

# in one synchronous call, so nothing walks away: park, prove the character is under the point, then pinch
PINCH = """([x, y]) => { const B = window.__book, C = B.Crowd, L = C.list().filter((c) => c.kind !== 'zombie-hand'), c = L[0] || C.list()[0];
  if (!c) return { none: true };
  C.place(c.id, x, y + c.h * 0.5);
  const under = !!C.hit(x, y), got = B.Hands.grabTest(x / innerWidth, y / innerHeight), held = !!C.heldOne();
  if (held) { C.drop(() => {}); }
  return { under, got, held }; }"""
POINTS = """() => { const B = window.__book, st = B.st, boxes = B.readArt(st.curView.root), cs = st.tabSize, vw = innerWidth, vh = innerHeight;
  const inTab = (b, x, y) => b && x > b.x - cs && x < b.x + cs * 2 && y > b.y - cs && y < b.y + cs * 2;
  const crowd = (x, y) => x > 40 && x < vw - 40 && y > 80 && y < vh - 20;
  const m = Math.min(28, vw * 0.035);
  let art = null, clear = null;
  for (let y = 90; y < vh - 30; y += 14) for (let x = 50; x < vw - 50; x += 14) {
    if (inTab(st.curlBox, x, y) || inTab(st.backBox, x, y) || !crowd(x, y)) continue;
    if (x > vw - 170 && y < 190) continue;
    const on = B.overArt(boxes, x, y);
    // well inside a shape: pieces sway, and the first pixel found is always on an edge
    if (on && !art && [[-m, 0], [m, 0], [0, -m], [0, m]].every(([a, b]) => B.overArt(boxes, x + a, y + b))) art = [x, y];
    // clear means well away from any art edge
    if (!on && !clear && ![[-40, 0], [40, 0], [0, -40], [0, 40]].some(([a, b]) => B.overArt(boxes, x + a, y + b))) clear = [x, y];
  }
  const mid = (b) => b && [b.x + cs / 2, b.y + cs / 2];
  return { art, clear, flap: st.curlOn ? mid(st.curlBox) : null, back: st.backOn ? mid(st.backBox) : null, nart: boxes.length }; }"""
GLOW = """async ([x, y]) => { const B = window.__book, C = B.Crowd, H = B.Hands, c = C.list()[0]; if (!c) return null;
  H.present = true; H.x = x / innerWidth; H.y = y / innerHeight;
  const t = setInterval(() => C.place(c.id, x, y + c.h * 0.5), 16);
  await new Promise((r) => setTimeout(r, 500));
  const glow = !!C.hoveredFor(0);
  clearInterval(t); H.present = false;
  return glow; }"""


def settle(pg, k):
    pg.evaluate('(k) => { const B = window.__book, S = B.st.sections[k]; B.st.tween = null; scrollTo(0, S.top + S.h * .66); }', k)
    pg.wait_for_timeout(600)
    pg.wait_for_function('window.__book.Crowd.list().length > 0', timeout=15000)


def static_run(b, w, h, phone):
    c = b.new_context(viewport={'width': w, 'height': h}, has_touch=phone, is_mobile=phone)
    pg = c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.goto(BASE + '?nostart&nointro&nocam=1'); pg.wait_for_function('window.__book', timeout=60000); pg.wait_for_timeout(600)
    fails, rows = [], []
    for k in (0, 1, 2, 3, 4, 5):
        settle(pg, k)
        pt = pg.evaluate(POINTS)
        row = {'spread': k + 1, 'art_pieces': pt['nart']}
        for name, want_got, want_held in (('flap', 'flap', False), ('back', 'flapBack', False), ('art', 'popup', False), ('clear', 'char', True)):
            if not pt[name]:
                row[name] = 'no point'
                if name in ('flap', 'art', 'clear'): fails.append(f'{w}x{h} spread {k + 1}: no {name} point to test')
                continue
            r = pg.evaluate(PINCH, pt[name])
            ok = r.get('under') and r.get('got') == want_got and r.get('held') == want_held
            row[name] = r.get('got') if ok else r
            if not ok: fails.append(f'{w}x{h} spread {k + 1} {name}: {r}')
            pg.wait_for_timeout(150)
        for name, want in (('art', False), ('flap', False), ('clear', True)):
            if not pt[name]: continue
            g = pg.evaluate(GLOW, pt[name])
            row['glow_' + name] = g
            if g != want: fails.append(f'{w}x{h} spread {k + 1}: glow over {name} = {g}')
        rows.append(row)
    res = {'viewport': f'{w}x{h}', 'spreads': rows, 'fails': fails, 'errors': errs[:4]}
    c.close()
    return res


def camera_run(pw):
    # the fake hand can't aim, so the flap comes to it: the real tracker, pinch detection and turn
    b = pw.chromium.launch(channel='chrome', headless=True, args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', f'--use-file-for-fake-video-capture={CLIP}'])
    c = b.new_context(viewport={'width': 1440, 'height': 900}); c.grant_permissions(['camera'], origin=BASE.rstrip('/'))
    pg = c.new_page(); pg.goto(BASE + '?nostart&nointro&cam=1'); pg.wait_for_function('window.__book', timeout=60000); pg.wait_for_timeout(500)
    pg.evaluate('(() => { const B = window.__book, S = B.st.sections[1]; scrollTo(0, S.top + S.h * .66); })()')
    pg.mouse.click(720, 300); pg.wait_for_function('window.__book.Hands.status === "on"', timeout=60000)
    pg.wait_for_timeout(1500)
    r = {'flap_pinches': 0, 'turned': False}
    for _ in range(300):
        s = pg.evaluate("""(() => { const B = window.__book, st = B.st, H = B.Hands; if (H.present && !H.pinch && st.curlBox) { st.curlBox.x = H.x * innerWidth - st.tabSize / 2; st.curlBox.y = H.y * innerHeight - st.tabSize / 2; }
          return { i: B.locate(scrollY).i, ev: H.dbg.events.map((e) => e.msg).filter((m) => /^(pinch flap|flap )/.test(m)) }; })()""")
        r['flap_pinches'] = sum(1 for e in s['ev'] if e == 'pinch flap')
        r['flap_turns'] = sum(1 for e in s['ev'] if e.startswith('flap '))
        if s['i'] >= 2 and r['flap_turns']: r['turned'] = True; break
        pg.wait_for_timeout(100)
    c.close(); b.close()
    return r


with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome', headless=True)
    out = [static_run(b, *s) for s in SIZES]
    b.close()
    if CLIP: out.append({'camera': camera_run(pw)})
print(json.dumps(out, indent=1))
fails = sum(len(r.get('fails', [])) + len(r.get('errors', [])) for r in out)
cam_bad = bool(CLIP and not out[-1]['camera']['turned'])
print('PASS' if not fails and not cam_bad else f'FAIL ({fails} checks, camera {"bad" if cam_bad else "ok"})')
sys.exit(1 if fails or cam_bad else 0)
