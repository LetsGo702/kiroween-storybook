// Declarative pop-up construction for every spread.
// Coordinates are design px on the RIGHT leaf (0..1024 x 0..1024, origin at
// the gutter/top). A piece's rect (x, y, w, h) is where it lies when flat on
// its parent. Hinges: B bottom edge, T top, L/R side edges, or an explicit
// origin. anim(s) returns {rx, ry, rz, tx, ty, tz, sx, sy, o, sh} from the
// spread state s = {p, lx, ly, t, k}. All angles are 0 when the page is
// closed, so collapsing a spread for its page turn is just scaling toward 0.
//
// a: ledger asset code (resolved through assets/manifest.json)
// ph: [placeholderShape, opts] used until that art exists
// band: depth band D0..D6 (parallax amplitude + small z lift)

import { fold, seg, ease, clamp, lerp } from './timeline.js';

const stand = (a, b, ang = -80, settle = 2) => (s) => ({ rx: fold(s.p, a, b, ang, settle) });
const S = Math.sin;

// ----------------------------------------------------------------- 01 title
const s01 = {
  id: '01',
  ground: { a: '01a', tint: '#7a5a3a' },
  len: 2.3,
  pieces: [
    { id: 'secret', secret: 'don’t let it in', x: 600, y: 870, w: 440, h: 50, band: 1, z: 0.8, rot: -5 },
    { id: 'night', a: '01b', ph: ['moonTrees'], x: 150, y: 20, w: 720, h: 360, band: 2, anim: stand(0.1, 0.36, -78), cast: true },
    {
      id: 'house', group: true, x: 312, y: 248, w: 400, h: 612, band: 3, contact: true, cast: 'house',
      anim: (s) => {
        // a few millimetres of idle "breathing" before you scroll
        const idle = s.p < 0.05 ? (0.5 + 0.5 * S(s.t * 1.3)) * 6 * (1 - s.p / 0.05) : 0;
        return { rx: fold(s.p, 0.12, 0.42, -82) - idle, tz: (s.knock || 0) * 4 };
      },
      children: [
        { id: 'roof', a: '01e', ph: ['roof'], back: ['card'], x: -45, y: -45, w: 490, h: 302, hinge: 'B', z: -70, fitArt: false,
          anim: (s) => {
            const house = ease(seg(s.p, 0.12, 0.42));
            const roof = ease(seg(s.p, 0.22, 0.5));
            return { rx: 170 * (1 - house) + 82 * (house - roof) };
          } },
        { id: 'glow', glow: true, x: 146, y: 210, w: 108, h: 70, z: -2, origin: '50% 50%' },
        { id: 'sleeve', a: '01h', ph: ['sleeve'], x: 168, y: 468, w: 50, h: 120, z: -1.5, fitArt: false,
          anim: (s) => { const v = seg(s.p, 0.58, 0.7); return { tx: -10 * ease(v), o: v > 0 ? 1 : 0 }; } },
        { id: 'halfL', a: '01c', ph: ['houseHalf', { side: 'L' }], x: 0, y: 0, w: 200, h: 612, origin: '100% 100%', fitArt: false,
          anim: (s) => ({ ry: -fold(s.p, 0.2, 0.46, 24, 1) }) },
        { id: 'halfR', a: '01d', ph: ['houseHalf', { side: 'R' }], x: 200, y: 0, w: 200, h: 612, origin: '0% 100%', fitArt: false,
          anim: (s) => ({ ry: fold(s.p, 0.2, 0.46, 24, 1) }) },
        { id: 'door', a: '01f', ph: ['door'], back: ['doorBack'], x: 157, y: 412, w: 86, h: 178, hinge: 'L', z: 3, fitArt: false,
          anim: (s) => ({ ry: -fold(s.p, 0.5, 0.66, 52, 2) }) },
      ],
    },
    { id: 'seam', thread: true, path: 'M 512 862 C 518 900, 505 950, 512 1012', from: 0.4, to: 0.62, band: 1 },
  ],
  knocks: { at: [[430, 915], [512, 940], [594, 915]], idle: true },
  cues: [
    { at: 0.13, snd: 'fold' }, { at: 0.24, snd: 'fold2' }, { at: 0.5, snd: 'creak' }, { at: 0.6, snd: 'thread' },
  ],
};

