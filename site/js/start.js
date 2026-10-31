// The start screen and the three-step practice, before the intro.
// Drawn objects, not buttons-that-look-like-buttons: a candle (read with your hands, via the camera),
// a fingerprint (touch) and a quill (mouse); a little bell toggles sound. Choosing the candle asks for
// the camera right there and shows a tiny live preview of the tracked hand. Then a practice page:
//   1. raise a pop-up   (hands: pinch it and pull your hand back / touch & mouse: drag it upward)
//   2. turn the page    (hands: pinch the page and sweep / touch: swipe left or tap the page edge / mouse: click the page edge)
//   3. move a character (pick the little ghost up and drop it by the candle)
// Each step finishes when it is actually done; waiting 20 s or tapping "skip" moves on. Done once, a
// returning reader can go straight in (and can ask to be shown again).

import Hands, * as HandsMod from './hands.js';
import { drawGhost, CONNECT } from './hands.js';
import { ghostSVG, kiroweenSVG } from './kiro.js';
import { resolve, url } from './assets.js';

const KEY = 'lhotp.tutorial.v1';
const S = { active: false, mode: null, step: 0, sound: true, done: null, events: [], stepT: 0, raise: 0, flip: 0 };
let root, els = {};
const store = { get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }, set(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* private mode */ } } };
const ev = (m) => { S.events.push(m); if (S.events.length > 60) S.events.shift(); };

const CANDLE = `<svg viewBox="0 0 80 120" aria-hidden="true"><g stroke="#201D25" stroke-width="2.5" stroke-linejoin="round">
  <path class="flame" d="M40 8 C52 26 50 38 40 44 C30 38 28 26 40 8 Z" fill="#E7A13F"/><path d="M40 22 C45 30 44 36 40 40 C36 36 35 30 40 22Z" fill="#fff3c4" stroke="none"/>
  <path d="M28 46 h24 v58 h-24 Z" fill="#efe1bf"/><path d="M28 54 q6 8 0 16 M52 50 q-5 10 0 20" fill="none" stroke-width="1.5"/>
  <path d="M14 104 h52 l-6 10 h-40 Z" fill="#51445F"/></g></svg>`;
const PRINT = `<svg viewBox="0 0 80 120" aria-hidden="true"><g fill="none" stroke="#201D25" stroke-width="2.4" stroke-linecap="round">
  ${[0, 1, 2, 3, 4, 5].map((k) => `<path d="M${22 + k * 3} ${80 - k * 2} C${18 + k * 3} ${40 - k * 4}, ${62 - k * 3} ${40 - k * 4}, ${58 - k * 3} ${80 - k * 2}"/>`).join('')}
  <path d="M30 96 q10 10 20 0" /></g></svg>`;
const QUILL = `<svg viewBox="0 0 80 120" aria-hidden="true"><g stroke="#201D25" stroke-width="2.4" stroke-linejoin="round">
  <path d="M60 8 C30 20 18 52 22 92 C40 70 58 40 60 8 Z" fill="#efe1bf"/><path d="M22 92 L14 112" stroke-width="3"/>
  <path d="M30 70 l12 -6 M34 56 l12 -8 M40 42 l10 -8" fill="none" stroke-width="1.4"/></g></svg>`;
const BELL = (on) => `<svg viewBox="0 0 60 60" aria-hidden="true"><g stroke="#201D25" stroke-width="2.4" stroke-linejoin="round">
  <path d="M30 8 C16 8 16 24 14 36 L10 44 H50 L46 36 C44 24 44 8 30 8 Z" fill="${on ? '#E7A13F' : '#8d8478'}"/><circle cx="30" cy="49" r="4" fill="#201D25"/>
  ${on ? '<path d="M6 20 q-4 8 0 16 M54 20 q4 8 0 16" fill="none"/>' : '<path d="M8 8 L52 52" stroke="#B64037" stroke-width="3"/>'}</g></svg>`;
const HOUSE = `<svg viewBox="0 0 120 130" aria-hidden="true"><g stroke="#201D25" stroke-width="3" stroke-linejoin="round">
  <path d="M10 128 V54 L32 30 L46 44 L60 8 L76 44 L90 30 L110 54 V128 Z" fill="#2c2733"/><rect x="48" y="60" width="24" height="22" fill="#E7A13F"/>
  <path d="M60 60 V128" stroke="#B64037" stroke-width="2"/><path d="M50 128 V100 q10 -10 20 0 V128" fill="#54716C"/></g></svg>`;

export function needed() { return true; }
export const state = () => ({ active: S.active, mode: S.mode, step: S.step, sound: S.sound, events: S.events.slice() });

