"""Timeline invariants, run in headless Chrome against the real ES modules:
 - every piece of every spread yields finite transforms for random progress values
 - folds stay within authored limits (|angle| <= 200 deg)
 - the same progress always yields the same transforms (pure / deterministic), also after
   random back-and-forth scrubbing
usage: python tools/check_timeline.py [base_url]"""
import sys, json
from playwright.sync_api import sync_playwright
base = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8917/'
JS = r'''async () => {
  const { SPREADS } = await import('./js/scenes.js');
  const out = { pieces: 0, samples: 0, errors: [] };
  const walk = (d, f) => { f(d); (d.children || []).forEach((c) => walk(c, f)); };
  const evalAll = (sp, p) => { const r = []; (sp.pieces || []).forEach((d) => walk(d, (x) => { if (x.anim) r.push(x.anim({ p, lx: 0.3, ly: -0.2, t: 1.234, k: 1, knock: 0 })); })); return JSON.stringify(r); };
  for (const sp of SPREADS) {
    if (sp.enclosure) continue;
    (sp.pieces || []).forEach((d) => walk(d, () => out.pieces++));
    const ref = {};
    for (let n = 0; n < 300; n++) {
      const p = Math.random();
      const s = evalAll(sp, p);
      out.samples++;
      for (const o of JSON.parse(s)) for (const [k, v] of Object.entries(o)) {
        if (!Number.isFinite(v)) out.errors.push(`${sp.id} non-finite ${k} at p=${p}`);
        if (/^r[xyz]$/.test(k) && Math.abs(v) > 200) out.errors.push(`${sp.id} ${k}=${v} out of range`);
      }
      const key = p.toFixed(3); const q = +key;
      const again = evalAll(sp, q);
      if (ref[key] && ref[key] !== again) out.errors.push(`${sp.id} nondeterministic at ${key}`);
      ref[key] = again;
    }
  }
  return out;
}'''
with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome', headless=True)
    pg = b.new_page()
    pg.goto(base)
    r = pg.evaluate(JS)
    b.close()
print(json.dumps({**r, 'errors': r['errors'][:20]}, indent=1))
sys.exit(1 if r['errors'] else 0)
