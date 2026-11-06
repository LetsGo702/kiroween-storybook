// Optional webcam hand tracking: hold your hand up to the candle.
// MediaPipe Tasks Vision hand landmarker, vendored in vendor/mediapipe and
// loaded only after the reader taps the title page. Video never leaves the
// device. Detection runs in a Web Worker (hands-worker.js) at low resolution
// with a throttled loop so the book keeps its frame budget; where a worker can't
// run it falls back to the page. Any failure just leaves cursor/touch/tilt in charge.
//
// Gestures (screen space is mirrored like a looking-glass):
//   pinch + sweep sideways  -> turn the page (left = forward, right = back)
//   pinch + pull upward     -> the pop-up pieces rise out of the book;
//                              pull further = more pop, release = they settle
//   open hand               -> your hand is the reader-light

const VENDOR = new URL('../vendor/mediapipe/', import.meta.url).href;
export const CONNECT = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];

// Tuning, in hand-relative units so it works at arm's length and up close:
//   pinch: thumb-tip to index-tip distance / palm length, measured on MediaPipe's metric world
//          landmarks (immune to camera aspect and to the hand being angled), with hysteresis.
//   swipe / pull: pinch-point travel measured in palm lengths in the mirrored image.
export const TUNE = {
  pinchOn: 0.42, pinchOff: 0.62,       // world thumb-index / palm length
  decide: 0.35,                         // palm lengths of travel before swipe vs pull is decided
  swipe: 0.8,                           // palm lengths sideways to turn a page
  openSwipe: 1.5, openWindow: 320,      // open-hand swipe: palm lengths within this many ms
  swipeWindow: 2500,                    // ms after the pinch starts
  pullFull: 1.8,                        // palm lengths upward for full pop (secondary cue)
  backFull: 0.32,                       // palm shrink ratio (1 - now/start) for full pop when pulling the hand back
  lostMs: 450,
};

const H = {
  status: 'off', // off | loading | on | denied | unavailable
  present: false, x: 0.5, y: 0.5, pinch: false, pinchAmt: 0, pop: 0, mode: null,
  lm: null, rawLm: null, lastSeen: 0, listeners: {}, fps: 0, detectMs: 0, video: null,
  dbg: { stage: 'idle', delegate: '', times: {}, videoW: 0, videoH: 0, detFps: 0, latency: 0, handedness: '',
    score: 0, grabbed: '', back: 0, palmRatio: 1, pinchRaw: 0, pinchSmooth: 0, dx: 0, dy: 0, vx: 0, gesture: 'idle', events: [], errors: [], ios: false, simd: null },
};
const palmHist = []; let lastOpenSwipe = 0, lastSwipe = { t: -1e9, dir: 0 }, lastRelease = -1e9;
let video, landmarker, camStream = null, raf = 0, busyUntil = 0, lastDetect = 0, smoothLm = null, pinchStart = null, interval = 1000 / 24, minInterval = 1000 / 24;
let pinchS = 1, detCount = 0, detWindow = 0, lastPx = null;
let worker = null, inflight = false, lastVideoT = -1, bitmapFails = 0, lastLoop = 0;
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
H.dbg.ios = isIOS;

function emit(name, arg) {
  if (name !== 'status') logEvent(name + (arg !== undefined ? ' ' + arg : ''));
  (H.listeners[name] || []).forEach((f) => f(arg));
}
function logEvent(msg) { const e = H.dbg.events; e.push({ t: performance.now(), msg }); if (e.length > 60) e.shift(); }
function logError(msg) { H.dbg.errors.push(msg); logEvent('ERROR ' + msg); }
export function on(name, f) { (H.listeners[name] ||= []).push(f); }

export const available = () => {
  if (window.__lhotpFakeCam) return true; // QA stand-in camera
  if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) || window.isSecureContext === false) return false;
  // inside a frame that may not use the camera (e.g. a sandboxed preview), don't invite the reader at all
  const pol = document.permissionsPolicy || document.featurePolicy;
  try { if (pol && pol.allowsFeature && !pol.allowsFeature('camera')) return false; } catch (e) { /* unknown policy: try */ }
  return true;
};
export function whyUnavailable() {
  if (window.__lhotpFakeCam) return ''; // QA stand-in camera
  if (window.isSecureContext === false) return 'page is not HTTPS (camera needs a secure context)';
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return 'this browser has no getUserMedia';
  const pol = document.permissionsPolicy || document.featurePolicy;
  try { if (pol && pol.allowsFeature && !pol.allowsFeature('camera')) return 'camera blocked by the frame permissions policy'; } catch (e) { /* */ }
  return '';
}

