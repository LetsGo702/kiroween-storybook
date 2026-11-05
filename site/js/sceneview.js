// Builds one spread's paper construction as CSS 3D planes and applies the
// pure timeline each frame. Collapsing (page turn) scales every hinge and
// offset toward its flat rest state with k: 1 = authored, 0 = flat.

import { placeholder } from './placeholders.js';
import { resolve, url, contentBox } from './assets.js';
import { seg, clamp } from './timeline.js';

const BAND_AMP = [2, 0, 4, 7, 11, 16, 18];
const BAND_Z = [-3, 0, 1.2, 2.4, 3.6, 4.8, 6];
export let STAND = 0.86;
export function setStand(v) { STAND = v; }
const ORIGIN = { B: '50% 100%', T: '50% 0%', L: '0% 50%', R: '100% 50%' };

function el(tag, cls, parent) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (parent) parent.appendChild(e);
  return e;
}

// Image that shows only the art's content box inside the face rect.
function artImg(parent, L, ph, w, h, tier, cls = '', full = false) {
  const img = el('img', 'art ' + cls, parent);
  img.alt = '';
  img.draggable = false;
  img.decoding = 'async';
  if (L) {
    const [cx, cy, cw, ch] = full ? [0, 0, 1, 1] : contentBox(L);
    img.style.width = (100 / cw) + '%';
    img.style.height = (100 / ch) + '%';
    img.style.left = (-cx / cw * 100) + '%';
    img.style.top = (-cy / ch * 100) + '%';
    img.dataset.src = url(L, tier);
    img.dataset.ph = ph;
    img.src = ph;
  } else {
    img.src = ph;
  }
  return img;
}

// the tiny dark outline that replaces a cast shadow's <img>; it costs almost nothing, so it is kept
function castShadow(img, art) {
  if (!art.naturalWidth || !img.parentElement) return;
  const c = document.createElement('canvas'), k = Math.min(1, 64 / Math.max(art.naturalWidth, art.naturalHeight));
  c.width = Math.max(2, Math.round(art.naturalWidth * k)); c.height = Math.max(2, Math.round(art.naturalHeight * k));
  const g = c.getContext('2d');
  g.drawImage(art, 0, 0, c.width, c.height);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  c.className = 'art'; c.style.cssText = img.style.cssText;
  img.replaceWith(c);
}

// write a style property only when its value changed (cached on the node under key k)
function setS(n, k, el, prop, v) { if (n[k] !== v) { n[k] = v; el.style[prop] = v; } }

export class SceneView {
  constructor(def, index, opts) {
    this.def = def;
    this.index = index;
    this.tier = opts.tier;
    this.art = opts.art || opts.tier;  // which art files to load ('phone' = the half-size set); can differ from the tier
    this.nodes = [];
    this.threads = [];
    this.glows = [];
    this.knocks = [];
    this.root = el('div', 'scene');
    this.root.dataset.spread = def.id;
    this.hydrated = false;
    this.buildGround();
    this.layer = el('div', 'plane', this.root);
    for (const p of def.pieces || []) this.buildPiece(p, this.layer, true);
    this.buildThreads();
    this.buildKnocks();
    this.verso = el('div', 'verso face', this.root);
    this.turnShade = el('div', 'turnshade face', this.root);
  }

  buildGround() {
    const g = this.def.ground || {};
    const L = resolve(g.a);
    const d = el('div', 'ground face', this.root);
    d.style.setProperty('--tint', g.tint || '#51445F');
    if (L) d.dataset.bg = url(L, this.art);
    else d.classList.add('ph');
    this.groundEl = d;
    this.groundL = L;
  }

  // the left half of this spread's printed ground (for the left leaf / verso)
  groundLeftStyle() {
    const L = this.groundL;
    return L ? `url("${url(L, this.art)}")` : null;
  }

