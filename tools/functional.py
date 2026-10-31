"""Functional QA: finish the whole book with ONLY one input method, at many viewports, and measure it.

Runs
- hands: Chrome's fake camera plays a looping clip (grab the pop-up side + pull the hand back, release,
  then pinch the page side + sweep). Only that camera input drives the book (one tap starts the camera).
- touch: native touch scroll gestures (CDP synthesizeScrollGesture) plus a tap on the page corner.
- mouse: wheel scrolling plus one drag of the page corner.

Measured per run: completed (reached the last spread), time, gestures attempted / succeeded / false
triggers, time to first successful gesture, whether the grabbed paper and the ghost hand stayed on screen
(fraction of the open pop-up's bounding box inside the viewport at peak pull), console errors.
Each run is recorded to video (Playwright) for the usability review.

usage: python tools/functional.py <out_dir> <depth_clip.y4m> [base_url] [--only hands|touch|mouse] [--sizes 844x390,...]
"""
import json, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

OUT = Path(sys.argv[1]); CLIP = sys.argv[2]
BASE = next((a for a in sys.argv[3:] if a.startswith('http')), 'http://127.0.0.1:8917/')
ONLY = sys.argv[sys.argv.index('--only') + 1] if '--only' in sys.argv else None
OUT.mkdir(parents=True, exist_ok=True)

SIZES = [(390, 844, 'phone portrait'), (844, 390, 'phone landscape'), (932, 430, 'phone landscape L'),
         (820, 1180, 'iPad portrait'), (1180, 820, 'iPad landscape'), (1024, 1366, 'iPad Pro portrait'),
         (1366, 1024, 'iPad Pro landscape'), (1440, 900, 'desktop'), (1920, 1080, 'desktop HD')]
if '--sizes' in sys.argv:
    want = sys.argv[sys.argv.index('--sizes') + 1].split(',')
    SIZES = [s for s in SIZES if f'{s[0]}x{s[1]}' in want]

PROBE = '''() => {
  const B = window.__book, H = B.Hands, D = H.dbg, r = B.locate(scrollY), st = B.st;
  const vw = innerWidth, vh = innerHeight;
  // projected bounding box of the visible pop-up pieces of the current book spread
  let box = null;
  const cur = r.i === 6 ? null : B.views[r.i];
  if (cur && !cur.root.hidden) {
    for (const img of cur.root.querySelectorAll('.piece > .face.front > img.art:not(.shade)')) {
      const q = img.getBoundingClientRect();
      if (q.width < 2 || q.height < 2) continue;
      let el = img, hidden = false;
      while (el && el !== cur.root) { if (getComputedStyle(el).opacity === '0') { hidden = true; break; } el = el.parentElement; }
      if (hidden) continue;
      box = box ? { l: Math.min(box.l, q.left), t: Math.min(box.t, q.top), r: Math.max(box.r, q.right), b: Math.max(box.b, q.bottom) } : { l: q.left, t: q.top, r: q.right, b: q.bottom };
    }
  }
  let inside = null;
  if (box) {
    const a = (box.r - box.l) * (box.b - box.t);
    const ix = Math.max(0, Math.min(vw, box.r) - Math.max(0, box.l)), iy = Math.max(0, Math.min(vh, box.b) - Math.max(0, box.t));
    inside = a > 0 ? (ix * iy) / a : 1;
  }
  return { i: r.i, p: r.p, status: H.status, present: H.present, mode: H.mode, pop: st.pop || 0, hx: H.x * vw, hy: H.y * vh,
    inside, box, nEvents: D.events.length, events: D.events.map(e => e.msg), mode2: st.mode };
}'''


