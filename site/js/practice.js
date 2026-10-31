// The practice, on the real title spread right after the intro. The storyteller voices every step
// (t-* lines, one at a time through the voice queue) and the same plain words sit large on screen.
//   hands:  1 find your hand (t-hand-up / -pc -> "There you are", t-lost if it goes missing)
//           2 feel the pinch (t-pinch-try -> t-pinch-ok)
//   all:    3 raise the house (t-pull / t-pull-touch)
//           4 carry a little ghost to the candle on the page (t-grab / t-grab-touch)
//           5 turn the page (t-turn / t-turn-touch) -> t-done, and the story goes on from page 2
// Each step completes when it is really done; "skip" or 25 s of waiting moves on.

import Hands from './hands.js';
import * as Crowd from './crowd.js';
import * as Fx from './fx.js';
import { resolve, url } from './assets.js';
import { store } from './start.js';

const P = { active: false, step: null, steps: [], k: 0, events: [], t0: 0, mode: null };
const ev = (m) => { P.events.push(m); if (P.events.length > 80) P.events.shift(); };
let box, capEl, dotsEl, candle, Audio;

const phone = () => Math.min(innerWidth, innerHeight) < 600 || matchMedia('(pointer: coarse)').matches;
const WORDS = {
  hand: () => (phone() ? 'Place your phone on a flat surface, then hold your hand above the camera.' : 'Hold your hand up in front of the camera, palm open.'),
  touch: (m) => (m === 'mouse' ? 'Click anywhere on the page.' : 'Touch the page.'),
  pinch: () => 'Now pinch your fingers together… and let go.',
  raise: (m) => ({ hands: 'Pinch the paper and pull your hand back toward you.', touch: 'Touch the page and drag it upward.', mouse: 'Scroll down to raise the house.' }[m]),
  grab: (m) => ({ hands: 'Pinch the little ghost, carry it to the candle, and let go.', touch: 'Drag the little ghost to the candle.', mouse: 'Drag the little ghost to the candle.' }[m]),
  turn: (m) => ({ hands: 'Sweep your hand across, right to left (open, or pinching the page).', touch: 'Swipe the page to the left, or tap its edge.', mouse: 'Click the edge of the page.' }[m]),
};
const LINES = {
  hand: () => (phone() ? 't-hand-up' : 't-hand-up-pc'), pinch: () => 't-pinch-try', touch: () => null,
  raise: (m) => (m === 'hands' ? 't-pull' : 't-pull-touch'), grab: (m) => (m === 'hands' ? 't-grab' : 't-grab-touch'), turn: (m) => (m === 'hands' ? 't-turn' : 't-turn-touch'),
};

export const state = () => ({ active: P.active, step: P.step, k: P.k, steps: P.steps.slice(), events: P.events.slice(), mode: P.mode });
export const blocksTurn = () => P.active && P.step !== 'turn';
export const wantsCrowd = () => P.active && P.step === 'grab';
// the page the practice keeps the reader on (the title until the turn step, page 2 after it)
export const page = () => (P.active ? (P.steps.indexOf('turn') < P.k || (P.step === 'turn' && P.turned) ? 1 : 0) : -1);

function say(key) { if (Audio && Audio.Voice.isReady()) Audio.Voice.line(key, { skipIfBusy: false }); ev('say ' + key); }

export function begin({ mode, audio, tier, onDone }) {
  Audio = audio; P.mode = mode; P.onDone = onDone;
  P.steps = mode === 'hands' ? ['hand', 'pinch', 'raise', 'turn', 'grab'] : ['touch', 'raise', 'turn', 'grab'];
  // touch/mouse: the first step is just a touch, answered with a sparkle where the finger landed
  addEventListener('pointerdown', (e) => { if (P.active && P.step === 'touch' && !P.completing && !e.target.closest('#practice')) { Fx.bloom(e.clientX, e.clientY, [231, 161, 63], 1.4); good('t-found', 'There you are!'); } });
  P.active = true; P.k = -1;
  box = document.createElement('div');
  box.id = 'practice';
  box.innerHTML = `<p class="pr-cap"></p><div class="pr-dots">${P.steps.map(() => '<i></i>').join('')}</div><button class="pr-skip">skip ›</button>`;
  document.body.appendChild(box);
  capEl = box.querySelector('.pr-cap'); dotsEl = [...box.querySelectorAll('.pr-dots i')];
  box.querySelector('.pr-skip').addEventListener('click', () => { ev('skip ' + P.step); next(); });
  candle = document.createElement('div');
  candle.id = 'pcandle';
  const L = resolve('hw/candle-cluster');
  if (L) candle.style.backgroundImage = `url("${url(L, tier)}")`;
  candle.hidden = true;
  document.body.appendChild(candle);
  ev('begin ' + mode);
  next();
}