  buildPiece(def, parent, top) {
    const L = resolve(def.a);
    let { x, y, w, h } = def;
    if (L && def.fitArt !== false && L.content) {
      // keep width and bottom edge, take the art's own content aspect
      const nh = w * (L.content[3] / L.content[2]);
      if (def.anchor !== 'top') y += h - nh;
      h = nh;
    }
    const node = { def, top, w, h, x, y, band: def.band ?? 3, kids: [], L };
    if (def.thread) { this.threads.push({ def }); return null; }
    const e = el('div', 'piece', parent);
    e.style.left = x + 'px';
    e.style.top = y + 'px';
    e.style.width = w + 'px';
    e.style.height = h + 'px';
    e.style.transformOrigin = def.origin || ORIGIN[def.hinge || 'B'] || '50% 100%';
    node.el = e;
    node.z = (def.z || 0) + (top ? BAND_Z[node.band] || 0 : 0);

    if (def.glow) {
      e.classList.add('glow');
      this.glows.push(node);
    } else if (def.secret) {
      // invisible ink: only legible inside the reader's candle-light
      e.classList.add('secret', 'flat');
      e.textContent = def.secret;
      e.style.setProperty('--rot', (def.rot ?? -4) + 'deg');
      (this.secrets ||= []).push(node);
    } else if (def.armsShadow) {
      e.classList.add('arms');
      e.innerHTML = '<svg viewBox="0 0 100 100"><g fill="#201D25" opacity=".82"><ellipse cx="50" cy="38" rx="10" ry="12"/><path d="M36 100 L40 55 Q50 48 60 55 L64 100Z"/>' +
        '<path class="armL" d="M41 58 L22 80 L26 84 L44 64Z"/><path class="armR" d="M59 58 L78 80 L74 84 L56 64Z"/></g></svg>';
      node.armL = e.querySelector('.armL');
      node.armR = e.querySelector('.armR');
    } else if (!def.group) {
      const front = el('div', 'face front', e);
      node.front = front;
      if (def.sheet) {
        // sprite: a frame strip shown through a window, frame chosen by anim().frame
        const sh = el('div', 'sheet', front);
        sh.dataset.bg = url(L, this.art);
        sh.style.backgroundSize = `${def.sheet * 100}% 100%`;
        if (def.flipX) sh.style.transform = 'scaleX(-1)';
        node.sheetEl = sh; node.sheetN = def.sheet;
      } else {
        const ph = placeholder((def.ph || ['card'])[0], Math.round(w), Math.round(h), (def.ph || [])[1] || {});
        node.img = artImg(front, L, ph, w, h, this.art, '', def.full);
        if (!def.flat && !def.noShade && this.tier !== 'phone') {
          node.shade = artImg(front, L, ph, w, h, this.art, 'shade', def.full);
        }
      }
      if (def.back) {
        const bk = el('div', 'face back', e);
        const BL = resolve(def.backA);
        const CB = resolve('G05b') || resolve('G05');
        if (!BL && L && CB && !def.full) {
          // blank reverse stock, cut to the front's own silhouette
          const [cx, cy, cw, ch] = contentBox(L);
          const src = url(L, this.art);
          bk.classList.add('cardback');
          // applied in hydrate(), released in dehydrate()
          bk.dataset.cb = url(CB, this.art); bk.dataset.mask = src;
          const ms = `${(w / cw).toFixed(1)}px ${(h / ch).toFixed(1)}px`, mp = `${(-cx / cw * w).toFixed(1)}px ${(-cy / ch * h).toFixed(1)}px`;
          bk.style.maskSize = bk.style.webkitMaskSize = ms;
          bk.style.maskPosition = bk.style.webkitMaskPosition = mp;
          bk.style.maskRepeat = bk.style.webkitMaskRepeat = 'no-repeat';
        } else {
          const bph = placeholder(def.back[0], Math.round(w), Math.round(h), def.back[1] || {});
          artImg(bk, BL, bph, w, h, this.art);
        }
        node.back = bk;
      }
      if (def.heart) {
        const halo = el('div', 'halo', e);
        node.halo = halo;
        e.insertBefore(halo, e.firstChild);
      }
    }
    if (def.flat) e.classList.add('flat');
    if (def.cls) e.classList.add(def.cls);
    if (def.smoke) (this.smokers ||= []).push(node);
    if (def.cast && top) {
      const c = el('div', 'cast', parent);
      c.style.left = x + 'px'; c.style.top = y + 'px'; c.style.width = w + 'px'; c.style.height = h + 'px';
      if (def.cast === 'house' || def.group) c.classList.add('box');
      else {
        const ph = placeholder((def.ph || ['card'])[0], Math.round(w), Math.round(h), (def.ph || [])[1] || {});
        artImg(c, L, ph, w, h, this.art);
      }
      parent.insertBefore(c, e);
      node.cast = c;
    }
    if (def.contact && top) {
      const c = el('div', 'contact', parent);
      c.style.left = (x - w * 0.06) + 'px'; c.style.top = (y + h - 26) + 'px';
      c.style.width = (w * 1.12) + 'px';
      parent.insertBefore(c, e);
      node.contact = c;
    }
    for (const ch of def.children || []) {
      if (ch.armsShadow && L) continue; // the real art already prints the shadow in the window
      const k = this.buildPiece(ch, e, false);
      if (k) node.kids.push(k);
    }
    if (top || !parent.closest) this.nodes.push(node);
    return node;
  }