// Call from a user gesture (tap/click): getUserMedia is requested synchronously inside it (iOS needs that).
export async function start({ phone = false } = {}) {
  if (H.status === 'loading' || H.status === 'on') return;
  // exactly one camera stream and one landmarker for the life of the page: a second start reuses them
  if ((landmarker || worker) && camStream && camStream.getVideoTracks().some((t) => t.readyState === 'live')) {
    H.status = 'on'; emit('status', H.status); cancelAnimationFrame(raf); loop(); return;
  }
  if (!available()) { H.status = 'unavailable'; logError(whyUnavailable()); emit('status', H.status); return; }
  H.status = 'loading'; emit('status', H.status);
  minInterval = interval = 1000 / (phone ? 20 : 30);
  const T = H.dbg.times, t0 = performance.now();
  try {
    H.dbg.stage = 'camera';
    let stream;
    // QA only (tools/memory_qa.py in WebKit, which has no fake camera): a canvas stands in for the video
    if (window.__lhotpFakeCam && !landmarker && !worker) { video = window.__lhotpFakeCam; H.video = video; H.dbg.videoW = video.videoWidth; H.dbg.videoH = video.videoHeight; }
    const ask = (v) => (window.__lhotpFakeCam ? Promise.resolve(null) : navigator.mediaDevices.getUserMedia({ video: v, audio: false }));
    try {
      stream = await ask({ width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 }, facingMode: 'user' });
    } catch (e) {
      if (e && (e.name === 'OverconstrainedError' || e.name === 'NotReadableError')) { logError('constraints ' + e.name + ', retrying with defaults'); stream = await ask(true); }
      else throw e;
    }
    T.camera = Math.round(performance.now() - t0);
    if (camStream && camStream !== stream) camStream.getTracks().forEach((t) => t.stop());
    camStream = stream;
    if (!window.__lhotpFakeCam) {
    if (video) { video.srcObject = null; video.remove(); }
    video = document.createElement('video');
    // iOS Safari: muted + playsinline, attached and (barely) on screen, or it can stall
    video.muted = true; video.playsInline = true; video.autoplay = true;
    video.setAttribute('playsinline', ''); video.setAttribute('muted', '');
    video.setAttribute('aria-hidden', 'true');
    video.style.cssText = 'position:fixed;left:0;bottom:0;width:48px;height:36px;opacity:0.01;pointer-events:none;z-index:-1;';
    document.body.appendChild(video);
    video.srcObject = stream;
    await video.play();
    if (!video.videoWidth) await new Promise((r) => video.addEventListener('loadedmetadata', r, { once: true }));
    H.video = video;
    H.dbg.videoW = video.videoWidth; H.dbg.videoH = video.videoHeight;
    }
    H.dbg.stage = 'wasm';
    if (!worker && !landmarker) {
      try { await startWorker(); }
      catch (e) { logEvent('hand tracker stays on the page: ' + (e && e.message || e)); await buildOnPage(); }
    }
    H.dbg.stage = 'running';
    H.status = 'on'; emit('status', H.status);
    logEvent('started: camera ' + T.camera + ' ms, wasm ' + T.wasm + ' ms, model ' + T.model + ' ms, ' + H.dbg.delegate + ', video ' + H.dbg.videoW + 'x' + H.dbg.videoH);
    loop();
  } catch (e) {
    const name = e && e.name;
    H.status = name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : 'unavailable';
    H.error = String(e && e.message || e);
    logError(H.dbg.stage + ': ' + (name || '') + ' ' + H.error + (name === 'NotAllowedError' && isIOS ? ' (iOS: Settings > Safari > Camera)' : ''));
    H.dbg.stage = 'failed';
    if (camStream && !landmarker && !worker) { camStream.getTracks().forEach((t) => t.stop()); camStream = null; }
    emit('status', H.status);
  }
}

