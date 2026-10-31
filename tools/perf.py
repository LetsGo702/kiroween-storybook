"""Frame-time measurement under CPU throttling (a proxy for a modest phone, not a real device).
usage: python tools/perf.py [base_url] [throttle]"""
import sys, json
from playwright.sync_api import sync_playwright
base = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8917/'
rate = float(sys.argv[2]) if len(sys.argv) > 2 else 4
with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome', headless=True)
    out = {}
    for name, vp, mob in (('phone', (390, 844), True), ('desktop', (1440, 900), False)):
        c = b.new_context(viewport={'width': vp[0], 'height': vp[1]}, device_scale_factor=3 if mob else 1, is_mobile=mob, has_touch=mob)
        pg = c.new_page()
        cdp = c.new_cdp_session(pg)
        cdp.send('Emulation.setCPUThrottlingRate', {'rate': rate})
        pg.goto(base); pg.wait_for_function('window.__book'); pg.wait_for_timeout(2500)
        r = pg.evaluate('''async () => {
          const B = window.__book, end = B.st.end; scrollTo(0, 0); await new Promise(r => setTimeout(r, 500));
          const d = []; let last = performance.now(), y = 0;
          await new Promise(res => { function f(now) { d.push(now - last); last = now; y += end / 900; scrollTo(0, y); if (y < end) requestAnimationFrame(f); else res(); } requestAnimationFrame(f); });
          d.sort((a, b) => a - b);
          const pct = (q) => +d[Math.floor(d.length * q)].toFixed(1);
          return { frames: d.length, median: pct(.5), p90: pct(.9), p99: pct(.99), lowTier: B.st.low, tier: B.st.tier };
        }''')
        out[name] = r
        c.close()
    b.close()
print(json.dumps({'cpu_throttle': rate, **out}, indent=1))
