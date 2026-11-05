// Runs the hand landmarker off the main thread. A detection takes 8-15 ms with the GPU delegate (with a
// synchronous pixel readback) and 40-70 ms on an iPhone's CPU; on the main thread that time came straight out
// of the book's frame budget 15-30 times a second. hands.js sends camera frames as ImageBitmaps, one at a time.
// Video still never leaves the device. If this worker can't start, hands.js runs the same model on the page.

// MediaPipe loads its wasm glue with importScripts, which a module worker doesn't have: same thing by hand
self.importScripts = (url) => {
  const x = new XMLHttpRequest();
  x.open('GET', String(url), false);
  x.send();
  if (x.status && x.status >= 400) throw new Error('importScripts ' + url + ': ' + x.status);
  (0, eval)(x.responseText);
};

let landmarker = null;

async function init({ vendor, ios }) {
  const t0 = performance.now();
  const vision = await import(vendor + 'vision_bundle.mjs');
  let simd = null;
  try { simd = await vision.FilesetResolver.isSimdSupported(); } catch (e) { /* older bundle */ }
  const fileset = await vision.FilesetResolver.forVisionTasks(vendor + 'wasm');
  const wasm = Math.round(performance.now() - t0), t1 = performance.now();
  const mk = (delegate) => vision.HandLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: vendor + 'hand_landmarker.task', delegate },
    runningMode: 'VIDEO', numHands: 1,
    minHandDetectionConfidence: 0.4, minHandPresenceConfidence: 0.4, minTrackingConfidence: 0.4,
  });
  // iOS Safari's WebGL path for this model is unreliable: use the CPU (WASM SIMD) there
  let delegate = 'CPU (iOS)', note = '';
  if (ios) landmarker = await mk('CPU');
  else {
    try { landmarker = await mk('GPU'); delegate = 'GPU'; }
    catch (e) { note = 'GPU delegate failed, using CPU: ' + (e && e.message || e); landmarker = await mk('CPU'); delegate = 'CPU'; }
  }
  return { delegate, simd, note, wasm, model: Math.round(performance.now() - t1) };
}

self.onmessage = async ({ data }) => {
  if (data.type === 'init') {
    try { self.postMessage({ type: 'ready', ...(await init(data)) }); }
    catch (e) { self.postMessage({ type: 'fail', error: String(e && e.message || e) }); }
    return;
  }
  if (data.type !== 'frame') return;
  const { bitmap, ts } = data, t0 = performance.now();
  try {
    const r = landmarker.detectForVideo(bitmap, ts);
    self.postMessage({ type: 'result', res: { landmarks: r.landmarks, worldLandmarks: r.worldLandmarks, handedness: r.handedness }, ms: performance.now() - t0 });
  } catch (e) {
    self.postMessage({ type: 'result', res: null, error: String(e && e.message || e), ms: performance.now() - t0 });
  } finally {
    bitmap.close();
  }
};