// The tracker in its own thread. Resolves once the model is loaded; rejects if this browser can't do it.
function startWorker() {
  return new Promise((resolve, reject) => {
    if (new URLSearchParams(location.search).has('mainhands')) return reject(new Error('?mainhands'));
    if (typeof Worker === 'undefined' || typeof createImageBitmap === 'undefined' || typeof OffscreenCanvas === 'undefined') return reject(new Error('no worker canvas'));
    const T = H.dbg.times, w = new Worker(new URL('./hands-worker.js', import.meta.url), { type: 'module' });
    let ready = false, timer = 0;
    const fail = (msg) => { clearTimeout(timer); w.terminate(); reject(new Error(msg)); };
    timer = setTimeout(() => fail('worker start timed out'), 90000);
    w.onerror = (e) => {
      const msg = (e && e.message) || 'worker error';
      if (!ready) return fail(msg);
      toPage('worker: ' + msg);
    };
    w.onmessage = ({ data }) => {
      if (data.type === 'fail') return fail(data.error);
      if (data.type === 'ready') {
        ready = true; clearTimeout(timer);
        worker = w; H.dbg.worker = true; H.dbg.delegate = data.delegate + ' (worker)'; H.dbg.simd = data.simd;
        T.wasm = data.wasm; T.model = data.model;
        if (data.note) logError(data.note);
        return resolve();
      }
      if (data.type === 'result') {
        inflight = false;
        if (data.error && H.dbg.errors.length < 20) logError('detect: ' + data.error);
        const t0 = performance.now();
        pace(data.ms, 70, t0);      // a slow detection no longer stalls the book: only back off for heat and battery
        if (H.status === 'on') onResult(data.res, t0);
        noteMain(performance.now() - t0);
      }
    };
    w.postMessage({ type: 'init', vendor: VENDOR, ios: isIOS });
  });
}

// The worker died or stopped answering mid-read: carry on with the tracker on the page.
function toPage(why) {
  if (!worker) return;
  logError(why);
  worker.terminate(); worker = null; inflight = false; H.dbg.worker = false;
  buildOnPage().catch((err) => { logError('page tracker: ' + (err && err.message || err)); H.status = 'unavailable'; emit('status', H.status); });
}

// The same model on the page (no module worker, no OffscreenCanvas, or the worker failed).
async function buildOnPage() {
  const T = H.dbg.times, t1 = performance.now();
  const vision = await import(VENDOR + 'vision_bundle.mjs');
  try { H.dbg.simd = await vision.FilesetResolver.isSimdSupported(); } catch (e) { /* older bundle */ }
  const fileset = await vision.FilesetResolver.forVisionTasks(VENDOR + 'wasm');
  T.wasm = Math.round(performance.now() - t1);
  H.dbg.stage = 'model';
  const t2 = performance.now();
  const mk = (delegate) => vision.HandLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: VENDOR + 'hand_landmarker.task', delegate },
    runningMode: 'VIDEO', numHands: 1,
    minHandDetectionConfidence: 0.4, minHandPresenceConfidence: 0.4, minTrackingConfidence: 0.4,
  });
  // iOS Safari's WebGL path for this model is unreliable: use the CPU (WASM SIMD) there
  if (isIOS) { landmarker = await mk('CPU'); H.dbg.delegate = 'CPU (iOS)'; }
  else {
    try { landmarker = await mk('GPU'); H.dbg.delegate = 'GPU'; }
    catch (e) { logError('GPU delegate failed, using CPU: ' + (e && e.message || e)); landmarker = await mk('CPU'); H.dbg.delegate = 'CPU'; }
  }
  T.model = Math.round(performance.now() - t2);
}

// detection cost and rate; adaptive: back off only when detection is really expensive, never below about 12 Hz
function pace(ms, limit, now) {
  H.detectMs = H.detectMs * 0.85 + ms * 0.15;
  H.dbg.latency = H.detectMs;
  detCount++;
  if (now - detWindow > 1000) { H.dbg.detFps = detCount * 1000 / (now - detWindow || 1000); detCount = 0; detWindow = now; }
  interval = H.detectMs > limit ? Math.min(1000 / 12, interval * 1.05) : Math.max(minInterval, interval * 0.98);
}
// what each detection costs the page itself (what the reader feels)
function noteMain(ms) { H.dbg.mainMs = (H.dbg.mainMs ?? ms) * 0.85 + ms * 0.15; }

// the book is busy (a page turn): slow the tracker for a moment
export function busy(ms = 300) { busyUntil = performance.now() + ms; }

export function stop() {
  cancelAnimationFrame(raf);
  if (video && video.srcObject) video.srcObject.getTracks().forEach((t) => t.stop());
  H.status = 'off'; H.present = false;
}

