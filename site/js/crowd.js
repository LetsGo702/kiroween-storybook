// When a pop-up is fully pulled out (or a spread has settled fully open), the page comes alive:
// little Halloween characters emerge and roam the book. Any of them can be picked up (touch, mouse or
// the hand tracker's pinch), wriggle in their own way while held, and land where they are dropped -
// on the page, on the other page or on the desk - then carry on from there. They live on the book's
// surface in page coordinates (u across both leaves, v from the far to the near edge), so they stay on
// the paper as the camera moves, and they are drawn as paper cut-outs with ink, a cream rim and a shadow.
// Placeholder drawings are used until sprite sheets named chars/<kind>-walk / -held / -land exist.

import { resolve, url } from './assets.js';
import { clamp, lerp } from './timeline.js';

const TAU = Math.PI * 2;
const KINDS = ['skeleton', 'ghost', 'witch', 'cat', 'pumpkin', 'bat', 'mummy', 'spider', 'kid', 'kiro'];
const SPEC = {
  skeleton: { h: 166, speed: 0.022, fly: 0, sound: ['proc', 'click'], land: ['proc', 'click'] },
  ghost: { h: 151, speed: 0.016, fly: 26, sound: ['sfx', 'ghost-whoosh'], land: ['sfx', 'ghost-whoosh'] },
  witch: { h: 173, speed: 0.03, fly: 70, sound: ['proc', 'whisper'], land: ['sfx', 'paper-fold'] },
  cat: { h: 104, speed: 0.03, fly: 0, sound: ['sfx', 'cat-meow'], land: ['sfx', 'paper-fold'] },
  pumpkin: { h: 97, speed: 0.018, fly: 0, sound: ['sfx', 'heart-thump'], land: ['sfx', 'heart-thump'] },
  bat: { h: 83, speed: 0.04, fly: 90, sound: ['sfx', 'bats-flutter'], land: ['sfx', 'bats-flutter'] },
  mummy: { h: 166, speed: 0.012, fly: 0, sound: ['sfx', 'thread-pull'], land: ['sfx', 'paper-fold'] },
  spider: { h: 68, speed: 0.026, fly: 0, sound: ['proc', 'rattle'], land: ['proc', 'click'] },
  kid: { h: 126, speed: 0.024, fly: 0, sound: ['proc', 'chime'], land: ['sfx', 'paper-fold'] },
  kiro: { h: 130, speed: 0.018, fly: 22, sound: ['sfx', 'ghost-whoosh'], land: ['proc', 'chime'] },
};
// characters drawn from the art sheets (manifest.characters); behaviour per kind
const SHEET_SPEC = {
  skeleton: { speed: 0.022, fly: 0, sound: ['proc', 'click'], land: ['proc', 'rattle'] },
  witch: { speed: 0.03, fly: 70, sound: ['proc', 'whisper'], land: ['sfx', 'paper-fold'] },
  ghost: { speed: 0.016, fly: 26, sound: ['sfx', 'ghost-whoosh'], land: ['sfx', 'ghost-whoosh'] },
  cat: { speed: 0.03, fly: 0, sound: ['sfx', 'cat-meow'], land: ['sfx', 'paper-fold'] },
  mummy: { speed: 0.012, fly: 0, sound: ['sfx', 'thread-pull'], land: ['sfx', 'paper-fold'] },
  pumpkin: { speed: 0.018, fly: 0, sound: ['sfx', 'heart-thump'], land: ['sfx', 'heart-thump'] },
  'zombie-hand': { speed: 0, fly: 0, sound: ['sfx', 'door-creak'], land: ['sfx', 'paper-fold'] },
  spider: { speed: 0.026, fly: 0, sound: ['proc', 'rattle'], land: ['proc', 'click'] },
  bat: { speed: 0.04, fly: 90, sound: ['sfx', 'bats-flutter'], land: ['sfx', 'bats-flutter'] },
  gang: { speed: 0.02, fly: 0, sound: ['proc', 'chime'], land: ['sfx', 'paper-fold'] },
  kiro: { speed: 0.014, fly: 30, sound: ['sfx', 'ghost-whoosh'], land: ['proc', 'chime'] },
  mini: { speed: 0.02, fly: 22, sound: ['sfx', 'ghost-whoosh'], land: ['proc', 'chime'] },
};
let CH = null, TIER = 'desktop';
const imgs = new Map();
function sheet(kind, role) {
  const c = CH && CH[kind]; if (!c) return null;
  const name = role === 'idle' ? (c.idle || (c.anims.held ? 'held' : null)) : role === 'held' ? c.held_frames : role === 'land' ? c.land_frames : role;
  const a = name && c.anims[name]; if (!a) return null;
  const f = TIER === 'phone' && a.phone ? a.phone : a.file;
  let im = imgs.get(f);
  if (!im) { im = new Image(); im.decoding = 'async'; im.src = 'assets/' + f; imgs.set(f, im); }
  return { a, im, half: f === a.phone };
}
function specOf(kind) {
  if (CH && CH[kind]) { const b = SHEET_SPEC[kind] || (kind.startsWith('mini-') ? SHEET_SPEC.mini : SHEET_SPEC.ghost); return { ...b, h: (CH[kind].displayHeight || 120) * 1.15 }; }
  return SPEC[kind];
}