def hands_run(pw, w, h, label):
    args = ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', f'--use-file-for-fake-video-capture={CLIP}']
    b = pw.chromium.launch(channel='chrome', headless=True, args=args)
    mobile = min(w, h) < 600
    vid = OUT / 'video' / f'hands_{w}x{h}'
    c = b.new_context(viewport={'width': w, 'height': h}, has_touch=w < 1500 and w != 1440, is_mobile=mobile,
                      record_video_dir=str(vid), record_video_size={'width': w, 'height': h})
    c.grant_permissions(['camera'], origin=BASE.split('/', 3)[0] + '//' + BASE.split('/', 3)[2])
    pg = c.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'favicon' not in m.text else None)
    pg.goto(BASE + ('?nostart&debug=1' if '--debug' in sys.argv else '?nostart&cam=1')); pg.wait_for_function('window.__book'); pg.wait_for_timeout(800)
    pg.mouse.click(w * 0.7, h * 0.35)  # the one allowed tap: start the camera
    t0 = time.time()
    try:
        pg.wait_for_function('window.__book.Hands.status === "on"', timeout=60000)
    except Exception:
        pass
    t_on = time.time()
    grabs, cur_grab, first_ok, spreads_seen = [], None, None, set()
    end = t_on + 95
    while time.time() < end:
        s = pg.evaluate(PROBE)
        spreads_seen.add(s['i'])
        if s['mode'] == 'swipe' and cur_grab is not None:
            cur_grab['converted'] = True
        if s['mode'] == 'grab':
            if cur_grab is None:
                cur_grab = {'spread': s['i'], 'peak': 0, 'inside': None, 'hand_on': True, 'ev0': s['nEvents']}
            if s['pop'] >= cur_grab['peak']:
                cur_grab['peak'] = s['pop']; cur_grab['inside'] = s['inside']
            cur_grab['hand_on'] = cur_grab['hand_on'] and (0 <= s['hx'] <= w and 0 <= s['hy'] <= h)
        elif cur_grab is not None:
            new = s['events'][-(s['nEvents'] - cur_grab['ev0']):] if s['nEvents'] > cur_grab['ev0'] else []
            if any(e.startswith('grab -> swipe') or e == 'swipe 1' for e in new): cur_grab['converted'] = True
            grabs.append(cur_grab)
            if cur_grab['peak'] >= 0.5 and first_ok is None: first_ok = time.time() - t_on
            cur_grab = None
        if s['i'] >= 1 and first_ok is None: first_ok = time.time() - t_on
        if s['i'] == 7 and s['p'] < 0.5 and len([g for g in grabs if g['spread'] == 7]) >= 1:
            break
        pg.wait_for_timeout(120)
    s = pg.evaluate(PROBE)
    ev = s['events']
    swipes_fwd = sum(1 for e in ev if e == 'swipe 1')
    swipes_back = sum(1 for e in ev if e == 'swipe -1')
    page_pinches = sum(1 for e in ev if e == 'pinch page')
    popup_pinches = sum(1 for e in ev if e == 'pinch popup')
    book_grabs = [g for g in grabs if g['spread'] != 6 and not g.get('converted')]
    ok_grabs = [g for g in book_grabs if g['peak'] >= 0.5]
    on_screen = [g for g in book_grabs if g['inside'] is not None]
    res = {
        'run': 'hands', 'viewport': f'{w}x{h}', 'label': label, 'layout': s['mode2'],
        'completed': s['i'] == 7, 'last_spread': s['i'] + 1, 'seconds': round(time.time() - t_on, 1),
        'camera_start_s': round(t_on - t0, 1),
        'time_to_first_success_s': round(first_ok, 1) if first_ok is not None else None,
        'grabs': len(book_grabs), 'grabs_raised': len(ok_grabs),
        'grab_success_rate': round(len(ok_grabs) / len(book_grabs), 2) if book_grabs else None,
        'page_pinches': page_pinches, 'swipes_forward': swipes_fwd,
        'swipe_success_rate': round(min(1, swipes_fwd / page_pinches), 2) if page_pinches else None,
        'false_triggers': swipes_back,
        'popup_fully_on_screen_rate': round(sum(1 for g in on_screen if g['inside'] >= 0.98) / len(on_screen), 2) if on_screen else None,
        'worst_popup_inside': round(min((g['inside'] for g in on_screen), default=1), 3),
        'ghost_hand_on_screen': all(g['hand_on'] for g in grabs),
        'offscreen_spreads': sorted({g['spread'] + 1 for g in on_screen if g['inside'] < 0.98}),
        'errors': errs[:5],
    }
    c.close(); b.close()
    return res


def touch_swipe(cdp, x, y0, y1, steps=10):
    # real touch events (Chrome turns them into native scrolling, like a finger)
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y0}]})
    for k in range(1, steps + 1):
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y0 + (y1 - y0) * k / steps}]})
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})


