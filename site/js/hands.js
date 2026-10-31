// Optional webcam hand tracking: hold your hand up to the candle.
// MediaPipe Tasks Vision hand landmarker, vendored in vendor/mediapipe and
// loaded only after the reader taps the title page. Video never leaves the
// device. Runs at low resolution with a throttled detect loop so phones
// stay smooth; any failure just leaves cursor/touch/tilt in charge.
//
// Gestures (screen space is mirrored like a looking-glass):
//   pinch + sweep sideways  -> turn the page (left = forward, right = back)
//   pinch + pull upward     -> the pop-up pieces rise out of the book;
//                              pull further = more pop, release = they settle
//   open hand               -> your hand is the reader-light

const VENDOR = new URL('../vendor/mediapipe/', import.meta.url).href;
const CONNECT = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];

const H = {
  status: 'off', // off | loading | on | denied | unavailable
  present: false, x: 0.5, y: 0.5, pinch: false, pinchAmt: 0, pop: 0, mode: null,
  lm: null, lastSeen: 0, listeners: {}, fps: 0, detectMs: 0,
};
let video, landmarker, raf = 0, lastDetect = 0, smoothLm = null, pinchStart = null, interval = 1000 / 24;

function emit(name, arg) { (H.listeners[name] || []).forEach((f) => f(arg)); }
export function on(name, f) { (H.listeners[name] ||= []).push(f); }

export const available = () => {
  if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) || window.isSecureContext === false) return false;
  // inside a frame that may not use the camera (e.g. a sandboxed preview), don't invite the reader at all
  const pol = document.permissionsPolicy || document.featurePolicy;
  try { if (pol && pol.allowsFeature && !pol.allowsFeature('camera')) return false; } catch (e) { /* unknown policy: try */ }
  return true;
};

export async function start({ phone = false } = {}) {
  if (H.status === 'loading' || H.status === 'on') return;
  if (!available()) { H.status = 'unavailable'; emit('status', H.status); return; }
  H.status = 'loading'; emit('status', H.status);
  interval = 1000 / (phone ? 14 : 24);
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: phone ? 256 : 320 }, height: { ideal: phone ? 192 : 240 }, frameRate: { ideal: 30, max: 30 }, facingMode: 'user' },
      audio: false,
    });
    video = document.createElement('video');
    video.muted = true; video.playsInline = true; video.autoplay = true;
    video.setAttribute('aria-hidden', 'true');
    video.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none;';
    document.body.appendChild(video);
    video.srcObject = stream;
    await video.play();
    const vision = await import(VENDOR + 'vision_bundle.mjs');
    const fileset = await vision.FilesetResolver.forVisionTasks(VENDOR + 'wasm');
    const mk = (delegate) => vision.HandLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: VENDOR + 'hand_landmarker.task', delegate },
      runningMode: 'VIDEO', numHands: 1,
      minHandDetectionConfidence: 0.5, minHandPresenceConfidence: 0.5, minTrackingConfidence: 0.5,
    });
    try { landmarker = await mk('GPU'); } catch (e) { landmarker = await mk('CPU'); }
    H.status = 'on'; emit('status', H.status);
    loop();
  } catch (e) {
    H.status = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? 'denied' : 'unavailable';
    H.error = String(e && e.message || e);
    emit('status', H.status);
  }
}

export function stop() {
  cancelAnimationFrame(raf);
  if (video && video.srcObject) video.srcObject.getTracks().forEach((t) => t.stop());
  H.status = 'off'; H.present = false;
}

