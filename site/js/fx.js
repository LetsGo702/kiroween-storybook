// Hand-drawn canvas VFX over the paper stage:
//  - a soot moth that circles the reader's candle-light (your cursor/finger/hand)
//  - embers drawn in ink, curling up from the desk lamp and cooling to ash
//  - watercolour blooms that spread where you touch or pinch, with dark "cauliflower" edges
//  - crawling ink: tendrils that creep from the red seam and pool in the paper grain
//  - the ink ghost of your hand (hands.js)
// All on one 2D canvas; counts drop on the phone/low tiers.

import { drawGhost } from './hands.js';

const TAU = Math.PI * 2;
let cv, g, pool, pg, W = 0, H = 0, dpr = 1, tier = 'desktop', lowFx = false;
const embers = [], blooms = [], crawlers = [];
const moth = { x: 0, y: 0, vx: 0, vy: 0, a: 0, flap: 0, seed: Math.random() * 10, rest: 0 };

let silImg = null, mothImg = null, mothFrames = null;
// cut an n-frame horizontal strip into separate padded canvases (+ a soft dark silhouette for shadows)
export function cutFrames(img, n) {
  const fw = Math.floor(img.naturalWidth / n), fh = img.naturalHeight, pad = 2;
  return Array.from({ length: n }, (_, k) => {
    const art = document.createElement('canvas'); art.width = fw + pad * 2; art.height = fh + pad * 2;
    // inset the source rect by 1px so sampling never reaches the next frame
    art.getContext('2d').drawImage(img, k * fw + 1, 1, fw - 2, fh - 2, pad + 1, pad + 1, fw - 2, fh - 2);
    const sh = document.createElement('canvas'); sh.width = art.width; sh.height = art.height;
    const c = sh.getContext('2d');
    c.drawImage(art, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#140c12'; c.fillRect(0, 0, sh.width, sh.height);
    return { art, shadow: sh };
  });
}
export const mothPos = () => ({ x: moth.x, y: moth.y });
export const counts = () => ({ moths: 1, embers: embers.length, blooms: blooms.length, crawlers: crawlers.length, inits: initCount });
let initCount = 0;
function loadImg(src) { if (!src) return null; const i = new Image(); i.decoding = 'async'; i.src = src; return i; }
export function init(canvas, opts) {
  if (cv) return; // one moth, one ember system, whatever happens on resize/orientation change
  cv = canvas; g = cv.getContext('2d');
  initCount++;
  silImg = loadImg(opts.silhouette); mothImg = loadImg(opts.moths);
  tier = opts.tier;
  pool = document.createElement('canvas');
  pg = pool.getContext('2d');
  const n = tier === 'phone' ? 7 : 14;
  for (let i = 0; i < n; i++) embers.push(newEmber(true));
}

// the low-power tier: fewer canvas pixels from the next frame on
export function setLow() { lowFx = true; W = 0; }

function resize(vw, vh) {
  // soft ink: 1.25x is enough on phones, and 1x when frames are short. This canvas is uploaded whole every frame,
  // so it is also held to about a 1080p screen's worth of pixels whatever the display (a 4K panel at 2x was 8 MP)
  dpr = Math.min(devicePixelRatio || 1, lowFx ? 1 : tier === 'phone' ? 1.25 : 2, Math.sqrt(2.1e6 / Math.max(1, vw * vh)));
  W = vw; H = vh;
  cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
  pool.width = Math.round(vw / 2); pool.height = Math.round(vh / 2);
}

function newEmber(anywhere) {
  return {
    x: (anywhere ? Math.random() : 0.05 + Math.random() * 0.3), y: anywhere ? Math.random() : 0.15 + Math.random() * 0.2,
    vy: -(0.0006 + Math.random() * 0.0012), ph: Math.random() * TAU, life: anywhere ? Math.random() : 0, len: 4 + Math.random() * 8,
    trail: [],
  };
}

// ------------------------------------------------------------------ watercolour bloom
export function bloom(x, y, color = [231, 161, 63], size = 1) {
  if (blooms.length > 10) blooms.shift();
  const pts = [];
  const n = 26;
  for (let i = 0; i < n; i++) pts.push(0.75 + Math.random() * 0.5);
  blooms.push({ x, y, t: 0, color, size: (60 + Math.random() * 50) * size, pts, rot: Math.random() * TAU });
}

function drawBlooms(dt) {
  for (let i = blooms.length - 1; i >= 0; i--) {
    const b = blooms[i];
    b.t += dt;
    const grow = 1 - Math.exp(-b.t * 1.6);
    const fade = Math.max(0, 1 - b.t / 5);
    if (fade <= 0) { blooms.splice(i, 1); continue; }
    const R = b.size * (0.3 + grow);
    const [r, gg, bb] = b.color;
    g.save();  // (no 'multiply': on this transparent canvas it only adds a costly blend, it looks the same)
    g.translate(b.x, b.y); g.rotate(b.rot);
    const path = new Path2D();
    b.pts.forEach((k, j) => {
      const a = (j / b.pts.length) * TAU;
      const wob = k + Math.sin(a * 3 + b.t * 0.7) * 0.05;
      const px = Math.cos(a) * R * wob, py = Math.sin(a) * R * wob;
      j ? path.lineTo(px, py) : path.moveTo(px, py);
    });
    path.closePath();
    const rg = g.createRadialGradient(0, 0, R * 0.1, 0, 0, R);
    rg.addColorStop(0, `rgba(${r},${gg},${bb},${0.18 * fade})`);
    rg.addColorStop(0.75, `rgba(${r},${gg},${bb},${0.26 * fade})`);
    rg.addColorStop(1, `rgba(${r * 0.6 | 0},${gg * 0.5 | 0},${bb * 0.5 | 0},${0.45 * fade})`);
    g.fillStyle = rg;
    g.fill(path);
    g.lineWidth = 1.2;
    g.strokeStyle = `rgba(${r * 0.45 | 0},${gg * 0.35 | 0},${bb * 0.4 | 0},${0.35 * fade})`;
    g.stroke(path);
    g.restore();
  }
}

// ------------------------------------------------------------------ crawling ink (pools in a low-res canvas)
export function crawl(x, y, n = 6, dir = null) {
  if (tier === 'phone') n = Math.ceil(n / 2);
  for (let i = 0; i < n; i++) {
    const a = dir == null ? Math.random() * TAU : dir + (Math.random() - 0.5) * 1.4;
    crawlers.push({ x: x / 2, y: y / 2, a, sp: 0.6 + Math.random() * 0.9, life: 1.6 + Math.random() * 2.2, w: 1.6 + Math.random() * 1.8 });
  }
}

let poolIdle = 99;  // seconds since the pool last had ink moving in it
function drawPool(dt) {
  // nothing crawling and the last ink long soaked in: skip the full-screen fade + multiply blit entirely
  if (!crawlers.length) {
    poolIdle += dt;
    if (poolIdle > 24) { if (poolIdle - dt <= 24) pg.clearRect(0, 0, pool.width, pool.height); return; }
  } else poolIdle = 0;
  // slow fade: ink soaks in, then the page drinks it
  pg.globalCompositeOperation = 'destination-out';
  pg.fillStyle = `rgba(0,0,0,${Math.min(1, dt * 0.25)})`;
  pg.fillRect(0, 0, pool.width, pool.height);
  pg.globalCompositeOperation = 'source-over';
  for (let i = crawlers.length - 1; i >= 0; i--) {
    const c = crawlers[i];
    c.life -= dt;
    if (c.life <= 0) {
      // pool where it stops
      pg.fillStyle = 'rgba(32,24,30,.35)';
      pg.beginPath(); pg.arc(c.x, c.y, c.w * 1.8, 0, TAU); pg.fill();
      crawlers.splice(i, 1); continue;
    }
    // persistent random walk that follows the paper grain (slight horizontal bias)
    c.a += (Math.random() - 0.5) * 0.9 * dt * 6;
    const nx = c.x + Math.cos(c.a) * c.sp * dt * 30, ny = c.y + Math.sin(c.a) * c.sp * dt * 22;
    pg.strokeStyle = `rgba(30,20,28,${(0.5 * Math.min(1, c.life)).toFixed(3)})`;
    pg.lineWidth = c.w * Math.min(1, c.life * 0.8);
    pg.lineCap = 'round';
    pg.beginPath(); pg.moveTo(c.x, c.y); pg.lineTo(nx, ny); pg.stroke();
    if (Math.random() < dt * 1.4 && crawlers.length < 80) crawlers.push({ ...c, a: c.a + (Math.random() < 0.5 ? 0.9 : -0.9), life: c.life * 0.6, w: c.w * 0.7 });
    c.x = nx; c.y = ny;
  }
  g.save();
  g.globalAlpha = 0.6;
  g.drawImage(pool, 0, 0, W, H);
  g.restore();
}

// ------------------------------------------------------------------ embers in ink
function drawEmbers(dt, s) {
  for (const e of embers) {
    e.life += dt * 0.12;
    e.y += e.vy * dt * 60;
    e.x += Math.sin(s.t * 0.8 + e.ph) * 0.0006 * dt * 60 + 0.0002;
    if (e.life > 1 || e.y < -0.05) Object.assign(e, newEmber(false));
    const px = e.x * W, py = e.y * H;
    e.trail.push([px, py]);
    if (e.trail.length > 9) e.trail.shift();
    const hot = Math.max(0, 1 - e.life * 1.6);
    g.lineCap = 'round';
    g.strokeStyle = `rgba(40,28,30,${(0.45 * (1 - e.life)).toFixed(3)})`;
    g.lineWidth = 1.1;
    g.beginPath();
    e.trail.forEach(([x, y], j) => (j ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
    g.fillStyle = hot > 0.05 ? `rgba(255,${170 + hot * 60 | 0},90,${(0.9 * hot).toFixed(3)})` : `rgba(60,50,55,${(0.4 * (1 - e.life)).toFixed(3)})`;
    g.beginPath(); g.arc(px, py, 1.2 + hot * 1.6, 0, TAU); g.fill();
  }
}

// ------------------------------------------------------------------ the moth
function drawMoth(dt, s) {
  const m = moth;
  if (!m.x) { m.x = s.lpx + 80; m.y = s.lpy - 60; }
  // orbit the light, drawn in by warmth, with erratic darts
  const t = s.t + m.seed;
  const R = s.mothAt ? 0.2 : (s.mothR ?? 1);
  const cxm = s.mothAt ? s.mothAt.x : s.lpx, cym = s.mothAt ? s.mothAt.y : s.lpy;
  const ox = cxm + (Math.cos(t * 1.7) * 70 + Math.sin(t * 3.1) * 26) * R;
  const oy = cym + (Math.sin(t * 2.3) * 46 + Math.cos(t * 4.2) * 14 - 10) * R;
  const ax = (ox - m.x) * 3.2 - m.vx * 1.9, ay = (oy - m.y) * 3.2 - m.vy * 1.9;
  m.vx += ax * dt; m.vy += ay * dt;
  if (!s.mothAt && Math.random() < dt * 0.8) { m.vx += (Math.random() - 0.5) * 240; m.vy += (Math.random() - 0.5) * 200; }
  m.x += m.vx * dt; m.y += m.vy * dt;
  m.a = Math.atan2(m.vy, m.vx) * 0.25;
  m.flap += dt * (22 + Math.hypot(m.vx, m.vy) * 0.03);
  const f = Math.abs(Math.sin(m.flap));
  const sz = (tier === 'phone' ? 0.8 : 1) * (0.25 + 0.75 * R);
  // its shadow falls on the page, away from the candle
  const sx = m.x + (m.x - s.lpx) * 0.1 + 6, sy = m.y + (m.y - s.lpy) * 0.1 + 12;
  if (mothImg && mothImg.complete && mothImg.naturalWidth) {
    // frames are cut once into their own canvases (no neighbouring-frame bleed when scaled), and the
    // shadow is a pre-made silhouette, so no canvas filter is needed (Safari ignores ctx.filter)
    if (!mothFrames) mothFrames = cutFrames(mothImg, 4);
    const fr = Math.floor((m.flap / Math.PI) * 2) % 4, S = 44 * sz, F = mothFrames[fr];
    g.save(); g.translate(sx, sy); g.rotate(m.a); g.globalAlpha = tier === "phone" ? 0.07 : 0.1;
    g.drawImage(F.shadow, -S * 0.62, -S * 0.62, S * 1.25, S * 1.25); g.restore();
    g.save(); g.translate(m.x, m.y); g.rotate(m.a);
    g.drawImage(F.art, -S / 2, -S / 2, S, S); g.restore();
    return;
  }
  for (const pass of [0, 1]) {
    g.save();
    g.translate(pass ? m.x : sx, pass ? m.y : sy);
    g.rotate(m.a);
    g.scale(sz * (pass ? 1 : 1.25), sz * (pass ? 1 : 1.25));
    if (!pass) { g.globalAlpha = 0.14; }
    g.fillStyle = pass ? '#2a2229' : '#140c12';
    for (const side of [-1, 1]) {
      g.save();
      g.scale(side, 0.25 + 0.75 * f);
      g.beginPath();
      g.moveTo(0, -2);
      g.bezierCurveTo(10, -16, 22, -14, 20, -2);
      g.bezierCurveTo(19, 6, 10, 8, 2, 4);
      g.bezierCurveTo(12, 10, 14, 18, 6, 18);
      g.bezierCurveTo(2, 16, 1, 10, 0, 6);
      g.fill();
      if (pass) {
        g.strokeStyle = 'rgba(233,217,181,.55)'; g.lineWidth = 0.9;
        g.beginPath(); g.moveTo(3, -1); g.quadraticCurveTo(12, -8, 18, -3); g.stroke();
        g.fillStyle = 'rgba(231,161,63,.55)';
        g.beginPath(); g.arc(12, -4, 2.2, 0, TAU); g.fill();
        g.fillStyle = '#2a2229';
      }
      g.restore();
    }
    if (pass) {
      g.fillStyle = '#1b141a';
      g.beginPath(); g.ellipse(0, 4, 2.6, 8, 0, 0, TAU); g.fill();
      g.strokeStyle = '#1b141a'; g.lineWidth = 0.8;
      g.beginPath(); g.moveTo(-1, -3); g.quadraticCurveTo(-6, -12, -9, -13); g.moveTo(1, -3); g.quadraticCurveTo(6, -12, 9, -13); g.stroke();
    }
    g.restore();
  }
}

// a fingertip drawn in ink that demonstrates "draw the paper upward" from the page corner
function drawHint(h) {
  const ph = h.phase; // 0..1
  if (ph <= 0 || ph >= 1) return;
  const e = ph < 0.5 ? ph / 0.5 : 1;
  const fade = Math.sin(Math.PI * ph);
  const x = h.x - e * 30, y = h.y - e * 120;
  g.save();
  g.globalAlpha = 0.75 * fade;
  g.strokeStyle = 'rgba(233,217,181,.9)'; g.lineWidth = 2; g.lineCap = 'round';
  g.setLineDash([3, 6]);
  g.beginPath(); g.moveTo(h.x, h.y); g.quadraticCurveTo(h.x - 6, h.y - 60 * e, x, y); g.stroke();
  g.setLineDash([]);
  g.fillStyle = 'rgba(32,29,37,.85)'; g.strokeStyle = 'rgba(233,217,181,.9)'; g.lineWidth = 2;
  g.beginPath(); g.ellipse(x, y, 9, 12, -0.2, 0, TAU); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(x - 7, y + 8); g.quadraticCurveTo(x - 8, y + 34, x - 2, y + 46); g.moveTo(x + 7, y + 8); g.quadraticCurveTo(x + 9, y + 30, x + 8, y + 46); g.stroke();
  g.restore();
}

// the payoff: a small ink silhouette of the reader, hands on the glass, inside the warm window
function drawTrapped(r, t) {
  const a = r.a, cx = r.x + r.w / 2, base = r.y + r.h;
  if (silImg && silImg.complete && silImg.naturalWidth) {
    const lift = Math.max(0, Math.sin(t * 2.2)) ** 6 * 2;
    const w = r.w * 0.95, h = w * (192 / 238);
    g.save(); g.globalAlpha = 0.9 * a;
    // the art's content box is [6,32,244,192] of 256
    g.drawImage(silImg, 6, 32, 238, 192, cx - w / 2, base - h - lift, w, h);
    g.restore();
    return;
  }
  const S = Math.min(r.w, r.h * 1.4) / 60;
  g.save();
  g.globalAlpha = 0.85 * a;
  g.fillStyle = '#1b1218';
  g.beginPath(); g.ellipse(cx, base - 30 * S, 8 * S, 9.5 * S, 0, 0, TAU); g.fill();
  g.beginPath(); g.moveTo(cx - 16 * S, base); g.quadraticCurveTo(cx - 15 * S, base - 18 * S, cx, base - 20 * S); g.quadraticCurveTo(cx + 15 * S, base - 18 * S, cx + 16 * S, base); g.fill();
  // two hands pressed flat against the pane, lifting a little as it knocks
  const lift = Math.max(0, Math.sin(t * 2.2)) ** 6 * 2 * S;
  for (const sx of [-1, 1]) {
    g.beginPath(); g.ellipse(cx + sx * 15 * S, base - 26 * S - lift, 4 * S, 5.5 * S, sx * 0.3, 0, TAU); g.fill();
    g.fillRect(cx + sx * 15 * S - 1.5 * S, base - 22 * S - lift, 3 * S, 10 * S);
  }
  g.restore();
}

// smoke drawn as graphite: each puff is a curl being sketched upward, hatched, then rubbed out
const puffs = [];
function drawSmoke(dt, src, t) {
  if (src) for (const p of src) {
    if (Math.random() < dt * 1.3 && puffs.length < 14) puffs.push({ x: p.x, y: p.y, t: 0, life: 3.2 + Math.random(), seed: Math.random() * 10, w: 0.6 + Math.random() * 0.8 });
  }
  g.save();
  g.lineCap = 'round';
  for (let i = puffs.length - 1; i >= 0; i--) {
    const q = puffs[i];
    q.t += dt;
    if (q.t > q.life) { puffs.splice(i, 1); continue; }
    const drawn = Math.min(1, q.t / 1.2), fade = 1 - Math.max(0, (q.t - 1.6) / (q.life - 1.6));
    const N = 26, upto = Math.max(2, Math.floor(N * drawn));
    for (let k = 0; k < 3; k++) {
      g.strokeStyle = `rgba(222,212,192,${(0.5 * fade * (1 - k * 0.25)).toFixed(3)})`;
      g.lineWidth = q.w * (1.6 - k * 0.4);
      g.beginPath();
      for (let j = 0; j < upto; j++) {
        const u = j / N;
        const x = q.x + Math.sin(u * 7 + q.seed + t * 0.6) * (8 + u * 46) + k * 2.5 + u * 20;
        const y = q.y - u * 170 - q.t * 14;
        j ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
    }
  }
  g.restore();
}

export function frame(dt, s) {
  if (!cv) return;
  if (W !== s.vw || H !== s.vh) resize(s.vw, s.vh);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, W, H);
  if (s.reduced) { drawGhost(g, W, H, s.t); return; }
  drawPool(dt);
  drawBlooms(dt);
  if (!s.low) drawEmbers(dt, s);
  if (s.moth) drawMoth(dt, s);
  if (s.hint) drawHint(s.hint);
  drawSmoke(dt, s.smoke, s.t);
  if (s.trapped) drawTrapped(s.trapped, s.t);
  drawGhost(g, W, H, s.t);
}