def scroll_run(pw, w, h, label, kind):
    b = pw.chromium.launch(channel='chrome', headless=True)
    touch = kind == 'touch'
    vid = OUT / 'video' / f'{kind}_{w}x{h}'
    c = b.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch and min(w, h) < 600,
                      record_video_dir=str(vid), record_video_size={'width': w, 'height': h})
    pg = c.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'favicon' not in m.text else None)
    pg.goto(BASE + '?nostart&nocam=1'); pg.wait_for_function('window.__book')
    pg.wait_for_function('!window.__book.Intro.state().active', timeout=30000); pg.wait_for_timeout(500)  # a first-timer watches the intro
    cdp = c.new_cdp_session(pg)
    t0 = time.time(); n = 0; first = None; corner_ok = None; back_ok = None
    # 1. the page corner: a tap (touch) or a drag (mouse) must turn to spread 2
    box = pg.evaluate("(() => { const r = document.querySelector('#curl').getBoundingClientRect(); return [r.left + r.width * .6, r.top + r.height * .6]; })()")
    if touch:
        pg.touchscreen.tap(box[0], box[1])
    else:
        pg.mouse.move(box[0], box[1]); pg.mouse.down(); pg.mouse.move(box[0] - 220, box[1] - 120, steps=12); pg.mouse.up()
    pg.wait_for_timeout(2400)
    corner_ok = pg.evaluate('window.__book.locate(scrollY).i') >= 1
    # 2. read to the end with ordinary scrolling
    while time.time() - t0 < 120:
        r = pg.evaluate('(() => { const r = window.__book.locate(scrollY); return [r.i, r.p]; })()')
        if r[0] == 7 and r[1] > 0.9: break
        if touch:
            touch_swipe(cdp, w * 0.6, h * 0.78, h * 0.22)
        else:
            pg.mouse.move(w * 0.6, h * 0.5); pg.mouse.wheel(0, h * 0.5)
        n += 1
        if first is None and r[0] >= 1: first = time.time() - t0
        pg.wait_for_timeout(250)
    done = pg.evaluate('(() => { const r = window.__book.locate(scrollY); return r.i === 7 && r.p > 0.85; })()')
    # 3. the back corner turns back one spread
    bb = pg.evaluate("(() => { const r = document.querySelector('#curlBack').getBoundingClientRect(); return [r.left + r.width * .4, r.top + r.height * .6, getComputedStyle(document.querySelector('#curlBack')).opacity]; })()")
    jump = '(() => { const B = window.__book, S = B.st.sections[5]; scrollTo(0, S.top + S.h * .5); })()'
    pg.evaluate(jump); pg.wait_for_timeout(1500); pg.evaluate(jump); pg.wait_for_timeout(800)  # let touch momentum die
    bb = pg.evaluate("(() => { const r = document.querySelector('#curlBack').getBoundingClientRect(); return [r.left + r.width * .4, r.top + r.height * .6]; })()")
    if touch: pg.touchscreen.tap(bb[0], bb[1])
    else: pg.mouse.click(bb[0], bb[1])
    pg.wait_for_timeout(2200)
    back_ok = pg.evaluate('window.__book.locate(scrollY).i') == 4
    res = {'run': kind, 'viewport': f'{w}x{h}', 'label': label, 'completed': bool(done), 'inputs': n,
           'seconds': round(time.time() - t0, 1), 'corner_turn_ok': corner_ok, 'back_corner_ok': back_ok, 'errors': errs[:5]}
    c.close(); b.close()
    return res