  buildThreads() {
    if (!this.threads.length) return;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 1024 1024');
    svg.setAttribute('class', 'threads');
    for (const t of this.threads) {
      const shadow = document.createElementNS(ns, 'path');
      shadow.setAttribute('d', t.def.path);
      shadow.setAttribute('class', 'thread-shadow');
      const p = document.createElementNS(ns, 'path');
      p.setAttribute('d', t.def.path);
      p.setAttribute('class', 'thread');
      const holes = document.createElementNS(ns, 'path');
      holes.setAttribute('d', t.def.path);
      holes.setAttribute('class', 'thread-holes');
      svg.append(shadow, p, holes);
      t.path = p; t.shadow = shadow; t.holes = holes;
    }
    this.root.appendChild(svg);
    this.threadSvg = svg;
  }

  measureThreads() {
    for (const t of this.threads) {
      if (t.len) continue;
      try { t.len = t.path.getTotalLength(); } catch (e) { t.len = 1200; }
      if (!t.len) t.len = 1200;
      for (const q of [t.path, t.shadow, t.holes]) q.style.strokeDasharray = q === t.holes ? '2 22' : `${t.len} ${t.len}`;
    }
  }

  buildKnocks() {
    const kn = this.def.knocks;
    if (!kn) return;
    for (const [x, y] of kn.at) {
      const d = el('div', 'knock', this.root);
      d.style.left = (x - 50) + 'px';
      d.style.top = (y - 50) + 'px';
      this.knocks.push(d);
    }
  }

  // Swap placeholder sources for real art (lazy: only near the current spread).
  hydrate() {
    if (this.hydrated) return;
    this.hydrated = true;
    // backgrounds are decoded before they are set: Safari otherwise decodes them on the main thread as it paints
    const decoded = (src, f) => { const pre = new Image(); pre.decoding = 'async'; pre.src = src; (pre.decode ? pre.decode().then(f, f) : (pre.onload = f)); };
    if (this.groundEl.dataset.bg) decoded(this.groundEl.dataset.bg, () => { if (this.hydrated) this.groundEl.style.backgroundImage = `url("${this.groundEl.dataset.bg}"), var(--leafR, var(--paper))`; });
    for (const sh of this.root.querySelectorAll('.sheet[data-bg]')) decoded(sh.dataset.bg, () => { if (this.hydrated) sh.style.backgroundImage = `url("${sh.dataset.bg}")`; });
    for (const bk of this.root.querySelectorAll('.cardback[data-cb]')) {
      bk.style.backgroundImage = `url("${bk.dataset.cb}")`;
      for (const k of ['maskImage', 'webkitMaskImage']) bk.style[k] = `url("${bk.dataset.mask}")`;
    }
    for (const img of this.root.querySelectorAll('img[data-src]')) {
      const src = img.dataset.src;
      const pre = new Image();
      pre.decoding = 'async';
      pre.src = src;
      const swap = () => {
        // a cast shadow needs only the piece's outline: a tiny dark copy, stretched, is soft all by itself
        // (a CSS blur on the full-size art had to be rasterised and held in memory for every piece)
        if (img.parentElement && img.parentElement.classList.contains('cast')) return castShadow(img, pre);
        if (this.hydrated) { img.src = src; img.classList.add('real'); }
      };
      (pre.decode ? pre.decode().then(swap, () => {}) : (pre.onload = swap));
    }
    requestAnimationFrame(() => this.measureThreads());
  }

