"""Headless QA for the book: console errors, every spread reachable, frame times,
screenshots at fixed story positions. Uses the system Chrome via Playwright.

usage: python tools/qa.py [base_url] [out_dir] [--frames]
"""
import json, sys, time, os
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else 'http://127.0.0.1:8917/'
OUT = Path(sys.argv[2] if len(sys.argv) > 2 and not sys.argv[2].startswith('--') else 'reports/qa')
FRAMES = '--frames' in sys.argv
OUT.mkdir(parents=True, exist_ok=True)

VIEWPORTS = {'desktop': (1440, 900, False), 'phone': (390, 844, True)}
# spread index + progress
SHOTS = [0.0, 0.45, 0.7, 0.9, 1.6, 2.6, 3.0, 3.35, 3.7, 4.7, 5.45, 5.75, 6.6, 7.7]


def run():
    report = {}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome', headless=True, args=['--autoplay-policy=user-gesture-required'])
        for name, (w, h, mobile) in VIEWPORTS.items():
            ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2 if mobile else 1,
                                      is_mobile=mobile, has_touch=mobile)
            page = ctx.new_page()
            errors = []
            page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('requestfailed', lambda r: errors.append('requestfailed ' + r.url))
            t0 = time.time()
            page.goto(BASE + '?nostart', wait_until='load')
            page.wait_for_function('window.__book && window.__book.st.sections.length === 8', timeout=15000)
            load = time.time() - t0
            page.wait_for_timeout(1200)
            res = {'load_s': round(load, 2), 'shots': []}
            for at in SHOTS:
                page.evaluate('''(a) => { const B = window.__book, i = Math.floor(a), S = B.st.sections[i];
                    window.scrollTo(0, S.top + (a - i) * S.h); }''', at)
                page.wait_for_timeout(900)
                info = page.evaluate('() => { const B = window.__book; const r = B.locate(scrollY); return {i: r.i, p: +r.p.toFixed(3)}; }')
                f = OUT / f'{name}_{at:.2f}.png'
                page.screenshot(path=str(f))
                res['shots'].append({'at': at, **info, 'file': f.name})
            # frame timing during a continuous scripted scroll through the whole book
            ft = page.evaluate('''async () => {
                const B = window.__book, end = B.st.end; window.scrollTo(0, 0);
                await new Promise(r => setTimeout(r, 300));
                const d = []; let last = performance.now(); let y = 0;
                await new Promise(res => { function f(now) { d.push(now - last); last = now; y += end / 600; window.scrollTo(0, y);
                    if (y < end) requestAnimationFrame(f); else res(); } requestAnimationFrame(f); });
                d.sort((a, b) => a - b);
                return { n: d.length, median: d[d.length >> 1], p95: d[Math.floor(d.length * .95)], max: d[d.length - 1] };
            }''')
            res['frames'] = ft
            if FRAMES:
                seq = OUT / f'{name}_seq'
                seq.mkdir(exist_ok=True)
                page.evaluate('window.scrollTo(0,0)')
                page.wait_for_timeout(500)
                for k in range(24):
                    at = 3.0 + k * 0.035
                    page.evaluate('''(a) => { const B = window.__book, i = Math.floor(a), S = B.st.sections[i]; window.scrollTo(0, S.top + (a - i) * S.h); }''', at)
                    page.mouse.move(w * (0.3 + 0.4 * k / 23), h * 0.4)
                    page.wait_for_timeout(120)
                    page.screenshot(path=str(seq / f'f{k:02d}.png'))
            res['errors'] = errors
            report[name] = res
            ctx.close()
        browser.close()
    (OUT / 'report.json').write_text(json.dumps(report, indent=1))
    print(json.dumps({k: {'errors': v['errors'][:8], 'frames': v['frames'], 'load_s': v['load_s'],
                          'reach': [(s['at'], s['i'], s['p']) for s in v['shots']]} for k, v in report.items()}, indent=1))


if __name__ == '__main__':
    run()
