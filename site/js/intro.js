// The grand intro: a stormy desk, a closed book that knocks, and the Kiro witch-hat ghost haunting the
// whole screen from the very first second - swooping past the camera, circling the book (slipping behind
// it), throwing a giant shadow in the lightning, peeking from behind the cover, blowing out the candle,
// writing "Kiroween" in glowing ectoplasm on the glass, rattling the lock - then diving into the keyhole
// and turning it from inside. The cover bursts open, the mini ghosts tumble out and the dripping
// Kiroween plate slams in with the title. It reacts to the reader the whole time: it drifts toward the
// pointer / finger / tracked hand, says boo when you get close, and flees when poked.
// About 17 s; wheel / key / scroll skips to the burst; a tap never skips. All art is the art agent's
// sheets (chars/kiro-*, chars/mini-*, chars/kiroween-*, intro/*, hw/*). Lightning: <= 3 flashes per second.

import { resolve, url, manifest } from './assets.js';
import { seg, ease, clamp, lerp } from './timeline.js';
import Hands from './hands.js';

const END = 17.0, SKIP_TO = 11.6;
const FLASHES = [[3.0, 0.09], [3.23, 0.07], [13.2, 0.08]];
const WORDS = [['I07', 0, 0], ['I08', 1, 0], ['I09', 2, 0], ['I10', 0, 1], ['I07', 1, 1], ['I11', 2, 1]];
const MINIS = ['mini-skeleton', 'mini-mummy', 'mini-frank', 'mini-cat', 'mini-witch'];
const CUES = [
  [0.1, 'sfx', 'ghost-whoosh'], [0.3, 'sfx', 'rain-window'], [0.5, 'sfx', 'candle-flicker'], [1.5, 'sfx', 'ghost-whoosh'],
  [1.7, 'line', 'i-visitor'], [3.05, 'sfx', 'thunder-crack'], [3.3, 'proc', 'whisper'], [3.9, 'proc', 'whisper'], [4.4, 'sfx', 'ghost-whoosh'],
  [4.6, 'proc', 'whisper'], [5.2, 'proc', 'whisper'], [5.9, 'sfx', 'wind-howl'], [6.15, 'sfx', 'dust-puff'], [7.0, 'line', 'i-paper'],
  [8.9, 'sfx', 'key-insert'], [9.0, 'line', 'i-key'], [9.3, 'sfx', 'door-creak'], [10.1, 'sfx', 'ghost-whoosh'],
  [11.8, 'sfx', 'cover-creak'], [12.0, 'sfx', 'thunder-roll'], [12.1, 'sfx', 'dust-puff'], [12.3, 'sfx', 'moth-flutter'],
  [13.25, 'sfx', 'thunder-crack'], [13.5, 'sfx', 'paper-fold'], [13.75, 'line', 'i-welcome'], [13.9, 'sfx', 'paper-fold'], [15.6, 'line', 'i-begin'],
];
const easeOutBack = (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

const I = { active: false, T: 0, prevT: 0, last: 0, flashLog: [], ptr: null, ptrT: -9, boo: -9, flee: null, clunked: false, pokes: 0, boos: 0 };
let els = {};

function img(code, tier) { const L = resolve(code); return L ? url(L, tier) : ''; }
function charAnim(kind, anim) { const c = manifest && manifest.characters && manifest.characters[kind]; return c && c.anims[anim]; }
function sprite(el, kind, anim, tier) {
  const a = charAnim(kind, anim); if (!a) return null;
  el.style.backgroundImage = `url("assets/${tier === 'phone' && a.phone ? a.phone : a.file}")`;
  el.style.backgroundSize = `${a.count * 100}% 100%`;
  el.dataset.count = a.count; el.dataset.anim = anim;
  return a;
}
function frameAt(el, k) { const n = +el.dataset.count || 1; el.style.backgroundPosition = `${n > 1 ? (k / (n - 1)) * 100 : 0}% 0`; }
function plate(name, tier) { const p = manifest && manifest.kiroween && manifest.kiroween.plates[name]; return p ? 'assets/' + (tier === 'phone' && p.phone ? p.phone : p.file) : ''; }

export function start({ tier, book, html }) {
  if (!resolve('I01') || !charAnim('kiro', 'stir')) return false;
  I.active = true; I.T = 0; I.prevT = 0; I.last = performance.now(); I.tier = tier;
  html.classList.add('intro-on', 'intro-closed');
  const cover = document.createElement('div');
  cover.className = 'icover';
  cover.innerHTML = `<div class="face front"><img alt="" src="${img('I01', tier)}">
      <div class="ilock"><img class="lc" alt="" src="${img('I03', tier)}"><img class="lo" alt="" src="${img('I04', tier)}"></div></div>
    <div class="face back"><img alt="" src="${img('I02', tier)}"></div>`;
  book.appendChild(cover);
  const words = document.createElement('div');
  words.className = 'iwords';
  words.innerHTML = WORDS.map(([c, col, row], k) => `<img alt="" data-k="${k}" src="${img(c, tier)}" style="--c:${col};--r:${row}">`).join('');
  book.appendChild(words);
  const stage = document.getElementById('stage');
  // a layer under the book (the ghost slips behind it there) and one above it
  const back = document.createElement('div'); back.id = 'introBack';
  back.innerHTML = '<div class="kshadow"></div>';
  stage.insertBefore(back, document.getElementById('rigw') || document.getElementById('rig'));  // #rigw: the phone zoom wrapper around the rig
  const fx = document.createElement('div');
  fx.id = 'intro'; fx.setAttribute('aria-hidden', 'true');
  fx.innerHTML = `<div class="idim"></div><div class="imoon"></div><div class="iwarm"></div><div class="irain"></div><img class="iflash" alt="" src="${img('I13', tier)}">
    <div class="isp web" style="background-image:url('${img('hw/web-corner', tier)}')"></div>
    <div class="isp spider" style="background-image:url('${img('hw/spider', tier)}')"></div>
    <div class="isp candles" style="background-image:url('${img('hw/candle-cluster', tier)}')"></div>
    <div class="isp smoke"></div>
    <div class="isp cat"></div>
    <img class="iecto" alt="" src="${plate('kiroween-ecto', tier)}">
    ${MINIS.map((k) => `<div class="imini" data-kind="${k}"></div>`).join('')}
    <div class="kglow"></div><div class="kghost"></div><div class="kunlock"></div>
    <div class="idust"></div>
    <img class="idrip" alt="" src="${plate('kiroween-drip', tier)}">`;
  stage.appendChild(fx);
  fx.querySelector('.irain').style.backgroundImage = `url("${img('I15', tier)}")`;
  const cat = fx.querySelector('.cat'); cat.style.backgroundImage = `url("${img('hw/cat', tier)}")`; cat.style.backgroundSize = '300% 100%'; cat.dataset.count = 3;
  const smoke = fx.querySelector('.smoke'), dust = fx.querySelector('.idust');
  for (const d of [smoke, dust]) { d.style.backgroundImage = `url("${img('I12', tier)}")`; d.style.backgroundSize = '300% 100%'; d.dataset.count = 3; }
  const ghost = fx.querySelector('.kghost'), unlock = fx.querySelector('.kunlock'), shadow = back.querySelector('.kshadow');
  sprite(ghost, 'kiro', 'stir', tier); sprite(unlock, 'kiro', 'unlock', tier); sprite(shadow, 'kiro', 'stir', tier);
  const minis = [...fx.querySelectorAll('.imini')];
  minis.forEach((m) => sprite(m, m.dataset.kind, 'float', tier));
  els = { cover, words, back, fx, html, ghost, unlock, shadow, minis, cat, smoke, dust,
    wordImgs: [...words.querySelectorAll('img')], lc: cover.querySelector('.lc'), lo: cover.querySelector('.lo'), lock: cover.querySelector('.ilock'),
    rain: fx.querySelector('.irain'), flash: fx.querySelector('.iflash'), dim: fx.querySelector('.idim'), moon: fx.querySelector('.imoon'),
    warm: fx.querySelector('.iwarm'), glow: fx.querySelector('.kglow'), ecto: fx.querySelector('.iecto'), drip: fx.querySelector('.idrip'),
    candles: fx.querySelector('.candles'), spider: fx.querySelector('.spider') };
  // only a deliberate wheel / key / scroll skips; taps poke the ghost instead
  const skip = () => skipNow();
  addEventListener('wheel', skip, { passive: true }); addEventListener('keydown', skip, { passive: true });
  addEventListener('scroll', () => { if (scrollY > 4) skipNow(); }, { passive: true });
  addEventListener('pointermove', (e) => { I.ptr = [e.clientX, e.clientY]; I.ptrT = I.T; }, { passive: true });
  addEventListener('pointerdown', (e) => {
    if (!I.active || !I.g) return;
    I.ptr = [e.clientX, e.clientY]; I.ptrT = I.T;
    if (Math.hypot(e.clientX - I.g.x, e.clientY - (I.g.y - I.g.h * 0.45)) < I.g.h * 0.55) { I.pokes++; spook(e.clientX, e.clientY, 'poke'); }
  }, { passive: true });
  return true;
}

function spook(x, y, why) {
  if (I.T - I.boo < 0.9 || I.T > 9.9) return;
  I.boo = I.T; I.boos++;
  const dx = I.g.x - x, dy = (I.g.y - I.g.h * 0.45) - y, d = Math.hypot(dx, dy) || 1;
  I.flee = { t: I.T, vx: (dx / d) * innerWidth * 0.28, vy: (dy / d) * innerHeight * 0.22, why };
  I.cue = why === 'poke' ? ['sfx', 'ghost-whoosh'] : ['proc', 'whisper'];
}

export function skipNow() {
  if (!I.active || I.T >= SKIP_TO) return;
  I.T = SKIP_TO; I.prevT = SKIP_TO; I.skipped = true;
}

// returns { copy, T, zoom, shake } while active, or null when finished
export function update(now, Audio) {
  if (!I.active) return null;
  const dt = Math.min(0.1, (now - I.last) / 1000); I.last = now;
  I.T += dt;
  const T = I.T, vw = innerWidth, vh = innerHeight;
  const play = (kind, key, opt) => {
    if (!Audio) return;
    if (kind === 'sfx' && Audio.Voice.isReady()) Audio.Voice.sfx(key, opt || { gain: key === 'rain-window' ? 0.45 : 0.9 });
    else if (kind === 'line' && Audio.Voice.isReady()) Audio.Voice.line(key, { skipIfBusy: true });
    else if (kind === 'proc') Audio.play(key);
  };
  for (const [t, kind, key] of CUES) if (I.prevT < t && T >= t) play(kind, key);
  if (I.cue) { play(I.cue[0], I.cue[1], { gain: 1, minGap: 0.5 }); I.cue = null; }
  I.prevT = T;

  // ------------------------------------------------ where things are
  const cr = els.cover.querySelector('.front img').getBoundingClientRect();
  const lr = els.lock.getBoundingClientRect();
  const bx = cr.left + cr.width / 2, by = cr.top + cr.height / 2, lx = lr.left + lr.width / 2, ly = lr.top + lr.height * 0.45;
  const candleR = els.candles.getBoundingClientRect(), cx = candleR.left + candleR.width / 2, cy = candleR.top + candleR.height * 0.3;
  const H0 = Math.min(vh * 0.3, vw * 0.24); // ghost height on screen
  // ------------------------------------------------ the ghost's choreography
  let gx, gy, gh = H0, blur = 0, behind = false, rot = 0, sc = 1, anim = 'stir', gop = 1;
  if (T < 1.4) {                     // swoops past the camera, huge and out of focus
    const u = ease(T / 1.4);
    gx = lerp(-vw * 0.2, bx + cr.width * 0.7, u); gy = lerp(vh * 1.3, by + cr.height * 0.1, u) - Math.sin(u * Math.PI) * vh * 0.35;
    gh = lerp(vh * 1.4, H0, u); blur = (1 - u) * 14; rot = (1 - u) * -25;
  } else if (T < 4.4) {              // circles the book, slipping behind it at the far side
    const a = (200 + 360 * ease(seg(T, 1.4, 4.4))) * Math.PI / 180;
    gx = bx + Math.cos(a) * cr.width * 0.72; gy = by + Math.sin(a) * cr.height * 0.42 + H0 * 0.35;
    behind = Math.sin(a) < -0.15; gh = H0 * (behind ? 0.85 : 1.05); rot = Math.cos(a) * 8;
  } else if (T < 5.6) {              // peeks out from behind the cover's right edge, twice, and ducks
    const pk = Math.max(0, Math.sin(seg(T, 4.4, 5.6) * Math.PI * 2));
    gx = cr.right - H0 * 0.15 + pk * H0 * 0.45; gy = by + H0 * 0.1; behind = true; rot = 12 * pk;
  } else if (T < 6.6) {              // floats to the candle and blows it out
    const u = ease(seg(T, 5.6, 6.1));
    gx = lerp(cr.right + H0 * 0.3, cx - H0 * 0.55, u); gy = lerp(by + H0 * 0.1, cy + H0 * 0.35, u);
    sc = 1 + 0.12 * Math.max(0, Math.sin(seg(T, 6.0, 6.3) * Math.PI)); rot = -10 * u;
  } else if (T < 8.8) {              // writes "Kiroween" on the glass in ectoplasm
    const u = seg(T, 6.8, 8.6);
    const er = els.ecto.getBoundingClientRect();
    gx = lerp(er.left, er.right, ease(u)); gy = er.top + er.height * 0.9 + Math.sin(T * 7) * 10; gh = H0 * 0.8; rot = Math.sin(T * 6) * 8;
  } else if (T < 10.0) {             // rattles the lock
    const u = ease(seg(T, 8.8, 9.3));
    gx = lerp(vw * 0.5, lx + H0 * 0.35, u); gy = lerp(vh * 0.35, ly + H0 * 0.4, u); rot = Math.sin(T * 30) * 10 * seg(T, 9.2, 9.4);
  } else {                           // dives into the keyhole
    const u = ease(seg(T, 10.0, 10.6));
    gx = lerp(lx + H0 * 0.35, lx, u); gy = lerp(ly + H0 * 0.4, ly + H0 * 0.1, u); sc = 1 - 0.92 * u; rot = 720 * u; gop = 1 - seg(T, 10.45, 10.6);
  }
  // the reader: it drifts toward your pointer / finger / hand, says boo when you get close, flees when poked
  if (Hands.present) { I.ptr = [Hands.x * vw, Hands.y * vh]; I.ptrT = T; }
  if (I.ptr && T < 9.9 && T > 1.4 && T - I.ptrT < 4) {
    const d = Math.hypot(I.ptr[0] - gx, I.ptr[1] - (gy - gh * 0.45));
    const pull = clamp(1 - d / (vw * 0.4)) * 0.35;
    gx = lerp(gx, I.ptr[0], pull); gy = lerp(gy, I.ptr[1] + gh * 0.45, pull);
    if (d < gh * 0.42) spook(I.ptr[0], I.ptr[1], 'boo');
  }
  if (I.flee && T - I.flee.t < 0.9) {
    const k = ease(seg(T, I.flee.t, I.flee.t + 0.5)) * (1 - seg(T, I.flee.t + 0.5, I.flee.t + 0.9));
    gx += I.flee.vx * k; gy += I.flee.vy * k; anim = 'held'; rot += Math.sin(T * 40) * 8 * (1 - seg(T, I.flee.t, I.flee.t + 0.9));
  }
  gx = clamp(gx, -gh, vw + gh); gy = clamp(gy, -gh * 0.2, vh + gh);
  I.g = { x: gx, y: gy, h: gh * sc };
  // draw the ghost (anchored at its tail), in front of or behind the book
  const g = els.ghost;
  if (g.dataset.anim !== anim) sprite(g, 'kiro', anim, I.tier);
  frameAt(g, Math.floor(T * (anim === 'held' ? 10 : 8)) % (+g.dataset.count));
  const want = behind ? els.back : els.fx;
  if (g.parentElement !== want) want.appendChild(g);
  const W = gh * sc;
  g.style.width = g.style.height = W.toFixed(0) + 'px';
  g.style.transform = `translate(${(gx - W / 2).toFixed(0)}px, ${(gy - W * 241 / 256).toFixed(0)}px) rotate(${rot.toFixed(1)}deg)`;
  g.style.filter = blur > 0.3 ? `blur(${blur.toFixed(1)}px) drop-shadow(0 10px 18px rgba(0,0,0,.5))` : 'drop-shadow(0 10px 18px rgba(0,0,0,.5))';
  g.style.opacity = (gop * (T < 0.05 ? 0 : 1)).toFixed(3);
  // its glow: the only light once the candle is out
  const out = seg(T, 6.1, 6.5);
  els.glow.style.transform = `translate(${(gx - W).toFixed(0)}px, ${(gy - W * 1.2).toFixed(0)}px)`;
  els.glow.style.width = els.glow.style.height = (W * 2).toFixed(0) + 'px';
  els.glow.style.opacity = (gop * (0.25 + 0.6 * out) * (1 - seg(T, 10.4, 10.7))).toFixed(3);
  // its giant shadow on the desk in the lightning
  let flash = 0;
  for (const [t, d] of FLASHES) if (T >= t && T < t + d) flash = 1;
  if (flash && !I.inFlash) I.flashLog.push(performance.now());
  I.inFlash = !!flash;
  const shOn = T > 2.98 && T < 3.4 ? 1 - seg(T, 3.1, 3.4) : 0;
  els.shadow.style.opacity = (shOn * 0.55).toFixed(3);
  els.shadow.style.width = els.shadow.style.height = (vh * 1.3).toFixed(0) + 'px';
  els.shadow.style.transform = `translate(${(gx - vh * 0.65 - vw * 0.1).toFixed(0)}px, ${(-vh * 0.15).toFixed(0)}px) skewX(-12deg)`;
  frameAt(els.shadow, Math.floor(T * 8) % 6);
  els.flash.style.opacity = (flash * 0.35).toFixed(2);
  // the minis play hide-and-seek in the corners, then tumble out of the opening book
  const corners = [[0, 1], [1, 1], [0, 0.42], [1, 0.38], [0.5, 1]];
  els.minis.forEach((m, k) => {
    const mh = Math.min(vh * 0.2, vw * 0.2, 170);
    m.style.width = m.style.height = mh.toFixed(0) + 'px';
    let x, y, op = 0, r = 0;
    const t0 = 3.25 + k * 0.6, pk = Math.max(0, Math.sin(seg(T, t0, t0 + 1.1) * Math.PI));
    const [ex, ey] = corners[k];
    if (T < 11.9) {
      x = ex === 0 ? -mh + pk * mh * 0.75 : vw - pk * mh * 0.75;
      y = ey === 1 ? vh - pk * mh * 0.8 : vh * ey;
      if (ex === 0.5) { x = vw * 0.5 - mh / 2; y = vh - pk * mh * 0.85; }
      op = pk > 0.01 ? 1 : 0; r = (ex === 0 ? 20 : -20) * (1 - pk);
    } else {
      const u = ease(seg(T, 11.9 + k * 0.15, 13.0 + k * 0.15));
      const x0 = cr.left + cr.width * 0.5, y0 = cr.top + cr.height * 0.3;
      const x1 = vw * (0.1 + k * 0.19), y1 = vh * (0.86 - (k % 2) * 0.06);
      x = lerp(x0, x1, u) - mh / 2; y = lerp(y0, y1, u) - Math.sin(u * Math.PI) * vh * 0.3 - mh;
      r = (1 - u) * 540 * (k % 2 ? 1 : -1);
      op = seg(T, 11.9 + k * 0.15, 12.0 + k * 0.15) * (1 - seg(T, 15.6, 16.6));
    }
    frameAt(m, Math.floor(T * 8 + k) % (+m.dataset.count || 1));
    m.style.transform = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px) rotate(${r.toFixed(0)}deg)`;
    m.style.opacity = op.toFixed(3);
  });
  // candle light, blown out to moonlight
  els.warm.style.opacity = ((1 - out) * (0.75 + 0.25 * Math.sin(T * 13) * Math.sin(T * 7.3))).toFixed(3);
  els.warm.style.transform = `translate(${(cx - vw * 0.6).toFixed(0)}px, ${(cy - vh * 0.6).toFixed(0)}px)`;
  els.candles.style.filter = out > 0 ? `brightness(${(1 - 0.45 * out).toFixed(2)}) saturate(${(1 - 0.5 * out).toFixed(2)})` : '';
  const sm = seg(T, 6.2, 7.6);
  els.smoke.style.opacity = (Math.sin(sm * Math.PI) * 0.8).toFixed(3);
  els.smoke.style.transform = `translate(${(cx - 60).toFixed(0)}px, ${(cy - 140 - sm * 60).toFixed(0)}px)`;
  frameAt(els.smoke, Math.min(2, Math.floor(sm * 3)));
  els.moon.style.opacity = (out * (1 - seg(T, 12.0, 14.0)) * 0.55).toFixed(3);
  // ectoplasm handwriting on the glass, revealed behind the ghost's path
  const wr = seg(T, 6.8, 8.6);
  // negative insets keep the glow (drop-shadows up to ~64 px) from being clipped to the image's rectangle
  els.ecto.style.clipPath = `inset(-80px calc(${((1 - wr) * 100).toFixed(1)}% - ${(80 * wr).toFixed(0)}px) -80px -80px)`;
  els.ecto.style.opacity = (seg(T, 6.75, 6.9) * (1 - seg(T, 9.6, 10.6))).toFixed(3);
  // the lock: rattled, then turned from inside (unlock frames 3-4 are the turn: the clunk lands there)
  const un = els.unlock;
  const uf = Math.floor(seg(T, 10.55, 11.55) * 6);
  if (T > 10.5 && T < 11.9) {
    const uh = Math.max(lr.height * 1.9, 90);
    un.style.width = un.style.height = uh.toFixed(0) + 'px';
    un.style.transform = `translate(${(lx - uh / 2).toFixed(0)}px, ${(ly - uh * 0.75).toFixed(0)}px)`;
    un.style.opacity = (1 - seg(T, 11.6, 11.9)).toFixed(3);
    frameAt(un, Math.min(5, uf));
  } else un.style.opacity = 0;
  if (!I.clunked && uf >= 3 && T < 12) { I.clunked = true; I.clunkT = T; play('sfx', 'lock-clunk', { gain: 1 }); play('line', 'i-lock'); }
  const opened = I.clunked && T >= I.clunkT;
  els.lc.style.opacity = opened ? 0 : 1; els.lo.style.opacity = opened ? 1 : 0;
  const rattle = T > 9.2 && T < 10.0 ? Math.sin(T * 55) * 5 * (1 - seg(T, 9.7, 10.0)) : opened && T - I.clunkT < 0.5 ? Math.sin((T - I.clunkT) * 60) * 4 * (1 - (T - I.clunkT) / 0.5) : 0;
  els.lock.style.transform = `rotate(${rattle.toFixed(2)}deg) translateY(${opened ? 12 : 0}px)`;
  // the cover bursts open (a little past, then settles), dust along its edge
  const knock = [0.6, 0.95, 1.3].reduce((m, t) => Math.max(m, Math.max(0, 1 - Math.abs(T - t) / 0.12)), 0);
  const op = T < 11.8 ? 0 : Math.min(1.04, easeOutBack(seg(T, 11.8, 12.9)));
  els.cover.style.transform = `translateZ(${(3 + knock * 7).toFixed(1)}px) rotateY(${(-180 * Math.min(1, op)).toFixed(2)}deg)`;
  if (T > 12.4) els.html.classList.remove('intro-closed');
  els.cover.style.opacity = (1 - seg(T, 13.0, 13.5)).toFixed(3);
  els.cover.style.visibility = T > 13.5 ? 'hidden' : 'visible';
  const dp = seg(T, 11.9, 13.2);
  els.dust.style.opacity = (Math.sin(dp * Math.PI) * 0.95).toFixed(3);
  els.dust.style.transform = `translate(${(cr.right - 160).toFixed(0)}px, ${(by - 180).toFixed(0)}px) scale(${(1 + dp * 0.8).toFixed(2)})`;
  frameAt(els.dust, Math.min(2, Math.floor(dp * 3)));
  // the dripping Kiroween plate slams in with the torn-paper title
  const sl = seg(T, 13.2, 13.55), dW = Math.min(vw * 0.46, 560);
  els.drip.style.width = dW + 'px';
  const dScale = T < 13.2 ? 2.8 : T < 13.55 ? lerp(2.8, 0.94, ease(sl)) : 0.94 + 0.06 * easeOutBack(seg(T, 13.55, 13.9));
  const settle = seg(T, 15.2, 16.2);
  els.drip.style.transform = `translate(-50%, 0) translateY(${(-settle * vh * 0.4).toFixed(0)}px) scale(${(dScale * (1 - 0.4 * settle)).toFixed(3)}) rotate(-3deg)`;
  els.drip.style.opacity = (seg(T, 13.15, 13.3) * (1 - seg(T, 15.6, 16.4))).toFixed(3);
  els.wordImgs.forEach((w, k) => {
    const up = ease(seg(T, 13.4 + 0.1 * k, 13.8 + 0.1 * k)) - ease(seg(T, 14.6 + 0.06 * k, 15.1 + 0.06 * k));
    w.style.transform = `rotateX(${(-70 * up).toFixed(1)}deg)`;
    w.style.opacity = (seg(T, 13.35 + 0.1 * k, 13.5 + 0.1 * k) * (1 - seg(T, 15.2, 15.7))).toFixed(3);
  });
  // storm, cat, spider
  if (flash) frameAt(els.cat, 2); else frameAt(els.cat, [0, 0, 0, 1, 1, 0][Math.floor(T * 1.5) % 6]);
  const stormA = 1 - seg(T, 14.5, 17.0);
  els.rain.style.opacity = (0.22 * stormA).toFixed(3);
  // rain steps at 15 Hz: each step repaints a screen-sized blended layer, and streaks read as rain at that rate
  const Tr = Math.floor(T * 15) / 15;
  if (Tr !== I.rainT) { I.rainT = Tr; els.rain.style.backgroundPosition = `${(-Tr * 110).toFixed(0)}px ${(Tr * 220).toFixed(0)}px`; }
  els.dim.style.opacity = ((0.3 + 0.25 * out * (1 - seg(T, 11.8, 13.0))) * (1 - seg(T, 13.0, 15.5))).toFixed(3);
  for (const el of [els.rain, els.cat, els.candles, els.spider, els.moon]) el.style.visibility = stormA > 0.01 ? 'visible' : 'hidden';
  els.spider.style.transform = `translateY(${(Math.sin(T * 1.4) * 14).toFixed(1)}px)`;
  if (T >= END) { finish(); return null; }
  // camera: a slow push-in on the book, a jolt on the clunk and the slam
  // push in from a wide shot to close on the book, then ease back to the reading framing
  const zoom = lerp(0.88, 1.22, ease(seg(T, 0, 11.8))) - 0.22 * ease(seg(T, 14.6, 16.8));
  const j = (I.clunked ? Math.max(0, 1 - (T - I.clunkT) / 0.35) : 0) + Math.max(0, 1 - Math.abs(T - 13.4) / 0.2);
  const shake = [Math.sin(T * 90) * 6 * j, Math.cos(T * 77) * 5 * j];
  // while closed, the camera centres the closed book (it sits on the right leaf) and zooms around it
  const cen = 1 - ease(seg(T, 11.8, 13.4));
  return { copy: seg(T, 15.4, 16.2), T, zoom, shake, cen };
}

function finish() {
  I.active = false;
  els.html.classList.remove('intro-on', 'intro-closed');
  for (const k of ['cover', 'words', 'fx', 'back']) els[k] && els[k].remove();
}

export const state = () => ({ active: I.active, T: I.T, skipped: !!I.skipped, flashes: I.flashLog.slice(), boos: I.boos, pokes: I.pokes, clunked: !!I.clunked });