// the reading area on the left leaf: never walk across the prose
const PROSE = { u0: 0.04, u1: 0.44, v0: 0.12, v1: 0.92 };

const C = { list: [], spread: -1, aliveSince: 0, held: null, events: [], cv: null, g: null, quad: null, max: 5, dpr: 1, seq: 0, bones: [] };

function ev(msg) { C.events.push({ t: performance.now(), msg }); if (C.events.length > 80) C.events.shift(); }

export function init(canvas, { tier, chars }) {
  if (C.cv) return;
  CH = chars && Object.keys(chars).length ? chars : null; TIER = tier;
  C.cv = canvas; C.g = canvas.getContext('2d');
  C.max = tier === 'phone' ? 3 : 5;
  C.dpr = Math.min(devicePixelRatio || 1, tier === 'phone' ? 1.5 : 2);
}

// ------------------------------------------------------------------ page <-> screen
// quad: tl, tr, bl, br screen points of the whole open book (left leaf + right leaf)
export function setQuad(q) { C.quad = q; }
function P(u, v) {
  const q = C.quad;
  const top = [lerp(q.tl[0], q.tr[0], u), lerp(q.tl[1], q.tr[1], u)], bot = [lerp(q.bl[0], q.br[0], u), lerp(q.bl[1], q.br[1], u)];
  return [lerp(top[0], bot[0], v), lerp(top[1], bot[1], v)];
}
function scaleAt(u, v) { const a = P(u - 0.01, v), b = P(u + 0.01, v); return Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.02 / 2048; }
function inverse(x, y) {
  let u = 0.5, v = 0.5;
  for (let k = 0; k < 12; k++) {
    const p = P(u, v), du = P(u + 0.001, v), dv = P(u, v + 0.001);
    const a = (du[0] - p[0]) / 0.001, b = (dv[0] - p[0]) / 0.001, c = (du[1] - p[1]) / 0.001, d = (dv[1] - p[1]) / 0.001;
    const det = a * d - b * c || 1e-9, ex = x - p[0], ey = y - p[1];
    u += (d * ex - b * ey) / det; v += (-c * ex + a * ey) / det;
  }
  return [u, v];
}
let U_MIN = -0.6, U_MAX = 1.6, V_MIN = -0.6, V_MAX = 1.6;
let VIEW = { vw: 1, vh: 1 }, PROSE_RECT = null, TABS = [];
// the page-turn tabs: nobody lands, rests or walks over them
function inTabs(x, y) { return TABS.some((r) => x > r.left - 46 && x < r.right + 46 && y > r.top - 60 && y < r.bottom + 46); }

// the prose box being read, in screen px (walkers route around it; flyers fade while crossing it)
function inProseXY(x, y) { const r = PROSE_RECT; return !!r && x > r.left - 10 && x < r.right + 10 && y > r.top - 10 && y < r.bottom + 10; }
function inProse(u, v) { if (!C.quad) return false; const p = P(u, v); return inProseXY(p[0], p[1]); }
// anywhere on screen: both pages, the desk around the book, the margins (flyers also high in the air)
function pickTarget(c) {
  const fly = specOf(c.kind).fly > 0, { vw, vh } = VIEW;
  for (let k = 0; k < 16; k++) {
    const x = 40 + Math.random() * (vw - 80), y = (fly ? 70 : vh * 0.3) + Math.random() * (vh - (fly ? 110 : vh * 0.3 + 30));
    if (!fly && inProseXY(x, y)) continue;
    if (inTabs(x, y)) continue;
    // stay close-ish to where it is, so walks look purposeful
    const here = C.quad ? P(c.u, c.v) : [x, y];
    if (Math.hypot(x - here[0], y - here[1]) > Math.max(vw, vh) * 0.45 && k < 10) continue;
    return inverse(x, y);
  }
  return [c.u, c.v];
}