function next() {
  if (P.k >= 0) dotsEl[P.k] && dotsEl[P.k].classList.add('done');
  P.k++;
  if (P.k >= P.steps.length) return finish();
  P.step = P.steps[P.k]; P.t0 = performance.now(); P.ok = 0; P.lostSaid = 0;
  dotsEl.forEach((d, j) => d.classList.toggle('now', j === P.k));
  capEl.textContent = WORDS[P.step](P.mode);
  capEl.classList.remove('good');
  candle.hidden = P.step !== 'grab';
  const line = LINES[P.step](P.mode); if (line) say(line);
  ev('step ' + P.step);
}

function good(key, word) {
  if (P.completing) return;
  P.completing = true; ev('done ' + P.step);
  capEl.textContent = word; capEl.classList.add('good');
  if (key) say(key);
  if (Audio) Audio.play('chime');
  P.doneAt = performance.now();
  P.minHold = P.step === 'hand' ? 1800 : 900;
}
// the next step starts only once the storyteller has finished, plus a short beat
function advanceWhenQuiet(now) {
  if (!P.completing) return;
  const v = Audio && Audio.Voice.isReady() ? Audio.Voice.state() : { speaking: false, queued: 0 };
  if (now - P.doneAt < P.minHold) return;
  if (v.speaking || v.queued) { P.quietAt = 0; return; }
  P.quietAt = P.quietAt || now;
  if (now - P.quietAt > 600) { P.completing = false; P.quietAt = 0; next(); }
}

function finish() {
  P.active = false; P.step = null; ev('finish');
  store.set('done');
  capEl.textContent = 'You’re ready. The story begins.'; capEl.classList.add('good');
  say('t-done');
  candle.hidden = true;
  setTimeout(() => { box.classList.add('out'); setTimeout(() => { box.remove(); candle.remove(); }, 900); }, 2600);
  P.onDone && P.onDone();
}

// every frame, from the book: { i, p, pop, vw, vh, crowdEvents }
export function update(now, b) {
  if (!P.active) return;
  if (P.completing) { advanceWhenQuiet(now); return; }
  const T = (now - P.t0) / 1000;
  const s = P.step;
  // hands: if the hand goes missing for a while, ask for it again
  if (P.mode === 'hands' && s !== 'hand' && !Hands.present && now - (Hands.lastSeen || 0) > 3500 && now - P.lostSaid > 9000) {
    P.lostSaid = now; capEl.textContent = 'Where did you go? Show me your hand again.'; say('t-lost');
  } else if (P.mode === 'hands' && Hands.present && P.lostSaid && capEl.textContent.startsWith('Where')) capEl.textContent = WORDS[s](P.mode);
  if (s === 'hand') {
    if (Hands.present) { P.ok += 1; if (P.ok > 12) { Fx.bloom(Hands.x * b.vw, Hands.y * b.vh, [231, 161, 63], 1.4); good('t-found', 'There you are!'); } } else P.ok = 0;
  } else if (s === 'pinch') {
    if (Hands.pinch) good('t-pinch-ok', 'Good. Very good.');
  } else if (s === 'raise') {
    const done = P.mode === 'hands' ? (Hands.mode === 'grab' && b.pop > 0.65) : (b.i === 0 && b.p > 0.5);
    if (done) good('t-pinch-ok', 'Good. Very good.');
  } else if (s === 'grab') {
    // the candle stands on the page, well inside the safe area
    const at = Crowd.toScreen(0.9, 0.9);
    if (at) {
      const ch = Math.min(b.vh * 0.2, b.vw * 0.14, 150);
      candle.style.width = candle.style.height = ch + 'px';
      candle.style.transform = `translate(${(at[0] - ch / 2).toFixed(0)}px, ${(at[1] - ch).toFixed(0)}px)`;
      P.cx = at[0]; P.cy = at[1] - ch * 0.4;
    }
    for (const e of b.crowdEvents) {
      if (!/^(land|collapse) /.test(e.msg) || e.t < P.t0) continue;
      const c = Crowd.list().find((q) => !q.held && e.msg.endsWith(q.kind));
      const R = P.mode === 'hands' ? Math.max(170, b.vw * 0.18) : Math.max(120, b.vw * 0.12);
      if (c && P.cx && Math.hypot(c.x - P.cx, c.y - P.cy) < R) { good('t-pinch-ok', 'Good. Very good.'); break; }
    }
  } else if (s === 'turn') {
    if (b.i >= 1) { P.turned = true; good('t-pinch-ok', 'Good. Very good.'); }
  }
  if (T > 25 && !P.completing && s !== 'hand' && s !== 'touch') { ev('auto ' + s); next(); }
  if (T > 40 && !P.completing) { ev('auto ' + s); next(); }
}