LAYOUT_PROBE = '''() => {
  const B = window.__book, vw = innerWidth, vh = innerHeight, r = B.locate(scrollY);
  const inV = (q, m = 0) => q.left >= -m && q.top >= -m && q.right <= vw + m && q.bottom <= vh + m;
  // prose: every paragraph of the current passage fully visible (not clipped by the leaf, panel or mask)
  const copy = document.querySelector('#copy'), cr = copy.getBoundingClientRect();
  const st = getComputedStyle(copy);
  // the page's own text area (wide/short layouts) or the reading leaf (portrait)
  const pr = B.st.copyRect;
  const clipBox = st.overflow === 'hidden' ? cr : (copy.classList.contains('card') ? { left: 0, top: 0, right: vw, bottom: vh } : { left: pr.left - 4, top: 0, right: pr.right + 40, bottom: pr.bottom + 8 });
  const paras = [...document.querySelectorAll('#copy .page.a p.ink')].filter((p) => p.getBoundingClientRect().height > 0);
  const clipped = paras.filter((p) => { const q = p.getBoundingClientRect(); return q.bottom > Math.min(clipBox.bottom - 6, vh) || q.top < Math.max(clipBox.top, 0) || q.right > Math.min(clipBox.right, vw); }).length;
  const hint = [...document.querySelectorAll('#margin p')].map((p) => p.getBoundingClientRect()).filter((q) => q.width > 0);
  const hintOk = hint.every((q) => inV(q));
  const v = B.views[r.i]; let box = null;
  if (v) for (const el of v.root.querySelectorAll('.piece > .face.front > img.art:not(.shade), .piece > .face.front > .sheet')) {
    const q = el.getBoundingClientRect(); if (q.width < 2) continue;
    box = box ? { l: Math.min(box.l, q.left), t: Math.min(box.t, q.top), r: Math.max(box.r, q.right), b: Math.max(box.b, q.bottom) } : { l: q.left, t: q.top, r: q.right, b: q.bottom };
  }
  // nothing may overlap the page-turn tabs, and controls may not overlap text
  const R = (el) => { if (!el) return null; for (let a = el; a && a !== document.body; a = a.parentElement) { const cs = getComputedStyle(a); if (cs.visibility === 'hidden' || +cs.opacity < 0.1 || cs.display === 'none') return null; } const q = el.getBoundingClientRect(); return q.width > 1 && q.height > 1 ? q : null; };
  const texts = [...document.querySelectorAll('#copy .page.a p.ink, #copy .page.a .title, #margin p, #idlehint, .ribbon-note, a.skip')].map((e) => [e.id || e.className || e.tagName, R(e)]).filter((x) => x[1]);
  const ctrls = [['turn tab', R(document.querySelector('#curl'))], ['back tab', R(document.querySelector('#curlBack'))], ['sound ribbon', R(document.querySelector('#sound'))], ['voice ribbon', R(document.querySelector('#voice'))]].filter((x) => x[1]);
  const ov = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  const overlaps = [];
  for (const [cn, c] of ctrls) for (const [tn, t] of texts) if (ov(c, t) > 4) overlaps.push(cn + ' x ' + tn);
  const popOk = !box || (box.l >= -2 && box.t >= -2 && box.r <= vw + 2 && box.b <= vh + 2);
  return { i: r.i, paras: paras.length, clipped, hintOk, popOk, overlaps, box, counts: B.Fx.counts(), sheets: document.querySelectorAll('.piece .sheet').length, moths: document.querySelectorAll('canvas#dust').length };
}'''


def layout_run(pw, w, h, label):
    # prose not clipped, hint on screen, open pop-up on screen, for every spread; sprite/particle systems
    # are created exactly once and survive resize + orientation change without duplicating
    b = pw.chromium.launch(channel='chrome', headless=True)
    c = b.new_context(viewport={'width': w, 'height': h}, has_touch=min(w, h) < 1100, is_mobile=min(w, h) < 600)
    pg = c.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE + '?nostart&nointro&nocam=1'); pg.wait_for_function('window.__book'); pg.wait_for_timeout(900)
    fails = []
    shots = OUT / 'layout'; shots.mkdir(exist_ok=True)
    for k in range(8):
        if k == 6: continue
        for p in (0.15, 0.7):
            pg.evaluate(f'(() => {{ const B = window.__book, S = B.st.sections[{k}]; B.st.tween = null; B.st.lastScrollT = performance.now() + 1e9; scrollTo(0, S.top + S.h * {p}); }})()')
            pg.wait_for_timeout(900)
            r = pg.evaluate(LAYOUT_PROBE)
            if r['clipped']: fails.append(f'spread {k + 1} p{p}: {r["clipped"]} paragraph(s) do not fit their page')
            if not r['hintOk']: fails.append(f'spread {k + 1} p{p}: margin hint off screen')
            if r['overlaps']: fails.append(f'spread {k + 1} p{p}: overlap ' + '; '.join(sorted(set(r['overlaps']))))
            if not r['popOk'] and p == 0.7: fails.append(f'spread {k + 1}: pop-up off screen {r["box"]}')
        pg.screenshot(path=str(shots / f'{w}x{h}_s{k + 1}.png'))
    c0 = pg.evaluate(LAYOUT_PROBE)
    pg.set_viewport_size({'width': h, 'height': w}); pg.wait_for_timeout(800)
    pg.set_viewport_size({'width': w, 'height': h}); pg.wait_for_timeout(800)
    c1 = pg.evaluate(LAYOUT_PROBE)
    stable = lambda c: (c['counts']['moths'], c['counts']['embers'], c['counts']['inits'], c['sheets'], c['moths'])
    dup = stable(c0) != stable(c1) or c1['counts']['inits'] != 1 or c1['moths'] != 1
    res = {'run': 'layout', 'viewport': f'{w}x{h}', 'label': label, 'problems': fails, 'systems_after_rotate_ok': not dup,
           'counts': c1['counts'], 'errors': errs[:5]}
    c.close(); b.close()
    return res


