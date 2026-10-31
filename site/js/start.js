// The start screen: how will you read tonight? Drawn objects, not UI buttons: a candle (with your hands,
// via the camera - recommended), a fingerprint (touch), a quill (mouse); a little bell toggles sound.
// The first tap only wakes the audio and lets the storyteller ask the question (t-choose, t-hands-rec);
// choosing the candle asks for the camera right there (t-cam). No camera preview here: the reader meets
// their own hand in the practice, on the real book, after the intro.

import Hands, * as HandsMod from './hands.js';
import { resolve, url } from './assets.js';

const KEY = 'lhotp.tutorial.v1';
const S = { active: false, mode: null, sound: true, events: [], spoke: false };
let root, els = {};
export const store = { get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }, set(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* private mode */ } } };
const ev = (m) => { S.events.push(m); if (S.events.length > 60) S.events.shift(); };

const CANDLE = `<svg viewBox="0 0 80 120" aria-hidden="true"><g stroke="#201D25" stroke-width="2.5" stroke-linejoin="round">
  <path class="flame" d="M40 8 C52 26 50 38 40 44 C30 38 28 26 40 8 Z" fill="#E7A13F"/><path d="M40 22 C45 30 44 36 40 40 C36 36 35 30 40 22Z" fill="#fff3c4" stroke="none"/>
  <path d="M28 46 h24 v58 h-24 Z" fill="#efe1bf"/><path d="M28 54 q6 8 0 16 M52 50 q-5 10 0 20" fill="none" stroke-width="1.5"/>
  <path d="M14 104 h52 l-6 10 h-40 Z" fill="#51445F"/></g></svg>`;
// a pointing finger (index up, the others curled), drawn in the same ink as the candle and the quill
const PRINT = `<svg viewBox="0 0 80 120" aria-hidden="true"><g stroke="#201D25" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">
  <path d="M33 62 V18 C33 10 45 10 45 18 V56 C45 50 56 50 56 57 V60 C57 54 67 55 67 62 V66 C68 61 77 62 77 69 V86 C77 104 66 112 52 112 H44 C34 112 27 106 22 97 L10 76 C6 69 14 63 20 69 L33 82 Z" fill="#efe1bf"/>
  <path d="M45 56 V68 M56 60 V70 M67 66 V74" fill="none" stroke-width="1.8"/>
  <path d="M36 22 q3 -3 6 0" fill="none" stroke-width="1.6"/>
  <path d="M39 4 v-0 M22 12 l-6 -5 M56 12 l6 -5" fill="none" stroke="#E7A13F" stroke-width="3"/></g></svg>`;
const QUILL = `<svg viewBox="0 0 80 120" aria-hidden="true"><g stroke="#201D25" stroke-width="2.4" stroke-linejoin="round">
  <path d="M60 8 C30 20 18 52 22 92 C40 70 58 40 60 8 Z" fill="#efe1bf"/><path d="M22 92 L14 112" stroke-width="3"/>
  <path d="M30 70 l12 -6 M34 56 l12 -8 M40 42 l10 -8" fill="none" stroke-width="1.4"/></g></svg>`;
const BELL = (on) => `<svg viewBox="0 0 60 60" aria-hidden="true"><g stroke="#201D25" stroke-width="2.4" stroke-linejoin="round">
  <path d="M30 8 C16 8 16 24 14 36 L10 44 H50 L46 36 C44 24 44 8 30 8 Z" fill="${on ? '#E7A13F' : '#8d8478'}"/><circle cx="30" cy="49" r="4" fill="#201D25"/>
  ${on ? '<path d="M6 20 q-4 8 0 16 M54 20 q4 8 0 16" fill="none"/>' : '<path d="M8 8 L52 52" stroke="#B64037" stroke-width="3"/>'}</g></svg>`;

export const state = () => ({ active: S.active, mode: S.mode, sound: S.sound, events: S.events.slice() });

