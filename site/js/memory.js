// Crash and memory diagnostics. Loaded first, so it sees everything that follows.
//  - window errors and unhandled rejections are kept (last 20) in localStorage and shown in ?debug=1
//  - a heartbeat notes where the reader was; if the next visit finds no clean exit, the page was most
//    likely killed (iOS WebContent out of memory) and that is logged too
//  - estimate() adds up what the page holds in memory: decoded images, canvases, WebGL buffers,
//    decoded audio, the hand tracker's wasm heap and the JS heap where the browser reports it

// the heartbeat is per tab (two tabs of the book share localStorage; sessionStorage survives a reload)
let TAB = 'x';
try { TAB = sessionStorage.getItem('lhotp.tab') || Math.random().toString(36).slice(2, 8); sessionStorage.setItem('lhotp.tab', TAB); } catch (e) { /* */ }
const KEY = 'lhotp.errors', ALIVE = 'lhotp.alive.' + TAB;
const ls = { get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } } };

export function log(kind, msg, extra) {
  const list = ls.get(KEY) || [];
  list.push({ t: new Date().toISOString(), kind, msg: String(msg).slice(0, 400), ...(extra || {}) });
  while (list.length > 20) list.shift();
  ls.set(KEY, list);
}
export const errors = () => ls.get(KEY) || [];
export const clearErrors = () => ls.set(KEY, []);

addEventListener('error', (e) => {
  if (e.target && e.target !== window && (e.target.src || e.target.href)) return; // missing image: not a crash
  log('error', e.message || e.type, { src: (e.filename || '').split('/').pop() + ':' + (e.lineno || 0) + ':' + (e.colno || 0), stack: e.error && e.error.stack ? String(e.error.stack).slice(0, 600) : '' });
}, true);
addEventListener('unhandledrejection', (e) => {
  const r = e.reason;
  log('rejection', r && r.message ? r.message : String(r), { stack: r && r.stack ? String(r.stack).slice(0, 600) : '' });
});

// ------------------------------------------------------------------ was the last visit killed?
// iOS also throws away tabs that sit in the background (another tab or app in front) without a pagehide:
// that is normal and not a crash, so only a visit that ended while it was on screen counts as killed
const prev = ls.get(ALIVE);
if (prev && !prev.clean) {
  if (prev.hidden) log('closed', `previous visit was closed by the browser while in the background (normal, not a crash): spread ${prev.spread}, ~${prev.mb} MB`, { at: prev.t });
  else log('killed', `previous visit ended on screen without closing (likely out of memory): spread ${prev.spread}, ~${prev.mb} MB, ${prev.hands ? 'hands on' : 'hands off'}`, { at: prev.t });
}
let beat = { t: 0, spread: '?', mb: 0, hands: false, clean: false, hidden: document.visibilityState === 'hidden' };
export function heartbeat(info) { beat = { ...beat, ...info, t: new Date().toISOString(), clean: false }; ls.set(ALIVE, beat); }
addEventListener('pagehide', () => ls.set(ALIVE, { ...beat, clean: true }));
addEventListener('pageshow', () => ls.set(ALIVE, { ...beat, clean: false }));
addEventListener('visibilitychange', () => { beat = { ...beat, hidden: document.visibilityState === 'hidden' }; ls.set(ALIVE, beat); });

// ------------------------------------------------------------------ what holds memory
// every canvas that ever got a context (WeakRefs: nothing is kept alive by counting it)
const canvases = [];
const gc0 = HTMLCanvasElement.prototype.getContext;
HTMLCanvasElement.prototype.getContext = function (type, opts) {
  const c = gc0.call(this, type, opts);
  if (c && !this.__counted) { this.__counted = true; this.__ctxType = type; this.__aa = !!(opts && opts.antialias !== false && type.startsWith('webgl')); canvases.push(new WeakRef(this)); }
  return c;
};
// wasm heaps (the hand tracker): hook instantiate so the exported memories can be measured
const memories = [];
const keepMem = (r) => { const inst = r && (r.instance || r); try { for (const v of Object.values(inst.exports || {})) if (v instanceof WebAssembly.Memory) memories.push(new WeakRef(v)); } catch (e) { /* */ } return r; };
for (const fn of ['instantiate', 'instantiateStreaming']) {
  const f0 = WebAssembly[fn];
  if (f0) WebAssembly[fn] = function (...a) { return f0.apply(this, a).then(keepMem); };
}