function loop() {
  raf = requestAnimationFrame(loop);
  const now = performance.now();
  if (document.hidden || now - lastDetect < interval || video.readyState < 2) return;
  lastDetect = now;
  let res;
  const t0 = performance.now();
  try { res = landmarker.detectForVideo(video, now); } catch (e) { return; }
  H.detectMs = H.detectMs * 0.9 + (performance.now() - t0) * 0.1;
  // adaptive: if detection is expensive, detect less often (keeps rendering smooth)
  if (H.detectMs > 30) interval = Math.min(1000 / 8, interval * 1.1);
  const lm = res && res.landmarks && res.landmarks[0];
  if (!lm) {
    if (H.present && now - H.lastSeen > 350) { H.present = false; release(); emit('lost'); }
    return;
  }
  H.lastSeen = now;
  // smooth landmarks (mirrored x); faster follow when moving a lot
  if (!smoothLm) smoothLm = lm.map((p) => ({ x: 1 - p.x, y: p.y }));
  for (let i = 0; i < 21; i++) {
    const tx = 1 - lm[i].x, ty = lm[i].y, s = smoothLm[i];
    const d = Math.hypot(tx - s.x, ty - s.y);
    const a = Math.min(1, 0.35 + d * 6);
    s.x += (tx - s.x) * a; s.y += (ty - s.y) * a;
  }
  H.lm = smoothLm;
  H.present = true;
  const L = smoothLm;
  const size = Math.hypot(L[0].x - L[9].x, L[0].y - L[9].y) || 0.1;
  const pd = Math.hypot(L[4].x - L[8].x, L[4].y - L[8].y) / size;
  H.pinchAmt = Math.max(0, Math.min(1, (0.75 - pd) / 0.45));
  const px = (L[4].x + L[8].x) / 2, py = (L[4].y + L[8].y) / 2;
  // the light follows the index fingertip, mapped from the camera's comfortable middle
  H.x = clamp01((L[8].x - 0.15) / 0.7);
  H.y = clamp01((L[8].y - 0.12) / 0.66);
  const pinched = H.pinch ? pd < 0.55 : pd < 0.38;
  if (pinched && !H.pinch) { H.pinch = true; pinchStart = { x: px, y: py, t: now }; H.mode = null; emit('pinch'); }
  else if (!pinched && H.pinch) { release(); }
  if (H.pinch && pinchStart) {
    const dx = px - pinchStart.x, dy = py - pinchStart.y;
    if (!H.mode) {
      if (Math.abs(dx) > 0.07 && Math.abs(dx) > Math.abs(dy) * 1.3) H.mode = 'swipe';
      else if (dy < -0.05 && Math.abs(dy) > Math.abs(dx)) H.mode = 'pull';
    }
    if (H.mode === 'swipe' && !pinchStart.fired && Math.abs(dx) > 0.15 && now - pinchStart.t < 1400) {
      pinchStart.fired = true;
      emit('swipe', dx < 0 ? 1 : -1);
    }
    if (H.mode === 'pull') H.pop = clamp01(-dy / 0.3);
  }
}

function release() {
  if (H.pinch) emit('release');
  H.pinch = false; pinchStart = null; H.mode = null; H.pop = 0;
}

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

// ------------------------------------------------------------------ the ink "ghost hand"
export function drawGhost(g, vw, vh, t, alpha = 1) {
  // (g is reassigned below while drawing into the silhouette layer)
  if (!H.present || !H.lm) return;
  const L = H.lm;
  const P0 = (i) => [clamp01((L[i].x - 0.15) / 0.7) * vw, clamp01((L[i].y - 0.12) / 0.66) * vh];
  // keep the shadow hand modest: shrink it around the index fingertip (the candle point)
  const c0 = P0(8), raw = Math.hypot(P0(0)[0] - P0(9)[0], P0(0)[1] - P0(9)[1]) || 1, sf = Math.min(1, Math.min(vw, vh) * 0.11 / raw);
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
  // draw opaque into a layer, then lay the whole silhouette down once (no patchy overlaps)
  const lay = (drawGhost.layer ||= document.createElement('canvas'));
  if (lay.width !== g.canvas.width || lay.height !== g.canvas.height) { lay.width = g.canvas.width; lay.height = g.canvas.height; }
  const lg = lay.getContext('2d');
  lg.setTransform(g.getTransform()); lg.clearRect(0, 0, vw, vh);
  lg.lineCap = 'round'; lg.lineJoin = 'round';
  const gg = g; g = lg;
  g.fillStyle = g.strokeStyle = '#e9d9b5'; g.lineWidth = fw + 5; shape(5);
  g.fillStyle = g.strokeStyle = '#34263c'; g.lineWidth = fw; shape(0);
  g = gg;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 0.62 * alpha; g.drawImage(lay, 0, 0); g.restore();
  // trail
  H.trail = H.trail || [];
  H.trail.push(P(8)); if (H.trail.length > 14) H.trail.shift();
  g.globalAlpha = 0.5 * alpha; g.strokeStyle = 'rgba(255,214,150,.8)';
  for (let k = 1; k < H.trail.length; k++) { g.lineWidth = k * 0.35 * scale; g.beginPath(); g.moveTo(...H.trail[k - 1]); g.lineTo(...H.trail[k]); g.stroke(); }
  g.globalAlpha = 0.5 * alpha;
  // fingertips: tiny amber candle points
  for (const i of [4, 8, 12, 16, 20]) {
    const [x, y] = P(i);
    g.fillStyle = i === 8 ? 'rgba(255,200,110,.95)' : 'rgba(231,161,63,.6)';
    g.beginPath(); g.arc(x, y, (i === 8 ? 6 : 3.5) * scale, 0, 6.283); g.fill();
  }
  // pinch acquisition: an ink ring closes as thumb and finger meet
  {
    const A = P(4), B = P(8), mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
    g.globalAlpha = 0.9 * alpha;
    g.strokeStyle = H.pinch ? '#B64037' : 'rgba(233,217,181,.8)'; g.lineWidth = 2;
    g.beginPath(); g.arc(mx, my, 22 * scale, -Math.PI / 2, -Math.PI / 2 + 6.283 * Math.max(0.08, H.pinchAmt)); g.stroke();
    g.globalAlpha = 0.5 * alpha;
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