export function show({ tier, coarse, Audio, onDone }) {
  S.active = true; S.done = onDone; S.Audio = Audio;
  const seen = store.get() === 'done';
  const G12 = resolve('G12');
  root = document.createElement('div');
  root.id = 'start';
  root.innerHTML = `
  <div class="st-card">
    <div class="st-kw">${kiroweenSVG({ width: 190 })}</div>
    ${G12 ? `<img class="st-title" alt="The Last House on the Page" src="${url(G12, tier)}" width="1536" height="640">` : '<h1 class="st-title">The Last House on the Page</h1>'}
    <p class="st-lead">A pop-up book you open with your hands. How would you like to read it?</p>
    <div class="st-choices" role="group" aria-label="How to read">
      <button class="st-obj" data-mode="hands">${CANDLE}<span>With your hands<br><i>hold one up to the candle (camera)</i></span></button>
      <button class="st-obj" data-mode="touch">${PRINT}<span>By touch<br><i>swipe and drag the paper</i></span></button>
      <button class="st-obj" data-mode="mouse">${QUILL}<span>With a mouse<br><i>scroll, drag, click</i></span></button>
    </div>
    <div class="st-row"><button class="st-bell" aria-pressed="true" aria-label="Sound">${BELL(true)}</button><span class="st-small">Sound on</span>
      ${seen ? '<label class="st-small st-again"><input type="checkbox" id="stAgain"> show me how again</label>' : ''}</div>
    <div class="st-cam" hidden><canvas width="160" height="120"></canvas><p class="st-small st-camtext">Looking for your hand…</p></div>
  </div>
  <div class="st-tut" hidden>
    <p class="st-step"></p>
    <div class="st-stage">
      <div class="st-book"><div class="st-leaf l"></div><div class="st-leaf r"><div class="st-house">${HOUSE}</div><div class="st-edge" aria-hidden="true"></div></div>
        <div class="st-flip"><div class="st-flipf"></div><div class="st-flipb"></div></div></div>
      <div class="st-candle">${CANDLE}</div>
      <div class="st-ghost">${ghostSVG({ size: 64, cauldron: false })}</div>
    </div>
    <p class="st-how"></p>
    <button class="st-skip">skip ›</button>
    <canvas class="st-fx"></canvas>
  </div>`;
  document.body.appendChild(root);
  if (coarse) root.querySelector('[data-mode="touch"]').classList.add('suggest'); else root.querySelector('[data-mode="mouse"]').classList.add('suggest');
  if (!HandsMod.available()) { const h = root.querySelector('[data-mode="hands"]'); h.classList.add('off'); h.querySelector('i').textContent = 'needs a camera (not available here)'; }
  els = { card: root.querySelector('.st-card'), tut: root.querySelector('.st-tut'), step: root.querySelector('.st-step'), how: root.querySelector('.st-how'),
    stage: root.querySelector('.st-stage'), house: root.querySelector('.st-house'), flip: root.querySelector('.st-flip'), edge: root.querySelector('.st-edge'),
    ghost: root.querySelector('.st-ghost'), candle: root.querySelector('.st-candle'), cam: root.querySelector('.st-cam'), camCv: root.querySelector('.st-cam canvas'),
    camText: root.querySelector('.st-camtext'), fx: root.querySelector('.st-fx'), bell: root.querySelector('.st-bell') };
  els.bell.addEventListener('click', () => {
    S.sound = !S.sound; els.bell.innerHTML = BELL(S.sound); els.bell.setAttribute('aria-pressed', String(S.sound));
    els.bell.nextElementSibling.textContent = S.sound ? 'Sound on' : 'Sound off';
  });
  root.querySelectorAll('.st-obj').forEach((b) => b.addEventListener('click', () => choose(b.dataset.mode, seen)));
  root.querySelector('.st-skip').addEventListener('click', () => next('skip'));
  requestAnimationFrame(loop);
}