// ----------------------------------------------------------------- 02 door
const s02 = {
  id: '02',
  ground: { a: '02a', tint: '#54716C' },
  slip: 0.94,
  len: 2.4,
  pieces: [
    { id: 'secret', secret: 'it cannot leave without one of you', x: 60, y: 930, w: 440, h: 50, band: 1, z: 0.8, rot: -3 },
    {
      id: 'hall', a: '02b', ph: ['hall'], x: 120, y: 30, w: 780, h: 520, band: 2, anim: stand(0.1, 0.34, -80), cast: true,
      children: [
        { id: 'keeper', a: '02c', ph: ['keeper'], x: 330, y: 110, w: 110, h: 385, z: 1, fitArt: false,
          anim: (s) => {
            const walk = seg(s.p, 0.3, 0.8);
            return { tx: lerp(260, -300, walk) - s.lx * 90, o: clamp(seg(s.p, 0.28, 0.36) - seg(s.p, 0.78, 0.86)) * 0.9 };
          } },
      ],
    },
    {
      id: 'frame', a: '02d', ph: ['doorframe'], x: 230, y: 220, w: 520, h: 520, band: 3, anim: stand(0.14, 0.4, -82), cast: true, contact: true,
      children: [
        { id: 'leaf', a: '02e', ph: ['doorleaf'], back: ['doorBack'], x: 158, y: 236, w: 232, h: 418, hinge: 'L', z: 2, fitArt: false,
          anim: (s) => ({ ry: -fold(s.p, 0.52, 0.72, 128, 2) }) },
      ],
    },
    {
      id: 'nib', a: '02f', ph: ['nib', { noArm: true }], x: 620, y: 480, w: 230, h: 330, band: 4, contact: true, cast: true,
      anim: (s) => ({ rx: fold(s.p, 0.24, 0.46, -80), ry: 90 * (1 - ease(seg(s.p, 0.3, 0.5))) }),
      children: [
        // the elbow sits in the torn sleeve of 02f (art 352,378 -> piece 185,263; the forearm's pivot is 4% / 50%)
        { id: 'arm', a: '02g', ph: ['arm'], x: 177, y: 229, w: 150, h: 68, origin: '4% 50%', z: 1, fitArt: false,
          anim: (s) => ({ rz: 30 - 62 * ease(seg(s.p, 0.42, 0.56)) + 4 * S(s.t * 2.1) * seg(s.p, 0.5, 0.56) }) },
      ],
    },
    { id: 'reader', a: '02h', ph: ['readerShadow'], x: 520, y: 760, w: 520, h: 260, band: 1, flat: true, z: 1,
      anim: (s) => ({ tx: s.lx * 40, ty: s.ly * 20, o: 0.25 + 0.75 * seg(s.p, 0.06, 0.2) }) },
    { id: 'stitch', thread: true, path: 'M 600 900 C 680 870, 760 905, 860 880 S 980 900, 1010 870', from: 0.66, to: 0.78, band: 1 },
  ],
  cues: [{ at: 0.15, snd: 'fold' }, { at: 0.3, snd: 'fold2' }, { at: 0.55, snd: 'scrape' }, { at: 0.68, snd: 'thread' }],
};