  // Give the decoded art back (spreads more than one away from the reader): placeholders until needed again.
  dehydrate() {
    if (!this.hydrated) return;
    this.hydrated = false;
    if (this.groundEl.dataset.bg) this.groundEl.style.backgroundImage = '';
    for (const sh of this.root.querySelectorAll('.sheet[data-bg]')) sh.style.backgroundImage = '';
    for (const bk of this.root.querySelectorAll('.cardback[data-cb]')) {
      bk.style.backgroundImage = '';
      for (const k of ['maskImage', 'webkitMaskImage']) bk.style[k] = '';
    }
    for (const img of this.root.querySelectorAll('img[data-src]')) if (img.dataset.ph) { img.src = img.dataset.ph; img.classList.remove('real'); }
  }

  // Apply state. s = {p, lx, ly, t, k, dx, knock, light}
  update(s) {
    const k = s.k;
    for (const n of this.nodes) this.apply(n, s, k, true);
    for (const t of this.threads) {
      if (!t.len) continue;
      const d = t.def;
      const prog = seg(s.p, d.from, d.to) * (k < 1 ? k : 1);
      const off = t.len * (1 - prog);
      t.path.style.strokeDashoffset = off;
      t.shadow.style.strokeDashoffset = off;
      t.holes.style.opacity = prog > 0.02 ? 1 : 0;
      t.holes.style.strokeDashoffset = 0;
      t.holes.style.clipPath = '';
      if (d.tighten) {
        const tg = seg(s.p, d.tighten[0], d.tighten[1]);
        t.path.style.strokeWidth = 5 + tg * 2.5;
      }
    }
    if (this.knocks.length) {
      const kv = s.knocks || [0, 0, 0];
      this.knocks.forEach((d, i) => {
        const v = kv[i] || 0;
        d.style.opacity = v ? Math.min(1, v * 1.6) : 0;
        d.style.transform = `translateZ(${1 + v * 6}px) scale(${0.4 + v * 0.8})`;
      });
    }
  }

  apply(n, s, k, top) {
    const d = n.def;
    const a = d.anim ? d.anim(s) : {};
    let rx = (a.rx || 0) * k * (top && a.rx < 0 ? STAND : 1), ry = (a.ry || 0) * k, rz = (a.rz || 0) * k;
    let tx = (a.tx || 0) * k, ty = ((a.ty || 0) + (a.walkY || 0)) * k, tz = (a.tz || 0) * k;
    if (top) {
      const amp = (BAND_AMP[n.band] || 0) * 1.6 * k;
      tx += (s.lx * 0.6 + s.dx) * amp;
      ty += s.ly * amp * 0.35;
      if (s.pop) tz += s.pop * (16 + (n.band || 0) * 12) * k;
    }
    const sx = 1 + ((a.sx ?? 1) - 1) * k, sy = 1 + ((a.sy ?? 1) - 1) * k;
    const tf = `translate3d(${tx.toFixed(2)}px,${ty.toFixed(2)}px,${((top ? n.z : n.z * k) + tz).toFixed(2)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)` + (sx !== 1 || sy !== 1 ? ` scale(${sx.toFixed(3)},${sy.toFixed(3)})` : '');
    // only touch the style when a value really changed: an unchanged write still invalidates style
    // for the piece, and a still spread should cost nothing per frame
    if (tf !== n._tf) { n._tf = tf; n.el.style.transform = tf; }
    if (a.o !== undefined || n.def.left) setS(n, '_o', n.el, 'opacity', (clamp(a.o ?? 1) * (n.def.left ? k ** 4 : 1)).toFixed(3));
    if (n.sheetEl && a.frame !== undefined && a.frame !== n.lastFrame) {
      n.lastFrame = a.frame;
      n.sheetEl.style.backgroundPosition = `${n.sheetN > 1 ? (a.frame / (n.sheetN - 1)) * 100 : 0}% 0`;
    }
    const stand = Math.abs(Math.sin(rx * Math.PI / 180));
    if (n.shade) {
      const side = Math.abs(Math.sin(ry * Math.PI / 180));
      const sh = a.sh ?? (0.06 + 0.16 * (1 - stand) * (stand > 0.05 ? 1 : 0) + 0.3 * side);
      // stepped: each change repaints the face it lies on (the shade is a filtered copy of the art)
      setS(n, '_sh', n.shade, 'opacity', (Math.round(clamp(sh, 0, 0.7) * 40) / 40).toFixed(3));
    }
    if (n.cast) {
      const f = n.def.flat ? 0 : stand;
      const len = 0.25 + 0.4 * f;
      setS(n, '_co', n.cast, 'opacity', (f * 0.42).toFixed(3));
      setS(n, '_ct', n.cast, 'transform', `translate3d(${(tx).toFixed(1)}px,${(ty).toFixed(1)}px,0.4px) skewX(${(-28 * f + s.lx * 10).toFixed(1)}deg) scaleY(${len.toFixed(3)})`);
    }
    if (n.contact) setS(n, '_cn', n.contact, 'opacity', (stand * 0.75).toFixed(3));
    if (n.armL) {
      const l = a.lift || 0;
      n.armL.setAttribute('transform', `rotate(${(l * 120).toFixed(1)} 42 60)`);
      n.armR.setAttribute('transform', `rotate(${(-l * 120).toFixed(1)} 58 60)`);
      setS(n, '_o', n.el, 'opacity', (0.15 + 0.85 * Math.max(l, s.p > 0.66 ? 0.6 : 0.25)).toFixed(2));
    }
    if (n.halo && a.glow !== undefined) setS(n, '_ha', n.halo, 'opacity', a.glow.toFixed(3));
    for (const c of n.kids) this.apply(c, s, k, false);
  }

