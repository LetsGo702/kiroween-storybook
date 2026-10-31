// The grand intro (docs/INTRO.md): a closed book on a stormy desk knocks, a key turns its lock,
// the cover creaks open about the real gutter and the torn-paper title rises - then hands off to
// spread 01 in its normal resting state. About 14 s untouched; any scroll, swipe, tap or key skips
// to beat 7. Never shown with reduced motion. Lightning: at most 3 flashes per second, <= 120 ms each.

import { resolve, url } from './assets.js';
import { seg, ease, clamp } from './timeline.js';
import { ghostSVG, kiroweenSVG } from './kiro.js';

const END = 14.0, SKIP_TO = 11.0;
const FLASHES = [[2.0, 0.09], [2.23, 0.07], [11.55, 0.08]];
const WORDS = [['I07', 0, 0], ['I08', 1, 0], ['I09', 2, 0], ['I10', 0, 1], ['I07', 1, 1], ['I11', 2, 1]];
const CUES = [
  [0.4, 'sfx', 'rain-window'], [0.6, 'sfx', 'candle-flicker'], [2.25, 'sfx', 'thunder-crack'], [3.2, 'line', 'i-visitor'],
  [3.4, 'sfx', 'knock-three'], [3.6, 'sfx', 'thunder-roll'], [5.5, 'line', 'i-key'], [6.5, 'sfx', 'key-insert'],
  [7.7, 'sfx', 'lock-clunk'], [7.9, 'line', 'i-lock'], [8.3, 'sfx', 'cover-creak'], [8.6, 'line', 'i-hear'],
  [9.6, 'sfx', 'dust-puff'], [9.9, 'sfx', 'moth-flutter'], [11.0, 'line', 'i-welcome'], [11.1, 'sfx', 'paper-fold'],
  [11.5, 'sfx', 'paper-fold'], [11.6, 'sfx', 'thunder-roll'], [13.0, 'line', 'i-begin'],
];

const I = { active: false, T: 0, prevT: 0, last: 0, flashLog: [] };
let els = {};

function img(code, tier) { const L = resolve(code); return L ? url(L, tier) : ''; }
function sheet(el, code, tier, frames) {
  el.style.backgroundImage = `url("${img(code, tier)}")`;
  el.style.backgroundSize = `${frames * 100}% 100%`;
  el.dataset.frames = frames;
}
function frame(el, k) { const n = +el.dataset.frames; el.style.backgroundPosition = `${n > 1 ? (k / (n - 1)) * 100 : 0}% 0`; }

