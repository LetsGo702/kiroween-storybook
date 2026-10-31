// Procedural stand-in paper cutouts (SVG data URIs) used until a layer's
// real hand-drawn art exists in assets/manifest.json. They keep the engine
// testable and give every piece a believable silhouette in the palette.

export const C = {
  cream: '#E9D9B5', soot: '#201D25', plum: '#51445F', teal: '#54716C',
  amber: '#E7A13F', red: '#B64037', card: '#efe3c6', ink: '#2b2530',
};

const cache = new Map();

function wrap(w, h, body, extraDefs = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">` +
    `<defs><filter id="w" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7"/>` +
    `<feDisplacementMap in="SourceGraphic" scale="5"/></filter>` +
    `<filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" result="n"/><feColorMatrix in="n" type="saturate" values="0"/>` +
    `<feComponentTransfer><feFuncA type="table" tableValues="0 0.18"/></feComponentTransfer><feComposite in2="SourceGraphic" operator="in"/>` +
    `<feBlend in="SourceGraphic" mode="multiply"/></filter>${extraDefs}</defs>` +
    `<g filter="url(#w)">${body}</g></svg>`;
}

const ink = (w = 4) => `stroke="${C.ink}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

function hatch(x, y, w, h, gap = 14, col = C.ink, op = 0.35) {
  let s = '';
  for (let i = -h; i < w; i += gap) s += `<line x1="${x + i}" y1="${y + h}" x2="${x + i + h}" y2="${y}" stroke="${col}" stroke-width="1.6" opacity="${op}"/>`;
  return `<g clip-path="inset(0)">${s}</g>`;
}

const shapes = {
  ground(w, h, o) {
    // page ground: mostly transparent wash so the leaf paper reads through
    const col = o.tint || C.plum;
    let s = `<rect x="0" y="0" width="${w}" height="${h}" fill="none"/>`;
    s += `<ellipse cx="${w * 0.75}" cy="${h * 0.86}" rx="${w * 0.28}" ry="${h * 0.12}" fill="${col}" opacity="0.18"/>`;
    s += `<ellipse cx="${w * 0.2}" cy="${h * 0.93}" rx="${w * 0.22}" ry="${h * 0.07}" fill="${col}" opacity="0.14"/>`;
    s += `<path d="M ${w * 0.52} ${h * 0.97} C ${w * 0.6} ${h * 0.8}, ${w * 0.7} ${h * 0.82}, ${w * 0.95} ${h * 0.7}" ${ink(3)} fill="none" opacity="0.35"/>`;
    return s;
  },
  houseHalf(w, h, o) {
    const left = o.side === 'L';
    const peak = left ? `M ${w} ${h * 0.28} L ${w * 0.45} ${h * 0.05} L ${w * 0.06} ${h * 0.36}` : `M 0 ${h * 0.28} L ${w * 0.55} ${h * 0.02} L ${w * 0.95} ${h * 0.33}`;
    const d = left ? `${peak} L ${w * 0.04} ${h * 0.97} L ${w} ${h * 0.97} Z` : `${peak} L ${w * 0.97} ${h * 0.97} L 0 ${h * 0.97} Z`;
    let s = `<path d="${d}" fill="${o.fill || C.soot}" ${ink(5)}/>`;
    s += `<g opacity="0.5">${hatch(0, h * 0.3, w, h * 0.65, 18, C.plum, 0.6)}</g>`;
    if (!left) s += `<rect x="${w * 0.38}" y="${h * 0.36}" width="${w * 0.32}" height="${w * 0.32}" fill="${C.amber}" ${ink(4)}/>`;
    s += `<rect x="${left ? w * 0.82 : 0}" y="${h * 0.3}" width="${w * 0.18}" height="${h * 0.66}" fill="none" stroke="${C.cream}" stroke-width="2" opacity="0.35"/>`;
    return s;
  },
  roof(w, h) {
    const d = `M 10 ${h - 20} L ${w * 0.18} ${h * 0.25} L ${w * 0.3} ${h * 0.55} L ${w * 0.5} ${h * 0.04} L ${w * 0.68} ${h * 0.5} L ${w * 0.82} ${h * 0.2} L ${w - 10} ${h - 20} Z`;
    return `<path d="${d}" fill="${C.soot}" ${ink(5)}/>` + hatch(0, 0, w, h, 16, C.teal, 0.45) +
      `<path d="M ${w * 0.08} ${h - 30} L ${w * 0.92} ${h - 30}" stroke="${C.cream}" stroke-width="3" stroke-dasharray="10 8" opacity="0.6"/>`;
  },
  door(w, h) {
    return `<path d="M 6 ${h - 4} L 6 ${h * 0.16} Q ${w / 2} 0 ${w - 6} ${h * 0.16} L ${w - 6} ${h - 4} Z" fill="${C.teal}" ${ink(5)}/>` +
      `<circle cx="${w * 0.75}" cy="${h * 0.55}" r="${w * 0.07}" fill="${C.amber}" ${ink(2)}/>` + hatch(0, 0, w, h, 12, C.soot, 0.3);
  },
  doorBack(w, h) {
    return `<path d="M 6 ${h - 4} L 6 ${h * 0.16} Q ${w / 2} 0 ${w - 6} ${h * 0.16} L ${w - 6} ${h - 4} Z" fill="${C.card}" ${ink(4)}/>`;
  },
  glow(w, h) {
    return `<rect x="0" y="0" width="${w}" height="${h}" fill="${C.amber}" opacity="0.95"/>`;
  },
  sleeve(w, h) {
    return `<path d="M ${w * 0.1} ${h} L ${w * 0.25} ${h * 0.35} L ${w * 0.6} ${h * 0.3} L ${w * 0.55} ${h} Z" fill="${C.amber}" ${ink(4)}/>` +
      `<path d="M ${w * 0.32} ${h * 0.6} l 14 -12 l 6 18 z" fill="${C.cream}"/>` +
      `<ellipse cx="${w * 0.45}" cy="${h * 0.25}" rx="${w * 0.14}" ry="${h * 0.1}" fill="${C.cream}" ${ink(3)}/>`;
  },
  moonTrees(w, h) {
    return `<path d="M ${w * 0.78} ${h * 0.12} a ${h * 0.16} ${h * 0.16} 0 1 0 ${h * 0.12} ${h * 0.3} a ${h * 0.12} ${h * 0.12} 0 1 1 -${h * 0.12} -${h * 0.3} z" fill="${C.plum}" ${ink(3)}/>` +
      `<path d="M ${w * 0.15} ${h} L ${w * 0.17} ${h * 0.45} L ${w * 0.08} ${h * 0.25} M ${w * 0.17} ${h * 0.5} L ${w * 0.27} ${h * 0.2} L ${w * 0.3} ${h * 0.08} M ${w * 0.22} ${h * 0.33} L ${w * 0.14} ${h * 0.12}" ${ink(9)} fill="none"/>` +
      `<path d="M ${w * 0.88} ${h} L ${w * 0.86} ${h * 0.6} L ${w * 0.95} ${h * 0.42} M ${w * 0.86} ${h * 0.65} L ${w * 0.78} ${h * 0.5}" ${ink(7)} fill="none"/>` +
      `<path d="M 0 ${h} Q ${w / 2} ${h * 0.82} ${w} ${h}" fill="${C.plum}" opacity="0.6"/>`;
  },
  nib(w, h, o) {
    // Nib: pumpkin raincoat, pointed hood, striped socks, black bag, notch on left sleeve
    const pose = o.pose || 0;
    const lean = [0, 6, -4, 10][pose] || 0;
    let s = `<g transform="rotate(${lean} ${w / 2} ${h})">`;
    s += `<rect x="${w * 0.36}" y="${h * 0.78}" width="${w * 0.1}" height="${h * 0.2}" fill="${C.cream}" ${ink(3)}/>`;
    s += `<rect x="${w * 0.54}" y="${h * 0.78}" width="${w * 0.1}" height="${h * 0.2}" fill="${C.cream}" ${ink(3)}/>`;
    for (let i = 0; i < 4; i++) s += `<rect x="${w * 0.36}" y="${h * (0.8 + i * 0.045)}" width="${w * 0.28}" height="${h * 0.018}" fill="${C.red}" opacity="0.8"/>`;
    s += `<path d="M ${w * 0.5} ${h * 0.02} L ${w * 0.72} ${h * 0.3} L ${w * 0.8} ${h * 0.8} L ${w * 0.2} ${h * 0.8} L ${w * 0.28} ${h * 0.3} Z" fill="${C.amber}" ${ink(5)}/>`;
    s += `<ellipse cx="${w * 0.5}" cy="${h * 0.27}" rx="${w * 0.14}" ry="${h * 0.08}" fill="${C.cream}" ${ink(3)}/>`;
    s += `<circle cx="${w * 0.45}" cy="${h * 0.27}" r="3" fill="${C.ink}"/><circle cx="${w * 0.55}" cy="${h * 0.27}" r="3" fill="${C.ink}"/>`;
    if (!o.noArm) s += `<path d="M ${w * 0.7} ${h * 0.38} L ${w * 0.86} ${h * 0.62} L ${w * 0.78} ${h * 0.66} L ${w * 0.66} ${h * 0.48}" fill="${C.amber}" ${ink(4)}/><path d="M ${w * 0.8} ${h * 0.55} l 8 -4 l 2 10 z" fill="${C.cream}"/>`;
    s += `<rect x="${w * 0.08}" y="${h * 0.55}" width="${w * 0.2}" height="${w * 0.2}" fill="${C.soot}" ${ink(3)}/>`;
    s += hatch(w * 0.25, h * 0.3, w * 0.5, h * 0.5, 12, C.red, 0.25);
    s += `</g>`;
    return s;
  },
  arm(w, h) {
    return `<path d="M ${w * 0.3} 6 L ${w * 0.7} 6 L ${w * 0.6} ${h * 0.75} L ${w * 0.38} ${h * 0.75} Z" fill="${C.amber}" ${ink(4)}/>` +
      `<path d="M ${w * 0.42} ${h * 0.3} l 12 -8 l 4 16 z" fill="${C.cream}"/>` +
      `<ellipse cx="${w * 0.49}" cy="${h * 0.84}" rx="${w * 0.14}" ry="${h * 0.1}" fill="${C.cream}" ${ink(3)}/>`;
  },
  hall(w, h) {
    let s = `<path d="M 10 ${h} L 10 ${h * 0.08} L ${w - 10} ${h * 0.04} L ${w - 10} ${h} Z" fill="${C.teal}" ${ink(5)}/>`;
    for (let x = 40; x < w; x += 46) s += `<path d="M ${x} ${h * 0.08} L ${x + 4} ${h}" stroke="${C.cream}" stroke-width="3" opacity="0.25"/>`;
    s += `<path d="M ${w * 0.35} ${h} L ${w * 0.4} ${h * 0.3} L ${w * 0.6} ${h * 0.3} L ${w * 0.65} ${h} Z" fill="${C.soot}"/>`;
    s += `<rect x="10" y="${h * 0.86}" width="${w - 20}" height="${h * 0.06}" fill="${C.soot}" opacity="0.6"/>`;
    return s;
  },
  keeper(w, h) {
    return `<path d="M ${w * 0.3} ${h} Q ${w * 0.1} ${h * 0.4} ${w * 0.42} ${h * 0.08} Q ${w * 0.7} ${h * 0.02} ${w * 0.75} ${h * 0.3} Q ${w * 0.95} ${h * 0.7} ${w * 0.75} ${h} Z" fill="${C.plum}" opacity="0.85"/>` +
      `<rect x="${w * 0.38}" y="${h * 0.22}" width="${w * 0.1}" height="${w * 0.1}" fill="${C.cream}"/><rect x="${w * 0.56}" y="${h * 0.22}" width="${w * 0.1}" height="${w * 0.1}" fill="${C.cream}"/>`;
  },
  doorframe(w, h) {
    return `<path fill-rule="evenodd" d="M 10 ${h} L 14 ${h * 0.12} Q ${w / 2} -10 ${w - 14} ${h * 0.1} L ${w - 10} ${h} Z M ${w * 0.25} ${h} L ${w * 0.25} ${h * 0.3} Q ${w / 2} ${h * 0.14} ${w * 0.75} ${h * 0.3} L ${w * 0.75} ${h} Z" fill="${C.soot}" ${ink(5)}/>` + hatch(0, 0, w * 0.25, h, 14, C.teal, 0.5);
  },
  doorleaf(w, h) {
    return `<path d="M 4 ${h - 4} L 4 ${h * 0.12} Q ${w / 2} 0 ${w - 4} ${h * 0.12} L ${w - 4} ${h - 4} Z" fill="${C.teal}" ${ink(5)}/>` + hatch(0, 0, w, h, 16, C.soot, 0.3) +
      `<rect x="${w * 0.2}" y="${h * 0.25}" width="${w * 0.6}" height="${h * 0.25}" fill="none" ${ink(3)}/><rect x="${w * 0.2}" y="${h * 0.58}" width="${w * 0.6}" height="${h * 0.3}" fill="none" ${ink(3)}/>`;
  },
  readerShadow(w, h) {
    return `<path d="M ${w} ${h * 0.1} Q ${w * 0.55} ${h * 0.05} ${w * 0.35} ${h * 0.5} Q ${w * 0.2} ${h * 0.95} 0 ${h} L ${w} ${h} Z" fill="${C.plum}" opacity="0.55"/>`;
  },
  sky(w, h) {
    return `<path d="M 0 ${h} L 0 ${h * 0.3} Q ${w * 0.2} ${h * 0.1} ${w * 0.4} ${h * 0.25} Q ${w * 0.6} ${h * 0.05} ${w * 0.8} ${h * 0.22} Q ${w * 0.95} ${h * 0.12} ${w} ${h * 0.3} L ${w} ${h} Z" fill="${C.plum}" opacity="0.8" ${ink(4)}/>` +
      `<circle cx="${w * 0.8}" cy="${h * 0.42}" r="${h * 0.12}" fill="${C.cream}" ${ink(3)}/>`;
  },
  terrace(w, h, o) {
    const back = o.back;
    const f = back ? C.card : (o.fill || C.soot);
    const d = `M 8 ${h - 4} L 8 ${h * 0.25} L ${w * 0.5} ${h * 0.04} L ${w - 8} ${h * 0.25} L ${w - 8} ${h - 4} Z`;
    let s = `<path d="${d}" fill="${f}" ${ink(5)}/>`;
    if (back) {
      s += `<path d="M ${w / 2} ${h * 0.1} L ${w / 2} ${h - 10}" stroke="${C.ink}" stroke-width="1.5" stroke-dasharray="6 6" opacity="0.4"/>`;
      s += `<rect x="20" y="${h - 34}" width="${w - 40}" height="22" fill="none" stroke="${C.ink}" opacity="0.3"/>`;
      return s;
    }
    s += hatch(0, h * 0.25, w, h * 0.75, 18, C.cream, 0.18);
    s += `<rect x="${w * 0.3}" y="${h * 0.3}" width="${w * 0.4}" height="${w * 0.4}" fill="${C.amber}" ${ink(4)}/>`;
    s += `<rect x="${w * 0.38}" y="${h * 0.7}" width="${w * 0.24}" height="${h * 0.28}" fill="${C.ink}" opacity="0.7"/>`;
    if (o.chimney) s += `<rect x="${w * 0.7}" y="0" width="${w * 0.1}" height="${h * 0.2}" fill="${f}" ${ink(4)}/>`;
    return s;
  },
  tread(w, h, o) {
    return `<rect x="0" y="0" width="${w}" height="${h}" fill="${o.riser ? '#3d5752' : C.teal}" stroke="${C.ink}" stroke-width="4"/>` +
      `<rect x="0" y="${o.riser ? 0 : h - 7}" width="${w}" height="7" fill="${C.cream}" opacity="0.8"/>` + hatch(0, 0, w, h, o.riser ? 9 : 22, C.soot, o.riser ? 0.5 : 0.25);
  },
  rib(w, h, o) {
    const k = o.k || 0;
    const d = `M ${w * 0.42} ${h} C ${w * 0.1} ${h * 0.7}, ${w * 0.08} ${h * 0.3}, ${w * 0.5} 4 C ${w * 0.55} ${h * 0.3}, ${w * 0.62} ${h * 0.7}, ${w * 0.6} ${h} Z`;
    return `<path d="${d}" fill="${k % 2 ? C.plum : C.soot}" ${ink(4)}/>` +
      `<path d="M ${w * 0.5} ${h * 0.95} C ${w * 0.3} ${h * 0.65}, ${w * 0.28} ${h * 0.3}, ${w * 0.5} ${h * 0.06}" stroke="${C.cream}" stroke-width="3" fill="none" opacity="0.55"/>`;
  },
  ribBack(w, h) {
    const d = `M ${w * 0.42} ${h} C ${w * 0.1} ${h * 0.7}, ${w * 0.08} ${h * 0.3}, ${w * 0.5} 4 C ${w * 0.55} ${h * 0.3}, ${w * 0.62} ${h * 0.7}, ${w * 0.6} ${h} Z`;
    return `<path d="${d}" fill="${C.card}" ${ink(3)}/>`;
  },
  tallBack(w, h) {
    return `<path fill-rule="evenodd" d="M 10 ${h} L 10 ${h * 0.4} L ${w * 0.2} ${h * 0.1} L ${w * 0.35} ${h * 0.35} L ${w * 0.5} 6 L ${w * 0.65} ${h * 0.32} L ${w * 0.8} ${h * 0.08} L ${w - 10} ${h * 0.4} L ${w - 10} ${h} Z M ${w * 0.36} ${h} L ${w * 0.38} ${h * 0.45} Q ${w / 2} ${h * 0.25} ${w * 0.62} ${h * 0.45} L ${w * 0.64} ${h} Z" fill="${C.plum}" ${ink(5)}/>` + hatch(0, 0, w, h, 20, C.soot, 0.4);
  },
  heart(w, h) {
    return `<path d="M ${w / 2} ${h * 0.92} L ${w * 0.12} ${h * 0.45} L ${w * 0.22} ${h * 0.18} L ${w * 0.5} ${h * 0.3} L ${w * 0.78} ${h * 0.18} L ${w * 0.88} ${h * 0.45} Z" fill="${C.amber}" ${ink(5)}/>` +
      `<path d="M ${w / 2} ${h * 0.3} L ${w / 2} ${h * 0.92} M ${w * 0.12} ${h * 0.45} L ${w * 0.88} ${h * 0.45}" ${ink(2)} opacity="0.5"/>`;
  },
  chimney(w, h) {
    return `<rect x="${w * 0.35}" y="${h * 0.45}" width="${w * 0.3}" height="${h * 0.55}" fill="${C.soot}" ${ink(5)}/>` +
      `<path d="M ${w * 0.5} ${h * 0.45} C ${w * 0.2} ${h * 0.3}, ${w * 0.8} ${h * 0.2}, ${w * 0.45} 6" stroke="${C.cream}" stroke-width="16" fill="none" opacity="0.8" stroke-linecap="round"/>`;
  },
  portraits(w, h, o) {
    const n = o.n || 3;
    let s = `<rect x="${w * 0.06}" y="${h * 0.88}" width="${w * 0.88}" height="${h * 0.1}" fill="${C.soot}" ${ink(3)}/>`;
    for (let i = 0; i < n; i++) {
      const fw = w / n * 0.8, x = w / n * i + w / n * 0.1, y = h * 0.12 + (i % 2) * h * 0.06;
      s += `<rect x="${x}" y="${y}" width="${fw}" height="${h * 0.66}" rx="8" fill="${C.soot}" ${ink(4)}/>`;
      s += `<rect x="${x + 14}" y="${y + 14}" width="${fw - 28}" height="${h * 0.66 - 28}" fill="${C.card}"/>`;
      s += `<ellipse cx="${x + fw / 2}" cy="${y + h * 0.22}" rx="${fw * 0.16}" ry="${fw * 0.2}" fill="${C.cream}" ${ink(3)}/>`;
      s += `<rect x="${x + fw * 0.3}" y="${y + h * 0.38}" width="${fw * 0.4}" height="${fw * 0.3}" fill="${C.soot}" ${ink(2)}/>`;
      s += `<rect x="${x + fw * 0.45}" y="${y + h * 0.42}" width="${fw * 0.1}" height="${fw * 0.1}" fill="${C.amber}"/>`;
    }
    return s;
  },
  oval(w, h) {
    return `<path fill-rule="evenodd" d="M ${w / 2} 10 C ${w + 20} 10, ${w + 20} ${h - 60}, ${w / 2} ${h - 60} C -20 ${h - 60}, -20 10, ${w / 2} 10 Z M ${w / 2} 60 C ${w - 40} 60, ${w - 40} ${h - 110}, ${w / 2} ${h - 110} C 40 ${h - 110}, 40 60, ${w / 2} 60 Z" fill="${C.card}" ${ink(6)}/>` +
      `<rect x="${w * 0.4}" y="${h - 62}" width="${w * 0.2}" height="58" fill="${C.soot}" ${ink(3)}/>` +
      `<path d="M ${w * 0.4} 14 Q ${w / 2} -20 ${w * 0.6} 14" stroke="${C.red}" stroke-width="5" fill="none"/>`;
  },
  shutter(w, h) {
    let s = `<rect x="4" y="4" width="${w - 8}" height="${h - 8}" fill="${C.soot}" ${ink(4)}/>`;
    for (let y = 30; y < h - 20; y += 34) s += `<path d="M 14 ${y} L ${w - 14} ${y + 8}" stroke="${C.plum}" stroke-width="6"/>`;
    return s;
  },
  wall(w, h, o) {
    let s = `<path d="M 6 ${h - 4} L 6 ${h * 0.12} L ${w - 6} ${h * 0.02} L ${w - 6} ${h - 4} Z" fill="${C.teal}" ${ink(5)}/>` + hatch(0, 0, w, h, 22, C.soot, 0.3);
    s += `<rect x="${w * 0.3}" y="${h * 0.25}" width="${w * 0.4}" height="${w * 0.4}" fill="${o.dark ? C.soot : '#8fa7a1'}" ${ink(4)}/>`;
    return s;
  },
  roofUnder(w, h) {
    return `<path d="M 10 ${h - 10} L ${w * 0.2} ${h * 0.2} L ${w * 0.35} ${h * 0.5} L ${w * 0.5} 8 L ${w * 0.65} ${h * 0.5} L ${w * 0.8} ${h * 0.2} L ${w - 10} ${h - 10} Z" fill="${C.soot}" ${ink(5)}/>` +
      `<path d="M ${w * 0.5} 12 L ${w * 0.5} ${h - 12}" stroke="${C.cream}" stroke-width="10"/>` + hatch(0, 0, w, h, 18, C.plum, 0.6);
  },
  outside(w, h) {
    return `<rect width="${w}" height="${h}" fill="#7d8fa3"/><rect y="${h * 0.6}" width="${w}" height="${h * 0.4}" fill="#9a8f7a"/>` +
      `<ellipse cx="${w / 2}" cy="${h * 0.6}" rx="${w * 0.6}" ry="${h * 0.12}" fill="${C.amber}" opacity="0.55"/>` +
      `<path d="M 0 ${h * 0.6} L ${w * 0.1} ${h * 0.42} L ${w * 0.2} ${h * 0.6} L ${w * 0.3} ${h * 0.38} L ${w * 0.42} ${h * 0.6} M ${w * 0.6} ${h * 0.6} L ${w * 0.72} ${h * 0.4} L ${w * 0.84} ${h * 0.6} L ${w * 0.92} ${h * 0.45} L ${w} ${h * 0.6}" fill="${C.plum}" opacity="0.6" ${ink(3)}/>`;
  },
  threshold(w, h) {
    return `<rect x="0" y="${h * 0.3}" width="${w}" height="${h * 0.5}" fill="${C.teal}" ${ink(4)}/><path d="M 0 ${h * 0.55} L ${w} ${h * 0.5}" stroke="${C.red}" stroke-width="5"/>`;
  },
  gate(w, h) {
    let s = '';
    for (let x = 12; x < w; x += w / 9) s += `<path d="M ${x} ${h} L ${x + 4} ${h * 0.2} L ${x + 14} ${h * 0.08} L ${x + 24} ${h * 0.2} L ${x + 26} ${h}" fill="${C.card}" ${ink(4)}/>`;
    s += `<rect x="0" y="${h * 0.42}" width="${w}" height="${h * 0.1}" fill="${C.soot}" ${ink(3)}/>`;
    return s;
  },
  child(w, h) {
    return `<path d="M ${w * 0.3} ${h * 0.05} L ${w * 0.38} ${h * 0.14} L ${w * 0.62} ${h * 0.14} L ${w * 0.7} ${h * 0.05} L ${w * 0.75} ${h * 0.3} L ${w * 0.82} ${h * 0.92} L ${w * 0.18} ${h * 0.92} L ${w * 0.25} ${h * 0.3} Z" fill="${C.plum}" ${ink(4)}/>` +
      `<ellipse cx="${w / 2}" cy="${h * 0.26}" rx="${w * 0.15}" ry="${h * 0.07}" fill="${C.cream}" opacity="0.8"/>` +
      `<rect x="${w * 0.7}" y="${h * 0.6}" width="${w * 0.22}" height="${w * 0.24}" fill="${C.card}" ${ink(3)}/>`;
  },
  neighbors(w, h) {
    return `<path d="M 20 ${h} L 20 ${h * 0.45} L ${w * 0.15} ${h * 0.2} L ${w * 0.3} ${h * 0.45} L ${w * 0.3} ${h} Z" fill="#a9b7b0" ${ink(4)}/>` +
      `<path d="M ${w * 0.66} ${h} L ${w * 0.66} ${h * 0.5} L ${w * 0.8} ${h * 0.25} L ${w * 0.96} ${h * 0.5} L ${w * 0.96} ${h} Z" fill="${C.card}" ${ink(4)}/>` +
      `<path d="M ${w * 0.5} ${h} L ${w * 0.5} ${h * 0.4} M ${w * 0.5} ${h * 0.55} L ${w * 0.42} ${h * 0.3} M ${w * 0.5} ${h * 0.5} L ${w * 0.6} ${h * 0.25}" ${ink(8)} fill="none"/>`;
  },
  title(w, h) { return ''; },
  card(w, h) { return `<rect x="2" y="2" width="${w - 4}" height="${h - 4}" fill="${C.card}" ${ink(3)}/>`; },
};

export function placeholder(shape, w, h, opts = {}) {
  const key = shape + w + 'x' + h + JSON.stringify(opts);
  if (cache.has(key)) return cache.get(key);
  const fn = shapes[shape] || shapes.card;
  // canvas size: keep data small, render at 1/2 design scale
  const svg = wrap(w, h, fn(w, h, opts));
  const uri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  cache.set(key, uri);
  return uri;
}
