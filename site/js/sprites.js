// Halloween life for every spread (bats, crows, pumpkins, spiders, webs, ghosts, vines, cats, leaves),
// placed from assets/manifest.json "placements" and turned into ordinary paper pieces so they obey the
// book's motion language: they lie flat until their spread unfolds, stand up on their hinge with the
// rest of the construction, fold flat again for the page turn, and animate only gently.
// Coordinates are the 2048x1024 open-spread design space; scene pieces use right-leaf coordinates.

import { resolve } from './assets.js';
import { fold, seg, ease, lerp } from './timeline.js';

const BAND = { D0: 0, D1: 1, D2: 2, D3: 3, D4: 4, D5: 5, D6: 6 };
const TAU = Math.PI * 2;

function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); return ((h >>> 0) % 1000) / 1000; }

export function spritePieces(spreadId, manifest, { low = false } = {}) {
  const out = [];
  const frames = manifest.frames || {};
  (manifest.placements || []).filter((p) => p.spread === spreadId).forEach((pl, n) => {
    const L = resolve(pl.sprite);
    if (!L || !pl.h) return;
    const fr = frames[pl.sprite] || null;
    const count = fr ? fr.count : 1;
    const fw = fr ? fr.frameWidth : (L.content ? L.content[2] : L.width), fh = fr ? fr.frameHeight : (L.content ? L.content[3] : L.height);
    const h = pl.h, w = h * (fw / fh);
    const A = pl.anim || null;
    const type = A && A.type;
    const seed = hash(spreadId + pl.sprite + n);
    const stand0 = 0.12 + seed * 0.1;
    const standUp = (s) => fold(s.p, stand0, stand0 + 0.26, -80, 1.5);
    const frameAt = (s) => {
      if (!A || !A.frames) return pl.frame ?? 0;
      return A.frames[Math.floor(s.t * (A.fps || 4) + seed * 7) % A.frames.length];
    };
    const base = { id: 'hw' + n, sprite: pl.sprite, a: pl.sprite, sheet: count, fitArt: false, full: !fr, noShade: true,
      flipX: !!pl.flipX, band: BAND[pl.band] ?? 3, w, h, left: pl.x < 1024 };
    if (type === 'particles') {
      if (low) return;
      const k = Math.min(3, A.count || 3);
      const [x0, x1] = (A.spawn || '').match(/(\d+)-(\d+)/) ? A.spawn.match(/(\d+)-(\d+)/).slice(1).map(Number) : [1100, 2000];
      for (let j = 0; j < k; j++) {
        const sj = hash(spreadId + 'leaf' + j), x = lerp(x0, x1, sj) - 1024, frame = Math.floor(sj * count) % count;
        const period = 9 + sj * 6;
        out.push({ ...base, id: `hw${n}p${j}`, x, y: 760 + sj * 160, origin: '50% 50%',
          anim: (s) => {
            const u = ((s.t / period) + sj) % 1;
            return { rx: standUp(s), ty: lerp(-560, 0, u), tx: Math.sin(u * TAU * 2 + sj * 9) * 40, rz: u * 540 * (sj > 0.5 ? 1 : -1),
              o: Math.min(1, seg(u, 0, 0.1) * 1.2) * (1 - seg(u, 0.9, 1)) * seg(s.p, 0.3, 0.45), frame };
          } });
      }
      return;
    }
    // anchor -> top-left of the piece rect, in right-leaf coordinates
    let x = pl.x - 1024, y = pl.y;
    const path = A && A.path;
    if (path) { x = path[0][0] - 1024; y = path[0][1]; }
    const anc = pl.anchor || 'bottom';
    if (anc === 'bottom') { x -= w / 2; y -= h; }
    else if (anc === 'center') { x -= w / 2; y -= h / 2; }
    else if (anc === 'top') { x -= w / 2; }
    else if (anc === 'corner-tr') { x -= w; }
    // never stand over the prose on the left leaf (text box ~ x 110..870, y 180..930 of the left page)
    if (pl.x < 1024) {
      const L0 = x + 1024, R0 = L0 + w, T0 = y, B0 = y + h;
      const ix = Math.max(0, Math.min(R0, 870) - Math.max(L0, 110)), iy = Math.max(0, Math.min(B0, 930) - Math.max(T0, 180));
      if (ix * iy > 0.08 * w * h) return;
    }
    // the standing plane hinges at the piece's bottom edge
    out.push({ ...base, x, y, origin: '50% 100%',
      anim: (s) => {
        const r = { rx: standUp(s), frame: frameAt(s) };
        if (type === 'drift' || type === 'frames+drift') r.tx = Math.sin((s.t / (A.period || 30)) * TAU + seed * 6) * (A.dx || 20);
        if (type === 'bob') r.ty = Math.sin((s.t / (A.period || 4)) * TAU) * (A.amp || 12) + 40 * ease(seg(s.p, 0.4, 0.5));
        if (path) {
          const u = A.once ? ease(seg(s.p, 0.42 + seed * 0.1, 0.72 + seed * 0.1)) : ((s.t / 9 + seed) % 1);
          r.tx = (path[1][0] - path[0][0]) * u; r.ty = (path[1][1] - path[0][1]) * u;
          r.o = A.once ? (u > 0 && u < 1 ? 1 : 0) : Math.sin(Math.PI * u);
        }
        return r;
      } });
  });
  return out;
}