// ------------------------------------------------------------------ life cycle
// where a character bursting out of the pop-up lands: each one in its own direction, well out across the
// page and the desk (never on the prose or the tabs)
const BURST_DIRS = [-2.6, -0.5, 2.4, -1.4, 0.6, 3.0];
function burstTarget(c, idx) {
  const { vw, vh } = VIEW, here = C.quad ? P(c.u, c.v) : [vw / 2, vh / 2];
  const base = BURST_DIRS[idx % BURST_DIRS.length];
  for (let k = 0; k < 14; k++) {
    const a = base + (Math.random() - 0.5) * (0.5 + k * 0.12);
    const ux = Math.cos(a) * 1.4, uy = Math.sin(a) * 0.8, y0 = specOf(c.kind).fly ? 70 : vh * 0.3;
    // as far as it can go in that direction without leaving the screen (never piled up against an edge)
    const room = Math.min(ux > 0 ? (vw - 70 - here[0]) / ux : ux < 0 ? (70 - here[0]) / ux : 1e9, uy > 0 ? (vh - 40 - here[1]) / uy : uy < 0 ? (y0 - here[1]) / uy : 1e9);
    const r = Math.min(Math.min(vw, vh) * (0.42 + Math.random() * 0.3), room * (0.75 + Math.random() * 0.2));
    if (r < Math.min(vw, vh) * 0.18) continue;
    const x = here[0] + ux * r, y = here[1] + uy * r;
    if (inProseXY(x, y)) continue;   // nobody lands on the words, flyers included
    if (inTabs(x, y)) continue;
    return inverse(x, y);
  }
  return pickTarget(c);
}
function spawn(kind, u0, v0, now) {
  const s = specOf(kind), idx = C.list.length;
  const c = { id: ++C.seq, kind, u: u0, v: v0, z: 0, vz: 0, state: 'burst', t0: now, phase: Math.random() * TAU, dir: 1, target: null,
    react: 0, landT: 0, held: false, fly: s.fly, lastU: u0, lastV: v0, moved: 0, su: u0, sv: v0 };
  c.burst = burstTarget(c, idx + C.seq);
  c.dur = 900 + Math.random() * 450; c.arc = 110 + Math.random() * 120;
  c.dir = c.burst[0] >= u0 ? 1 : -1;
  c.target = c.burst;
  C.list.push(c);
  ev('spawn ' + kind);
  return c;
}

// called each frame by the book: spread index, whether it is "alive" (fully pulled / settled open)
export function update(now, dt, { spread, alive, open, play, mothAt, candle, vw, vh, prose, tabs }) {
  if (!C.cv) return;
  VIEW = { vw: vw || VIEW.vw, vh: vh || VIEW.vh }; PROSE_RECT = prose || null; TABS = tabs || [];
  if (spread !== C.spread || !open) {
    if (C.list.length) ev('fold away ' + C.list.length);
    C.list = []; C.held = null; C.spread = spread; C.aliveSince = 0;
  }
  if (alive && open) {
    C.aliveSince = C.aliveSince || now;
    // emerge one by one from the pop-up's foot
    const due = Math.min(C.max, 1 + Math.floor((now - C.aliveSince) / 420));
    while (C.list.length < due) {
      // the title and the last page belong to the Kiro ghosts first
      let kind;
      if (CH) {
        const id = String(spread + 1).padStart(2, '0');
        const minis = Object.keys(CH).filter((k) => k.startsWith('mini-'));
        let pool = Object.keys(CH).filter((k) => (CH[k].spreads || []).includes(id) && k !== 'kiro');
        // the title and the last page belong to the Kiroween minis first
        if (id === '01' || id === '08') pool = [...minis.slice(0, 3), ...pool];
        kind = pool.length ? pool[(C.list.length + spread * 2) % pool.length] : minis[0];
      } else {
        const lead = spread === 0 || spread === 7 ? ['kiro', 'kiro', 'ghost', 'pumpkin', 'kiro'] : null;
        kind = lead ? lead[C.list.length % lead.length] : KINDS[(spread * 3 + C.list.length * 7 + (C.seq % 3)) % KINDS.length];
      }
      // out of the pop-up's foot, from different points along it
      spawn(kind, 0.62 + Math.random() * 0.24, 0.55 + Math.random() * 0.18, now);
    }
  }
  for (const c of C.list) step(c, now, dt, play, mothAt, candle);
  interact(now, play);
}