export function show({ tier, Audio, onDone }) {
  S.active = true; S.done = onDone; S.Audio = Audio;
  const seen = store.get() === 'done';
  S.seen = seen;
  const G12 = resolve('G12');
  // the hands choice is the painted candle with its flame sheet (the drawn SVG is only a fallback)
  const pc = resolve('hw/candle'), pf = resolve('hw/flame');
  const candle = pc && pf ? `<span class="st-pc" aria-hidden="true"><img src="${url(pc, tier)}" alt="" width="128" height="384"><b style="background-image:url('${url(pf, tier)}')"></b></span>` : CANDLE;
  root = document.createElement('div');
  root.id = 'start';
  root.innerHTML = `
  <div class="st-card">
    ${G12 ? `<img class="st-title" alt="The Last House on the Page" src="${url(G12, tier)}" width="1536" height="640">` : '<h1 class="st-title">The Last House on the Page</h1>'}
    <p class="st-lead">How will you read tonight?</p>
    <div class="st-choices" role="group" aria-label="How to read">
      <button class="st-obj rec" data-mode="hands"><em class="st-rec">recommended</em>${candle}<span>With your hands</span><i>hold one up to the camera</i></button>
      <button class="st-obj" data-mode="touch">${PRINT}<span>With a finger</span><i>touch and swipe</i></button>
      <button class="st-obj" data-mode="mouse">${QUILL}<span>With a mouse</span><i>scroll, drag and click</i></button>
    </div>
    <div class="st-row"><button class="st-bell" aria-pressed="true" aria-label="Sound">${BELL(true)}</button><span class="st-small">Sound on</span>
      ${seen ? '<label class="st-small st-again"><input type="checkbox" id="stAgain"> show me how again</label>' : ''}</div>
    <p class="st-msg" hidden></p>
  </div>`;
  document.body.appendChild(root);
  if (!HandsMod.available()) { const h = root.querySelector('[data-mode="hands"]'); h.classList.add('off'); h.querySelector('i').textContent = 'needs a camera'; h.querySelector('.st-rec').remove(); }
  els = { card: root.querySelector('.st-card'), msg: root.querySelector('.st-msg'), bell: root.querySelector('.st-bell') };
  els.bell.addEventListener('click', () => {
    S.sound = !S.sound; els.bell.innerHTML = BELL(S.sound); els.bell.setAttribute('aria-pressed', String(S.sound));
    els.bell.nextElementSibling.textContent = S.sound ? 'Sound on' : 'Sound off';
    S.Audio.setVolume(S.sound ? 0.6 : 0);
  });
  // the first touch anywhere only wakes the sound and lets the storyteller ask
  root.addEventListener('pointerdown', (e) => {
    wake();
    if (!S.spoke && !e.target.closest('.st-obj')) speak(seen ? ['t-again'] : ['t-choose', 't-hands-rec']);
  });
  root.querySelectorAll('.st-obj').forEach((b) => b.addEventListener('click', () => choose(b.dataset.mode)));
}

function wake() {
  if (S.woke) return;
  S.woke = true; ev('audio unlocked');
  S.Audio.setVolume(S.sound ? 0.6 : 0); S.Audio.start();
  const r = document.querySelector('#sound'); if (r && S.sound) { r.value = 60; document.querySelector('#ribbon').classList.add('heard'); }
}
async function speak(keys) {
  S.spoke = true;
  for (let k = 0; k < 40 && !S.Audio.Voice.isReady(); k++) await wait(100);
  for (const key of keys) S.Audio.Voice.line(key, { skipIfBusy: false });
}

async function choose(mode) {
  if (S.mode) return;
  if (mode === 'hands' && !HandsMod.available()) return;
  wake();
  S.mode = mode; ev('choose ' + mode);
  root.querySelectorAll('.st-obj').forEach((b) => b.classList.toggle('chosen', b.dataset.mode === mode));
  const again = root.querySelector('#stAgain');
  const practice = !S.seen || !!(again && again.checked);
  if (mode === 'hands') {
    if (S.Audio.Voice.isReady()) S.Audio.Voice.stopVoice();
    speak(['t-cam']);
    els.msg.hidden = false; els.msg.textContent = 'Let the book see you: allow the camera.';
    await HandsMod.start({ phone: Math.min(innerWidth, innerHeight) < 600 });
    if (Hands.status !== 'on') {
      els.msg.textContent = Hands.status === 'denied' ? 'No camera, then. You can read with a finger instead.' : 'No camera found here. You can read with a finger instead.';
      ev('camera ' + Hands.status);
      S.mode = matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse';
      await wait(1800);
    }
  }
  finish(practice);
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function finish(practice) {
  ev('finish ' + S.mode + (practice ? ' +practice' : ''));
  S.active = false;
  root.classList.add('out');
  setTimeout(() => root.remove(), 700);
  S.done && S.done(S.mode, practice);
}
