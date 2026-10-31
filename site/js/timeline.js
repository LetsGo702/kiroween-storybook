// Pure progress helpers. Every visual state derives from scroll position
// (plus optional light/time for decorative motion), so reversing the scroll
// deterministically reverses the book.

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (p, a, b) => clamp((p - a) / (b - a));

// Slow start, decisive paper tension (design: cubic, no rubbery overshoot).
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeIn = (t) => t * t * t;
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);

// One small settle (about 2 degrees) after a completed fold.
export function fold(p, a, b, angle, settle = 2) {
  const t = seg(p, a, b);
  let v = ease(t) * angle;
  if (t >= 1 && settle) {
    const s = seg(p, b, b + 0.06);
    v += Math.sin(s * Math.PI) * settle * Math.sign(angle) * (1 - s);
  }
  return v;
}

// Global phase boundaries within a spread (design section 4).
export const PHASE = { establish: 0.12, unfold: 0.48, clue: 0.68, settle: 0.82 };

// Turn split: first 20% collapses pop-ups, remaining 80% rotates the leaf.
export function turnParts(t) {
  return { collapse: seg(t, 0, 0.2), rotate: ease(seg(t, 0.2, 1)) };
}

export const smooth = (cur, target, dt, k = 8) => cur + (target - cur) * (1 - Math.exp(-k * dt));
