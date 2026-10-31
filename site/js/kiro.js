// Kiroween guests: the Kiro ghost (witch hat, little cauldron) and its mini costumed ghosts, plus the
// dripping-orange "Kiroween" lettering. Drawn as paper cut-outs in inline SVG (cream rim, ink line) so
// they sit with the book's art; swapped for the art agent's sheets when kiro/* layers exist.

export function ghostSVG({ size = 120, hat = '#6b3fc4', cauldron = true, costume = null, wave = 0 } = {}) {
  const arm = `<path d="M30 70 q-14 ${-8 - wave * 10} -20 ${-18 - wave * 14}" stroke="#201D25" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  const costumes = {
    pumpkin: '<circle cx="50" cy="20" r="9" fill="#E7A13F" stroke="#201D25" stroke-width="2.5"/><rect x="48" y="8" width="4" height="5" fill="#54716C"/>',
    vampire: '<path d="M26 44 L50 62 L74 44 L80 70 L20 70 Z" fill="#B64037" stroke="#201D25" stroke-width="2.5"/>',
    bat: '<path d="M30 26 q-14 -12 -22 0 q8 -2 10 6 q4 -6 12 -6z M70 26 q14 -12 22 0 q-8 -2 -10 6 q-4 -6 -12 -6z" fill="#2a2229" stroke="#201D25" stroke-width="2"/>',
    sheet: '<path d="M34 30 q16 -10 32 0" stroke="#d9cdb4" stroke-width="5" fill="none"/>',
  };
  return `<svg viewBox="-12 -40 124 150" width="${size}" height="${size * 1.25}" aria-hidden="true">
  <g stroke-linejoin="round">
    <path d="M18 92 q8 8 16 0 q8 8 16 0 q8 8 16 0 q8 8 16 0 V46 C82 10 18 10 18 46 Z" fill="#efe1bf" stroke="#efe1bf" stroke-width="9"/>
    <path d="M18 92 q8 8 16 0 q8 8 16 0 q8 8 16 0 q8 8 16 0 V46 C82 10 18 10 18 46 Z" fill="#fbf8f1" stroke="#201D25" stroke-width="3"/>
    <ellipse cx="40" cy="46" rx="4.5" ry="6.5" fill="#201D25"/><ellipse cx="60" cy="46" rx="4.5" ry="6.5" fill="#201D25"/>
    <path d="M44 60 q6 5 12 0" stroke="#201D25" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    ${hat ? `<path d="M10 24 L90 24 L58 -30 L64 -12 Z" fill="${hat}" stroke="#201D25" stroke-width="3"/><path d="M16 24 h68" stroke="#E7A13F" stroke-width="5"/>` : ''}
    ${costume ? costumes[costume] || '' : ''}
    ${arm}
    ${cauldron ? '<g transform="translate(66 74)"><path d="M0 0 h30 q2 22 -15 22 q-17 0 -15 -22z" fill="#201D25" stroke="#efe1bf" stroke-width="2"/><ellipse cx="15" cy="0" rx="16" ry="4" fill="#7ad36b" stroke="#201D25" stroke-width="2"/><circle cx="9" cy="-6" r="3" fill="#a8f08e"/><circle cx="20" cy="-10" r="2" fill="#a8f08e"/></g>' : ''}
  </g></svg>`;
}

// "Kiroween" in dripping orange paint, on a cut-paper plate
export function kiroweenSVG({ width = 320, plate = true } = {}) {
  const drips = [[38, 14], [74, 22], [118, 10], [160, 26], [196, 16], [236, 20], [268, 12]]
    .map(([x, h]) => `<path d="M${x} 58 v${h} a4 4 0 0 0 8 0 v-${h}z" fill="#ff8a1f" stroke="#201D25" stroke-width="1.5"/>`).join('');
  return `<svg viewBox="0 0 310 96" width="${width}" height="${width * 96 / 310}" aria-label="Kiroween">
    ${plate ? '<path d="M6 10 L304 4 L300 70 L10 76 Z" fill="#201D25" stroke="#efe1bf" stroke-width="5"/>' : ''}
    ${drips}
    <text x="155" y="56" text-anchor="middle" font-family="'Fell SC', Georgia, serif" font-size="50" letter-spacing="1"
      fill="#ff8a1f" stroke="#3a1606" stroke-width="2" paint-order="stroke">Kiroween</text>
  </svg>`;
}
