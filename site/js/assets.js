// Asset manifest resolution. Art lands incrementally from the art pipeline
// (art/tools/manifest.py -> assets/manifest.json); anything missing falls
// back to a procedural placeholder so every spread stays testable.

let byKey = new Map();
let byId = new Map();
export let manifest = null;

export async function loadManifest(base = 'assets/') {
  try {
    const r = await fetch(base + 'manifest.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error(r.status);
    manifest = await r.json();
  } catch (e) {
    manifest = { layers: [] };
  }
  for (const L of manifest.layers || []) {
    byKey.set(L.spread + '/' + L.stem, L);
    if (!byId.has(L.id)) byId.set(L.id, L);
  }
  return manifest;
}

// code: '01c' (ledger id) or '04/rib-L1' (spread/stem)
export function resolve(code) {
  if (!code) return null;
  return code.includes('/') ? byKey.get(code) || null : byId.get(code) || null;
}

export function url(L, tier, base = 'assets/') {
  if (!L) return null;
  return base + (tier === 'phone' && L.phone ? L.phone : L.file);
}

// Content box of a layer, normalised to its canvas: [x, y, w, h] in 0..1.
export function contentBox(L) {
  if (!L || !L.content) return [0, 0, 1, 1];
  const [x, y, w, h] = L.content;
  return [x / L.width, y / L.height, w / L.width, h / L.height];
}