async function choose(mode, seen) {
  if (S.mode) return;
  if (mode === 'hands' && !HandsMod.available()) return;
  S.mode = mode; ev('choose ' + mode);
  if (S.sound) { S.Audio.setVolume(0.6); S.Audio.start(); const r = document.querySelector('#sound'); if (r) { r.value = 60; document.querySelector('#ribbon').classList.add('heard'); } }
  root.querySelectorAll('.st-obj').forEach((b) => b.classList.toggle('chosen', b.dataset.mode === mode));
  if (mode === 'hands') {
    els.cam.hidden = false;
    await HandsMod.start({ phone: Math.min(innerWidth, innerHeight) < 600 });
    if (Hands.status !== 'on') {
      els.camText.textContent = Hands.status === 'denied' ? 'The candle was not allowed to see. Reading by touch instead.' : 'No camera found. Reading by touch instead.';
      ev('camera ' + Hands.status);
      S.mode = matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse';
      await wait(1600);
    } else {
      // wait (briefly) for a hand so the reader sees it work
      const t0 = performance.now();
      while (!Hands.present && performance.now() - t0 < 6000) await wait(100);
      els.camText.textContent = Hands.present ? 'There you are.' : 'Hold your hand up in front of the camera.';
      await wait(900);
    }
  }
  const again = root.querySelector('#stAgain');
  if (seen && !(again && again.checked)) { finish('returning'); return; }
  startTutorial();
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ------------------------------------------------------------------ tutorial
const TEXT = {
  hands: ['Pinch the little house and pull your hand back toward you.', 'Pinch the left page and sweep your hand to the left to turn it.', 'Pinch the ghost, carry it to the candle and let go.'],
  touch: ['Put your finger on the house and drag it upward.', 'Swipe the page to the left, or tap its outer edge.', 'Pick up the ghost, drag it to the candle and let go.'],
  mouse: ['Drag the house upward.', 'Click the page’s outer edge (or drag it left).', 'Drag the ghost to the candle and let go.'],
};
const HOW = ['Pop-ups rise when you lift them.', 'Pages turn like paper.', 'The book’s characters can be picked up and placed anywhere.'];

function startTutorial() {
  els.card.hidden = true; els.tut.hidden = false;
  S.step = 0; setStep(0);
  // pointer input on the practice page
  let drag = null;
  els.stage.addEventListener('pointerdown', (e) => {
    const t = e.target.closest('.st-house, .st-edge, .st-ghost, .st-leaf');
    if (!t) return;
    e.preventDefault(); els.stage.setPointerCapture(e.pointerId);
    drag = { kind: t.classList.contains('st-house') ? 'house' : t.classList.contains('st-ghost') ? 'ghost' : t.classList.contains('st-edge') ? 'edge' : 'page', x: e.clientX, y: e.clientY, r0: S.raise };
    if (drag.kind === 'edge' && S.step === 1) doFlip();
  });
  els.stage.addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (drag.kind === 'house' && S.step === 0) { S.raise = Math.max(0, Math.min(1, drag.r0 + (drag.y - e.clientY) / 120)); if (S.raise > 0.85) complete(); }
    if (drag.kind === 'ghost' && S.step === 2) placeGhost(e.clientX, e.clientY);
    if ((drag.kind === 'page' || drag.kind === 'house') && S.step === 1 && drag.x - e.clientX > 60) doFlip();
  });
  const up = () => { if (drag && drag.kind === 'ghost' && S.step === 2) dropGhost(); drag = null; };
  els.stage.addEventListener('pointerup', up); els.stage.addEventListener('pointercancel', up);
  // hands
  S.prevGrab = Hands.grabTest;
  Hands.grabTest = (sx, sy) => {
    const x = sx * innerWidth, y = sy * innerHeight;
    const hit = (el) => { const r = el.getBoundingClientRect(); return x > r.left - 30 && x < r.right + 30 && y > r.top - 30 && y < r.bottom + 30; };
    // as generous as the book itself: the pop-up side of the practice page, or anywhere near the ghost
    const br = els.stage.getBoundingClientRect(), g = els.ghost.getBoundingClientRect();
    if (S.step === 2 && Math.hypot(x - (g.left + g.width / 2), y - (g.top + g.height / 2)) < Math.max(160, innerWidth * 0.22)) return 'char';
    if (S.step === 0 && (hit(els.house) || x > br.left + br.width * 0.45)) return 'popup';
    return 'page';
  };
  S.offSwipe = (dir) => { if (S.active && S.step === 1 && dir > 0) doFlip(); };
  HandsMod.on('swipe', S.offSwipe);
  HandsMod.on('release', () => { if (S.active && S.step === 2 && S.carrying) { S.carrying = false; dropGhost(); } });
}

function setStep(k) {
  S.step = k; S.stepT = performance.now();
  const m = S.mode;
  els.step.innerHTML = `<b>${k + 1} of 3</b> &nbsp; ${TEXT[m][k]}`;
  els.how.textContent = HOW[k];
  els.house.style.visibility = k === 0 ? 'visible' : 'hidden';
  els.ghost.style.visibility = els.candle.style.visibility = k === 2 ? 'visible' : 'hidden';
  els.edge.classList.toggle('lit', k === 1);
  if (k === 2) { const r = els.stage.getBoundingClientRect(); S.gx = r.left + r.width * 0.3; S.gy = r.top + r.height * 0.55; }
  ev('step ' + (k + 1));
}