function loop() {
  raf = requestAnimationFrame(loop);
  const now = performance.now();
  // while a page turns, track at a third of the rate (the turn needs the frame time, and the memory)
  const iv = now < busyUntil ? Math.max(interval, 1000 / 8) : interval;
  if (document.hidden || now - lastDetect < iv || video.readyState < 2) return;
  if (worker) {
    // one frame in flight at a time, and never the same camera frame twice
    if (inflight) {
      // nothing back in 5 s (and not because the tab was asleep): the worker has stalled
      if (now - lastDetect > 5000 && now - lastLoop < 500) toPage('worker stopped answering');
      lastLoop = now;
      return;
    }
    lastLoop = now;
    const vt = video.currentTime;
    if (vt !== undefined && vt === lastVideoT) return;
    lastVideoT = vt;
    lastDetect = now;
    inflight = true;
    const t0 = performance.now();
    createImageBitmap(video).then((bitmap) => {
      if (!worker) { bitmap.close(); inflight = false; return; }
      bitmapFails = 0;
      worker.postMessage({ type: 'frame', bitmap, ts: performance.now() }, [bitmap]);
    }).catch((e) => { inflight = false; if (++bitmapFails >= 10) toPage('camera frames failed: ' + (e && e.message || e)); });
    noteMain(performance.now() - t0);
    return;
  }
  if (!landmarker) return;
  lastDetect = now;
  let res;
  const t0 = performance.now();
  try { res = landmarker.detectForVideo(video, now); } catch (e) { if (H.dbg.errors.length < 20) logError('detect: ' + (e && e.message || e)); return; }
  const ms = performance.now() - t0;
  pace(ms, 40, now);
  noteMain(ms);
  onResult(res, now);
}