function step(c, now, dt, play, mothAt) {
  const s = specOf(c.kind);
  c.phase += dt * (c.state === 'walk' ? 9 : 4);
  if (c.held) { c.react = Math.min(1, c.react + dt * 4); return; }
  c.react = Math.max(0, c.react - dt * 2);
  const ground = 0, hover = s.fly ? s.fly + Math.sin(now / 600 + c.id) * 8 : 0;
  if (c.state === 'burst') {
    // a launch arc out across the page and the desk, then a landing
    const k = Math.min(1, (now - c.t0) / c.dur), e = 1 - (1 - k) * (1 - k);
    c.u = c.su + (c.burst[0] - c.su) * e; c.v = c.sv + (c.burst[1] - c.sv) * e;
    c.z = Math.sin(k * Math.PI) * c.arc + hover * k;
    if (k >= 1) { c.state = 'land'; c.landT = now; c.z = hover; ev('arrive ' + c.kind); play(s.land); }
    return;
  }
  if (c.state === 'emerge') {
    const k = (now - c.t0) / 700;
    c.z = Math.sin(Math.min(1, k) * Math.PI) * 40 + hover * Math.min(1, k);
    if (k >= 1) { c.state = 'walk'; c.z = hover; }
    return;
  }
  if (c.state === 'fall') {
    c.vz -= 900 * dt; c.z += c.vz * dt;
    if (c.z <= hover) {
      if (c.vz < -260 && !s.fly) { c.z = 0; c.vz = -c.vz * 0.32; ev('bounce ' + c.kind); }
      else {
        c.z = hover; c.vz = 0; c.landT = now;
        // a skeleton dropped from a height falls apart, then puts itself back together
        c.state = c.kind === 'skeleton' && c.dropH > 140 ? 'bones' : 'land';
        ev((c.state === 'bones' ? 'collapse ' : 'land ') + c.kind);
        play(c.state === 'bones' ? ['proc', 'rattle'] : s.land);
      }
    }
    return;
  }
  if (c.state === 'land') { if (now - c.landT > 600) { c.state = 'walk'; c.target = pickTarget(c); } return; }
  if (c.state === 'bones') { if (now - c.landT > 1900) { c.state = 'walk'; ev('reassemble skeleton'); play(['proc', 'click']); } return; }
  if (c.state === 'hiss') { if (now - c.landT > 900) c.state = 'walk'; return; }
  // walk / fly toward a target; the witch circles the moth when it comes near
  let [tu, tv] = c.target;
  if (c.kind === 'witch' && mothAt) {
    const m = inverse(mothAt.x, mothAt.y);
    if (Math.hypot(m[0] - c.u, m[1] - c.v) < 0.25) { tu = m[0] + Math.cos(now / 500) * 0.06; tv = m[1] + Math.sin(now / 500) * 0.08; }
  }
  const du = tu - c.u, dv = tv - c.v, d = Math.hypot(du, dv);
  if (d < 0.01) { c.target = pickTarget(c); return; }
  const sp = s.speed * (c.kind === 'pumpkin' && !CH ? (Math.sin(c.phase) > 0 ? 1.6 : 0.2) : 1);
  if (!sp) { c.target = [c.u, c.v]; return; }
  let nu = c.u + (du / d) * sp * dt, nv = c.v + (dv / d) * sp * dt;
  if (!c.fly && inProse(nu, nv) && !inProse(c.u, c.v)) { c.target = pickTarget(c); return; }
  if (C.quad) { const q = P(nu, nv), q0 = P(c.u, c.v); if (inTabs(q[0], q[1]) && !inTabs(q0[0], q0[1])) { c.target = pickTarget(c); return; } }
  c.dir = du >= 0 ? 1 : -1;
  c.moved += Math.hypot(nu - c.u, nv - c.v);
  c.u = clamp(nu, U_MIN, U_MAX); c.v = clamp(nv, V_MIN, V_MAX);
  c.z = c.kind === 'pumpkin' && !CH ? Math.max(0, Math.sin(c.phase)) * 14 : hover;
}

function interact(now, play) {
  const L = C.list;
  for (const a of L) for (const b of L) {
    if (a === b || a.held || b.held) continue;
    const d = Math.hypot(a.u - b.u, (a.v - b.v) * 0.6);
    if (a.kind === 'cat' && (b.kind === 'ghost' || b.kind === 'kiro' || b.kind.startsWith('mini-')) && d < 0.07 && a.state === 'walk') {
      a.state = 'hiss'; a.landT = now; ev('cat hisses at ' + b.kind); play(['sfx', 'cat-meow']);
      b.target = [clamp(b.u + (b.u - a.u) * 3, U_MIN, U_MAX), clamp(b.v + (b.v - a.v) * 3, V_MIN, V_MAX)];
    }
  }
}

