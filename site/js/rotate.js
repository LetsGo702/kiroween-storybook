// Landscape only. On a phone or tablet held upright the book does not open: a hand-drawn card asks the
// reader to turn it sideways, and the storyteller reads the same words once (t-rotate). When the device
// turns, the card fades and everything carries on from where it was. Where the browser allows it, the
// first touch also locks the screen to landscape.

const R = { shown: false, said: false, Audio: null, el: null, events: [] };
const ev = (m) => { R.events.push(m); if (R.events.length > 40) R.events.shift(); };

// an upright, touch-first screen (a narrow desktop window keeps the fallback layout instead)
export const portrait = () => innerWidth / innerHeight < 1.05 && (matchMedia('(pointer: coarse)').matches || innerWidth < 820);
export const blocked = () => R.shown;
export const state = () => ({ shown: R.shown, said: R.said, events: R.events.slice() });

const BOOK = `<svg class="rt-art" viewBox="-130 -130 260 260" aria-hidden="true">
  <defs><filter id="rtRough"><feTurbulence type="fractalNoise" baseFrequency=".04" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="3.2"/></filter></defs>
  <g class="rt-phone" filter="url(#rtRough)">
    <rect x="-46" y="-86" width="92" height="172" rx="14" fill="#1e1619" stroke="#2a1d20" stroke-width="4"/>
    <rect x="-38" y="-72" width="76" height="140" rx="4" fill="#efe1c0"/>
    <g class="rt-book">
      <path d="M-30 18 L0 26 L30 18 L30 -6 L0 2 L-30 -6 Z" fill="#e9d9b5" stroke="#3a2622" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M0 2 L0 26" stroke="#3a2622" stroke-width="2"/>
      <path d="M-14 -4 L-14 -22 L-6 -30 L2 -22 L2 -2 M6 -1 L6 -16 L12 -22 L18 -16 L18 2" fill="#3a2622" fill-opacity=".85" stroke="#2a1d20" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="-8" cy="-14" r="2.2" fill="#E7A13F"/><circle cx="12" cy="-10" r="1.8" fill="#E7A13F"/>
      <path d="M-24 -40 q6 -10 12 0 q-2 6 -6 4 q-4 2 -6 -4z" fill="#f6efe2" stroke="#3a2622" stroke-width="1.6"/>
    </g>
    <circle cx="0" cy="77" r="4" fill="#3a2622"/>
  </g>
  <g class="rt-arrow" fill="none" stroke="#E7A13F" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" filter="url(#rtRough)">
    <path d="M78 -60 A100 100 0 0 1 98 28"/><path d="M84 18 L98 32 L110 14"/>
  </g>
</svg>`;

export function mount({ Audio }) {
  R.Audio = Audio;
  const el = (R.el = document.createElement('div'));
  el.id = 'rotate';
  el.setAttribute('role', 'alertdialog');
  el.setAttribute('aria-label', 'Turn your phone sideways! The book only opens that way!');
  el.innerHTML = `<div class="rt-card">${BOOK}<p class="rt-big">Turn your phone sideways!</p><p class="rt-small">The book only opens that way!</p></div>`;
  el.hidden = true;
  document.body.appendChild(el);
  // the first touch: wake the sound so the storyteller can say it, and ask for landscape where allowed
  el.addEventListener('pointerdown', () => { wake(); say(); lock(true); });
  const check = () => update();
  addEventListener('resize', check);
  if (screen.orientation) screen.orientation.addEventListener('change', check);
  addEventListener('orientationchange', check);
  update();
}

function update() {
  const want = portrait();
  if (want === R.shown) return;
  R.shown = want;
  document.documentElement.classList.toggle('rotate', want);
  ev(want ? 'show' : 'hide');
  if (want) { R.el.hidden = false; requestAnimationFrame(() => R.el.classList.add('in')); say(); }
  else { R.el.classList.remove('in'); setTimeout(() => { if (!R.shown) R.el.hidden = true; }, 600); }
}

function wake() {
  const A = R.Audio; if (!A) return;
  if (!A.on) { A.setVolume(0.6); A.start(); }
}
// once per visit, and only while the card is up (it can wait for the sound to wake)
async function say() {
  const A = R.Audio;
  if (R.said || !A || !A.on) return;
  for (let k = 0; k < 40 && !A.Voice.isReady(); k++) await new Promise((r) => setTimeout(r, 100));
  if (R.said || !R.shown || !A.Voice.isReady()) return;
  R.said = true; ev('say t-rotate');
  A.Voice.line('t-rotate', { skipIfBusy: false });
}

// Ask the browser to hold landscape (Android Chrome needs fullscreen for it; iOS has no lock at all).
export async function lock(allowFullscreen) {
  const o = screen.orientation;
  if (!o || !o.lock) return false;
  try { await o.lock('landscape'); ev('locked'); return true; } catch (e) { /* needs fullscreen, or not supported */ }
  if (!allowFullscreen || !portrait() || document.fullscreenElement || !document.documentElement.requestFullscreen) return false;
  try {
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    await o.lock('landscape'); ev('locked (fullscreen)'); return true;
  } catch (e) { ev('lock unavailable'); return false; }
}