def crowd_run(pw, w, h, label, kind):
    # characters: they appear on a settled open spread, can be picked up and placed (mouse or touch),
    # wriggle while held, land, keep animating afterwards and never leave the screen
    b = pw.chromium.launch(channel='chrome', headless=True)
    touch = kind == 'touch'
    c = b.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch and min(w, h) < 600)
    pg = c.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE + '?nostart&nointro&nocam=1'); pg.wait_for_function('window.__book'); pg.wait_for_timeout(600)
    cdp = c.new_cdp_session(pg)
    out = {'run': 'crowd-' + kind, 'viewport': f'{w}x{h}', 'label': label, 'spreads': []}
    for k in (0, 3, 7):
        pg.evaluate(f'(() => {{ const B = window.__book, S = B.st.sections[{k}]; B.st.tween = null; scrollTo(0, S.top + S.h * .66); }})()')
        pg.wait_for_timeout(6500)
        L = pg.evaluate('window.__book.Crowd.list()')
        r = {'spread': k + 1, 'characters': len(L), 'picked': False, 'held_reaction': False, 'landed': False, 'animating_after': False, 'on_screen': False}
        if L:
            ch = L[0]; x0, y0 = ch['x'], ch['y'] - ch['h'] * 0.5
            tx, ty = w * 0.62, h * 0.5   # somewhere else on the book
            if touch:
                cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x0, 'y': y0}]})
                for j in range(1, 11): cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x0 + (tx - x0) * j / 10, 'y': y0 + (ty - y0) * j / 10}]})
            else:
                pg.mouse.move(x0, y0); pg.mouse.down(); pg.mouse.move(tx, ty, steps=10)
            pg.wait_for_timeout(500)
            held = [q for q in pg.evaluate('window.__book.Crowd.list()') if q['held']]
            r['picked'] = bool(held)
            r['held_reaction'] = bool(held) and held[0]['state'] == 'held'
            sy0 = pg.evaluate('scrollY')
            if touch: cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
            else: pg.mouse.up()
            r['page_did_not_scroll_while_carrying'] = abs(pg.evaluate('scrollY') - sy0) < 2
            pg.wait_for_timeout(1500)
            ev = pg.evaluate('window.__book.Crowd.events().map(e => e.msg)')
            r['landed'] = any(e.startswith(('land ', 'collapse ')) for e in ev)
            a = pg.evaluate(f'window.__book.Crowd.list().find(q => q.id === {ch["id"]})')
            pg.wait_for_timeout(2500)
            b2 = pg.evaluate(f'window.__book.Crowd.list().find(q => q.id === {ch["id"]})')
            r['animating_after'] = bool(a and b2 and (abs(a['u'] - b2['u']) + abs(a['v'] - b2['v']) > 0.002 or b2['state'] != a['state']))
            r['on_screen'] = bool(b2 and 0 <= b2['x'] <= w and 0 <= b2['y'] <= h)
        out['spreads'].append(r)
    out['pass'] = all(r['characters'] and r['picked'] and r['landed'] and r['animating_after'] and r['on_screen'] for r in out['spreads'])
    out['errors'] = errs[:5]
    c.close(); b.close()
    return out


