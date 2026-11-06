// The Last House on the Page — book engine.
// Native scroll is the single source of story position. Everything else
// (light, drag, tilt, time) is decoration layered on a pure timeline.

import * as Mem from './memory.js';
import { STORY, TITLE } from './story.js';
import { SPREADS, SECRETS } from './scenes.js';
import { SceneView, setStand } from './sceneview.js';
import { loadManifest, resolve, url } from './assets.js';
import { Audio } from './audio.js';
import { clamp, seg, ease, lerp, smooth } from './timeline.js';
import Hands, * as HandsMod from './hands.js';
import * as Fx from './fx.js';
import { placeholder } from './placeholders.js';
import * as Tear from './tear.js';
import * as Intro from './intro.js';
import { spritePieces } from './sprites.js';
import * as Crowd from './crowd.js';
import { readArt, overArt } from './arthit.js';
import { ghostSVG, kiroweenSVG } from './kiro.js';
import * as Start from './start.js';
import * as Practice from './practice.js';
import * as Rotate from './rotate.js';
import { manifest } from './assets.js';

const $ = (q) => document.querySelector(q);
const html = document.documentElement;
const stage = $('#stage'), rig = $('#rig'), book = $('#book'), scenesEl = $('#scenes');
// phones: the rig is wrapped in #rigw, which carries the CSS zoom that keeps iOS layer memory down (rigZoom)
const rigw = document.createElement('div'); rigw.id = 'rigw'; rig.parentNode.insertBefore(rigw, rig); rigw.appendChild(rig);
const copyEl = $('#copy'), pages = [...copyEl.querySelectorAll('.page')];
const marginEl = $('#margin');
const curlBack = $('#curlBack');
const curl = $('#curl'), curlPaper = $('.curl-paper'), lightEl = $('#light');
const enc = $('#enclosure'), sweep = $('#sweep'), turnShadow = $('#turnShadow');
const groundL = $('.groundL'), dust = $('#dust');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TURN = 0.82;
const coarsePointer = matchMedia('(pointer: coarse)').matches;
const warnEl = $('#warning'), idleEl = $('#idlehint'), stitchBox = $('#stitches');
// write one inline style only when it changed: an unchanged write still invalidates the element's style
const setIf = (el, prop, v) => { const k = '_s_' + prop; if (el[k] !== v) { el[k] = v; el.style[prop] = v; } };

const params = new URLSearchParams(location.search);
const st = {
  vw: innerWidth, vh: innerHeight, mode: 'wide', tier: 'desktop', k: 1,
  i: 0, p: 0, t: 0, lx: 0, ly: 0, lpx: 0, lpy: 0, tlx: 0, tly: 0, dx: 0, tdx: 0,
  lastPointer: -1e9, tilt: null, sections: [], scrollY: 0, lastScrollT: 0, touching: false,
  tween: null, knocks: [0, 0, 0], knockQueue: [], frameDts: [], low: false, glowRects: new Map(),
  copyKey: '', prevI: 0, prevP: 0, cueT: {}, prevTurn: 0, frame: 0,
};
if (params.has('low')) { st.low = true; html.classList.add('low'); }

// ------------------------------------------------------------------ paper texture (procedural, once)
function paperTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#e8d8b3'; g.fillRect(0, 0, 256, 256);
  const img = g.getImageData(0, 0, 256, 256), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * 18;
    d[i] += n; d[i + 1] += n; d[i + 2] += n * 0.9;
  }
  g.putImageData(img, 0, 0);
  g.globalAlpha = 0.05;
  for (let i = 0; i < 70; i++) {
    g.strokeStyle = Math.random() < 0.5 ? '#8a6b45' : '#fff8e6';
    const x = Math.random() * 256, y = Math.random() * 256, dx = (Math.random() - 0.5) * 30, dy = (Math.random() - 0.5) * 30;
    for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) {
      g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + dx, y + oy + dy); g.stroke();
    }
  }
  return `url(${c.toDataURL('image/jpeg', 0.82)})`;
}

// ------------------------------------------------------------------ story DOM (screen-reader copy + scroll length)
function buildStory() {
  const art = $('#story article');
  STORY.forEach((s, i) => {
    const sec = document.createElement('section');
    sec.id = 'spread-' + s.id;
    sec.setAttribute('aria-labelledby', 'h-' + s.id);
    sec.innerHTML = `<div class="sr-copy"><h2 id="h-${s.id}">${i === 0 ? TITLE.join(' ') : s.heading}</h2>` +
      s.paras.map((p) => `<p>${p}</p>`).join('') + `<p><em>${s.visual}</em></p>` + (s.margin ? `<p>${s.margin}</p>` : '') + '</div>';
    art.appendChild(sec);
    st.sections.push({ el: sec, top: 0, h: 0 });
  });
}

function copyHTML(i, mode) {
  const s = STORY[i];
  let h = '';
  if (i === 0) {
    const G = resolve('G12');
    h += G ? `<h2 class="title"><img alt="${TITLE.join(' ')}" width="1536" height="640" src="${url(G, st.tier)}"></h2>`
      : `<h2 class="title"><span>${TITLE[0]}</span><span>${TITLE[1]}</span></h2>`;
  }
  // each word is its own span: the passage being read inks in word by word, left to right
  h += s.paras.map((p, j) => `<p class="ink${j === s.paras.length - 1 ? ' last' : ''}" data-j="${j}">${p.split(' ').map((w) => `<span class="w">${w} </span>`).join('')}</p>`).join('');
  return h;
}
function marginHTML(i) {
  const s = STORY[i];
  // instructions are taught by the start practice; only the story's own marginal line remains (last page)
  let h = s.margin && i === 7 ? `<p>${s.margin}</p>` : '';
  if (i === 7) h += `<p class="cam">${st.found ? `You read ${st.found} of the 7 lines written in the dark.` : 'Seven lines were written in the dark. Hold your light closer.'}</p>`;
  return h;
}

function camLine() {
  return {
    off: 'Or hold your hand up to the candle.',
    loading: 'The candle is looking for your hand…',
    on: 'Pinch the pop-up and pull your hand back to raise it. Pinch the page and sweep to turn it.',
    denied: 'Then your finger will have to do.',
    unavailable: 'Then your finger will have to do.',
  }[Hands.status] || '';
}

// ------------------------------------------------------------------ scenes
const views = [];
function buildScenes() {
  SPREADS.forEach((def, i) => {
    if (def.enclosure) { views.push(null); return; }
    if (!params.has('nosprites')) def.pieces = [...def.pieces, ...spritePieces(def.id, manifest, { low: st.tier === 'phone' })];
    const v = new SceneView(def, i, { tier: st.tier, art: st.art });
    v.root.hidden = true;
    v.onFound = (g, r) => secretFound(r, g);
    scenesEl.appendChild(v.root);
    views.push(v);
  });
  // verso of each turning leaf shows the next book spread's left page
  views.forEach((v, i) => {
    if (!v) return;
    const n = nextBook(i);
    if (n == null) return;
    v.setVerso(`<div class="vcopy">${copyHTML(n).replace(/class="ink[^"]*"/g, (m, o) => m)}</div>`, views[n].groundLeftStyle());
  });
}
const nextBook = (i) => (i >= 7 ? null : i === 5 ? 7 : i === 6 ? 7 : i + 1);

function secretFound(r, g) {
  if (g && g.def) { const k = SECRETS.indexOf(g.def.secret); if (k >= 0) (st.foundSet ||= new Set()).add(k); }
  st.found = (st.found || 0) + 1;
  Audio.play('thread');
  Fx.bloom(r.x + r.w / 2, r.y + r.h / 2, [182, 64, 55], 0.8);
  Fx.crawl(r.x + r.w, r.y + r.h / 2, 3, 0);
  st.copyKey = '';
}

// ------------------------------------------------------------------ enclosure setup
function setupEnclosure() {
  const d = SPREADS[6];
  const L = Object.fromEntries(d.layers.map((l) => [l.kind, resolve(l.a)]));
  const img = (l, fallback) => (l ? url(l, st.tier) : fallback);
  const ph = async (shape, w, h, o) => placeholder(shape, w, h, o);
  (async () => {
    enc.querySelector('.w-img').src = img(L.world, await ph('outside', 1024, 512));
    enc.querySelector('.w-gate').style.backgroundImage = `url("${img(L.gate, await ph('gate', 768, 256))}")`;
    enc.querySelector('.w-nib-front').src = img(L.nib, await ph('nib', 256, 384, {}));
    enc.querySelector('.w-nib-back').src = img(resolve('07/nib-back') || L.nib, await ph('nib', 256, 384, {}));
    enc.querySelector('.wl').style.backgroundImage = `url("${img(L.wallL, await ph('wall', 384, 512, {}))}")`;
    enc.querySelector('.wr').style.backgroundImage = `url("${img(L.wallR, await ph('wall', 384, 512, { dark: true }))}")`;
    enc.querySelector('.roof').style.backgroundImage = `url("${img(L.roof, await ph('roofUnder', 768, 384))}")`;
  })();
  enc.querySelector('.box').appendChild(enc.querySelector('.loop'));
}