function onResult(res, now) {
  const lm = res && res.landmarks && res.landmarks[0];
  const wl = res && res.worldLandmarks && res.worldLandmarks[0];
  if (!lm) {
    if (H.present && now - H.lastSeen > TUNE.lostMs) { H.present = false; release('hand lost'); emit('lost'); }
    if (!H.present) H.dbg.gesture = 'no hand';
    return;
  }
  H.lastSeen = now;
  const hd = res.handedness && res.handedness[0] && res.handedness[0][0];
  if (hd) { H.dbg.handedness = hd.categoryName; H.dbg.score = hd.score; }
  H.rawLm = lm.map((p) => ({ x: 1 - p.x, y: p.y }));
  // smooth (mirrored x): follow quickly when moving, hold steady when still
  if (!smoothLm || !H.present) smoothLm = lm.map((p) => ({ x: 1 - p.x, y: p.y }));
  for (let i = 0; i < 21; i++) {
    const tx = 1 - lm[i].x, ty = lm[i].y, s = smoothLm[i];
    const d = Math.hypot(tx - s.x, ty - s.y);
    const a = Math.min(1, 0.5 + d * 10);
    s.x += (tx - s.x) * a; s.y += (ty - s.y) * a;
  }
  H.lm = smoothLm;
  if (!H.present) { H.since = now; palmHist.length = 0; }
  H.present = true;
  const L = smoothLm;
  const ar = (H.dbg.videoW || 4) / (H.dbg.videoH || 3);
  // palm length in aspect-corrected image units (for gesture travel)
  const palm = Math.hypot((L[0].x - L[9].x) * ar, L[0].y - L[9].y) || 0.1;
  // pinch from metric world landmarks when available
  let raw;
  if (wl) {
    const wp = Math.hypot(wl[0].x - wl[9].x, wl[0].y - wl[9].y, wl[0].z - wl[9].z) || 0.08;
    raw = Math.hypot(wl[4].x - wl[8].x, wl[4].y - wl[8].y, wl[4].z - wl[8].z) / wp;
  } else raw = Math.hypot((lm[4].x - lm[8].x) * ar, lm[4].y - lm[8].y) / palm;
  pinchS = pinchS * 0.5 + raw * 0.5;
  H.dbg.pinchRaw = raw; H.dbg.pinchSmooth = pinchS;
  H.pinchAmt = Math.max(0, Math.min(1, (TUNE.pinchOff + 0.2 - pinchS) / (TUNE.pinchOff + 0.2 - TUNE.pinchOn)));
  const px = (L[4].x + L[8].x) / 2, py = (L[4].y + L[8].y) / 2;
  // the light follows the index fingertip, mapped from the camera's comfortable middle
  H.x = EDGE + clamp01((L[8].x - 0.15) / 0.7) * (1 - 2 * EDGE);
  H.y = EDGE + clamp01((L[8].y - 0.12) / 0.66) * (1 - 2 * EDGE);
  if (lastPx) H.dbg.vx = H.dbg.vx * 0.6 + (((px - lastPx.x) * ar / palm) / Math.max(0.001, (now - lastPx.t) / 1000)) * 0.4;
  lastPx = { x: px, t: now };
  const pinched = H.pinch ? pinchS < TUNE.pinchOff : pinchS < TUNE.pinchOn;
  if (pinched && !H.pinch) {
    H.pinch = true;
    const sx = EDGE + clamp01((px - 0.15) / 0.7) * (1 - 2 * EDGE), sy = EDGE + clamp01((py - 0.12) / 0.66) * (1 - 2 * EDGE);
    const target = H.grabTest ? H.grabTest(sx, sy) : 'page';
    pinchStart = { x: px, y: py, t: now, palm, wz: wl ? wl[0].z : 0, target, base: H.pop };
    H.mode = target === 'popup' ? 'grab' : target === 'char' ? 'carry' : target === 'flap' || target === 'flapBack' ? 'flap' : null;
    pinchStart.dir = target === 'flapBack' ? -1 : 1;
    H.dbg.grabbed = target;
    emit('pinch', target);
  }
  else if (!pinched && H.pinch) {
    // pinch the flap and let go turns the page, like a tap on it; a blink of a pinch or a pull the wrong way doesn't
    if (H.mode === 'flap' && !pinchStart.fired && now - pinchStart.t >= 150 && Math.abs(H.dbg.dx) < TUNE.decide) turnFlap(now);
    release('open');
  }
  if (H.pinch && pinchStart) {
    // travel in palm lengths; +dx = toward the reader's right on the mirrored screen
    const dx = (px - pinchStart.x) * ar / palm, dy = (py - pinchStart.y) / palm;
    H.dbg.dx = dx; H.dbg.dy = dy;
    // pulling the hand back: the palm looks smaller than when the pinch began
    const ratio = palm / pinchStart.palm;
    const back = (1 - ratio) / TUNE.backFull;
    H.dbg.back = back; H.dbg.palmRatio = ratio;
    if (H.mode === 'grab' && Math.abs(dx) > TUNE.decide * 2 && Math.abs(dx) > Math.abs(dy) * 2.2 && Math.abs(1 - ratio) < 0.12) { H.mode = 'swipe'; logEvent('grab -> swipe (clear horizontal sweep)'); }
    // a sweep the other way off a flap is an ordinary page sweep that happened to start there
    if (H.mode === 'flap' && !pinchStart.fired && dx * pinchStart.dir > TUNE.decide) { H.mode = 'swipe'; logEvent('flap -> swipe'); }
    if (!H.mode) {
      if (Math.abs(dx) > TUNE.decide && Math.abs(dx) > Math.abs(dy) * 1.2) H.mode = 'swipe';
      else if (dy < -TUNE.decide && Math.abs(dy) > Math.abs(dx)) H.mode = 'pull';
      if (H.mode) logEvent('mode ' + H.mode);
    }
    if (H.mode === 'swipe' && !pinchStart.fired && Math.abs(dx) > TUNE.swipe && now - pinchStart.t < TUNE.swipeWindow) {
      pinchStart.fired = true;
      // sweeping toward the left (like turning a page right-to-left) goes forward
      lastSwipe = { t: now, dir: dx < 0 ? 1 : -1 };
      emit('swipe', dx < 0 ? 1 : -1);
    }
    // the flap: a short pull the way the page turns is enough (forward = leftward on the mirrored screen)
    if (H.mode === 'flap' && !pinchStart.fired && -dx * pinchStart.dir > TUNE.decide) turnFlap(now);
    if (H.mode === 'pull') H.pop = clamp01(-dy / TUNE.pullFull);
    // grab: back (depth) is primary; upward motion helps when depth is noisy; pushing forward lowers
    if (H.mode === 'grab') H.pop = clamp01(back + Math.max(0, -dy / TUNE.pullFull) * 0.6);
    H.dbg.gesture = H.mode === 'flap' ? 'holding the flap' : H.mode === 'carry' ? 'carrying a character' : H.mode === 'grab' ? 'grab pop-up ' + H.pop.toFixed(2) : H.mode === 'swipe' ? 'swipe ' + (dx < 0 ? 'left' : 'right') + ' ' + Math.abs(dx).toFixed(2) + ' palm' : H.mode === 'pull' ? 'pull ' + H.pop.toFixed(2) : 'pinch';
  } else { H.dbg.gesture = 'open hand'; H.dbg.dx = 0; H.dbg.dy = 0; H.dbg.back = 0; H.dbg.grabbed = ''; }
  openSwipe(now, L, ar, palm);
}