def crowd_hands_run(pw):
    # a pinch over a character carries it (the fake clip pinches over the pop-up side)
    args = ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', f'--use-file-for-fake-video-capture={CLIP}']
    b = pw.chromium.launch(channel='chrome', headless=True, args=args)
    c = b.new_context(viewport={'width': 1440, 'height': 900}); c.grant_permissions(['camera'], origin=BASE.split('/', 3)[0] + '//' + BASE.split('/', 3)[2])
    pg = c.new_page(); pg.goto(BASE + '?nostart&nointro&cam=1'); pg.wait_for_function('window.__book'); pg.wait_for_timeout(500)
    pg.evaluate('(() => { const B = window.__book, S = B.st.sections[3]; scrollTo(0, S.top + S.h * .66); })()')
    pg.mouse.click(720, 300); pg.wait_for_function('window.__book.Hands.status === "on"', timeout=60000)
    pg.wait_for_timeout(5000)
    carried = False; t0 = time.time()
    while time.time() - t0 < 25 and not carried:
        # keep one character parked under the hand's pinch point
        pg.evaluate('(() => { const B = window.__book, L = B.Crowd.list(); if (L.length && !B.Crowd.heldOne()) B.Crowd.place(L[0].id, B.Hands.x * innerWidth, B.Hands.y * innerHeight + 20); })()')
        carried = 'carrying a character' == pg.evaluate('window.__book.Hands.dbg.gesture')
        pg.wait_for_timeout(100)
    t1 = time.time()
    while carried and time.time() - t1 < 8 and not any(e.startswith('drop') for e in pg.evaluate('window.__book.Crowd.events().map(e => e.msg)')):
        pg.wait_for_timeout(200)
    ev = pg.evaluate('window.__book.Crowd.events().map(e => e.msg)')
    res = {'run': 'crowd-hands', 'viewport': '1440x900', 'carried': carried, 'picked_via_hand': any('via hand' in e for e in ev),
           'dropped': any(e.startswith('drop') for e in ev)}
    c.close(); b.close()
    return res


def start_run(pw, w, h, label, mode):
    # the start screen and the 3-step practice, done for real with the chosen input
    args = ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', f'--use-file-for-fake-video-capture={CLIP}'] if mode == 'hands' else []
    b = pw.chromium.launch(channel='chrome', headless=True, args=args)
    touch = mode == 'touch'
    c = b.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch and min(w, h) < 600,
                      record_video_dir=str(OUT / 'video' / f'start_{mode}_{w}x{h}'), record_video_size={'width': w, 'height': h})
    if mode == 'hands': c.grant_permissions(['camera'], origin=BASE.split('/', 3)[0] + '//' + BASE.split('/', 3)[2])
    pg = c.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE); pg.wait_for_timeout(1500)
    t0 = time.time()
    if touch: pg.tap(f'[data-mode="{mode}"]')
    else: pg.click(f'[data-mode="{mode}"]')
    pg.wait_for_function('document.querySelector(".st-tut") && !document.querySelector(".st-tut").hidden', timeout=40000)
    def drag(x0, y0, x1, y1):
        pg.mouse.move(x0, y0); pg.mouse.down(); pg.mouse.move(x1, y1, steps=12); pg.mouse.up()
    if mode != 'hands':
        r = pg.evaluate("(()=>{const q=document.querySelector('.st-house').getBoundingClientRect();return [q.left+q.width/2,q.top+q.height/2]})()")
        drag(r[0], r[1], r[0], r[1] - 160); pg.wait_for_timeout(1300)
        e = pg.evaluate("(()=>{const q=document.querySelector('.st-edge').getBoundingClientRect();return [q.left+q.width/2,q.top+q.height/2]})()")
        if touch: pg.touchscreen.tap(e[0], e[1])
        else: pg.mouse.click(e[0], e[1])
        pg.wait_for_timeout(1700)
        g = pg.evaluate("(()=>{const q=document.querySelector('.st-ghost').getBoundingClientRect(),c=document.querySelector('.st-candle').getBoundingClientRect();return [q.left+q.width/2,q.top+q.height/2,c.left+c.width/2,c.top+c.height/2]})()")
        drag(g[0], g[1], g[2], g[3]); pg.wait_for_timeout(2000)
    else:
        pg.wait_for_function('!window.__book.Start.state().active', timeout=90000)
    st = pg.evaluate('window.__book.Start.state()')
    pg.wait_for_timeout(1500)
    intro = pg.evaluate('window.__book.Intro.state()')
    ev = st['events']
    res = {'run': 'start-' + mode, 'viewport': f'{w}x{h}', 'label': label, 'finished': not st['active'],
           'steps_done': sum(1 for e in ev if e.startswith('done step')), 'steps_skipped': sum(1 for e in ev if e.startswith('skip step')),
           'seconds': round(time.time() - t0, 1), 'intro_started_after': intro['active'] or intro['T'] > 0, 'events': ev[-8:], 'errors': errs[:4]}
    c.close(); b.close()
    return res