  // Window glows: brighten and lean toward the reader's light. Secret ink: appears only near it.
  updateGlow(s, rects) {
    for (const g of this.secrets || []) {
      const r = rects && rects.get(g);
      if (!r) continue;
      const dx = s.lpx - (r.x + r.w / 2), dy = s.lpy - (r.y + r.h / 2);
      const near = clamp(1.2 - Math.hypot(dx * 0.7, dy) / (s.vw * 0.16));
      let v = near * near * (s.k > 0.5 ? 1 : 0) * (s.p > 0.1 ? 1 : 0);
      if (!g.found) {
        g.dwell = v > 0.7 ? (g.dwell || 0) + (s.dt || 0.016) : 0;
        if (g.dwell > 0.55) { g.found = true; g.el.classList.add('found'); this.onFound && this.onFound(g, r); }
      }
      if (g.found) v = Math.max(v, 0.82 * (s.k > 0.5 ? 1 : 0));
      setS(g, '_o', g.el, 'opacity', Math.max(v * 0.92, s.k > 0.5 && s.p > 0.1 ? 0.1 : 0).toFixed(2));
      setS(g, '_f', g.el, 'filter', v > 0.02 ? `blur(${((1 - v) * 2.4).toFixed(1)}px)` : 'none');
    }
    for (const g of this.glows) {
      const r = rects && rects.get(g);
      let near = 0.4, gx = 50, gy = 50;
      if (r) {
        const dx = s.lpx - (r.x + r.w / 2), dy = s.lpy - (r.y + r.h / 2);
        const dist = Math.hypot(dx, dy) / Math.max(1, s.vw);
        near = clamp(1.1 - dist * 2.2);
        gx = 50 + clamp(dx / (s.vw * 0.3), -1, 1) * 28;
        gy = 50 + clamp(dy / (s.vh * 0.3), -1, 1) * 28;
      }
      const flick = 0.92 + 0.08 * Math.sin(s.t * 7.3) * Math.sin(s.t * 3.1);
      setS(g, '_o', g.el, 'opacity', ((0.55 + 0.45 * near) * flick * (s.k > 0.2 ? 1 : 0.5)).toFixed(3));
      // whole percents: each change repaints the glow (a gradient with a wide shadow)
      setS(g, '_bp', g.el, 'backgroundPosition', `${gx.toFixed(0)}% ${gy.toFixed(0)}%`);
    }
  }

  setVerso(html, bg) {
    this.verso.innerHTML = html;
    this.verso.style.backgroundImage = bg ? `${bg}, var(--leafL, var(--paper))` : 'var(--leafL, var(--paper))';
  }
}