let dims = null; // url -> [w, h] from the art manifest
export function setManifest(m) {
  dims = new Map();
  const add = (f, w, h) => { if (f && w && h) dims.set('assets/' + f, [w, h]); };
  for (const L of m.layers || []) { add(L.file, L.width, L.height); add(L.phone, L.phoneWidth, L.phoneHeight); }
  for (const c of Object.values(m.characters || {})) for (const a of Object.values(c.anims || {})) {
    const w = a.cellWidth * a.count, h = a.cellHeight; add(a.file, w, h); add(a.phone, Math.round(w / 2), Math.round(h / 2));
  }
  for (const p of Object.values((m.kiroween || {}).plates || {})) { add(p.file, p.width, p.height); add(p.phone, p.width / 2, p.height / 2); }
  for (const [k, f] of Object.entries(m.frames || {})) { void k; void f; }
  for (const F of m.flat || []) { add(F.file, F.width, F.height); add(F.portrait, F.portraitWidth, F.portraitHeight); }
}
const urlsIn = (s) => (s && s !== 'none' ? [...s.matchAll(/url\("?([^")]+)"?\)/g)].map((m) => m[1]) : []);
const rel = (u) => { const i = u.indexOf('assets/'); return i >= 0 ? u.slice(i).split('?')[0] : null; };

export function estimate(extra = {}) {
  const imgs = new Map();
  const note = (u, w, h) => { const r = rel(u); if (!r) return; const d = w && h ? [w, h] : dims && dims.get(r); if (d) imgs.set(r, d); };
  // images and CSS art that is in a rendered part of the page (hidden spreads hold nothing)
  for (const im of document.images) if (im.complete && im.naturalWidth && im.getClientRects().length) note(im.currentSrc || im.src, im.naturalWidth, im.naturalHeight);
  for (const e of document.querySelectorAll('[style*="url("]')) {
    if (!e.getClientRects().length) continue;
    for (const u of [...urlsIn(e.style.backgroundImage), ...urlsIn(e.style.maskImage || e.style.webkitMaskImage)]) note(u);
  }
  for (const im of extra.images || []) if (im && im.complete && im.naturalWidth) note(im.src, im.naturalWidth, im.naturalHeight);
  let imgBytes = 0; for (const [, [w, h]] of imgs) imgBytes += w * h * 4;
  let cvBytes = 0, glBytes = 0, nc = 0;
  for (const r of canvases) {
    const c = r.deref(); if (!c) continue;
    nc++;
    const px = c.width * c.height * 4;
    if (c.__ctxType && c.__ctxType.startsWith('webgl')) glBytes += px * (c.__aa ? 6 : 3); else cvBytes += px;
  }
  glBytes += extra.glTextures || 0;
  let wasm = 0; for (const r of memories) { const m = r.deref(); if (m) wasm += m.buffer.byteLength; }
  const audio = extra.audio || 0;
  const js = performance.memory ? performance.memory.usedJSHeapSize : 0;
  const MB = (b) => Math.round(b / 1048576 * 10) / 10;
  const total = imgBytes + cvBytes + glBytes + wasm + audio + js;
  return { images: MB(imgBytes), imageCount: imgs.size, canvases: MB(cvBytes), canvasCount: nc, webgl: MB(glBytes), audio: MB(audio), wasm: MB(wasm), jsHeap: MB(js), total: MB(total) };
}