function complete() {
  if (S.completing) return;
  S.completing = true; ev('done step ' + (S.step + 1));
  S.Audio.play('fold2');
  setTimeout(() => { S.completing = false; next('done'); }, 700);
}
function next(why) {
  if (why === 'skip') ev('skip step ' + (S.step + 1));
  if (els.card && !els.card.hidden) { finish('skip-start'); return; }
  if (S.step < 2) setStep(S.step + 1); else finish('tutorial');
}
function doFlip() { if (S.flipping) return; S.flipping = true; els.flip.classList.add('on'); S.Audio.play('page'); const t0 = performance.now();
  const f = (now) => { S.flip = Math.min(1, (now - t0) / 700); if (S.flip < 1) requestAnimationFrame(f); else { S.flipping = false; complete(); setTimeout(() => { S.flip = 0; els.flip.classList.remove('on'); }, 800); } }; requestAnimationFrame(f); }
function placeGhost(x, y) { S.gx = x; S.gy = y; S.held = true; }
function dropGhost() {
  S.held = false;
  const c = els.candle.getBoundingClientRect();
  const zone = S.mode === 'hands' ? Math.max(180, innerWidth * 0.25) : Math.max(90, c.width);
  if (Math.hypot(S.gx - (c.left + c.width / 2), S.gy - (c.top + c.height / 2)) < zone) { S.Audio.play('chime'); complete(); }
  else S.Audio.play('fold');
}

function finish(why) {
  if (S.finished) return;
  S.finished = true;
  ev('finish ' + why);
  if (why === 'tutorial') store.set('done');
  if (S.prevGrab) Hands.grabTest = S.prevGrab;
  S.active = false;
  root.classList.add('out');
  setTimeout(() => root.remove(), 700);
  S.done && S.done(S.mode, why);
}

// ------------------------------------------------------------------ per frame: house, flip, ghost, hand preview
function loop() {
  if (!root.isConnected) return;
  requestAnimationFrame(loop);
  // live preview of the tracked hand while the camera starts
  if (!els.cam.hidden && Hands.video && Hands.video.videoWidth) {
    const g = els.camCv.getContext('2d'), W = els.camCv.width, H = els.camCv.height;
    g.save(); g.translate(W, 0); g.scale(-1, 1); g.drawImage(Hands.video, 0, 0, W, H); g.restore();
    if (Hands.present && Hands.lm) {
      g.strokeStyle = '#E7A13F'; g.lineWidth = 2; g.beginPath();
      for (const [a, b] of CONNECT) { g.moveTo(Hands.lm[a].x * W, Hands.lm[a].y * H); g.lineTo(Hands.lm[b].x * W, Hands.lm[b].y * H); }
      g.stroke(); g.fillStyle = '#fff3c4';
      for (const p of Hands.lm) { g.beginPath(); g.arc(p.x * W, p.y * H, 2.5, 0, 6.283); g.fill(); }
    }
  }
  if (els.tut.hidden) return;
  if (S.mode === 'hands' && S.step === 0) { S.raise = Math.max(S.raise * 0.92, Hands.mode === 'grab' ? Hands.pop : 0); if (Hands.mode === 'grab' && Hands.pop > 0.6) complete(); }
  if (S.mode === 'hands' && S.step === 2 && Hands.mode === 'carry') { S.carrying = true; placeGhost(Hands.x * innerWidth, Hands.y * innerHeight); }
  if (!S.held && !S.carrying && S.mode !== 'hands' || (S.mode === 'hands' && Hands.mode !== 'grab' && S.step === 0)) S.raise *= S.step === 0 && !S.completing ? 0.97 : 1;
  els.house.style.transform = `rotateX(${(-82 * S.raise).toFixed(1)}deg)`;
  els.flip.style.transform = `rotateY(${(-180 * S.flip).toFixed(1)}deg)`;
  els.ghost.style.transform = `translate(${(S.gx - 32).toFixed(0)}px, ${(S.gy - 50).toFixed(0)}px) rotate(${S.held ? Math.sin(performance.now() / 60) * 10 : 0}deg)`;
  // auto-advance if the reader waits
  if (performance.now() - S.stepT > 20000 && !S.completing) next('skip');
  // ghost hand over the practice page
  const cv = els.fx, vw = innerWidth, vh = innerHeight;
  if (cv.width !== vw) { cv.width = vw; cv.height = vh; }
  const g = cv.getContext('2d'); g.clearRect(0, 0, vw, vh);
  if (S.mode === 'hands') drawGhost(g, vw, vh, performance.now() / 1000);
}