// ----------------------------------------------------------------- 03 street
const terrace = (id, a, back, x, y, w, h, hinge, from, fill, chimney) => ({
  id, a, ph: ['terrace', { fill, chimney }], back: back ? [back, null] : ['terrace', { back: true }], backA: back,
  x, y, w, h, band: 3, contact: true, cast: true, origin: hinge === 'L' ? '0% 100%' : '100% 100%',
  anim: (s) => {
    const up = fold(s.p, from, from + 0.18, -82);
    // Turn around to look behind: blank paper backs. Scroll alone reveals it;
    // the light (cursor / tilt) leans further.
    const look = ease(seg(s.p, 0.42, 0.5)) - ease(seg(s.p, 0.62, 0.7));
    const sign = hinge === 'L' ? -1 : 1;
    const lean = s.lx * 28 * seg(s.p, 0.4, 0.46);
    return { rx: up, ry: sign * 165 * look + lean };
  },
  children: [
    { id: id + '-arms', armsShadow: true, x: w * 0.3, y: h * 0.3, w: w * 0.4, h: w * 0.4, z: 1.5,
      anim: (s) => ({ lift: seg(s.p, 0.7, 0.78) }) },
  ],
});
const s03 = {
  id: '03',
  phoneZoom: 0.94,
  ground: { a: '03a', tint: '#51445F' },
  len: 2.5,
  pieces: [
    { id: 'secret', secret: 'every window is the same window', x: 520, y: 960, w: 440, h: 50, band: 1, z: 0.8, rot: -4 },
    { id: 'sky', a: '03b', ph: ['sky'], x: 60, y: 20, w: 900, h: 300, band: 2, anim: stand(0.08, 0.3, -76), cast: true },
    terrace('hA', '03c', '03f', 110, 160, 250, 380, 'L', 0.12, '#201D25'),
    terrace('hB', '03d', '03g', 420, 260, 270, 400, 'R', 0.2, '#54716C'),
    terrace('hC', '03e', '03h', 700, 420, 230, 350, 'L', 0.28, '#51445F', true),
    { id: 'nib', a: '03i', ph: ['nib'], x: 30, y: 560, w: 180, h: 300, band: 4, contact: true, cast: true,
      // the turn only while he stands: a twist while he still lies flat lifts his edge out of the page, and he
      // poked up through spread 02 as that page was turned
      anim: (s) => ({ rx: fold(s.p, 0.32, 0.48, -80), ry: (-20 + 35 * seg(s.p, 0.5, 0.7)) * ease(seg(s.p, 0.32, 0.48)) }) },
    { id: 'seam', thread: true, path: 'M 40 960 C 260 930, 420 975, 620 940 S 900 960, 1010 930', from: 0.74, to: 0.84, band: 1 },
  ],
  cues: [{ at: 0.13, snd: 'fold' }, { at: 0.21, snd: 'fold2' }, { at: 0.29, snd: 'fold' }, { at: 0.47, snd: 'rattle' }, { at: 0.71, snd: 'whisper' }, { at: 0.75, snd: 'thread' }],
};