export function start({ tier, book, html }) {
  if (!resolve('I01')) return false;
  I.active = true; I.T = 0; I.prevT = 0; I.last = performance.now();
  html.classList.add('intro-on', 'intro-closed');
  // the cover, hinged on the gutter, above the open book's right leaf
  const cover = document.createElement('div');
  cover.className = 'icover';
  cover.innerHTML = `<div class="face front"><img alt="" src="${img('I01', tier)}">
      <div class="ilock"><img class="lc" alt="" src="${img('I03', tier)}"><img class="lo" alt="" src="${img('I04', tier)}"></div>
      <img class="ikey" alt="" src="${img('I05', tier)}"></div>
    <div class="face back"><img alt="" src="${img('I02', tier)}"></div>
    <div class="ispine" style="background-image:url('${img('I06', tier)}')"></div>`;
  book.appendChild(cover);
  // torn-paper title words on the left leaf
  const words = document.createElement('div');
  words.className = 'iwords';
  words.innerHTML = WORDS.map(([c, col, row], k) => `<img alt="" data-k="${k}" src="${img(c, tier)}" style="--c:${col};--r:${row}">`).join('');
  book.appendChild(words);
  // dust along the cover's opening edge
  const dust = document.createElement('div'); dust.className = 'idust'; sheet(dust, 'I12', tier, 3); book.appendChild(dust);
  // the storm, in screen space
  const fx = document.createElement('div');
  fx.id = 'intro'; fx.setAttribute('aria-hidden', 'true');
  fx.innerHTML = `<div class="idim"></div><div class="irain"></div><img class="iflash" alt="" src="${img('I13', tier)}">
    <div class="isp web" style="background-image:url('${img('hw/web-corner', tier)}')"></div>
    <div class="isp spider" style="background-image:url('${img('hw/spider', tier)}')"></div>
    <div class="isp candles" style="background-image:url('${img('hw/candle-cluster', tier)}')"></div>
    <div class="isp cat"></div>
    <div class="ikiro">${ghostSVG({ size: 130 })}</div>
    <div class="iminis">${['pumpkin', 'vampire', 'bat', 'sheet', null].map((c) => `<div class="imini">${ghostSVG({ size: 54, cauldron: false, hat: c ? null : '#6b3fc4', costume: c })}</div>`).join('')}</div>
    <div class="isign">${kiroweenSVG({ width: 300 })}</div>`;
  document.getElementById('stage').appendChild(fx);
  fx.querySelector('.irain').style.backgroundImage = `url("${img('I15', tier)}")`;
  sheet(fx.querySelector('.cat'), 'hw/cat', tier, 3);
  els = { cover, words, dust, fx, html, wordImgs: [...words.querySelectorAll('img')], lc: cover.querySelector('.lc'), lo: cover.querySelector('.lo'),
    lock: cover.querySelector('.ilock'), key: cover.querySelector('.ikey'), rain: fx.querySelector('.irain'), flash: fx.querySelector('.iflash'),
    kiro: fx.querySelector('.ikiro'), minis: [...fx.querySelectorAll('.imini')], sign: fx.querySelector('.isign'),
    dim: fx.querySelector('.idim'), cat: fx.querySelector('.cat'), spider: fx.querySelector('.spider') };
  // touching the sound ribbons starts the audio without skipping the show
  const skip = (e) => { if (e && e.target && e.target.closest && e.target.closest('.ribbon')) return; skipNow(); };
  // only a deliberate wheel / key / scroll skips; a tap never silently advances the show
  for (const ev of ['wheel', 'keydown']) addEventListener(ev, skip, { passive: true });
  addEventListener('scroll', () => { if (scrollY > 4) skipNow(); }, { passive: true });
  return true;
}

export function skipNow() {
  if (!I.active || I.T >= SKIP_TO) return;
  I.T = SKIP_TO; I.prevT = SKIP_TO; I.skipped = true;
}