// An open-hand swipe (no pinch): a quick, mostly horizontal sweep of the palm turns the page. Moving
// right-to-left on the (mirrored) screen goes forward. Not while pinching or carrying, not in the first
// 0.4 s of a hand coming into view, and at most once per 1.2 s.
function openSwipe(now, L, ar, palm) {
  const cx = (L[0].x + L[5].x + L[9].x + L[17].x) / 4, cy = (L[0].y + L[5].y + L[9].y + L[17].y) / 4;
  // a jump faster than any hand (over 4 frame-widths a second: re-detection, a clip looping) starts afresh
  const prev = palmHist[palmHist.length - 1];
  if (prev && Math.abs(cx - prev.x) / Math.max(0.016, (now - prev.t) / 1000) > 4) palmHist.length = 0;
  palmHist.push({ x: cx, y: cy, t: now, palm });
  while (palmHist.length && now - palmHist[0].t > 450) palmHist.shift();
  if (H.pinch || H.mode === 'carry' || pinchS < TUNE.pinchOff + 0.1) return;
  // not on arrival, not within 1.2 s of any turn, not as the hand comes back after a pinch
  if (now - (H.since || now) < 400 || now - lastOpenSwipe < 1200 || now - lastSwipe.t < 1200 || now - lastRelease < 900) return;
  // the sample about 300 ms ago (the window the sweep must happen in)
  let ref = null;
  for (const q of palmHist) if (now - q.t <= TUNE.openWindow) { ref = q; break; }
  if (!ref || now - ref.t < 120) return;
  const pl = (palm + ref.palm) / 2, dx = (cx - ref.x) * ar / pl, dy = (cy - ref.y) / pl;
  if (Math.abs(dx) > TUNE.openSwipe && Math.abs(dx) > Math.abs(dy) * 2) {
    lastOpenSwipe = now; palmHist.length = 0;
    const dir = dx < 0 ? 1 : -1;
    // the return stroke after a sweep (the hand coming back the other way) is not a turn
    if (dir === -lastSwipe.dir && now - lastSwipe.t < 1800) { palmHist.length = 0; return; }
    lastSwipe = { t: now, dir };
    H.whoosh = { t: now, dir, x: cx, y: cy };
    logEvent('open-hand swipe ' + (dir > 0 ? 'forward' : 'back') + ' (' + Math.abs(dx).toFixed(2) + ' palm in ' + Math.round(now - ref.t) + ' ms)');
    emit('swipe', dir);
  }
}

function turnFlap(now) {
  pinchStart.fired = true;
  lastSwipe = { t: now, dir: pinchStart.dir };
  logEvent('flap ' + (pinchStart.dir > 0 ? 'forward' : 'back'));
  emit('swipe', pinchStart.dir);
}

function release(why) {
  if (H.pinch) { emit('release', why); lastRelease = performance.now(); }
  H.pinch = false; pinchStart = null; H.mode = null; H.pop = 0;
}

const EDGE = 0.07; // the hand cursor stays this far inside the viewport
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