// ----------------------------------------------------------------- 04 stairs / ribs (hero)
const STEPS = 7, RISE = 48, DEPTH = 58, STAIR_W = 280;
function stairChain() {
  // nested riser > tread > riser ... each child hinged on its parent's top edge
  let child = null;
  for (let i = STEPS - 1; i >= 0; i--) {
    const k = i;
    const tread = {
      id: 'tread' + k, cls: 'tread', a: '04c', ph: ['tread'], x: 0, y: -DEPTH, w: STAIR_W, h: DEPTH, hinge: 'B', fitArt: false,
      anim: (s) => ({ rx: fold(s.p, 0.14 + k * 0.035, 0.3 + k * 0.035, 80, 0), sh: 0 }),
      children: child ? [child] : [],
      stitch: k,
    };
    const riser = {
      id: 'riser' + k, cls: 'riser', a: '04d', ph: ['tread', { riser: true }], x: 0, y: k === 0 ? 0 : -RISE, w: STAIR_W, h: RISE, hinge: 'B', fitArt: false,
      anim: (s) => ({ rx: fold(s.p, 0.14 + k * 0.035, 0.3 + k * 0.035, -80, 0), sh: 0.42 * seg(s.p, 0.14 + k * 0.035, 0.3 + k * 0.035) }),
      children: [tread],
    };
    if (k === STEPS - 1) {
      tread.children.push({
        id: 'heart', a: '04g', ph: ['heart'], x: STAIR_W / 2 - 70, y: -140, w: 140, h: 170, hinge: 'B', heart: true,
        anim: (s) => {
          const up = fold(s.p, 0.42, 0.52, -80);
          const beat = seg(s.p, 0.5, 0.82) > 0 && seg(s.p, 0.5, 0.82) < 1 ? Math.max(0, S(s.t * 1.05)) ** 6 : 0;
          return { rx: up, sx: 1 + beat * 0.07, sy: 1 + beat * 0.07, glow: seg(s.p, 0.46, 0.56) * (0.6 + 0.4 * beat) };
        },
      });
    }
    child = riser;
  }
  return child;
}
function fan(side) {
  const sign = side === 'L' ? -1 : 1;
  const angles = [12, 28, 44, 60, 76];
  return {
    id: 'fan' + side, group: true, x: side === 'L' ? 250 : 674, y: 340, w: 100, h: 520, band: 5, contact: true,
    anim: stand(0.22, 0.46, -78),
    children: angles.map((ang, i) => {
      const C = [[257, 703], [253, 803], [303, 904], [306, 1004], [280, 1014]][i];
      const h = C[1] * 0.56, w = C[0] * 0.56;
      return {
      id: 'rib' + side + (i + 1), a: '04/rib-' + side + (i + 1),
      ph: ['rib', { k: i }], back: ['ribBack'], x: 50 - w / 2, y: 520 - h, w, h, origin: '50% 97%', z: i * 1.5, fitArt: false,
      anim: (s) => {
        const open = ease(seg(s.p, 0.3 + i * 0.03, 0.56 + i * 0.02));
        // blades breathe a hair with the heart once fully open
        const br = seg(s.p, 0.56, 0.82) > 0 ? S(s.t * 1.05 - i * 0.3) * 1.2 * seg(s.p, 0.56, 0.62) : 0;
        return { rz: sign * (ang * open * 0.62 + br), ry: sign * -28 * open };
      },
    }; }),
  };
}
const s04 = {
  id: '04',
  phoneZoom: 0.84,
  ground: { a: '04a', tint: '#201D25' },
  slip: 0.94,
  len: 2.7,
  pieces: [
    { id: 'secret', secret: 'a heart needs a body', x: 520, y: 940, w: 440, h: 50, band: 1, z: 0.8, rot: -6 },
    { id: 'tall', a: '04b', ph: ['tallBack'], x: 60, y: 0, w: 900, h: 560, band: 2, anim: stand(0.1, 0.34, -80), cast: true },
    { id: 'chimney', a: '04i', ph: ['chimney'], x: 760, y: 40, w: 180, h: 230, band: 5, smoke: true,
      anim: (s) => ({ rx: fold(s.p, 0.5, 0.62, -84), sy: 1 + 0.04 * S(s.t * 0.9) * seg(s.p, 0.62, 0.7) }) },
    fan('L'), fan('R'),
    { id: 'stairs', group: true, x: 512 - STAIR_W / 2, y: 900, w: STAIR_W, h: 1, band: 4, contact: true,
      anim: () => ({}), children: [stairChain()] },
    { id: 'nib', a: '04h', ph: ['nib'], x: 240, y: 700, w: 140, h: 230, band: 4, contact: true, cast: true,
      anim: (s) => ({ rx: fold(s.p, 0.2, 0.36, -80) }) },
  ],
  cues: [
    ...Array.from({ length: 7 }, (_, k) => ({ at: 0.16 + k * 0.035, snd: 'click' })),
    { at: 0.32, snd: 'fold2' }, { at: 0.52, snd: 'heart' }, { at: 0.62, snd: 'breath' },
  ],
};