def audio_run(pw):
    # sound + narration timing: no two voice clips overlap, rapid page turns never stack clips,
    # and the intro's lightning never exceeds 3 flashes in any second
    b = pw.chromium.launch(channel='chrome', headless=True, args=['--autoplay-policy=no-user-gesture-required'])
    c = b.new_context(viewport={'width': 1440, 'height': 900}); pg = c.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE + '?nostart'); pg.wait_for_function('window.__book'); pg.wait_for_timeout(300)
    # pull the sound ribbon (does not skip the intro)
    pg.evaluate("(() => { const r = document.querySelector('#sound'); r.value = 70; r.dispatchEvent(new Event('input', { bubbles: true })); })()")
    pg.wait_for_timeout(15000)  # watch the whole intro
    intro = pg.evaluate('window.__book.Intro.state()')
    fl = intro['flashes']
    max_flash = max((sum(1 for t in fl if s0 <= t < s0 + 1000) for s0 in fl), default=0)
    pg.wait_for_timeout(9000)   # spread 01 settles and is read
    t_rapid = pg.evaluate('window.__book.Audio.Voice.state().t')
    for k in range(1, 6):        # five page turns in 1.25 s
        pg.evaluate(f'(() => {{ const B = window.__book, S = B.st.sections[{k}]; B.st.tween = null; scrollTo(0, S.top + S.h * .3); }})()')
        pg.wait_for_timeout(250)
    t_land = pg.evaluate('window.__book.Audio.Voice.state().t')
    pg.wait_for_timeout(9000)
    st = pg.evaluate('window.__book.Audio.Voice.state()')
    log = sorted(st['log'], key=lambda e: e['start'])
    overlaps = sum(1 for a, b2 in zip(log, log[1:]) if b2['start'] < a['end'] - 0.01)
    during = [e['key'] for e in log if t_rapid < e['start'] < t_land + 0.5]
    after = [e['key'] for e in log if e['start'] >= t_land]
    res = {'run': 'audio', 'viewport': '1440x900', 'voice_clips': len(log), 'overlaps': overlaps,
           'clips_started_during_rapid_turns': during, 'first_clips_after_landing': after[:3],
           'intro_flashes': len(fl), 'max_flashes_per_second': max_flash, 'intro_completed': not intro['active'],
           'music': st['music'], 'errors': errs[:5]}
    c.close(); b.close()
    return res


if __name__ == '__main__':
    results = []
    with sync_playwright() as pw:
        if ONLY in (None, 'audio'):
            r = audio_run(pw); results.append(r); print(json.dumps(r), flush=True)
        if ONLY in (None, 'start'):
            for (w, h, m) in ((844, 390, 'touch'), (390, 844, 'touch'), (1440, 900, 'mouse'), (1440, 900, 'hands')):
                r = start_run(pw, w, h, f'{w}x{h}', m); results.append(r); print(json.dumps(r), flush=True)
        if ONLY in (None, 'crowd'):
            r = crowd_hands_run(pw); results.append(r); print(json.dumps(r), flush=True)
        for w, h, label in SIZES:
            if ONLY in ('audio', 'start'): break
            if ONLY in (None, 'crowd'):
                r = crowd_run(pw, w, h, label, 'touch' if min(w, h) < 1100 else 'mouse'); results.append(r); print(json.dumps(r), flush=True)
                if ONLY == 'crowd': continue
            if ONLY in (None, 'layout'):
                r = layout_run(pw, w, h, label); results.append(r); print(json.dumps(r), flush=True)
            if ONLY in (None, 'hands'):
                r = hands_run(pw, w, h, label); results.append(r); print(json.dumps(r), flush=True)
            if ONLY in (None, 'touch') and (w < 1400):
                r = scroll_run(pw, w, h, label, 'touch'); results.append(r); print(json.dumps(r), flush=True)
            if ONLY in (None, 'mouse') and w >= 1180:
                r = scroll_run(pw, w, h, label, 'mouse'); results.append(r); print(json.dumps(r), flush=True)
    (OUT / 'results.json').write_text(json.dumps(results, indent=1))
    print('done')