// ------------------------------------------------------------------ the ink "ghost hand"
export function drawGhost(g, vw, vh, t, alpha = 1) {
  // (g is reassigned below while drawing into the silhouette layer)
  if (!H.present || !H.lm) return;
  const L = H.lm;
  const P0 = (i) => [(EDGE + clamp01((L[i].x - 0.15) / 0.7) * (1 - 2 * EDGE)) * vw, (EDGE + clamp01((L[i].y - 0.12) / 0.66) * (1 - 2 * EDGE)) * vh];
  // keep the shadow hand modest: shrink it around the index fingertip (the candle point)
  const c0 = P0(8), raw = Math.hypot(P0(0)[0] - P0(9)[0], P0(0)[1] - P0(9)[1]) || 1, sf = Math.min(1, Math.min(vw, vh) * 0.15 / raw);
  const P = (i) => { const q = P0(i); return [c0[0] + (q[0] - c0[0]) * sf, c0[1] + (q[1] - c0[1]) * sf]; };
  const wob = (i, k) => Math.sin(t * 9 + i * 1.7 + k) * 1.4;
  g.save();
  g.lineCap = 'round'; g.lineJoin = 'round';
  const palm = Math.hypot(P(0)[0] - P(9)[0], P(0)[1] - P(9)[1]);
  const scale = Math.max(0.6, Math.min(1.6, palm / 120));
  // a cut-paper hand shadow: a soft silhouette (palm + fingers as thick rounded strokes), cast in plum
  // ink with a thin cream paper rim, plus a fading trail from the index fingertip
  const fingers = [[0, 1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];
  const fw = palm * 0.2;
  const shape = (extra) => {
    g.beginPath();
    for (const ids of [[0, 1, 5, 9, 13, 17]]) ids.forEach((id, k) => { const q = P(id); k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); });
    g.closePath(); g.fill(); g.stroke();
    g.lineWidth = fw + extra;
    for (const f of fingers) { g.beginPath(); f.forEach((id, k) => { const q = P(id); k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.stroke(); }
  };
  // draw opaque into a half-size layer, then lay the whole silhouette down once (no patchy overlaps). The glow
  // is the same silhouette shrunk to an eighth and stretched back: blurred for free. (This used to be shadowBlur
  // on a full-screen drawImage, twice a frame: by far the most expensive thing on the canvas.)
  const cw = g.canvas.width, ch = g.canvas.height, lw = Math.ceil(vw / 2), lh = Math.ceil(vh / 2);
  const lay = (drawGhost.layer ||= document.createElement('canvas')), soft = (drawGhost.soft ||= document.createElement('canvas'));
  if (lay.width !== lw || lay.height !== lh) { lay.width = lw; lay.height = lh; soft.width = Math.ceil(lw / 4); soft.height = Math.ceil(lh / 4); }
  // only the patch of the screen the hand is in
  let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
  for (let i = 0; i < 21; i++) { const q = P(i); if (q[0] < bx0) bx0 = q[0]; if (q[0] > bx1) bx1 = q[0]; if (q[1] < by0) by0 = q[1]; if (q[1] > by1) by1 = q[1]; }
  const pad = fw + 48, bx = Math.max(0, bx0 - pad), by = Math.max(0, by0 - pad), bw = Math.min(vw, bx1 + pad) - bx, bh = Math.min(vh, by1 + pad) - by;
  if (bw <= 0 || bh <= 0) { g.restore(); return; }
  const lg = lay.getContext('2d'), sg = soft.getContext('2d');
  lg.setTransform(0.5, 0, 0, 0.5, 0, 0); lg.clearRect(0, 0, vw, vh);
  lg.lineCap = 'round'; lg.lineJoin = 'round';
  const gg = g; g = lg;
  // a ghostly hand: a pale spectral body (one layer, so overlaps never look patchy), glowing at its rim,
  // with the bones of all five fingers drawn bright inside it and a light at every joint
  g.fillStyle = g.strokeStyle = '#dff4ff'; g.lineWidth = fw; shape(0);
  g = gg;
  sg.setTransform(1, 0, 0, 1, 0, 0); sg.clearRect(0, 0, soft.width, soft.height);
  sg.drawImage(lay, 0, 0, soft.width, soft.height);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  const kx = cw / vw, ky = ch / vh;
  // the source patches, in each layer's own pixels, drawn stretched over the hand's patch of the screen
  const blit = (src, f, a) => { g.globalAlpha = a; g.drawImage(src, bx * f, by * f, bw * f, bh * f, bx * kx, by * ky, bw * kx, bh * ky); };
  blit(soft, 0.125, 0.5 * alpha);   // wide halo
  blit(soft, 0.125, 0.3 * alpha);
  blit(lay, 0.5, 0.26 * alpha);     // the body
  g.restore();
  // trail from the index fingertip
  H.trail = H.trail || [];
  H.trail.push(P(8)); if (H.trail.length > 14) H.trail.shift();
  g.globalAlpha = 0.5 * alpha; g.strokeStyle = 'rgba(190,240,255,.85)';
  for (let k = 1; k < H.trail.length; k++) { g.lineWidth = k * 0.35 * scale; g.beginPath(); g.moveTo(...H.trail[k - 1]); g.lineTo(...H.trail[k]); g.stroke(); }
  // bones: wrist to knuckles, the knuckle line, and every finger
  g.save();
  const bones = [[0, 1], [0, 5], [0, 17], [5, 9], [9, 13], [13, 17], ...fingers.flatMap((f) => f.slice(1).map((id, k) => [f[k], id]))];
  g.beginPath();
  for (const [a, b] of bones) { const A = P(a), B = P(b); g.moveTo(A[0] + wob(a, 0) * 0.3, A[1]); g.lineTo(B[0] + wob(b, 0) * 0.3, B[1]); }
  // their glow: the same strokes wide and faint under the bright ones
  g.globalAlpha = 0.28 * alpha; g.strokeStyle = 'rgba(140,225,255,1)'; g.lineWidth = Math.max(6, 8 * scale); g.stroke();
  g.globalAlpha = 0.95 * alpha; g.strokeStyle = '#f4fcff'; g.lineWidth = Math.max(2, 2.6 * scale); g.stroke();
  for (let i = 0; i < 21; i++) {
    const [x, y] = P(i), tip = i === 4 || i === 8 || i === 12 || i === 16 || i === 20;
    g.fillStyle = i === 8 || i === 4 ? '#fff6dc' : '#e8fbff';
    g.beginPath(); g.arc(x, y, (tip ? 4.2 : 2.6) * scale, 0, 6.283); g.fill();
  }
  g.restore();
  g.globalAlpha = 0.5 * alpha;
  // an open-hand swipe registered: ink whoosh strokes streaming out behind the hand
  if (H.whoosh && performance.now() - H.whoosh.t < 700) {
    const k = (performance.now() - H.whoosh.t) / 700, c = P(9), d = H.whoosh.dir; // dir 1: moving left, so the trail is to the right
    g.save(); g.globalAlpha = (1 - k) * 0.9 * alpha; g.strokeStyle = '#2a1a26'; g.lineCap = 'round';
    for (let j = 0; j < 4; j++) {
      const oy = (j - 1.5) * 16 * scale, len = (90 + j * 25) * scale * (0.6 + k), x0 = c[0] + d * 30 * scale;
      g.lineWidth = (6 - j) * scale * (1 - k * 0.6);
      g.beginPath(); g.moveTo(x0, c[1] + oy); g.quadraticCurveTo(x0 + d * len * 0.5, c[1] + oy - 10 * scale, x0 + d * len, c[1] + oy + 4 * scale); g.stroke();
    }
    g.restore();
  }
    // pinch acquisition: an ink ring closes as thumb and finger meet
  {
    const A = P(4), B = P(8), mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
    g.globalAlpha = 0.9 * alpha;
    g.strokeStyle = H.pinch ? '#B64037' : 'rgba(233,217,181,.8)'; g.lineWidth = 2;
    g.beginPath(); g.arc(mx, my, 22 * scale, -Math.PI / 2, -Math.PI / 2 + 6.283 * Math.max(0.08, H.pinchAmt)); g.stroke();
    g.fillStyle = H.pinch ? '#ffcf7a' : 'rgba(255,240,210,.85)';
    g.beginPath(); g.arc(mx, my, (H.pinch ? 7 : 4.5) * scale, 0, 6.283); g.fill();
    g.globalAlpha = 0.28 * alpha; g.fillStyle = 'rgba(255,200,110,1)';
    g.beginPath(); g.arc(mx, my, (H.pinch ? 15 : 9) * scale, 0, 6.283); g.fill();
    g.globalAlpha = 0.5 * alpha;
  }
  if (H.mode === 'grab') {
    const A = P(4), B = P(8), mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, lift = H.pop * 26 * scale;
    g.save(); g.globalAlpha = 0.9 * alpha;
    g.fillStyle = '#e9d9b5'; g.strokeStyle = '#201D25'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(mx - 30 * scale, my + 18 * scale); g.lineTo(mx + 26 * scale, my + 14 * scale);
    g.lineTo(mx + 14 * scale, my - lift); g.lineTo(mx - 20 * scale, my + 2 * scale - lift * 0.6); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = 'rgba(32,29,37,.25)'; g.beginPath(); g.ellipse(mx, my + 24 * scale, 30 * scale, 6 * scale, 0, 0, 6.283); g.fill();
    g.restore();
  }
  if (H.pinch || H.pinchAmt > 0.5) {
    const A = P(4), B = P(8);
    g.strokeStyle = '#B64037'; g.lineWidth = 3 * scale;
    g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.stroke();
    const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
    const rg = g.createRadialGradient(mx, my, 0, mx, my, 34 * scale);
    rg.addColorStop(0, 'rgba(255,214,150,.75)'); rg.addColorStop(1, 'rgba(255,190,120,0)');
    g.fillStyle = rg; g.beginPath(); g.arc(mx, my, 34 * scale, 0, 6.283); g.fill();
  }
  g.restore();
}

export default H;