// ----------------------------------------------------------------- 05 gallery
const s05 = {
  id: '05',
  phoneZoom: 0.92,
  ground: { a: '05a', tint: '#54716C' },
  len: 2.4,
  pieces: [
    { id: 'secret', secret: 'the eighth one is for you', x: 60, y: 945, w: 440, h: 50, band: 1, z: 0.8, rot: -3 },
    { id: 'back', a: '05b', ph: ['portraits', { n: 3 }], x: 180, y: 40, w: 660, h: 400, band: 2, anim: stand(0.1, 0.32, -80), cast: true },
    { id: 'mid', a: '05c', ph: ['portraits', { n: 2 }], x: 40, y: 300, w: 470, h: 350, band: 3, anim: stand(0.16, 0.38, -82), cast: true, contact: true },
    { id: 'front', a: '05d', ph: ['portraits', { n: 2 }], x: 560, y: 380, w: 440, h: 330, band: 4, anim: stand(0.22, 0.44, -82), cast: true, contact: true },
    {
      id: 'eighth', a: '05e', ph: ['oval'], x: 330, y: 420, w: 340, h: 506, fitArt: false, band: 5, contact: true, cast: true,
      anim: (s) => ({ rx: fold(s.p, 0.46, 0.6, -96, 3) }),
      children: [
        { id: 'shL', a: '05f', ph: ['shutter'], back: ['card'], x: 62, y: 96, w: 108, h: 200, hinge: 'L', z: -1, fitArt: false,
          anim: (s) => ({ ry: -(14 + 60 * clamp(-s.lx) * seg(s.p, 0.55, 0.6) + 70 * ease(seg(s.p, 0.64, 0.74))) }) },
        { id: 'shR', a: '05g', ph: ['shutter'], back: ['card'], x: 170, y: 90, w: 108, h: 212, hinge: 'R', z: -1, fitArt: false,
          anim: (s) => ({ ry: 14 + 60 * clamp(s.lx) * seg(s.p, 0.55, 0.6) + 70 * ease(seg(s.p, 0.64, 0.74)) }) },
      ],
    },
    { id: 'nib', a: '05h', ph: ['nib'], x: 720, y: 640, w: 170, h: 280, band: 4, contact: true, cast: true,
      anim: (s) => ({ rx: fold(s.p, 0.3, 0.46, -80), tx: 120 * ease(seg(s.p, 0.6, 0.78)), ry: -25 * seg(s.p, 0.6, 0.7) }) },
    { id: 'seam', thread: true, path: 'M 120 980 C 300 950, 500 990, 700 955 S 920 975, 1010 950', from: 0.7, to: 0.8, band: 1 },
  ],
  cues: [{ at: 0.12, snd: 'fold' }, { at: 0.2, snd: 'fold2' }, { at: 0.48, snd: 'creak' }, { at: 0.65, snd: 'shutter' }, { at: 0.72, snd: 'thread' }],
};