// ------------------------------------------------------------------ picking up and dropping
function screenOf(c) {
  // never smaller on screen than a comfortable finger / pinch target
  const g = P(c.u, c.v), sc = scaleAt(c.u, c.v), h = Math.max(specOf(c.kind).h * sc, Math.min(84, VIEW.vh * 0.17));
  return { x: g[0], y: g[1] - c.z * sc, h, w: h * 0.8, sc, gx: g[0], gy: g[1] };
}
// generous: about 1.5x the drawn figure, plus a fixed allowance so small ones are easy too
export function hit(x, y, slack = 1) {
  if (!C.quad) return null;
  let best = null, bd = 1e9;
  for (const c of C.list) {
    const s = screenOf(c), cx = s.x, cy = s.y - s.h * 0.5;
    const d = Math.hypot((x - cx) / (Math.max(s.w * 0.75, 26) * 1.5 * slack + 18), (y - cy) / (Math.max(s.h * 0.65, 30) * 1.5 * slack + 18));
    if (d < 1 && d < bd) { bd = d; best = c; }
  }
  return best;
}
export function pick(c, x, y, play, via) {
  C.held = c; c.held = true; c.state = 'held'; c.react = 0; c.heldT = performance.now();
  c.grabOff = [0, 0];
  ev('pick ' + c.kind + ' via ' + via);
  play(specOf(c.kind).sound);
  move(x, y);
}
export function move(x, y) {
  const c = C.held; if (!c || !C.quad) return;
  // the character hangs from the pinch/finger: its feet sit below the hand
  const [u, v] = inverse(x, y + specOf(c.kind).h * scaleAt(c.u, c.v) * 0.25);
  const sc = scaleAt(c.u, c.v);
  // keep it over the book or the desk, and on screen
  c.u = clamp(u, U_MIN, U_MAX); c.v = clamp(v, V_MIN, V_MAX);
  c.z = 60; // lifted off the paper while held
  c.dropH = c.z;
  void sc;
}
export function drop(play) {
  const c = C.held; if (!c) return;
  c.held = false; C.held = null; c.state = 'fall'; c.vz = 0;
  // a skeleton dropped onto a crowd (or from high over the desk) falls apart
  const near = C.list.some((o) => o !== c && Math.hypot(o.u - c.u, o.v - c.v) < 0.12);
  c.dropH = near || c.u < 0 || c.u > 1 || c.v > 1 ? 200 : 100;
  ev('drop ' + c.kind);
  void play;
}