// ------------------------------------------------------------------ layout
function layout() {
  const vw = (st.vw = innerWidth), vh = (st.vh = innerHeight);
  // (a phone on its side is always the wide book, even the 667x375 / 640x360 ones)
  const tall = vw / vh < 1.05 || (vw < 700 && !(vw / vh > 1.3 && vh < 500));
  // short landscape (phones on their side): reading leaf at the left, the pop-up page framed on the right
  const short = !tall && (vh < 600 || vw / vh > 1.85);
  const side = false; // superseded: short landscape tilts the book up toward the reader instead
  html.classList.toggle('short', short);
  st.short = short;
  st.mode = tall ? 'tall' : side ? 'side' : 'wide';
  html.classList.toggle('tall', tall);
  html.classList.toggle('side', side);
  html.classList.toggle('wide', !tall && !side);
  let k, tx, ty;
  if (side) {
    st.tilt0 = 44;
    const panelW = Math.round(clamp(vw * 0.36, 250, 420));
    st.panelW = panelW;
    html.style.setProperty('--panelW', panelW + 'px');
    // the whole passage fits the side leaf: shrink the type a little before anything is cut off
    const probe = document.createElement('div');
    probe.className = 'page';
    probe.style.cssText = `position:absolute;visibility:hidden;left:16px;width:${panelW - 32}px;top:0;`;
    copyEl.appendChild(probe);
    let fsz = 15.5;
    for (; fsz > 12.5; fsz -= 0.5) {
      probe.style.fontSize = fsz + 'px'; probe.style.lineHeight = '1.38';
      let need = 0;
      for (let j = 0; j < STORY.length; j++) { probe.innerHTML = copyHTML(j); need = Math.max(need, probe.scrollHeight); }
      if (need <= vh - 34) break;
    }
    probe.remove();
    html.style.setProperty('--sideFs', fsz + 'px');
    const theatreW = vw - panelW;
    // the right leaf plus the height pop-ups rise into, with a margin all round for the ghost hand
    k = Math.min((theatreW * 0.8) / 1024, vh / 1650);
    tx = panelW + theatreW / 2 - 1536 * k;
    ty = vh * 0.66 - 560 * k;
    rig.style.perspectiveOrigin = '75% 45%';
  } else if (!tall) {
    // short landscape: the book is propped up toward the reader so the left page is tall enough to read
    st.tilt0 = short ? 26 : 48;
    setStand(Math.min(0.86, (st.tilt0 + 24) / 80));
    k = Math.min((vw * 0.92) / 2048, vh / 1420);
    tx = vw / 2 - 1024 * k;
    ty = vh * 0.66 - 560 * k;
    rig.style.perspectiveOrigin = '50% 45%';
  } else {
    st.tilt0 = 38;
    setStand(0.86);
    // the reading leaf is as tall as the longest spread needs (so no passage starts cut off), within limits
    const probe = document.createElement('div');
    probe.className = 'page';
    probe.style.cssText = 'position:absolute;visibility:hidden;left:18px;right:18px;top:0;';
    copyEl.appendChild(probe);
    let need = 0;
    for (let j = 0; j < STORY.length; j++) { probe.innerHTML = copyHTML(j); need = Math.max(need, probe.scrollHeight); }
    probe.remove();
    const panel = Math.round(clamp(need + 44, vh * 0.36, vh * 0.54));
    html.style.setProperty('--panel', panel + 'px');
    st.panel = panel;
    const theatre = vh - panel;
    k = Math.min((vw * 1.12) / 1024, (theatre * 0.98) / 1000);
    tx = vw / 2 - 1500 * k;
    ty = theatre * 0.6 - 560 * k;
    rig.style.perspectiveOrigin = '75% 45%';
  }
  st.k = k;
  const dh = vh * (tall ? 0.4 : 0.72), dw = dh * (tall ? 0.72 : 0.62);
  enc.style.setProperty('--dh', dh.toFixed(0) + 'px');
  enc.style.setProperty('--dw', dw.toFixed(0) + 'px');
  enc.style.setProperty('--depth', '640px');
  st.rigBase = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${k.toFixed(4)})`;
  rig.style.transform = st.rigBase;
  // scroll lengths
  let y = 0;
  st.sections.forEach((s, i) => {
    const len = (SPREADS[i].len || 2.2) * (tall ? 1.15 : 1);
    s.h = Math.round(len * vh);
    s.el.style.height = (s.h + (i === st.sections.length - 1 ? vh * 0.9 : 0)) + 'px';
    s.top = y;
    y += s.h;
  });
  st.end = y;
  book.style.transform = bookTransform(0, 0);
  st.cam = null;
  requestAnimationFrame(() => { computeFrames(); measure(); });
}

function bookTransform(lx, ly) {
  const tilt = st.tilt0 + ly * 2;
  return `rotateX(${tilt.toFixed(2)}deg) rotateY(${(lx * 2.5).toFixed(2)}deg)`;
}

// Measure every spread's fully open, fully pulled construction once per layout (invisible: done
// synchronously between frames) and derive the camera framing that keeps it inside the safe area.
function computeFrames() {
  const vw = st.vw, vh = st.vh, saveRig = rig.style.transform, saveBook = book.style.transform;
  rig.style.transform = st.rigBase; book.style.transform = bookTransform(0, 0);
  const leafR = $('#leafR').getBoundingClientRect(), leafL = $('#leafL').getBoundingClientRect();
  st.leafRbase = [leafR.left + leafR.width / 2, leafR.top + leafR.height / 2];
  st.probeBase = $('.probe').getBoundingClientRect(); st.titleBase = $('.probe-title').getBoundingClientRect();
  st.layoutGen = (st.layoutGen || 0) + 1;
  let safe;
  if (st.mode === 'wide') safe = st.short ? { l: 8, r: vw - 58, t: 6, b: vh - 40 } : { l: vw * 0.03, r: vw * 0.97, t: vh * 0.04, b: vh - 58 };
  else if (st.mode === 'side') safe = { l: st.panelW + 14, r: vw - 64, t: 10, b: vh - 34 };
  else safe = { l: 10, r: vw - 10, t: 12, b: vh - st.panel - 30 };
  const zmax = st.mode === 'wide' ? (st.short ? 2.2 : 1.3) : st.mode === 'side' ? 1.9 : 1.4;
  const lb = st.mode === 'wide' ? { l: Math.min(leafR.left, leafL.left), t: Math.min(leafR.top, leafL.top), r: leafR.right, b: Math.max(leafR.bottom, leafL.bottom) }
    : { l: leafR.left, t: leafR.top, r: leafR.right, b: leafR.bottom };
  // landscape phones: every spread rests at the same zoom, the open book filling the screen, so the page
  // never shrinks from one spread to the next; only pulling a tall pop-up up zooms out to fit it (pz/pox/poy)
  const lock = st.tier === 'phone' && st.mode === 'wide' && st.short && !params.has('nolock');
  const zLock = Math.min((safe.r - safe.l) / (lb.r - lb.l), (safe.b - safe.t) / (lb.b - lb.t)) * 0.94;
  const fit = (b) => {
    const z = clamp(Math.min((safe.r - safe.l) / (b.r - b.l), (safe.b - safe.t) / (b.b - b.t)), 0.45, zmax);
    return { z, ox: (safe.l + safe.r) / 2 - z * (b.l + b.r) / 2, oy: (safe.t + safe.b) / 2 - z * (b.t + b.b) / 2 };
  };
  st.frames = views.map((v) => {
    if (!v) return null;
    const wasHidden = v.root.hidden;
    v.root.hidden = false; v.root.style.transform = 'translateZ(0px)';
    const b = { ...lb };
    let rest = null;
    // the widest the construction ever gets: mid-unfold, the clue beat, open at rest, fully pulled
    for (const [pp, pop] of [[0.45, 0], [0.55, 0], [0.7, 0], [0.66, 1]]) {
      if (pop) rest = { ...b };
      v.update({ p: pp, pop, lx: 0, ly: 0, t: 0, k: 1, dx: 0, knocks: [0, 0, 0], knock: 0, dt: 0 });
      for (const el of v.root.querySelectorAll('.piece > .face.front > img.art:not(.shade), .piece > .face.front > .sheet')) {
        const q = el.getBoundingClientRect();
        if (q.width < 2 || q.height < 2) continue;
        b.l = Math.min(b.l, q.left); b.t = Math.min(b.t, q.top); b.r = Math.max(b.r, q.right); b.b = Math.max(b.b, q.bottom);
      }
    }
    v.root.hidden = wasHidden;
    const full = fit(b);
    if (!lock) return { ...full, pz: full.z, pox: full.ox, poy: full.oy, box: b, safe };
    // locked: the book centred across (only a spread whose resting pop-up stands far above the book, the
    // staircase house on 04, steps back far enough to show all of it); vertically the resting pop-ups
    // centred, kept below the top edge where there is room, the book's bottom edge at most 4% below the screen
    const z = Math.max(0.45, Math.min(zLock, (safe.b - safe.t - 6) / (rest.b - rest.t)));
    const ox = (safe.l + safe.r) / 2 - z * (lb.l + lb.r) / 2;
    const oy = Math.min(Math.max((safe.t + safe.b) / 2 - z * (rest.t + rest.b) / 2, safe.t + 6 - z * rest.t), safe.b + st.vh * 0.04 - z * lb.b);
    const pulled = full.z < z ? full : { z, ox, oy };
    return { z, ox, oy, pz: pulled.z, pox: pulled.ox, poy: pulled.oy, box: b, rest, safe };
  });
  rig.style.transform = saveRig; book.style.transform = saveBook;
  rigZoom();
}

// Phones: the book is laid out 2048x1024 and scaled down to ~0.3, and iOS rasterises 3D layers at their
// layout size x devicePixelRatio, so a page turn could ask for close to a gigabyte of layer memory and the
// tab was killed. #rigw zooms the whole rig (every length in it, its transform and perspective included,
// as descendants of the zoom) so the layers are laid out at about the size they are shown (sharp at 2x at
// the closest camera framing), and scale(1/zoom) on #rigw gives back exactly the same picture.
function rigZoom() {
  let Z = 1;
  if (st.tier === 'phone' && st.frames && !params.has('nozoom')) {
    const dpr = devicePixelRatio || 1, camMax = Math.max(1, ...st.frames.filter(Boolean).map((f) => f.z));
    Z = clamp(st.k * camMax * Math.min(dpr, 2) / dpr, 0.25, 1);
    if (Z > 0.92) Z = 1;
  }
  if (Z === (st.rz || 1)) return;
  st.rz = Z;
  rigw.style.zoom = Z < 1 ? Z.toFixed(5) : '';
  rigw.style.transform = Z < 1 ? `scale(${(1 / Z).toFixed(5)})` : '';
}

function measure() {
  const saved = book.style.transform;
  book.style.transform = bookTransform(0, 0);
  const r = $('.probe').getBoundingClientRect();
  const rtl = $('.probe-tl').getBoundingClientRect(), rtr = $('.probe-tr').getBoundingClientRect();
  st.copyL = rtl.left; st.copyW = rtr.left - rtl.left;
  const rt = $('.probe-title').getBoundingClientRect();
  const rc = $('.probe-corner').getBoundingClientRect();
  const rg = $('.probe-gutter').getBoundingClientRect();
  st.gutter = { x: rg.left, y: rg.top };
  book.style.transform = saved;
  st.copyRect = r; st.titleRect = rt;

  // the page-turn tabs sit on the outer edges of the pages, vertically centred, clear of every text
  const cs = st.mode === 'tall' ? 54 : clamp(rc.width * 0.5, 46, 80);
  curl.style.width = curl.style.height = cs + 'px';
  const mr = $('.leaf .q.mr').getBoundingClientRect(), ml = $('.leaf .q.ml').getBoundingClientRect();
  st.curlBox = { x: clamp(mr.left - cs * 0.45, 4, st.vw - cs - 4), y: clamp(mr.top - cs / 2, 50, st.vh - cs - 40) };
  curl.style.left = st.curlBox.x + 'px';
  curl.style.top = st.curlBox.y + 'px';
  st.backBox = { x: clamp(ml.left - cs * 0.55, 4, st.vw - cs - 4), y: clamp(ml.top - cs / 2, 50, st.vh - cs - 40) };
  st.tabSize = cs;
  // the last page's marginal line: lower right corner of the right page
  if (st.mode === 'wide') marginEl.style.cssText = `right:${Math.max(10, st.vw - rc.right + 10).toFixed(0)}px;top:${Math.min(st.vh - 48, rc.bottom + 6).toFixed(0)}px;`;
  else marginEl.style.cssText = `right:14px;top:${Math.min(st.vh - 50, st.vh - (st.panel || 0) - 46).toFixed(0)}px;`;
  clampMargin();
  const rb = $('#leafL').getBoundingClientRect(), rr = $('#leafR').getBoundingClientRect();
  const sb = $('#stitches');
  sb.style.left = ((rb.right + rr.left) / 2 - 90) + 'px';
  sb.style.top = (st.mode === 'tall' ? st.vh * 0.6 - 16 : Math.max(rb.bottom, rr.bottom) + 10) + 'px';
  curlBack.style.width = curlBack.style.height = cs + 'px';
  curlBack.style.left = st.backBox.x + 'px';
  curlBack.style.top = st.backBox.y + 'px';
  const rr2 = $('#leafR').getBoundingClientRect();
  st.leafC = { x: rr2.left + rr2.width / 2, y: rr2.top + rr2.height * 0.35 };
  st.glowDirty = true;
}

// keep the marginal hint fully on screen, whatever its length
function clampMargin() {
  marginEl.style.maxWidth = Math.max(160, st.vw * 0.5) + 'px';
  const r = marginEl.getBoundingClientRect();
  if (r.height && r.bottom > st.vh - 6) marginEl.style.top = Math.max(6, st.vh - 6 - r.height).toFixed(0) + 'px';
  if (r.width && r.left < 6) marginEl.style.right = Math.max(6, st.vw - 6 - r.width).toFixed(0) + 'px';
}

function placeCopy(i, card) {
  st.copyTf = null; st.copyA = null; st.copyM = null;  // cssText below drops the cached inline styles
  copyEl.classList.toggle('card', !!card && st.mode !== 'tall');
  if (st.mode === 'tall') { copyEl.style.cssText = ''; return; }
  if (card) {
    const w = Math.min(st.vw * 0.36, 520);
    copyEl.style.cssText = `left:${(st.vw * 0.04).toFixed(0)}px;top:auto;bottom:${(st.vh * 0.06).toFixed(0)}px;width:${w.toFixed(0)}px;height:auto;--fs:${clamp(st.vw / 75, 16, 21).toFixed(1)}px;font-size:var(--fs)`;
    return;
  }
  // the text area of the left page, as framed for this spread (layout once per spread and orientation)
  const f = (st.frames && st.frames[i]) || { z: 1 }, pb = st.probeBase, tb = st.titleBase;
  if (!pb) return;
  const z = f.z, top = i === 0 ? tb.top : pb.top;
  copyEl.classList.toggle('titlepage', i === 0);
  const fs = clamp(31 * 1.09 * st.k * z, st.short ? 15 : 18, 25);
  st.copyBox = { x: pb.left, y: top, w: pb.width * z, h: (pb.bottom - top) * z };
  copyEl.style.cssText = `left:0;top:0;width:${st.copyBox.w.toFixed(0)}px;height:${st.copyBox.h.toFixed(0)}px;font-size:${fs.toFixed(1)}px;`;
  if (i === 0) copyEl.querySelectorAll('.title').forEach((t) => (t.style.fontSize = Math.min(tb.height * z * 0.31, fs * 2.6).toFixed(0) + 'px'));
  // a passage that nearly fits is set a touch smaller instead of scrolling (once per spread; never below 88%,
  // and the title page always fits whole so its title is never scrolled away)
  // (the 1.3em end-gap only matters when the text scrolls: it lets the last line clear the torn border)
  const sc = pages[0], over = () => sc.scrollHeight - 1.3 * parseFloat(getComputedStyle(copyEl).fontSize) > sc.clientHeight + 1;
  const ti = i === 0 && sc.querySelector('.title img');
  for (let wq = 66; ti && over() && wq > 54; wq -= 3) ti.style.width = wq - 3 + '%';
  for (let f2 = fs, n = 0; over() && n < 12; n++) {
    const next = f2 - 0.5;
    if (next < fs * (i === 0 ? 0.9 : 0.94)) break;
    f2 = next; copyEl.style.fontSize = f2.toFixed(1) + 'px';
  }
  st.copyFs = parseFloat(copyEl.style.fontSize) || fs;
  positionCopy();
}
// follow the book (camera moves translate the text area; they never re-lay it out)
function positionCopy() {
  if (!st.copyBox || st.mode === 'tall' || copyEl.classList.contains('card')) return;
  const c = st.cam || { z: 1, ox: 0, oy: 0 };
  const x = c.ox + c.z * st.copyBox.x, y = c.oy + c.z * st.copyBox.y;
  const tf = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  if (tf !== st.copyTf) { st.copyTf = tf; copyEl.style.transform = tf; }
  // keep the words clear of the back tab on the page's outer edge (changes only when the tab moves)
  if (st.backBox && st.tabSize) {
    const pad = Math.round(Math.max(0, st.backBox.x + st.tabSize * 0.92 + 12 - x) / 4) * 4;
    if (pad !== st.copyPad) { st.copyPad = pad; pages[0].style.paddingLeft = pad + 'px'; }
  }
}

// ------------------------------------------------------------------ position
function locate(y) {
  const S = st.sections;
  for (let i = 0; i < S.length; i++) {
    const s = S[i];
    if (y < s.top + s.h || i === S.length - 1) return { i, p: clamp((y - s.top) / s.h) };
  }
  return { i: 0, p: 0 };
}

// ------------------------------------------------------------------ copy rendering
function setCopy(i, card, alpha, p) {
  const key = i + (card ? 'c' : '') + st.mode + ':' + st.layoutGen;
  if (st.copyKey !== key) {
    st.copyKey = key;
    pages[0].innerHTML = copyHTML(i);
    marginEl.innerHTML = card ? '' : marginHTML(i);
    clampMargin();
    placeCopy(i, card);
    st.inkEls = [...pages[0].querySelectorAll('p.ink')];
    st.inkWords = st.inkEls.map((e) => [...e.querySelectorAll('.w')]);
    st.inkShown = st.inkEls.map(() => 0);    // fraction of each passage inked so far (eased)
    st.inkRead = st.inkEls.map(() => 0);     // furthest it has ever been (never un-inks)
    st.inkSpread = i; st.textUserT = 0;
    pages[0].scrollTop = 0; st.copyTop = 0; st.copyM = null;
  }
  const ak = alpha.toFixed(3);
  if (ak !== st.copyA || card !== st.copyCard) {
    st.copyA = ak; st.copyCard = card;
    pages[0].style.opacity = ak; copyEl.style.opacity = card ? ak : ''; marginEl.style.opacity = ak;
  }
  positionCopy();
  const n = st.inkEls.length, now = performance.now();
  // what the storyteller is saying right now, and how far into it
  const vs = Audio.Voice.isReady() ? Audio.Voice.state() : null;
  let speakJ = -1, speakF = 0;
  if (vs && vs.speaking && vs.key && vs.key.startsWith(STORY[i].id + '.') && vs.dur) {
    speakJ = +vs.key.split('.')[1];
    // a little ahead of the voice, so the passage is fully inked before the clip ends
    speakF = clamp((vs.t - vs.start) / (vs.dur * 0.88));
  }
  // what the reader has opened or scrolled to
  // text-area geometry is read once per passage (and every second as a safety net), never every frame:
  // a layout read after this frame's style writes forced a full style + layout pass each frame
  const sc = pages[0];
  if (!st.copyM || st.frame - st.copyM.f > 60) {
    st.copyM = { f: st.frame, H: sc.clientHeight, SH: sc.scrollHeight, top: st.inkEls.map((e) => e.offsetTop), h: st.inkEls.map((e) => e.offsetHeight) };
    st.copyTop = sc.scrollTop;
  }
  const M = st.copyM, scrollBottom = st.copyTop + M.H;
  for (let j = 0; j < n; j++) {
    const th = 0.02 + (j / n) * 0.62;
    let target = j === 0 || reduced ? 1 : seg(p, th, th + 0.06);                    // opened by scroll or by hand
    if (st.textUserT && now - st.textUserT < 4000) {                                  // the reader scrolled the text itself
      if (M.top[j] + M.h[j] * 0.6 < scrollBottom) target = 1;
    }
    if (j < speakJ) target = 1;
    if (j === speakJ) target = Math.max(target, speakF);
    st.inkRead[j] = Math.max(st.inkRead[j], target);
    // ease toward it: word by word, quicker when the reader is scrolling
    const rate = st.textUserT && now - st.textUserT < 600 ? 2.2 : 1.1;
    st.inkShown[j] = Math.min(st.inkRead[j], st.inkShown[j] + rate * (1 / 60) + (st.inkRead[j] - st.inkShown[j]) * 0.08);
    if (j === speakJ) st.inkShown[j] = Math.max(st.inkShown[j], speakF);
    const words = st.inkWords[j], m = words.length, f = st.inkShown[j] * m;
    for (let k = 0; k < m; k++) {
      // eight steps per word: each change repaints the text layer, and the eye can't count more in a third of a second
      const o = Math.round((Math.round(clamp(f - k) * 8) / 8 * 0.72 + 0.28) * 100) / 100;
      if (words[k]._o !== o) { words[k]._o = o; words[k].style.opacity = o.toFixed(2); }
    }
  }
  // keep the passage being read in view (unless the reader is scrolling the text themselves)
  const focus = speakJ >= 0 ? speakJ : st.inkRead.reduce((a, v, j) => (v > 0.05 ? j : a), 0);
  if (M.SH - 1.3 * (st.copyFs || 16) > M.H + 2 && !(st.textUserT && now - st.textUserT < 2500)) {
    if (focus < M.top.length) {
      // the least scrolling that keeps it in view: its end near the bottom, never its start above the top
      const H = M.H, top = M.top[focus], bot = top + M.h[focus];
      let want = st.copyTop;
      if (bot > want + H - 6) want = bot - H + 6;
      if (top < want) want = top;
      want = clamp(want, 0, M.SH - H);
      const nt = st.copyTop + (want - st.copyTop) * 0.08;
      if (Math.abs(nt - st.copyTop) > 0.3) { st.textAuto = true; st.copyTop = nt; sc.scrollTop = nt; }
    }
  } else if (st.copyTop > 0 && M.SH - 1.3 * (st.copyFs || 16) <= M.H + 2 && !(st.textUserT && now - st.textUserT < 2500)) {
    // it fits now (the real font arrived after the fallback had overflowed): nothing may stay scrolled away
    st.textAuto = true; st.copyTop = 0; sc.scrollTop = 0;
  }
  // scrolled ahead of the storyteller: after a short settle, the voice jumps there (never overlapping)
  if (st.textUserT && now - st.textUserT > 1200 && now - st.textUserT < 1400 && speakJ >= 0) {
    const firstVisible = M.top.findIndex((t, j) => t + M.h[j] > st.copyTop + 4);
    if (firstVisible > speakJ && firstVisible > 0) Audio.Voice.jumpTo(STORY[i].id, firstVisible);
    st.textUserT = now - 1400;
  }
}

// ------------------------------------------------------------------ input
function onPointerMove(e) {
  st.lastPointer = performance.now();
  st.tlx = e.clientX; st.tly = e.clientY;
  if (st.drag && e.pointerId === st.drag.id) {
    st.tdx = clamp((e.clientX - st.drag.x) / (st.vw * 0.35), -1, 1);
  }
}
function initInput() {
  addEventListener('pointermove', onPointerMove, { passive: true });
  stage.addEventListener('pointerdown', (e) => {
    bloomAt(e.clientX, e.clientY);
    st.drag = { id: e.pointerId, x: e.clientX };
    st.touching = true;
    st.lastPointer = performance.now();
    st.tlx = e.clientX; st.tly = e.clientY;
  });
  const end = (e) => { if (st.drag && e.pointerId === st.drag.id) st.drag = null; st.touching = false; st.tdx = 0; };
  addEventListener('pointerup', end);
  addEventListener('pointercancel', end);
  // a held finger belongs to the book: no long-press menu (Android, and right-click on touch screens),
  // no text selection, and no Safari pinch-zoom that would knock the framing off the page
  const coarse = matchMedia('(pointer: coarse)').matches;
  addEventListener('contextmenu', (e) => { if (coarse || e.pointerType === 'touch' || st.touching) e.preventDefault(); });
  addEventListener('selectstart', (e) => e.preventDefault());
  addEventListener('gesturestart', (e) => e.preventDefault());
  addEventListener('touchstart', () => { st.touching = true; cancelTween(); }, { passive: true });
  addEventListener('touchend', () => { st.touching = false; st.lastScrollT = performance.now(); }, { passive: true });
  // a sideways finger swipe turns the page, in every reading mode (hands included): right-to-left = next
  addEventListener('touchstart', (e) => { const t = e.touches[0]; st.swipe0 = e.touches.length === 1 && !(e.target.closest && e.target.closest('#start, #practice .pr-skip, .ribbon, #curl, #curlBack, #rotate, a, button')) ? { x: t.clientX, y: t.clientY, t: performance.now() } : null; }, { passive: true });
  addEventListener('touchend', (e) => {
    const s0 = st.swipe0; st.swipe0 = null;
    if (!s0 || Crowd.heldOne() || st.charDrag != null || Start.state().active) return;
    const t = e.changedTouches[0], dx = t.clientX - s0.x, dy = t.clientY - s0.y;
    if (performance.now() - s0.t < 800 && Math.abs(dx) > Math.max(50, st.vw * 0.08) && Math.abs(dx) > Math.abs(dy) * 1.6) turnBy(dx < 0 ? 1 : -1);
  }, { passive: true });
  addEventListener('wheel', cancelTween, { passive: true });
  addEventListener('keydown', (e) => {
    cancelTween(); st.lastInput = performance.now();
    if (!e.target.closest('input,textarea') && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); turnBy(e.key === 'ArrowRight' ? 1 : -1); }
    if ((e.key === 'm' || e.key === 'M') && !e.target.closest('input,textarea')) {
      const r = $('#sound');
      r.value = +r.value > 0 ? 0 : 60;
      r.dispatchEvent(new Event('input'));
    }
  });
  addEventListener('scroll', () => { st.lastScrollT = performance.now(); }, { passive: true });

  // the page corner: drag it toward the gutter to turn pages yourself
  curl.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    cancelTween();
    curl.setPointerCapture(e.pointerId);
    st.curlDrag = { x: e.clientX, y: e.clientY, s: scrollY };
  });
  curl.addEventListener('pointermove', (e) => {
    if (!st.curlDrag) return;
    const d = (st.curlDrag.x - e.clientX) + (st.curlDrag.y - e.clientY) * 0.6;
    scrollTo(0, st.curlDrag.s + d * 2);
  });
  const cend = (e) => {
    // a tap, or a real drag of the corner toward the gutter, turns the page; a tiny wobble does nothing
    if (st.curlDrag && e && e.type === 'pointerup') { const d = Math.hypot(e.clientX - st.curlDrag.x, e.clientY - st.curlDrag.y); if (d < 6 || d > 40) { const from = st.curlDrag.s; st.curlDrag = null; scrollTo(0, from); turnBy(1); } }
    st.curlDrag = null; st.lastScrollT = performance.now();
  };
  // the left corner turns back
  curlBack.addEventListener('pointerdown', (e) => { e.stopPropagation(); cancelTween(); curlBack.setPointerCapture(e.pointerId); st.backDrag = { x: e.clientX, y: e.clientY, s: scrollY }; });
  curlBack.addEventListener('pointermove', (e) => { if (!st.backDrag) return; const d = (e.clientX - st.backDrag.x) + (st.backDrag.y - e.clientY) * 0.3; scrollTo(0, st.backDrag.s - d * 2); });
  const bend = (e) => {
    if (st.backDrag && e.type === 'pointerup') { const d = Math.hypot(e.clientX - st.backDrag.x, e.clientY - st.backDrag.y); if (d < 6 || d > 40) { const from = st.backDrag.s; st.backDrag = null; scrollTo(0, from); turnBy(-1); } }
    st.backDrag = null; st.lastScrollT = performance.now();
  };
  curlBack.addEventListener('pointerup', bend);
  curlBack.addEventListener('pointercancel', bend);
  curl.addEventListener('pointerup', cend);
  curl.addEventListener('pointercancel', cend);

  // the reader can scroll the page's text with a finger or the wheel
  pages[0].addEventListener('scroll', () => { st.copyTop = pages[0].scrollTop; if (st.textAuto) { st.textAuto = false; return; } st.textUserT = performance.now(); }, { passive: true });
  for (const evn of ['wheel', 'touchstart']) pages[0].addEventListener(evn, () => { st.textUserT = performance.now(); st.textAuto = false; }, { passive: true });
  // pick up a character with a finger or the mouse
  addEventListener('pointerdown', (e) => {
  // the page-turn tabs, the ribbons and links always win over a character standing near them
    if (e.target.closest && e.target.closest('#curl, #curlBack, .ribbon, a, button, #practice')) return;
    const c = Crowd.hit(e.clientX, e.clientY);
    if (!c) return;
    e.stopPropagation(); e.preventDefault();
    st.charDrag = e.pointerId; cancelTween();
    Crowd.pick(c, e.clientX, e.clientY, playCue, e.pointerType);
  }, { capture: true });
  addEventListener('pointermove', (e) => {
    if (st.charDrag === e.pointerId) { Crowd.move(e.clientX, e.clientY); return; }
    if (e.pointerType === 'mouse') stage.style.cursor = Crowd.hit(e.clientX, e.clientY) ? 'grab' : '';
  }, { passive: true });
  const charUp = (e) => { if (st.charDrag === e.pointerId) { st.charDrag = null; Crowd.drop(playCue); st.lastScrollT = performance.now(); } };
  addEventListener('pointerup', charUp, { capture: true });
  addEventListener('pointercancel', charUp, { capture: true });
  addEventListener('touchmove', (e) => { if (st.charDrag != null) e.preventDefault(); }, { passive: false });

  // hand tracking: invited by the title page, started by a tap on it
  stage.addEventListener('pointerup', () => {
    const { i, p } = locate(scrollY);
    const anywhere = params.has('debug') || params.has('cam');
    if (anywhere && Hands.status === 'off' && !st.camAsked && !params.has('nocam')) {
      st.camAsked = true;
      HandsMod.start({ phone: st.tier === 'phone' });
    }
  });
  HandsMod.on('status', () => { st.copyKey = ''; html.classList.toggle('hands', Hands.status === 'on'); });
  HandsMod.on('swipe', (dir) => { if (!Start.state().active) turnBy(dir); });
  HandsMod.on('release', () => { if (Crowd.heldOne() && st.charDrag == null) Crowd.drop(playCue); });
  HandsMod.on('lost', () => { if (Crowd.heldOne() && st.charDrag == null) Crowd.drop(playCue); });
  // what a pinch lands on, in order: the page-turn flap, the pop-up art, a character, then the book's regions.
  // Only the practice's "pinch the little ghost" step puts the characters first.
  Hands.grabTest = (sx, sy) => {
    const x = sx * st.vw, y = sy * st.vh, crowdFirst = Practice.wantsCrowd();
    const flap = crowdFirst ? null : flapAt(x, y);
    if (flap) return flap;
    const onArt = !crowdFirst && !!st.curView && overArt(readArt(st.curView.root), x, y);
    if (onArt) return 'popup';
    // the character glowing under the hand (index fingertip) for a moment is the one the pinch takes
    const ch = Crowd.hoveredFor(200) || Crowd.hit(x, y, 1.3);
    if (ch) { Crowd.pick(ch, x, y, playCue, 'hand'); return 'char'; }
    // generous: anywhere over the pop-up half of the book, including the air above it
    if (st.mode === 'tall') return y < st.vh * 0.7 ? 'popup' : 'page';
    if (st.mode === 'side') return x > st.panelW - 30 ? 'popup' : 'page';
    const r = $('#leafR').getBoundingClientRect();
    return x > r.left - r.width * 0.15 ? 'popup' : 'page';
  };
  HandsMod.on('pinch', () => { Audio.play('fold'); bloomAt(Hands.x * st.vw, Hands.y * st.vh, 1.3); });

  // tilt: decorative only, never requests permission
  addEventListener('deviceorientation', (e) => {
    if (e.gamma == null) return;
    st.tilt = { x: clamp(e.gamma / 25, -1, 1), y: clamp(((e.beta || 45) - 45) / 25, -1, 1), t: performance.now() };
  });

  // sound: first deliberate touch starts the paper; the ribbon sets volume
  const range = $('#sound');
  const ribbon = $('#ribbon');
  const vr = $('#voice');
  vr.addEventListener('input', () => { Audio.Voice.setVoiceVolume(vr.value / 100); $('#ribbonVoice').classList.toggle('heard', true); });
  range.addEventListener('input', () => {
    const v = range.value / 100;
    if (v > 0) Audio.start();
    Audio.setVolume(v);
    ribbon.classList.toggle('heard', v > 0);
  });
  const first = (e) => {
    if (e.target === range) return;
    removeEventListener('pointerup', first);
    removeEventListener('keydown', first);
    if (+range.value === 0) { range.value = 55; }
    Audio.setVolume(range.value / 100);
    Audio.start();
    ribbon.classList.add('heard');
  };
  addEventListener('pointerup', first);
  addEventListener('keydown', first);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) Audio.suspend(); else { Audio.resume(); last = performance.now(); }
  });
}

// ------------------------------------------------------------------ the book turns its own pages
function turnBy(dir) {
  if (Practice.blocksTurn()) return;
  const { i } = locate(scrollY);
  const S = st.sections;
  let to;
  if (dir > 0) { if (i >= 7) return; to = S[i + 1].top + 2; }
  else { if (i <= 0) to = 0; else to = S[i - 1].top + S[i - 1].h * 0.66; }
  st.tween = { from: scrollY, to, t0: performance.now(), dur: dir > 0 ? 1700 : 1200 };
}
function cancelTween() { st.tween = null; }
function maybeSelfTurn(now) {
  if (reduced || st.tween || st.touching || st.curlDrag || now - st.lastScrollT < 320 || Practice.blocksTurn()) return;
  const { i, p } = locate(scrollY);
  if (i >= 7 || p <= TURN) return;
  const t = (p - TURN) / (1 - TURN);
  if (t < 0.04 || t > 0.985) return;
  const S = st.sections[i];
  const to = t > 0.3 ? S.top + S.h + 1 : S.top + S.h * TURN;
  st.tween = { from: scrollY, to, t0: now, dur: 650 + 600 * Math.abs(to - scrollY) / (S.h * 0.18) };
}
function runTween(now) {
  const w = st.tween;
  if (!w) return;
  const t = clamp((now - w.t0) / w.dur);
  scrollTo(0, lerp(w.from, w.to, ease(t)));
  if (t >= 1) { st.tween = null; st.lastScrollT = now; }
}

// ------------------------------------------------------------------ knocks
function knock(at = 0) {
  if (st.gutter) setTimeout(() => Fx.crawl(st.gutter.x + st.vw * 0.12, st.gutter.y - st.vh * 0.08, 4), at + 700);
  const now = performance.now() + at;
  for (let j = 0; j < 3; j++) st.knockQueue.push(now + j * 340);
  setTimeout(() => Audio.play('knock'), at);
}
function updateKnocks(now, dt) {
  st.knocks = st.knocks.map((v) => Math.max(0, v - dt * 3.2));
  st.knockQueue = st.knockQueue.filter((t) => {
    if (now >= t) { const j = st.knocks.indexOf(Math.min(...st.knocks)); st.knocks[(st.kIdx = ((st.kIdx || 0) + 1) % 3)] = 1; return false; }
    return true;
  });
}

const PALETTE = [[231, 161, 63], [84, 113, 108], [81, 68, 95], [231, 161, 63], [84, 113, 108], [182, 64, 55], [182, 64, 55], [231, 161, 63]];
function bloomAt(x, y, size = 1) { const { i } = locate(scrollY); Fx.bloom(x, y, PALETTE[i], size); }

// ------------------------------------------------------------------ captions
// Only one corner or overlay caption at a time: practice caption > idle hint > ribbon note > margin whisper.
// The lower ones wait (fade out) while a higher one is showing.
const capEls = { idle: $('#idlehint'), notes: [...document.querySelectorAll('.ribbon-note')] };
function captions() {
  const pr = document.getElementById('practice');
  const on = {
    practice: !!pr && !pr.classList.contains('out'),
    idle: !!st.idleOn,
    ribbon: !html.classList.contains('starting') && capEls.notes.some((n) => { const r = n.parentElement; return !r.classList.contains('heard') && !(r.classList.contains('voice') && !html.classList.contains('sound-on')); }),
    margin: !!marginEl.textContent.trim() && +(marginEl.style.opacity || 1) > 0.05,
  };
  // the practice caption also outranks the page's own text where they meet (small phones)
  // (short phones): the page's top line is nudged down a few px to clear the caption; only a real collision hides it
  if (pr) {
    const a = pr.querySelector('.pr-cap').getBoundingClientRect(), b = copyEl.getBoundingClientRect();
    const pa = copyEl.querySelector('.page.a'), first = pa && pa.querySelector('.title, p.ink');
    // the title's ink (rotated) reaches a few px above the copy box; once the text is scrolled, the box is the edge
    const top = (first && pa.scrollTop < 2 ? Math.min(first.getBoundingClientRect().top, b.top) : b.top) - (st.capPush || 0);
    const need = a.right > b.left && a.left < b.right && a.top < b.bottom ? a.bottom + 6 - top : 0;
    const push = need > 0 && need <= 18 ? Math.ceil(need) : 0;
    if (push !== (st.capPush || 0)) { st.capPush = push; copyEl.style.translate = push ? `0 ${push}px` : ''; }
    copyEl.classList.toggle('cap-wait', need > 18);
  } else if (copyEl.classList.contains('cap-wait') || st.capPush) { copyEl.classList.remove('cap-wait'); st.capPush = 0; copyEl.style.translate = ''; }
  const order = ['practice', 'idle', 'ribbon', 'margin'], top = order.find((k) => on[k]);
  const key = (top || '') + capEls.notes.map((n) => +n.parentElement.classList.contains('heard')).join('') + html.classList.contains('sound-on');
  if (key === st.capTop) return;
  st.capTop = key;
  capEls.idle.classList.toggle('cap-wait', !!top && top !== 'idle');
  // one ribbon note at a time: the sound ribbon's first, the storyteller's ribbon's after it
  const firstNote = capEls.notes.find((n) => { const r = n.parentElement; return !r.classList.contains('heard') && !(r.classList.contains('voice') && !html.classList.contains('sound-on')); });
  for (const n of capEls.notes) n.classList.toggle('cap-wait', (!!top && top !== 'ribbon') || n !== firstNote);
  marginEl.classList.toggle('cap-wait', !!top && top !== 'margin');
}

// ------------------------------------------------------------------ frame
let last = performance.now();
const shown = new Set();
function showScene(v, on) {
  if (!v) return;
  if (on && v.root.hidden) { v.root.hidden = false; v.hydrate(); st.glowDirty = true; }
  if (!on && !v.root.hidden) v.root.hidden = true;
}

// The reader's light: a small gradient texture (512 px) stretched over a square a few screens wide and
// moved with a transform. Moving it never repaints anything (a full-screen gradient whose centre moved
// had to be re-rasterised every frame, at 3x on phones); the texture is only redrawn when the ending
// draws the light into the window (its radius shrinks).
const LIGHT_N = 512, LIGHT_SPAN = 1.45; // half-side of the square in vmax (reaches the far corner from anywhere on screen); gradient radius 1.5 vmax
let lightCv = null, lightG = null;
function drawLight() {
  if (!lightCv) {
    lightCv = document.createElement('canvas'); lightCv.width = lightCv.height = LIGHT_N;
    lightCv.className = 'lightTex'; lightEl.appendChild(lightCv); lightG = lightCv.getContext('2d');
  }
  const cap = Math.round((st.capture || 0) * 50) / 50;
  if (cap !== st.lightCap) {
    st.lightCap = cap;
    const c = LIGHT_N / 2, r = c * (1.5 / LIGHT_SPAN) * (1 - 0.3 * cap), g = lightG.createRadialGradient(c, c, 0, c, c, r);
    for (const [o, col] of [[0, 'rgba(255,214,150,.22)'], [0.08, 'rgba(255,190,120,.10)'], [0.18, 'rgba(24,12,6,0)'], [0.36, 'rgba(24,12,6,.30)'], [0.62, 'rgba(10,5,6,.58)'], [1, 'rgba(10,5,6,.58)']]) g.addColorStop(o, col);
    lightG.clearRect(0, 0, LIGHT_N, LIGHT_N); lightG.fillStyle = g; lightG.fillRect(0, 0, LIGHT_N, LIGHT_N);
  }
  const side = 2 * LIGHT_SPAN * Math.max(st.vw, st.vh);
  if (side !== st.lightSide) { st.lightSide = side; lightCv.style.width = lightCv.style.height = side.toFixed(0) + 'px'; }
  const lk = (st.lpx - side / 2).toFixed(1) + 'px,' + (st.lpy - side / 2).toFixed(1) + 'px';
  if (lk !== st.lightKey) { st.lightKey = lk; lightCv.style.transform = `translate3d(${lk},0)`; }
}

// the page's four corners on screen, for the characters walking on it
// the page-turn flap under a hand, with some slack for how far a tracked hand wanders
function flapAt(x, y) {
  if (!st.tabSize || Practice.blocksTurn()) return null;
  const pad = st.tabSize * 0.35, on = (b) => b && x > b.x - pad && x < b.x + st.tabSize + pad && y > b.y - pad && y < b.y + st.tabSize + pad;
  if (st.curlOn && on(st.curlBox)) return 'flap';
  if (st.backOn && on(st.backBox)) return 'flapBack';
  return null;
}
function readQuad() {
  const q = (c) => { const r = $('.leaf .q.' + c).getBoundingClientRect(); return [r.left, r.top]; };
  Crowd.setQuad({ tl: q('tl'), tr: q('tr'), bl: q('bl'), br: q('br') });
}

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  st.t += dt;
  st.frame++;
  // Geometry is read here, before this frame writes any style, where the browser already has it. The same reads
  // after the writes each forced a style and layout pass of the whole 3D book. (A frame old is close enough.)
  if (st.wantGlow) { measureGlows(st.wantGlow); st.wantGlow = null; }
  if (st.wantQuad) { st.wantQuad = false; readQuad(); }
  if (st.wantProse) { st.wantProse = false; st.prRect = pages[0].getBoundingClientRect(); }
  if (st.wantArt) { st.wantArt = false; st.artBoxes = st.curView ? readArt(st.curView.root) : null; }
  captions();
  runTween(now);
  if (Practice.blocksTurn()) {
    // keep the reader on the practice page until it is time to turn
    const S0 = st.sections[Math.max(0, Practice.page())];
    if (scrollY > S0.top + S0.h * 0.8) scrollTo(0, S0.top + S0.h * 0.78);
    if (Practice.page() === 1 && scrollY < S0.top) scrollTo(0, S0.top + 2);
  }
  // the scroll position, read once before this frame writes any style (reading scrollY after the writes
  // makes the browser recompute style and layout of the whole 3D book on the spot, several times a frame)
  st.fy = scrollY;
  const ir = Intro.update(now, Audio);
  // the practice starts on the real title spread as soon as the intro has finished
  if (st.pendingPractice && !Intro.state().active && !Start.state().active) {
    st.pendingPractice = false;
    st.practice = Practice;
    Practice.begin({ mode: st.inputMode || 'touch', audio: Audio, tier: st.tier, onDone: () => { st.lastInput = performance.now(); } });
  }
  st.introCam = ir;
  if (ir) html.style.setProperty('--introCopy', ir.copy.toFixed(3));
  maybeSelfTurn(now);

  // light: pointer > tilt > candle wander
  const idle = now - st.lastPointer > 4500;
  let tx = st.tlx, ty = st.tly;
  if (Hands.present) { tx = Hands.x * st.vw; ty = Hands.y * st.vh; st.lastPointer = now; }
  else if (st.tilt && now - st.tilt.t < 1000 && idle) { tx = st.vw * (0.5 + st.tilt.x * 0.4); ty = st.vh * (0.45 + st.tilt.y * 0.35); }
  else if (idle) { tx = st.vw * (0.62 + 0.18 * Math.sin(st.t * 0.23)); ty = st.vh * (0.36 + 0.1 * Math.sin(st.t * 0.31 + 1)); }
  if (reduced) { tx = st.vw * 0.6; ty = st.vh * 0.4; }
  st.lpx = smooth(st.lpx || tx, tx, dt, idle ? 1.5 : 7);
  st.lpy = smooth(st.lpy || ty, ty, dt, idle ? 1.5 : 7);
  // the ending: your light is drawn into the house's window, and stays there
  const loc0 = locate(st.fy);
  st.capture = loc0.i === 7 ? (reduced ? 0 : ease(seg(loc0.p, 0.82, 0.97))) : 0;
  if (st.capture > 0 && views[7]) {
    const gr = st.glowRects.get(views[7].glows[0]);
    if (gr) { st.lpx = lerp(st.lpx, gr.x + gr.w / 2, st.capture); st.lpy = lerp(st.lpy, gr.y + gr.h / 2, st.capture); }
  }
  st.lx = clamp((st.lpx / st.vw) * 2 - 1, -1, 1);
  st.ly = clamp((st.lpy / st.vh) * 2 - 1, -1, 1);
  st.dx = smooth(st.dx, reduced ? 0 : st.tdx, dt, st.drag ? 14 : 4);
  if (Math.abs(st.dx - st.tdx) < 0.002) st.dx = st.tdx;
  // parallax follows the reader's light while the reader moves it (pointer, finger, tilt, hand), and holds
  // still while the candle wanders on its own: every paper piece moving every frame forever made the
  // compositor re-commit the whole 3D book each frame (the main cost on a still page)
  const wander = idle && !Hands.present && !(st.tilt && now - st.tilt.t < 1000) && !st.capture;
  if (!wander || st.plx == null) {
    st.plx = smooth(st.plx ?? st.lx, st.lx, dt, 7); st.ply = smooth(st.ply ?? st.ly, st.ly, dt, 7);
    st.plx = Math.round(st.plx * 400) / 400; st.ply = Math.round(st.ply * 400) / 400;
  }
  drawLight();

  // story position
  const y = st.fy;
  const speed = Math.abs(y - st.scrollY) / st.vh / Math.max(dt, 0.008);
  st.scrollY = y;
  Audio.rustle(speed * 0.5);
  const { i, p } = locate(y);
  const turning = i < 7 && p > TURN;
  if (st.tween && !Hands.pinch) HandsMod.busy(300);  // an animating turn: the tracker slows down meanwhile
  const t = turning ? (p - TURN) / (1 - TURN) : 0;
  const rot = reduced ? (t > 0.5 ? 1 : 0) : (i === 5 && Tear.isReady()) ? 0 : ease(seg(t, 0.2, 1));
  const collapse = seg(t, 0, 0.2);

  // into the house and out again: the book zooms through the doorway while the room closes in
  // around the candle (06 turn), then the room flies past as the last page comes up (07 turn)
  let zin = 0, zout = 0;
  const tearOn = Tear.isReady() && !reduced;
  if (i === 5 && turning) zin = reduced ? (t > 0.5 ? 1 : 0) : tearOn ? ease(seg(t, 0.2, 0.5)) : ease(seg(t, 0.3, 1));
  if (i === 6 && turning) zout = reduced ? (t > 0.5 ? 1 : 0) : ease(seg(t, 0, 0.9));
  const sw = i === 6 ? (turning ? zout : 0) : zin; // kept for copy timing
  const encA = i === 6 ? 1 - seg(zout, 0.35, 0.75) : tearOn && i === 5 && turning ? (t >= 0.49 ? 1 : 0) : seg(zin, 0.35, 0.8);
  const inHouse = encA > 0.5;
  setIf(sweep, 'visibility', 'hidden');

  // which book spread is on the right leaf, and which (if any) is turning over it
  let cur = i, curP = p, turnIdx = -1;
  if (i === 6) { cur = 7; curP = 0; }
  if (turning && i <= 5) { turnIdx = i; cur = nextBook(i); curP = 0; }
  const bookA = i === 6 ? seg(zout, 0.4, 0.85) : tearOn && i === 5 && turning ? 1 - seg(t, 0.44, 0.5) : 1 - seg(zin, 0.55, 0.92);
  const bookOn = bookA > 0.01;
  st.curView = bookOn ? views[cur] : null;
  setIf(rig, 'visibility', bookOn ? 'visible' : 'hidden');
  setIf(rig, 'opacity', bookA < 1 ? bookA.toFixed(3) : '');
  const zs = i === 6 ? lerp(0.55, 1, ease(seg(zout, 0.3, 1))) : 1 + 2.2 * zin * zin;
  st.grabZ = smooth(st.grabZ || 0, Hands.mode === 'grab' && !reduced ? 1 : 0, dt, 3);
  const endZ = i === 7 && !reduced ? 1 + 0.45 * ease(seg(p, 0.84, 0.99)) : 1;
  // auto-framing camera: each spread is framed so its fully raised pop-up (and the room a pulled
  // pop-up rises into) fits the safe area of this layout; turns blend between the two framings
  const fA = st.frames && st.frames[turnIdx >= 0 ? turnIdx : cur], fB = st.frames && st.frames[cur];
  // (pulling the paper up eases toward the framing that fits the fully raised pop-up)
  const pw = turnIdx >= 0 ? 0 : ease(clamp(st.pop || 0, 0, 1));
  const fr = (f, k) => lerp(f[k], f['p' + k], pw);
  const fz = fA && fB ? lerp(fr(fA, 'z'), fr(fB, 'z'), turnIdx >= 0 ? rot : 0) : 1, fox = fA && fB ? lerp(fr(fA, 'ox'), fr(fB, 'ox'), turnIdx >= 0 ? rot : 0) : 0, foy = fA && fB ? lerp(fr(fA, 'oy'), fr(fB, 'oy'), turnIdx >= 0 ? rot : 0) : 0;
  const ck = st.cam ? 2.6 : 1e9;
  st.cam = st.cam || { z: fz, ox: fox, oy: foy };
  st.cam.z = smooth(st.cam.z, fz, dt, ck); st.cam.ox = smooth(st.cam.ox, fox, dt, ck); st.cam.oy = smooth(st.cam.oy, foy, dt, ck);
  // land exactly on the framing: the smoothing's endless tail otherwise moves the whole book a hair every frame
  if (Math.abs(st.cam.z - fz) < 2e-4 && Math.abs(st.cam.ox - fox) < 0.15 && Math.abs(st.cam.oy - foy) < 0.15) { st.cam.z = fz; st.cam.ox = fox; st.cam.oy = foy; }
  let camPre = `translate(${st.cam.ox.toFixed(1)}px, ${st.cam.oy.toFixed(1)}px) scale(${st.cam.z.toFixed(4)}) `;
  // the intro's slow push-in on the book, and its jolts
  if (st.introCam) {
    const ic = st.introCam;
    // pivot on the closed book (it lies on the right leaf): its centre in camera space, then while it is
    // closed, slide it to the middle of the screen
    const lb = st.leafRbase || [st.vw / 2, st.vh / 2];
    const hx = st.cam.ox + st.cam.z * lb[0], hy = st.cam.oy + st.cam.z * lb[1];
    const cx = (st.vw / 2 - hx) * ic.cen, cy = (st.vh * 0.56 - hy) * ic.cen;
    camPre = `translate(${(ic.shake[0] + cx).toFixed(1)}px, ${(ic.shake[1] + cy).toFixed(1)}px) translate(${hx.toFixed(1)}px, ${hy.toFixed(1)}px) scale(${ic.zoom.toFixed(4)}) translate(${(-hx).toFixed(1)}px, ${(-hy).toFixed(1)}px) ` + camPre;
  }
  let rigX = '';
  if (endZ !== 1) rigX = ` translate(1484px, 430px) scale(${endZ.toFixed(4)}) translate(-1484px, -430px)`;
  else if (zs !== 1) rigX = ` translate(1536px, 470px) scale(${zs.toFixed(4)}) translate(-1536px, -470px)`;
  const rtf = camPre + st.rigBase + rigX;
  if (rtf !== st.rigTf) { st.rigTf = rtf; rig.style.transform = rtf; st.geoGen = (st.geoGen || 0) + 1; }
  if (endZ !== 1) st.glowDirty = true;
  const moved = Math.abs(st.cam.z - fz) > 0.002 || Math.abs(st.cam.ox - fox) > 1 || Math.abs(st.cam.oy - foy) > 1 || (endZ !== 1 && Math.abs(endZ - (st.lastEndZ || 1)) > 0.003);
  st.lastEndZ = endZ;
  if ((moved && st.frame % 10 === 0) || st.camWasMoving && !moved) measure();
  st.camWasMoving = moved;
  enc.classList.toggle('on', encA > 0.01);
  setIf(enc, 'opacity', encA.toFixed(3));
  st.encIntro = i === 6 ? 1 : zin;
  // the torn page: spread 06's doorway rips open down its red seam and you fall through
  // (asked for while the reader rests on 04 or 05, or half-way through 05 at the latest, so none of it lands in a turn)
  if (!reduced && (i === 5 || i === 4)) {
    if (!st.tearAsked && (now - st.lastScrollT > 500 || (i === 5 && p > 0.5))) { st.tearAsked = true; Tear.prepare(new URL('assets/flat/F06.webp', location.href).href); }
  }
  // once the reader has fallen through and the room has settled, the torn sheet's texture goes back
  else if (i < 3 || i > 6 || (i === 6 && !turning)) { st.tearAsked = false; Tear.release(); }
  if (Tear.isReady()) {
    const ta = i === 5 && turning ? seg(t, 0.445, 0.49) : 0;
    const tp = i === 5 && turning ? seg(t, 0.5, 1) : 1;
    Tear.render(tp, ta, st.vw, st.vh);
    if (st.prevTear < 0.08 && tp >= 0.08 && ta > 0.5) Audio.play('tear');
    st.prevTear = tp;
  }
  st.encOutro = zout;

  // scene visibility (current + turning + next for preload)
  views.forEach((v, j) => showScene(v, bookOn && (j === cur || j === turnIdx)));
  const pre = views[nextBook(cur)];
  if (pre && !pre.hydrated) pre.hydrate();
  // spreads more than one away give their decoded art back (phones run out of memory otherwise)
  if (st.frame % 30 === 0) views.forEach((v, j) => { if (v && v.hydrated && v.root.hidden && Math.abs(j - cur) > 1 && v !== pre) v.dehydrate(); });
  if (st.frame % 30 === 0 && Audio.Voice.isReady()) Audio.Voice.releaseFar(STORY[cur].id);

  st.pop = smooth(st.pop || 0, Hands.present ? Hands.pop : 0, dt, Hands.pop > st.pop ? 10 : 3.5);
  let popP = st.pop > 0.01 && !reduced ? Math.max(curP, Math.min(0.62, st.pop * 0.62)) : curP;
  const hs = cur === 0 ? hintState(now, i, p) : null;
  if (hs && hs.phase > 0 && hs.phase < 1) popP = Math.max(popP, 0.3 * Math.sin(Math.PI * hs.phase) ** 1.5);
  const s = { dt, pop: st.pop, p: reduced ? Math.max(curP, 0.8) : popP, lx: reduced ? 0 : st.plx, ly: reduced ? 0 : st.ply, t: st.t, k: 1, dx: st.dx, knocks: st.knocks, knock: Math.max(...st.knocks), lpx: st.lpx, lpy: st.lpy, vw: st.vw, vh: st.vh };
  if (bookOn) {
    const vc = views[cur];
    if (vc) {
      setIf(vc.root, 'transform', 'translateZ(0px)');
      vc.update(s);
      if (st.glowDirty || st.frame % 30 === 0) { st.wantGlow = vc; st.glowDirty = false; }
      vc.updateGlow(s, st.glowRects);
    }
    if (turnIdx >= 0) {
      const vt = views[turnIdx];
      const ps = reduced ? 0.8 : p;
      vt.root.style.transform = `translateZ(${(14 * (1 - rot) + 2).toFixed(1)}px) rotateY(${(-180 * rot).toFixed(2)}deg)`;
      vt.update({ ...s, p: ps, k: 1 - collapse });
      vt.updateGlow({ ...s, k: 1 - collapse }, st.glowRects);
      vt.turnShade.style.opacity = (Math.sin(rot * Math.PI) * 0.9).toFixed(3);
      turnShadow.style.opacity = (Math.sin(rot * Math.PI) * (1 - rot) * 1.4).toFixed(3);
      turnShadow.style.visibility = '';
    } else if (turnShadow.style.visibility !== 'hidden') { turnShadow.style.opacity = '0'; turnShadow.style.visibility = 'hidden'; }  // out of the compositor between turns
    // left leaf ground: the spread whose left page is showing
    const leftIdx = turnIdx >= 0 ? turnIdx : cur;
    const gl = views[leftIdx] && views[leftIdx].groundLeftStyle();
    if (groundL._g !== gl) { groundL._g = gl; groundL.style.backgroundImage = gl ? `${gl}, var(--leafL, var(--paper))` : 'none'; }
    const btf = bookTransform(reduced ? 0 : st.plx * 0.6 + st.dx * 0.5, reduced ? 0 : st.ply * 0.5);
    if (btf !== st.bookTf) { st.bookTf = btf; book.style.transform = btf; st.geoGen = (st.geoGen || 0) + 1; }
  }

  // enclosure (spread 07): ink creeps in from every edge when the house closes around you
  if (inHouse && !st.wasInHouse) for (let q = 0; q < 10; q++) { const e = q % 4; Fx.crawl(e === 0 ? 0 : e === 1 ? st.vw : Math.random() * st.vw, e === 2 ? 0 : e === 3 ? st.vh : Math.random() * st.vh, 2, [0, Math.PI, Math.PI / 2, -Math.PI / 2][e]); }
  st.wasInHouse = inHouse;
  if (enc.classList.contains('on')) updateEnclosure(i === 6 ? p : 0, s);

  // copy
  if (inHouse) setCopy(6, true, i === 6 ? 1 - seg(zout, 0.1, 0.35) : tearOn ? seg(t, 0.86, 1) : seg(zin, 0.75, 0.95), i === 6 ? p : 0);
  else if (turnIdx >= 0) {
    if (rot < 0.5) setCopy(turnIdx, false, 1 - seg(rot, 0.36, 0.5), 1);
    else setCopy(cur, false, st.mode !== 'wide' ? seg(rot, 0.5, 0.7) : seg(rot, 0.985, 1), 0);
  } else if (i === 6) setCopy(7, false, seg(zout, 0.6, 0.9), 0);
  else {
    // the prose inks to the furthest the page has been opened, by scrolling or by pulling it up by hand
    st.inkMax = st.inkMax || {};
    if (st.inkFor !== cur) { st.inkFor = cur; st.inkMax[cur] = 0; }
    st.inkMax[cur] = Math.max(st.inkMax[cur] || 0, curP, st.pop > 0.3 ? 0.66 * st.pop : 0);
    setCopy(cur, false, i === 7 && st.mode === 'wide' ? 1 - seg(p, 0.88, 0.935) : 1, st.inkMax[cur]);
  }

  // the lines found in the dark are sewn together into one warning on the last page
  const warn = warnEl;
  // (wide: after the prose has left the left page, so the two are never half-visible on top of each other)
  const wa = i === 7 ? (st.mode === 'wide' ? seg(p, 0.935, 0.98) : seg(p, 0.88, 0.97)) : 0;
  if (wa > 0 && !warn._built) {
    warn._built = true;
    warn.innerHTML = `<p class="head">${STORY[7].margin || ''}</p>` + SECRETS.map((t, k) => `<p class="${st.foundSet && st.foundSet.has(k) ? 'got' : ''}">${st.foundSet && st.foundSet.has(k) ? t : '… … …'}</p>`).join('');
  }
  if (wa === 0) warn._built = false;
  setIf(warn, 'opacity', wa.toFixed(3));
  if (wa > 0 && st.mode === 'wide') {
    // the ending zooms in, so the page runs off screen: keep the lines on the visible part of the left page,
    // and small enough that all eight fit above the bottom edge
    const r = st.copyRect, L = Math.max(st.copyL, 20), R = Math.min(st.copyL + st.copyW, st.gutter.x - 20), top = Math.max(r.top + 10, 16);
    const fs = Math.max(13, Math.min(26, (st.vh - top - 14) / (8 * 1.35 + 0.6)));
    warn.style.cssText += `;left:${L.toFixed(0)}px;top:${top.toFixed(0)}px;width:${Math.max(160, R - L).toFixed(0)}px;font-size:${fs.toFixed(1)}px`;
  }

  kiroEnding(i, p);
  const atEnd = i === 7 && p > 0.8;
  if (atEnd !== st.atEnd) { st.atEnd = atEnd; html.classList.toggle('at-end', atEnd); }

  // a faint hint only when the reader has been still on a spread for a while
  {
    const quiet = now - Math.max(st.lastScrollT || 0, st.lastPointer || 0, st.lastInput || 0, Hands.present && Hands.pinch ? now : 0);
    const mode = st.inputMode || (coarsePointer ? 'touch' : 'mouse');
    let msg = '';
    if (!Intro.state().active && !Start.state().active && !Practice.state().active && !turning && i !== 6 && quiet > 8000) {
      const open = curP > 0.55 || (st.inkMax && st.inkMax[cur] > 0.55);
      msg = open
        ? { hands: 'Sweep your hand to the left to turn the page.', touch: 'Swipe left, or tap the edge of the page, to turn it.', mouse: 'Click the edge of the page to turn it.' }[mode]
        : { hands: 'Pinch the pop-up and pull your hand back.', touch: 'Swipe up to open the page.', mouse: 'Scroll down to open the page.' }[mode];
      if (i === 7 && open) msg = '';
    }
    const ih = idleEl;
    if (msg && msg !== st.idleMsg) { st.idleMsg = msg; ih.textContent = msg; }
    setIf(ih, 'opacity', msg ? '0.85' : '0');
    st.idleOn = !!msg;
  }

  // stitch marks along the book's foot: how far the house has been sewn
  updateStitches(i, p);
  setIf(stitchBox, 'opacity', i === 7 ? (1 - seg(p, 0.84, 0.9)).toFixed(2) : '1');

  // page corner: lifts as the turn approaches, waves once in a while when idle
  const idleWave = now - st.lastScrollT > 5000 && i < 7 ? Math.max(0, Math.sin(st.t * 1.6)) ** 8 : 0;
  const lift = turning ? 0 : seg(p, 0.6, TURN) * 0.7 + idleWave * 0.6 + (st.curlDrag ? 0.5 : 0) + 0.12;
  setIf(curlPaper, 'transform', `scaleX(${(Math.round((0.6 + lift * 0.8) * 50) / 50).toFixed(2)})`);
  setIf(curl, 'opacity', turning || inHouse || i === 7 ? '0' : '1');
  setIf(curl, 'pointerEvents', turning || i === 7 ? 'none' : 'auto');
  const backOn = !turning && !inHouse && (i > 0 || p > 0.2);
  st.curlOn = !turning && !inHouse && i !== 7; st.backOn = backOn;
  setIf(curlBack, 'opacity', backOn ? '0.85' : '0');
  setIf(curlBack, 'pointerEvents', backOn ? 'auto' : 'none');

  // knocks: idle knocking on the title, the ending knocks back
  updateKnocks(now, dt);
  if (i === 0 && p < 0.1 && !st.tween && !Intro.state().active) {
    st.nextIdleKnock ??= now + 1600;
    if (now > st.nextIdleKnock) { knock(); st.nextIdleKnock = now + 9000; }
  }
  if (i === 7 && p > 0.64 && p < 0.95) {
    if (st.prevI !== 7 || st.prevP <= 0.64) { knock(); st.nextEndKnock = now + 8000; }
    else if (now > (st.nextEndKnock || 0)) { knock(); st.nextEndKnock = now + 8000; }
  }

  // sound cues: forward threshold crossings, 250 ms debounce
  if (st.prevI === i && p > st.prevP) {
    for (const c of SPREADS[i].cues || []) {
      if (st.prevP < c.at && p >= c.at && now - (st.cueT[i + ':' + c.at] || 0) > 250) {
        st.cueT[i + ':' + c.at] = now;
        if (c.snd !== 'knock') Audio.play(c.snd);
        if (c.snd === 'thread' && st.gutter) Fx.crawl(st.gutter.x, st.gutter.y, 7, -Math.PI / 2);
      }
    }
  }
  const tNow = turning ? t : 0;
  if ((st.prevTurn < 0.22 && tNow >= 0.22) || (st.prevTurn > 0.8 && tNow <= 0.8 && tNow > 0)) Audio.play('page');
  st.prevTurn = tNow;
  st.prevI = i; st.prevP = p;

  // storyteller + music: read a spread once it has settled; any turn or transition cuts the voice
  if (Audio.Voice.isReady()) {
    const intro = html.classList.contains('intro-on');
    const settled = !turning && !st.tween && !st.curlDrag && !st.backDrag && now - st.lastScrollT > 600;
    const nid = intro ? null : (i === 6 ? (inHouse ? '07' : null) : (turning ? null : STORY[i].id));
    // story narration only once the book is really open: never on the start screen, the intro or the practice
    const storyOpen = !Start.state().active && !Intro.state().active && !Practice.state().active && !st.pendingPractice;
    Audio.Voice.narrate(storyOpen ? nid : null, settled && !reduced, now);
    Audio.Voice.music(intro ? 'bgm-storm' : i <= 1 ? 'bgm-musicbox' : i <= 4 ? 'bgm-strings' : 'bgm-choir');
    if (nid && i < 7) Audio.Voice.preload(STORY[i + 1].id);
    if (i === 7 && p > 0.96 && !st.saidEnd) { st.saidEnd = Audio.Voice.line('m08'); }
  }
  // the page comes alive: characters emerge once the pop-up is fully pulled out or the spread has settled open
  {
    const open = bookOn && !turning && i !== 6 && !Intro.state().active && !reduced;
    const settledOpen = open && curP > 0.5 && curP < 0.84 && now - st.lastScrollT > 1200;
    const alive = (Hands.mode === 'grab' && st.pop > 0.85) || settledOpen || (st.crowdAlive === cur && open) || (Practice.wantsCrowd() && open);
    if (alive) st.crowdAlive = cur; else if (!open) st.crowdAlive = -1;
    // page corners and the text area are measured only when the book or the text moved: reading them every
    // frame forced a full style + layout pass of the 3D book after this frame's writes
    // (read at the top of the next frame; the very first time now, because the crowd can't run without one)
    if (open && (st.quadGen !== st.geoGen || st.frame - (st.quadF || 0) > 30)) {
      st.quadGen = st.geoGen; st.quadF = st.frame;
      if (st.haveQuad) st.wantQuad = true; else { st.haveQuad = true; readQuad(); }
    }
    if (Hands.mode === 'carry') Crowd.move(Hands.x * st.vw, Hands.y * st.vh);
    const prKey = st.copyTf + '|' + st.copyKey + '|' + (st.capPush || 0) + '|' + st.vw + 'x' + st.vh;
    if (prKey !== st.prKey || st.frame - (st.prF || 0) > 30) { st.prKey = prKey; st.prF = st.frame; st.wantProse = true; }
    const pr = st.prRect;
    const prose = st.mode === 'wide' && pr && pr.height > 4 ? { left: pr.left, top: pr.top, right: pr.right, bottom: pr.bottom } : (st.mode === 'tall' ? { left: 0, top: st.vh - (st.panel || 0), right: st.vw, bottom: st.vh } : null);
    Crowd.update(now, dt, { spread: cur, alive, open, play: playCue, mothAt: Fx.mothPos(), vw: st.vw, vh: st.vh, prose,
      // no landing or resting on the page-turn tabs or under the ribbons
      tabs: [...(st.curlBox && st.tabSize ? [st.curlBox, st.backBox].filter(Boolean).map((b) => ({ left: b.x, top: b.y, right: b.x + st.tabSize, bottom: b.y + st.tabSize })) : []),
        { left: st.vw - 150, top: 0, right: st.vw, bottom: 170 }] });
    // the character under the hand or pointer glows and wobbles: it can be picked up
    // (a hand over the flap or the art isn't offered the character: that pinch would go to the paper)
    let hoverPt = now - st.lastPointer < 3000 && st.tlx != null ? [st.tlx, st.tly] : null;
    if (Hands.present) {
      const hx = Hands.x * st.vw, hy = Hands.y * st.vh;
      hoverPt = [hx, hy];
      if (!Practice.wantsCrowd() && Crowd.hit(hx, hy)) {
        // art boxes are read at the top of a later frame, and only while a character is under the hand
        if (st.frame - (st.artF || -99) > 8) { st.artF = st.frame; st.wantArt = true; }
        if (flapAt(hx, hy) || overArt(st.artBoxes, hx, hy)) hoverPt = null;
      }
    }
    Crowd.setHover(hoverPt);
    Practice.update(now, { i, p, pop: st.pop || 0, vw: st.vw, vh: st.vh, crowdEvents: Crowd.events() });
  }
  Fx.frame(dt, { t: st.t, vw: st.vw, vh: st.vh, lpx: st.lpx, lpy: st.lpy, reduced, low: st.low, moth: !inHouse || i === 6, mothR: 1 - (st.capture || 0), hint: hintState(now, i, p), trapped: trappedState(), mothAt: mothLure(now, cur, curP), smoke: smokeSources(bookOn ? views[cur] : null, curP) });
  Crowd.draw(now, st.vw, st.vh);
  monitor(dt, speed);
  requestAnimationFrame(frame);
}

// after a few idle seconds, an ink fingertip shows the gesture once every 7 s (until the reader scrolls)
function hintState(now, i, p) {
  if (Intro.state().active) { st.bootT = now; return null; }
  if (reduced || !st.curlBox) return null;
  if ((st.fy ?? scrollY) > 40) st.scrolledOnce = true;
  if (st.scrolledOnce) {
    // later: only after 9 s without any input, and only while there is still something to unfold
    const quiet = (now - Math.max(st.lastScrollT, st.lastPointer)) / 1000 - 9;
    if (quiet < 0 || p > 0.8 || i === 6 || i === 7 || Hands.present) return null;
    const cs = parseFloat(curl.style.width) || 80;
    return { x: st.curlBox.x + cs * 0.55, y: st.curlBox.y + cs * 0.6, phase: (quiet % 6.5) / 2.6 };
  }
  const idle = (now - (st.bootT || 0)) / 1000 - 1.2;
  if (idle < 0) return null;
  const phase = (idle % 6.5) / 2.6;
  const cs = parseFloat(curl.style.width) || 80;
  return { x: st.curlBox.x + cs * 0.55, y: st.curlBox.y + cs * 0.6, phase };
}

// the moth goes and sits by the first hidden line now and then, until you find it
function mothLure(now, cur, p) {
  if (cur !== 0 || p < 0.25 || p > 0.8 || !views[0] || !views[0].secrets) return null;
  const sec = views[0].secrets[0];
  if (!sec || sec.found) return null;
  const r = st.glowRects.get(sec);
  if (!r || (now / 1000) % 9 > 4) return null;
  return { x: r.x + r.w * 0.35, y: r.y - 6 };
}

// the ending: the Kiro ghosts gather at the last window, and a Kiroween sign hangs on the house
function kiroEnding(i, p) {
  const box = $('#kiroEnd');
  const a = i === 7 && !reduced ? seg(p, 0.86, 0.94) : 0;
  // a full-screen layer: kept out of the page entirely (not just transparent) until the ending
  const ak = a.toFixed(3);
  if (ak !== st.kiroEndA) { st.kiroEndA = ak; box.style.opacity = ak; box.style.display = a > 0 ? '' : 'none'; }
  if (a <= 0 || !views[7]) return;
  if (!box.childElementCount) {
    box.innerHTML = `<div class="ksign">${kiroweenSVG({ width: 150 })}</div>` +
      ['pumpkin', null, 'bat', 'vampire'].map((c) => `<div class="kmini">${ghostSVG({ size: 40, cauldron: false, hat: c ? null : '#6b3fc4', costume: c })}</div>`).join('');
  }
  const gr = st.glowRects.get(views[7].glows[0]);
  if (!gr) return;
  const cx = gr.x + gr.w / 2, cy = gr.y + gr.h / 2, R = Math.max(gr.w, gr.h);
  const sign = box.querySelector('.ksign');
  sign.style.transform = `translate(${(cx - 75).toFixed(0)}px, ${(cy + R * 1.2).toFixed(0)}px) rotate(${(Math.sin(st.t * 1.3) * 3 - 2).toFixed(1)}deg)`;
  box.querySelectorAll('.kmini').forEach((m, k) => {
    const ang = Math.PI * (0.95 + k * 0.37), r = R * 1.25 * (1 + 0.05 * Math.sin(st.t * 2 + k));
    m.style.transform = `translate(${(cx + Math.cos(ang) * r * 1.3 - 20).toFixed(0)}px, ${(cy + Math.sin(ang) * r * 0.8 - 30 + Math.sin(st.t * 2.5 + k) * 4).toFixed(0)}px)`;
  });
}

function trappedState() {
  if (!st.capture || st.capture < 0.4 || !views[7]) return null;
  const gr = st.glowRects.get(views[7].glows[0]);
  return gr ? { ...gr, a: seg(st.capture, 0.4, 1) } : null;
}

const stitchEls = [];
function updateStitches(i, p) {
  const box = stitchBox;
  if (!stitchEls.length) for (let k = 0; k < 8; k++) { const d = document.createElement('i'); box.appendChild(d); stitchEls.push(d); }
  const prog = i + p;
  // (only on a change: this row of tiny marks was repainting on every scroll frame)
  stitchEls.forEach((d, k) => {
    const v = Math.round(clamp(prog - k) * 16) / 16, now = k === i;
    if (v !== d._v) { d._v = v; d.style.setProperty('--v', v.toFixed(3)); }
    if (now !== d._now) { d._now = now; d.classList.toggle('now', now); }
  });
}

function playCue([type, key]) {
  if (type === 'sfx' && Audio.Voice.isReady()) Audio.Voice.sfx(key, { gain: 0.8, minGap: 0.4 }); else Audio.play(key);
}

function smokeSources(v, p) {
  if (!v || !v.smokers || p < 0.55) return null;
  return v.smokers.map((n) => st.glowRects.get(n)).filter(Boolean).map((r) => ({ x: r.x + r.w * 0.5, y: r.y + r.h * 0.12 }));
}

function measureGlows(v) {
  st.glowRects = new Map();
  for (const g of [...v.glows, ...(v.secrets || []), ...(v.smokers || [])]) {
    const r = g.el.getBoundingClientRect();
    st.glowRects.set(g, { x: r.left, y: r.top, w: r.width, h: r.height });
  }
}

function updateEnclosure(p, s) {
  const u = reduced ? 1 : ease(seg(p, 0.0, 0.42));
  const sc = lerp(0.62, 1.08, u) * lerp(0.42, 1, st.encIntro ?? 1) * (1 + 0.3 * (st.encOutro || 0));
  const room = enc.querySelector('.room');
  room.style.transform = `translate(${(s.lx * 16).toFixed(1)}px, ${(s.ly * 10).toFixed(1)}px) scale(${sc.toFixed(3)})`;
  const world = enc.querySelector('.world');
  world.style.transform = `translate(${(-s.lx * 28).toFixed(1)}px, ${(-s.ly * 14).toFixed(1)}px) scale(${lerp(0.82, 1.06, u).toFixed(3)})`;
  const turn = ease(seg(p, 0.32, 0.46));
  const nib = enc.querySelector('.w-nib');
  // "Outside, Nib turned": his back view crossfades to the front, with a little hop of weight
  nib.style.transform = `translateY(${(Math.sin(st.t * 1.4) * 2 - Math.sin(turn * Math.PI) * 6).toFixed(1)}px) scaleX(${(1 - Math.sin(turn * Math.PI) * 0.12).toFixed(3)})`;
  enc.querySelector('.w-nib-front').style.opacity = turn.toFixed(3);
  enc.querySelector('.w-nib-back').style.opacity = (1 - turn).toFixed(3);
  enc.querySelector('.w-nib-shadow').style.transform = `scaleX(${(0.6 + 0.4 * u).toFixed(2)}) skewX(-30deg)`;
  const loop = enc.querySelector('.loop-thread');
  loop.style.opacity = seg(p, 0.55, 0.7).toFixed(2);
  loop.style.strokeDashoffset = (-(seg(p, 0.55, 1) * 12)).toFixed(2);
}

// ------------------------------------------------------------------ adaptive quality
function monitor(dt, speed) {
  if (st.low) return;
  if (speed > 0.05 || st.tween) st.frameDts.push(dt * 1000);
  if (st.frameDts.length >= 120) {
    const a = st.frameDts.slice().sort((x, y) => x - y);
    const med = a[a.length >> 1];
    st.frameDts.length = 0;
    // the low tier: see html.low in book.css. It costs the book some soft shadows, never a story beat.
    if (med > 25) { st.low = true; html.classList.add('low'); Fx.setLow(); }
  }
}

// ------------------------------------------------------------------ boot
async function boot() {
  const coarse = matchMedia('(pointer: coarse)').matches;
  st.tier = Math.min(innerWidth, innerHeight) < 600 || coarse ? 'phone' : 'desktop';
  if (params.get('tier')) st.tier = params.get('tier');
  html.classList.toggle('phone', st.tier === 'phone');
  // art resolution follows the size the book is really drawn at, not the device class: a 1440x900 laptop
  // shows the 2048 px spread at about half size, so the full-size art only cost GPU time and memory there
  {
    const kWide = Math.min((innerWidth * 0.92) / 2048, innerHeight / 1420) * 0.85;  // book scale x typical framing
    st.art = st.tier === 'phone' || kWide * (devicePixelRatio || 1) < 0.62 ? 'phone' : 'desktop';
    if (params.get('art')) st.art = params.get('art');
  }
  document.documentElement.style.setProperty('--paper', paperTexture());
  buildStory();
  await loadManifest();
  try { Mem.setManifest(manifest); } catch (e) { /* diagnostics only */ }
  const desk = resolve('G01');
  if (desk) { $('#desk').style.backgroundImage = `url("${url(desk, st.art)}")`; $('#desk').classList.add('art'); }
  const leafLA = resolve('G03'), leafRA = resolve('G04');
  if (leafLA) html.style.setProperty('--leafL', `url("${new URL(url(leafLA, st.art), location.href).href}")`);
  if (leafRA) html.style.setProperty('--leafR', `url("${new URL(url(leafRA, st.art), location.href).href}")`);
  buildScenes();
  setupEnclosure();
  layout();
  initInput();
  const sil = resolve('08f'), moths = resolve('G13');
  Crowd.init($('#crowd'), { tier: st.tier, chars: manifest.characters });
  Fx.init(dust, { tier: st.tier, silhouette: sil && url(sil, st.tier), moths: moths && url(moths, st.tier) });
  st.lpx = st.vw * 0.62; st.lpy = st.vh * 0.36; st.tlx = st.lpx; st.tly = st.lpy;
  addEventListener('resize', () => { clearTimeout(st.rz); st.rz = setTimeout(layout, 120); });
  // the fonts change the text, not the book: on a wide layout re-set the text only (a full layout() re-measures
  // every pose of every spread, which on a phone is the longest task of the whole load)
  if (document.fonts && document.fonts.ready) {
    const refit = () => { if (st.mode === 'tall') layout(); else { st.copyKey = ''; requestAnimationFrame(measure); } };
    document.fonts.ready.then(refit);
    // (ready can resolve before the page has asked for a font at all: the text is re-fitted when one really lands)
    if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', refit);
  }
  if (params.has('y')) scrollTo(0, +params.get('y'));
  if (params.has('at')) {
    // debug/QA: ?at=3.5 jumps to spread index 3, progress .5
    const a = +params.get('at'), ii = Math.floor(a), S = st.sections[ii];
    if (S) scrollTo(0, S.top + (a - ii) * S.h);
  }
  html.classList.add('ready');
  if (st.low) Fx.setLow();
  Rotate.mount({ Audio });
  // the intro waits until the book is held sideways
  const runIntro = () => { if (Rotate.blocked()) return void setTimeout(runIntro, 250); if (!reduced && !params.has('nointro') && !params.has('at') && !params.has('y') && scrollY < 5) Intro.start({ tier: st.tier, book, html }); };
  if (!params.has('nostart') && !params.has('at') && !params.has('y')) {
    html.classList.add('starting');
    Start.show({ tier: st.tier, Audio, onDone: (mode, practice) => {
      Rotate.lock(false);
      st.inputMode = mode; html.classList.remove('starting'); st.lastScrollT = performance.now(); st.lastInput = performance.now();
      st.pendingPractice = practice; runIntro();
    } });
  } else runIntro();
  if (params.has('debug')) import('./handdebug.js').then((m) => m.mount(document.body, { compact: true }));
  st.bootT = performance.now();
  requestAnimationFrame(frame);
  window.__book = { st, views, locate, Hands, Audio, turnBy, Intro, Fx, Crowd, Start, Practice, Rotate, Mem, overArt, readArt };
  window.__mem = () => Mem.estimate({ audio: Audio.Voice.memory(), images: Crowd.images(), glTextures: Tear.texBytes() });
  // where the reader is, every 2 s (a visit that never closes cleanly was most likely killed for memory)
  // (the estimate walks every image on the page and forces layout, so it runs far less often, when the page is idle)
  let memMb = 0;
  const whenIdle = window.requestIdleCallback || ((f) => setTimeout(f, 200));
  setInterval(() => whenIdle(() => { try { memMb = window.__mem().total; } catch (e) { /* */ } }), 15000);
  setInterval(() => { try { Mem.heartbeat({ spread: STORY[locate(scrollY).i] ? STORY[locate(scrollY).i].id : '?', mb: memMb, hands: Hands.status === 'on' }); } catch (e) { /* */ } }, 2000);
}
boot();