// returns { copy: 0..1 title/copy visibility } while active, or null when finished
export function update(now, Audio) {
  if (!I.active) return null;
  const dt = Math.min(0.1, (now - I.last) / 1000); I.last = now;
  I.T += dt;
  const T = I.T;
  // audio cues on forward crossings only (skipped beats stay silent)
  for (const [t, kind, key] of CUES) {
    if (I.prevT < t && T >= t && Audio && Audio.Voice.isReady()) {
      if (kind === 'sfx') Audio.Voice.sfx(key, { gain: key === 'rain-window' ? 0.5 : 0.9 });
      else Audio.Voice.line(key, { skipIfBusy: true });
    }
  }
  I.prevT = T;
  // cover: knocks (beat 3), lock (5), opening (6)
  const knock = [3.4, 3.75, 4.1].reduce((m, t) => Math.max(m, Math.max(0, 1 - Math.abs(T - t) / 0.12)), 0);
  const open = ease(seg(T, 8.3, 11.0));
  const ang = -180 * open;
  els.cover.style.transform = `translateZ(${(3 + knock * 7).toFixed(1)}px) rotateY(${ang.toFixed(2)}deg)`;
  const keyIn = ease(seg(T, 5.5, 6.6)), keyTurn = ease(seg(T, 7.0, 7.6));
  els.key.style.transform = `translateX(${((1 - keyIn) * 520).toFixed(0)}px) rotateX(${(keyTurn * 90).toFixed(1)}deg)`;
  els.key.style.opacity = T > 5.4 ? 1 : 0;
  const opened = T >= 7.7;
  els.lc.style.opacity = opened ? 0 : 1; els.lo.style.opacity = opened ? 1 : 0;
  const rattle = T > 7.6 && T < 8.2 ? Math.sin((T - 7.6) * 60) * 2 * (1 - (T - 7.6) / 0.6) : 0;
  els.lock.style.transform = `rotate(${rattle.toFixed(2)}deg) translateY(${opened ? 10 : 0}px)`;
  if (T > 9.0) els.html.classList.remove('intro-closed');
  els.cover.style.opacity = (1 - seg(T, 11.0, 11.6)).toFixed(3);
  els.cover.style.visibility = T > 11.6 ? 'hidden' : 'visible';
  // the Kiro ghost floats in with the key, turns it, waves, and floats off
  if (T > 4.6 && T < 9.6) {
    const kr = els.key.getBoundingClientRect();
    const inA = ease(seg(T, 4.6, 5.5)), outA = ease(seg(T, 8.0, 9.4)), wave = T > 7.6 && T < 8.4 ? Math.sin((T - 7.6) * 14) : 0;
    const gx = kr.right - 40 + (1 - inA) * 260, gy = kr.top - 120 - outA * 220 + Math.sin(T * 2.2) * 6;
    els.kiro.style.transform = `translate(${gx.toFixed(0)}px, ${gy.toFixed(0)}px) rotate(${(wave * 8).toFixed(1)}deg)`;
    els.kiro.style.opacity = (inA * (1 - outA)).toFixed(3);
  } else els.kiro.style.opacity = 0;
  // ...and its mini ghosts tumble out of the opening book onto the desk
  const cr = els.dust.getBoundingClientRect(), vw = innerWidth, vh = innerHeight;
  els.minis.forEach((m, k) => {
    const u = ease(seg(T, 9.3 + k * 0.18, 10.6 + k * 0.18));
    const x0 = cr.left + cr.width * 0.3, y0 = cr.top + cr.height * 0.4;
    const x1 = vw * (0.12 + k * 0.17), y1 = vh * (0.82 - (k % 2) * 0.06);
    const x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * vh * 0.28;
    m.style.transform = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px) rotate(${((1 - u) * 540 * (k % 2 ? 1 : -1)).toFixed(0)}deg)`;
    m.style.opacity = (seg(T, 9.3 + k * 0.18, 9.5 + k * 0.18) * (1 - seg(T, 12.4, 13.4))).toFixed(3);
  });
  els.sign.style.opacity = (ease(seg(T, 11.0, 11.8)) * (1 - seg(T, 13.2, 14))).toFixed(3);
  els.sign.style.transform = `translate(-50%, ${((1 - ease(seg(T, 11.0, 11.8))) * -40).toFixed(0)}px) rotate(-3deg)`;
  // dust puffs along the opening edge
  const dp = seg(T, 9.2, 10.6);
  els.dust.style.opacity = (Math.sin(dp * Math.PI) * 0.9).toFixed(3);
  frame(els.dust, Math.min(2, Math.floor(dp * 3)));
  // title words rise like little flaps, settle, then hand over to the real lettering
  els.wordImgs.forEach((w, k) => {
    const up = ease(seg(T, 11.0 + 0.12 * k, 11.45 + 0.12 * k)) - ease(seg(T, 12.1 + 0.06 * k, 12.6 + 0.06 * k));
    w.style.transform = `rotateX(${(-70 * up).toFixed(1)}deg)`;
    w.style.opacity = (seg(T, 10.9 + 0.12 * k, 11.05 + 0.12 * k) * (1 - seg(T, 12.7, 13.2))).toFixed(3);
  });
  // storm
  let flash = 0;
  for (const [t, d] of FLASHES) if (T >= t && T < t + d) flash = 1;
  if (flash && !I.inFlash) I.flashLog.push(performance.now());
  I.inFlash = !!flash;
  els.flash.style.opacity = (flash * 0.35).toFixed(2);
  if (flash) frame(els.cat, 2); else frame(els.cat, [0, 0, 0, 1, 1, 0][Math.floor(T * 1.5) % 6]);
  const stormA = 1 - seg(T, 12.0, 14.0);
  els.rain.style.opacity = (0.22 * stormA).toFixed(3);
  els.rain.style.backgroundPosition = `${(-T * 110).toFixed(0)}px ${(T * 220).toFixed(0)}px`;
  els.dim.style.opacity = (0.38 * (1 - seg(T, 10.5, 13.0))).toFixed(3);
  els.fx.style.opacity = stormA.toFixed(3);
  els.spider.style.transform = `translateY(${(Math.sin(T * 1.4) * 14).toFixed(1)}px)`;
  if (T >= END) { finish(); return null; }
  return { copy: seg(T, 12.6, 13.2), T };
}

function finish() {
  I.active = false;
  els.html.classList.remove('intro-on', 'intro-closed');
  for (const k of ['cover', 'words', 'dust', 'fx']) els[k] && els[k].remove();
}

export const state = () => ({ active: I.active, T: I.T, skipped: !!I.skipped, flashes: I.flashLog.slice() });