// ------------------------------------------------------------------ drawing (paper cut-outs)
export function draw(now, vw, vh) {
  const { cv, g } = C; if (!cv) return;
  if (cv.width !== Math.round(vw * C.dpr) || cv.height !== Math.round(vh * C.dpr)) { C.blank = false; cv.width = Math.round(vw * C.dpr); cv.height = Math.round(vh * C.dpr); }
  g.setTransform(C.dpr, 0, 0, C.dpr, 0, 0);
  // nobody on the page: clear once, then leave the canvas alone (an untouched canvas is not re-uploaded)
  const empty = !C.quad || !C.list.length;
  if (empty && C.blank) return;
  g.clearRect(0, 0, vw, vh);
  C.blank = empty;
  cv.style.visibility = empty ? 'hidden' : '';  // an empty full-screen canvas still costs a blend pass
  if (empty) return;
  const sorted = C.list.slice().sort((a, b) => a.v - b.v);
  for (const c of sorted) {
    const s = screenOf(c);
    // keep it on screen whatever the camera does
    if (!c.held && (s.gx < 16 || s.gx > vw - 16 || s.gy - s.h < 4 || s.gy > vh - 6)) { const [u, v] = inverse(clamp(s.gx, 30, vw - 30), clamp(s.gy, s.h + 8, vh - 14)); c.u = u; c.v = v; c.target = pickTarget(c); }
    // shadow on the surface
    g.fillStyle = `rgba(20,12,18,${(0.35 * (1 - Math.min(1, c.z / 200))).toFixed(3)})`;
    g.beginPath(); g.ellipse(s.gx, s.gy, s.w * 0.42 * (1 - Math.min(0.5, c.z / 300)), s.h * 0.08, 0, 0, TAU); g.fill();
    g.save();
    if (!c.held && inProseXY(s.x, s.y - s.h * 0.4)) g.globalAlpha = 0.35;
    g.translate(s.x, s.y);
    // held reactions: each kind wriggles in its own way; landing squashes
    const R = c.react, t = now / 1000;
    let rot = 0, sx = 1, sy = 1;
    if (c.held) {
      const wob = Math.sin(t * 18 + c.id);
      if (c.kind === 'skeleton') rot = wob * 0.35;
      else if (c.kind === 'cat') { rot = Math.sin(t * 25) * 0.5; sy = 1.15; }
      else if (c.kind === 'ghost' || c.kind === 'kiro') { sx = 1 + 0.15 * Math.sin(t * 9); sy = 2 - sx; }
      else if (c.kind === 'pumpkin') { sx = sy = 1 + 0.12 * Math.abs(Math.sin(t * 14)); }
      else if (c.kind === 'witch') rot = Math.sin(t * 6) * 0.25;
      else if (c.kind === 'mummy') rot = Math.sin(t * 3) * 0.15;
      else rot = wob * 0.2;
      rot *= R;
    } else if (c.state === 'land' || c.state === 'hiss') {
      const k = Math.min(1, (now - c.landT) / 600);
      sx = 1 + 0.25 * (1 - k) * Math.cos(k * 9); sy = 2 - sx;
    }
    if (C.hover === c.id) {
      // can be picked up: a warm glow and a little wobble
      g.save(); g.globalAlpha = 0.5 + 0.2 * Math.sin(now / 150);
      const gr = g.createRadialGradient(0, -s.h * 0.45, 2, 0, -s.h * 0.45, s.h * 0.8);
      gr.addColorStop(0, 'rgba(255,214,140,.85)'); gr.addColorStop(1, 'rgba(255,190,110,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, -s.h * 0.45, s.h * 0.8, 0, TAU); g.fill(); g.restore();
      rot += Math.sin(now / 90) * 0.08;
    }
    g.rotate(rot); g.scale(sx * c.dir, sy);
    if (c.state === 'emerge') { const k = Math.min(1, (now - c.t0) / 700); g.scale(k, k); }
    if (!drawSheet(g, c, s.h, now)) drawKind(g, c, s.h, now);
    g.restore();
  }
}

function drawSheet(g, c, h, now) {
  if (!CH || !CH[c.kind]) return false;
  let role = c.held ? 'held' : (c.state === 'land' || c.state === 'bones') ? 'land' : 'idle';
  if (c.state === 'hiss' && CH[c.kind].anims.hiss) role = 'hiss';
  let S = sheet(c.kind, role);
  if (!S || !S.im.complete || !S.im.naturalWidth) { S = sheet(c.kind, 'idle'); if (!S || !S.im.complete || !S.im.naturalWidth) return true; }
  const a = S.a, k = S.half ? 0.5 : 1;
  const t0 = role === 'land' || role === 'hiss' ? c.landT : role === 'held' ? (c.heldT || 0) : c.t0;
  let fi = Math.floor(((now - t0) / 1000) * a.fps + (role === 'idle' ? c.id * 3 : 0));
  fi = a.loop ? ((fi % a.count) + a.count) % a.count : Math.min(a.count - 1, Math.max(0, fi));
  const fr = a.frames[fi] || a.frames[0];
  const [cx, cy, cw, chh] = fr.cell;
  const sc = h / (a.cellHeight - 2 * (a.padding || 0));
  const ax = a.anchorInCell[0], ay = a.anchorInCell[1];
  g.drawImage(S.im, cx * k, cy * k, cw * k, chh * k, -ax * sc, -ay * sc, cw * sc, chh * sc);
  return true;
}

function cut(g, path, fill, h) {
  // cream paper rim, then the ink-and-wash figure
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.strokeStyle = '#efe1bf'; g.lineWidth = Math.max(3, h * 0.07); path(); g.stroke();
  g.fillStyle = fill; path(); g.fill();
  g.strokeStyle = '#201D25'; g.lineWidth = Math.max(1.2, h * 0.022); path(); g.stroke();
}
function eyes(g, x, y, r, col = '#201D25') { g.fillStyle = col; for (const dx of [-1, 1]) { g.beginPath(); g.arc(x + dx * r * 2, y, r, 0, TAU); g.fill(); } }

function drawKind(g, c, h, now) {
  const k = c.kind, ph = c.phase, step = Math.sin(ph) * (c.state === 'walk' ? 1 : 0.2), H = h;
  const u = H / 100;
  if (k === 'skeleton') {
    if (c.state === 'bones') {
      const s = Math.min(1, (now - c.landT) / 400);
      for (let i = 0; i < 6; i++) { g.save(); g.translate((i - 2.5) * 12 * u * s, -6 * u); g.rotate(i * 1.3); cut(g, () => { g.beginPath(); g.roundRect(-10 * u, -2.5 * u, 20 * u, 5 * u, 2 * u); }, '#f1ead8', H); g.restore(); }
      cut(g, () => { g.beginPath(); g.arc(24 * u * s, -12 * u, 11 * u, 0, TAU); }, '#f1ead8', H); eyes(g, 24 * u * s, -13 * u, 2.4 * u);
      return;
    }
    cut(g, () => { g.beginPath(); g.moveTo(-6 * u, -2); g.lineTo(-10 * u - step * 8 * u, -0); g.moveTo(6 * u, -2); g.lineTo(10 * u + step * 8 * u, 0); g.moveTo(0, -45 * u); g.lineTo(0, -10 * u); g.moveTo(-6 * u, -10 * u); g.lineTo(-6 * u, -2); g.moveTo(6 * u, -10 * u); g.lineTo(6 * u, -2); g.moveTo(-16 * u, -36 * u - step * 6 * u); g.lineTo(0, -44 * u); g.lineTo(16 * u, -36 * u + step * 6 * u); }, 'rgba(0,0,0,0)', H);
    for (let i = 0; i < 4; i++) cut(g, () => { g.beginPath(); g.ellipse(0, (-40 + i * 7) * u, (12 - i) * u, 2 * u, 0, 0, TAU); }, '#f1ead8', H);
    cut(g, () => { g.beginPath(); g.arc(0, -60 * u, 15 * u, 0, TAU); }, '#f1ead8', H); eyes(g, 0, -62 * u, 3.4 * u);
  } else if (k === 'ghost' || k === 'kiro') {
    cut(g, () => { g.beginPath(); g.moveTo(-26 * u, 0); for (let i = 0; i <= 4; i++) g.quadraticCurveTo((-26 + i * 13 - 6.5) * u, (8 + 4 * Math.sin(ph + i)) * u, (-26 + i * 13) * u, 0); g.lineTo(26 * u, -50 * u); g.bezierCurveTo(26 * u, -95 * u, -26 * u, -95 * u, -26 * u, -50 * u); g.closePath(); }, '#f6f1e6', H);
    eyes(g, 0, -55 * u, 4.5 * u);
    if (k === 'kiro') { cut(g, () => { g.beginPath(); g.moveTo(-30 * u, -78 * u); g.lineTo(30 * u, -78 * u); g.lineTo(6 * u, -120 * u); g.lineTo(-4 * u, -104 * u); g.closePath(); }, '#7b4ec8', H); }
    if (c.held) { g.fillStyle = '#201D25'; g.beginPath(); g.ellipse(0, -40 * u, 4 * u, 6 * u, 0, 0, TAU); g.fill(); }
  } else if (k === 'witch') {
    cut(g, () => { g.beginPath(); g.moveTo(-40 * u, -6 * u); g.lineTo(40 * u, -12 * u); }, '#8a6b45', H);
    cut(g, () => { g.beginPath(); g.moveTo(-14 * u, -8 * u); g.lineTo(16 * u, -8 * u); g.lineTo(6 * u, -55 * u); g.lineTo(-8 * u, -55 * u); g.closePath(); }, '#3b2c4a', H);
    cut(g, () => { g.beginPath(); g.arc(0, -62 * u, 10 * u, 0, TAU); }, '#9fbf86', H);
    cut(g, () => { g.beginPath(); g.moveTo(-22 * u, -68 * u); g.lineTo(22 * u, -68 * u); g.lineTo(4 * u, -110 * u); g.closePath(); }, '#201D25', H);
    eyes(g, 0, -63 * u, 1.8 * u, c.held ? '#B64037' : '#201D25');
  } else if (k === 'cat') {
    const arch = c.state === 'hiss' ? 12 : 0;
    cut(g, () => { g.beginPath(); g.ellipse(0, (-18 - arch) * u, 26 * u, (14 + arch * 0.5) * u, 0, 0, TAU); g.moveTo(-20 * u, -6 * u); g.lineTo(-22 * u - step * 4 * u, 0); g.moveTo(18 * u, -6 * u); g.lineTo(20 * u + step * 4 * u, 0); g.moveTo(-26 * u, -22 * u); g.quadraticCurveTo(-44 * u, -40 * u, -36 * u, -56 * u); }, '#201D25', H);
    cut(g, () => { g.beginPath(); g.arc(24 * u, -36 * u, 12 * u, 0, TAU); g.moveTo(16 * u, -44 * u); g.lineTo(18 * u, -56 * u); g.lineTo(24 * u, -47 * u); g.moveTo(28 * u, -47 * u); g.lineTo(32 * u, -56 * u); g.lineTo(34 * u, -42 * u); }, '#201D25', H);
    eyes(g, 26 * u, -38 * u, 2 * u, '#E7A13F');
  } else if (k === 'pumpkin') {
    cut(g, () => { g.beginPath(); g.ellipse(0, -24 * u, 30 * u, 24 * u, 0, 0, TAU); }, '#E7A13F', H);
    cut(g, () => { g.beginPath(); g.rect(-3 * u, -54 * u, 6 * u, 9 * u); }, '#54716C', H);
    g.fillStyle = '#5a2a10'; g.beginPath(); g.moveTo(-14 * u, -30 * u); g.lineTo(-6 * u, -38 * u); g.lineTo(-2 * u, -30 * u); g.moveTo(14 * u, -30 * u); g.lineTo(6 * u, -38 * u); g.lineTo(2 * u, -30 * u); g.fill();
    g.beginPath(); g.ellipse(0, -16 * u, 14 * u, c.held ? 8 * u : 4 * u, 0, 0, Math.PI); g.fill();
  } else if (k === 'bat') {
    const f = Math.sin(ph * 3);
    cut(g, () => { g.beginPath(); g.moveTo(0, -20 * u); g.quadraticCurveTo(-30 * u, (-40 - f * 20) * u, -50 * u, (-20 - f * 12) * u); g.quadraticCurveTo(-30 * u, -18 * u, 0, -10 * u); g.quadraticCurveTo(30 * u, -18 * u, 50 * u, (-20 - f * 12) * u); g.quadraticCurveTo(30 * u, (-40 - f * 20) * u, 0, -20 * u); }, '#2a2229', H);
    eyes(g, 0, -18 * u, 1.6 * u, '#E7A13F');
  } else if (k === 'mummy') {
    cut(g, () => { g.beginPath(); g.roundRect(-16 * u, -78 * u, 32 * u, 78 * u, 12 * u); }, '#e8dcc0', H);
    g.strokeStyle = 'rgba(80,60,40,.6)'; g.lineWidth = 1.2;
    for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(-16 * u, (-70 + i * 9) * u); g.lineTo(16 * u, (-64 + i * 9) * u); g.stroke(); }
    if (c.held) { g.strokeStyle = '#e8dcc0'; g.lineWidth = 3 * u; g.beginPath(); g.moveTo(14 * u, -40 * u); g.quadraticCurveTo(40 * u, -10 * u + Math.sin(ph * 2) * 10, 30 * u, 10 * u); g.stroke(); }
    eyes(g, 0, -62 * u, 2.2 * u);
  } else if (k === 'spider') {
    g.strokeStyle = '#201D25'; g.lineWidth = 2;
    for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(0, -14 * u); g.quadraticCurveTo(sd * 22 * u, (-30 + i * 6) * u + step * 3, sd * 30 * u, (-4 + i * 2) * u); g.stroke(); }
    cut(g, () => { g.beginPath(); g.ellipse(0, -16 * u, 13 * u, 11 * u, 0, 0, TAU); }, '#201D25', H);
    eyes(g, 0, -18 * u, 1.6 * u, '#B64037');
  } else if (k === 'kid') {
    cut(g, () => { g.beginPath(); g.moveTo(-6 * u, 0); g.lineTo(-6 * u - step * 4 * u, -14 * u); g.moveTo(6 * u, 0); g.lineTo(6 * u + step * 4 * u, -14 * u); }, 'rgba(0,0,0,0)', H);
    cut(g, () => { g.beginPath(); g.moveTo(-18 * u, -12 * u); g.lineTo(18 * u, -12 * u); g.bezierCurveTo(20 * u, -60 * u, -20 * u, -60 * u, -18 * u, -12 * u); }, '#f6f1e6', H);
    eyes(g, 0, -40 * u, 2.6 * u);
    cut(g, () => { g.beginPath(); g.rect(18 * u, -26 * u, 12 * u, 14 * u); }, '#E7A13F', H);
  }
}

export const list = () => C.list.map((c) => ({ id: c.id, kind: c.kind, state: c.state, held: c.held, u: c.u, v: c.v, z: c.z, moved: c.moved, ...(C.quad ? (({ x, y, h }) => ({ x, y, h }))(screenOf(c)) : {}) }));
export const events = () => C.events.slice();
export const images = () => [...imgs.values()];
export const toScreen = (u, v) => (C.quad ? P(u, v) : null);
export function setHover(pt) {
  const c = pt ? hit(pt[0], pt[1]) : null;
  const id = c && !C.held ? c.id : null;
  if (id !== C.hover) { C.hover = id; C.hoverSince = performance.now(); }
}
// a hand only picks up the character it has been resting over (it glows) for a moment: deliberate, never by accident
export function hoveredFor(ms) { return C.hover != null && performance.now() - (C.hoverSince || 0) >= ms ? C.list.find((c) => c.id === C.hover) || null : null; }
export const heldOne = () => C.held;
export function place(id, x, y) { const c = C.list.find((q) => q.id === id); if (c && C.quad) { const [u, v] = inverse(x, y); c.u = u; c.v = v; if (c.state === 'burst' || c.state === 'emerge') { c.state = 'walk'; c.z = 0; c.target = [u, v]; } } }