// ----------------------------------------------------------------- 06 doorway
const s06 = {
  id: '06',
  ground: { a: '06a', tint: '#201D25' },
  len: 2.5,
  pieces: [
    { id: 'secret', secret: 'whoever holds it open, stays', x: 560, y: 915, w: 440, h: 50, band: 1, z: 0.8, rot: -4 },
    { id: 'outside', a: '06b', ph: ['outside'], x: 322, y: 120, w: 380, h: 380, band: 2, anim: stand(0.3, 0.46, -84), fitArt: false, cast: true },
    { id: 'roof', a: '06e', ph: ['roofUnder'], x: 70, y: -190, w: 880, h: 440, band: 1, cast: true, fitArt: false,
      anim: (s) => ({ rx: fold(s.p, 0.12, 0.36, -82) - 0 * ease(seg(s.p, 0.36, 0.5)) - 3 * Math.max(0, S(s.t * 9)) * seg(s.p, 0.06, 0.1) * (1 - seg(s.p, 0.12, 0.14)) }) },
    { id: 'wallL', a: '06c', ph: ['wall'], back: ['card'], x: 40, y: 280, w: 330, h: 460, band: 3, origin: '0% 100%', cast: true, contact: true,
      anim: (s) => ({ rx: fold(s.p, 0.18, 0.4, -84), ry: -fold(s.p, 0.36, 0.5, 28) }) },
    { id: 'wallR', a: '06d', ph: ['wall', { dark: true }], back: ['card'], x: 654, y: 280, w: 330, h: 460, band: 3, origin: '100% 100%', cast: true, contact: true,
      anim: (s) => ({ rx: fold(s.p, 0.18, 0.4, -84), ry: fold(s.p, 0.36, 0.5, 28) }) },
    { id: 'sill', a: '06f', ph: ['threshold'], x: 300, y: 690, w: 420, h: 100, band: 1, flat: true, z: 1 },
    { id: 'thread', thread: true, path: 'M 300 740 L 300 290 L 720 290 L 720 740', from: 0.44, to: 0.56, band: 1, tighten: [0.56, 0.62] },
    {
      id: 'nib', group: true, x: 425, y: 540, w: 180, h: 300, band: 4,
      anim: (s) => {
        const w = ease(seg(s.p, 0.5, 0.74));
        return { rx: fold(s.p, 0.24, 0.4, -80), tz: 0, ty: 0, tx: 0, walkY: -270 * w, sx: 1 - 0.2 * w, sy: 1 - 0.2 * w };
      },
      walk: true,
      children: [
        { id: 'n1', full: true, fitArt: false, a: '06g', ph: ['nib', { pose: 1 }], x: 0, y: 0, w: 180, h: 300, anim: (s) => ({ o: 1 - seg(s.p, 0.56, 0.6) }) },
        { id: 'n2', full: true, fitArt: false, a: '06h', ph: ['nib', { pose: 2 }], x: 0, y: 0, w: 180, h: 300, anim: (s) => ({ o: seg(s.p, 0.56, 0.6) - seg(s.p, 0.66, 0.7) }) },
        { id: 'n3', full: true, fitArt: false, a: '06i', ph: ['nib', { pose: 3 }], x: 0, y: 0, w: 180, h: 300, anim: (s) => ({ o: seg(s.p, 0.66, 0.7) }) },
      ],
    },
    { id: 'nibShadow', a: '06j', ph: ['readerShadow'], x: 430, y: 790, w: 230, h: 76, band: 1, flat: true, z: 1, nibShadow: true, fitArt: false,
      anim: (s) => { const g = seg(s.p, 0.68, 0.8); return { o: g * 0.85, sx: 0.3 + 0.7 * g, ty: -270 * ease(seg(s.p, 0.5, 0.74)) }; } },
  ],
  cues: [{ at: 0.07, snd: 'rumble' }, { at: 0.14, snd: 'fold' }, { at: 0.22, snd: 'fold2' }, { at: 0.5, snd: 'thread' },
    { at: 0.56, snd: 'step' }, { at: 0.62, snd: 'step' }, { at: 0.68, snd: 'step' }, { at: 0.74, snd: 'silence' }],
};

// ----------------------------------------------------------------- 07 enclosure (screen-aligned, not on the book)
const s07 = {
  id: '07',
  enclosure: true,
  len: 2.6,
  // layers live in a viewport-aligned rig; sizes in viewport fractions
  layers: [
    { id: 'world', a: '07a', ph: ['outside'], kind: 'world' },
    { id: 'gate', a: '07b', ph: ['gate'], kind: 'gate' },
    { id: 'nibfree', a: '07c', ph: ['nib', { pose: 0 }], kind: 'nib' },
    { id: 'nshadow', a: '07d', ph: ['readerShadow'], kind: 'nshadow' },
    { id: 'wallL', a: '06c', ph: ['wall'], kind: 'wallL' },
    { id: 'wallR', a: '06d', ph: ['wall', { dark: true }], kind: 'wallR' },
    { id: 'roof', a: '06e', ph: ['roofUnder'], kind: 'roof' },
    { id: 'loop', a: '07e', kind: 'loop' },
  ],
  cues: [{ at: 0.2, snd: 'stretch' }, { at: 0.55, snd: 'whisper' }, { at: 0.8, snd: 'stretch' }],
};

