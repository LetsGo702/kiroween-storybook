// Is a screen point on standing pop-up art? A pinch there belongs to the art, not to a character in front of
// it. Art files have wide transparent margins, so each one gets a tiny alpha mask: the empty corner of a
// picture still counts as open paper. Planes are mapped through their screen box, close enough for a hand.

const N = 48, masks = new WeakMap();
let cv = null, g = null;

function maskOf(img) {
  if (!img.complete || !img.naturalWidth) return null;
  const known = masks.get(img);
  if (known && known.src === img.currentSrc) return known;
  try {
    if (!cv) { cv = document.createElement('canvas'); cv.width = cv.height = N; g = cv.getContext('2d', { willReadFrequently: true }); }
    g.clearRect(0, 0, N, N);
    g.drawImage(img, 0, 0, N, N);
    const d = g.getImageData(0, 0, N, N).data, on = new Uint8Array(N * N);
    for (let k = 0; k < on.length; k++) on[k] = d[k * 4 + 3] > 40 ? 1 : 0;
    const m = { src: img.currentSrc, on };
    masks.set(img, m);
    return m;
  } catch (e) { return null; }
}

// reads layout: call it at the top of a frame or from an input event, never after this frame's style writes
export function readArt(root) {
  const out = [];
  for (const img of root.querySelectorAll('.piece:not(.flat) > .face.front > img.art:not(.shade)')) {
    let shown = true;
    for (let n = img.parentElement; n && n !== root; n = n.parentElement) if (n.style.opacity !== '' && +n.style.opacity < 0.05) { shown = false; break; }
    if (!shown) continue;
    const r = img.getBoundingClientRect();
    if (r.width >= 2 && r.height >= 2) out.push({ img, left: r.left, top: r.top, width: r.width, height: r.height });
  }
  return out;
}

// one mask cell of slack: a hand is not that precise, and the edge of a shape should still catch it
export function overArt(boxes, x, y) {
  if (!boxes) return false;
  for (const b of boxes) {
    const u = (x - b.left) / b.width, v = (y - b.top) / b.height;
    if (u < 0 || u > 1 || v < 0 || v > 1) continue;
    const m = maskOf(b.img);
    if (!m) return true;   // no mask to ask (still loading): trust the box
    const cx = Math.min(N - 1, Math.floor(u * N)), cy = Math.min(N - 1, Math.floor(v * N));
    for (let j = Math.max(0, cy - 1); j <= Math.min(N - 1, cy + 1); j++) {
      for (let i = Math.max(0, cx - 1); i <= Math.min(N - 1, cx + 1); i++) if (m.on[j * N + i]) return true;
    }
  }
  return false;
}