// ----------------------------------------------------------------- 08 ending
const s08 = {
  id: '08',
  phoneZoom: 0.9,
  ground: { a: '08a', tint: '#E7A13F' },
  len: 2.4,
  last: true,
  pieces: [
    { id: 'secret', secret: 'three knocks means someone is home', x: 40, y: 965, w: 440, h: 50, band: 1, z: 0.8, rot: -3 },
    { id: 'neighbors', a: '08b', ph: ['neighbors'], x: 40, y: 60, w: 940, h: 420, band: 2, anim: stand(0.08, 0.3, -80), cast: true },
    {
      id: 'house', group: true, x: 300, y: 150, w: 320, h: 490, band: 3, contact: true, cast: 'house',
      anim: (s) => ({ rx: fold(s.p, 0.14, 0.4, -82), tz: (s.knock || 0) * 6 }),
      children: [
        { id: 'roof', a: '01e', ph: ['roof'], back: ['card'], x: -36, y: -36, w: 392, h: 242, hinge: 'B', z: -60, fitArt: false,
          anim: (s) => { const h = ease(seg(s.p, 0.14, 0.4)), r = ease(seg(s.p, 0.22, 0.46)); return { rx: 170 * (1 - h) + 82 * (h - r) }; } },
        { id: 'glow', glow: true, x: 117, y: 168, w: 86, h: 56, z: -2, origin: '50% 50%' },
        { id: 'halfL', a: '01c', ph: ['houseHalf', { side: 'L' }], x: 0, y: 0, w: 160, h: 490, origin: '100% 100%', fitArt: false, anim: (s) => ({ ry: -fold(s.p, 0.2, 0.42, 24, 1) }) },
        { id: 'halfR', a: '01d', ph: ['houseHalf', { side: 'R' }], x: 160, y: 0, w: 160, h: 490, origin: '0% 100%', fitArt: false, anim: (s) => ({ ry: fold(s.p, 0.2, 0.42, 24, 1) }) },
        { id: 'door', a: '01f', ph: ['door'], back: ['doorBack'], x: 125, y: 330, w: 69, h: 142, hinge: 'L', z: 3, fitArt: false, anim: (s) => ({ ry: -10 * (s.knock || 0) }) },
      ],
    },
    { id: 'seamH', thread: true, path: 'M 460 642 C 465 720, 455 800, 470 1010', from: 0.3, to: 0.5, band: 1 },
    { id: 'child', a: '08c', ph: ['child'], x: 860, y: 650, w: 110, h: 220, band: 4, contact: true, cast: true,
      anim: (s) => ({ rx: fold(s.p, 0.3, 0.42, -80), tx: -210 * ease(seg(s.p, 0.38, 0.58)), ty: 0 }) },
    { id: 'gate', a: '08d', ph: ['gate'], x: 560, y: 650, w: 360, h: 190, band: 5, contact: true, anim: stand(0.26, 0.44, -80), cast: true },
    { id: 'tail', thread: true, path: 'M 512 1010 C 600 990, 800 1010, 1000 980 S 1030 900, 1015 800', from: 0.72, to: 0.86, band: 6 },
  ],
  knocks: { at: [[410, 690], [460, 705], [510, 690]], from: 0.64 },
  cues: [{ at: 0.12, snd: 'fold' }, { at: 0.3, snd: 'fold2' }, { at: 0.45, snd: 'steps' }, { at: 0.64, snd: 'knock' }, { at: 0.8, snd: 'chime' }],
};

// the seven lines written in the dark, in reading order
export const SECRETS = ["don’t let it in", "it cannot leave without one of you", "every window is the same window", "a heart needs a body", "the eighth one is for you", "whoever holds it open, stays", "three knocks means someone is home"];

export const SPREADS = [s01, s02, s03, s04, s05, s06, s07, s08];
