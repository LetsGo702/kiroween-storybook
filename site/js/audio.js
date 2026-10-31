import * as Voice from './voice.js';
// Procedural paper foley + ambience with Web Audio. No files, no services.
// Silent until the reader's first deliberate touch/click/key; the sewn
// ribbon (a native range input) then sets the volume, down to silence.

let ctx = null, master = null, bus = null, rustle = null, rustleGain = null, wind = null;
let noiseBuf = null, volume = 0.6, started = false, droneTimer = 0, base = 0, offline = false;
const now = () => ctx.currentTime + base;
// demo recording: cues are logged against the page clock and rendered offline afterwards
let recLog = null;

function noise(seconds = 2) {
  const b = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const d = b.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1;
    last = (last + 0.02 * w) / 1.02; // brownish
    d[i] = w * 0.6 + last * 3.2;
  }
  return b;
}

function src(loop = false) {
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf;
  s.loop = loop;
  if (!loop) s.loopStart = Math.random();
  return s;
}

function env(g, t, a, peak, d) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}

// A burst of filtered noise: card bends, scrapes, folds.
function burst({ f = 2000, q = 1.2, type = 'bandpass', a = 0.004, d = 0.12, peak = 0.5, at = 0, sweep = 0, pan = 0 }) {
  const t = now() + at;
  const s = src();
  const bp = ctx.createBiquadFilter();
  bp.type = type; bp.frequency.setValueAtTime(f, t); bp.Q.value = q;
  if (sweep) bp.frequency.exponentialRampToValueAtTime(Math.max(60, f * sweep), t + a + d);
  const g = ctx.createGain();
  env(g, t, a, peak, d);
  const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  if (p) p.pan.value = pan;
  s.connect(bp).connect(g);
  (p ? g.connect(p) : g).connect(bus);
  s.start(t, Math.random() * 1.5);
  s.stop(t + a + d + 0.05);
}

function tone({ f = 110, type = 'sine', a = 0.005, d = 0.3, peak = 0.4, at = 0, drop = 0.6, dest = bus }) {
  const t = now() + at;
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (drop) o.frequency.exponentialRampToValueAtTime(f * drop, t + d);
  const g = ctx.createGain();
  env(g, t, a, peak, d);
  o.connect(g).connect(dest);
  o.start(t);
  o.stop(t + a + d + 0.05);
}

const SFX = {
  fold() { burst({ f: 1800, q: 0.9, d: 0.16, peak: 0.35, sweep: 0.5 }); burst({ f: 3800, q: 2, d: 0.05, peak: 0.12, at: 0.09 }); },
  fold2() { burst({ f: 1200, q: 0.8, d: 0.26, peak: 0.3, sweep: 1.8 }); burst({ f: 2600, q: 3, d: 0.04, peak: 0.16, at: 0.2 }); },
  click() { burst({ f: 3200, q: 4, a: 0.001, d: 0.035, peak: 0.28, pan: Math.random() * 0.6 - 0.3 }); tone({ f: 420, d: 0.05, peak: 0.05 }); },
  creak() {
    const t = now();
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(70, t); o.frequency.linearRampToValueAtTime(95, t + 0.5); o.frequency.linearRampToValueAtTime(62, t + 0.9);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 9;
    const g = ctx.createGain(); env(g, t, 0.08, 0.12, 0.85);
    o.connect(bp).connect(g).connect(bus); o.start(t); o.stop(t + 1.1);
  },
  scrape() { burst({ f: 900, q: 1.5, a: 0.05, d: 0.6, peak: 0.25, sweep: 2.2 }); },
  thread() { burst({ f: 5200, q: 6, a: 0.02, d: 0.45, peak: 0.16, sweep: 0.35 }); burst({ f: 7000, q: 8, a: 0.01, d: 0.2, peak: 0.08, at: 0.35 }); },
  knock() {
    for (let i = 0; i < 3; i++) {
      tone({ f: 120, d: 0.22, peak: 0.6, at: i * 0.34, drop: 0.5 });
      burst({ f: 600, q: 1, d: 0.08, peak: 0.35, at: i * 0.34 });
    }
  },
  heart() {
    tone({ f: 70, d: 0.4, peak: 0.55, drop: 0.7 }); burst({ f: 300, d: 0.1, peak: 0.25 });
    tone({ f: 64, d: 0.5, peak: 0.4, drop: 0.7, at: 0.28 });
  },
  breath() { burst({ f: 500, q: 0.6, a: 0.6, d: 1.4, peak: 0.12, sweep: 0.6 }); },
  rattle() { for (let i = 0; i < 5; i++) burst({ f: 2400, q: 5, d: 0.03, peak: 0.12, at: i * 0.06, pan: 0.6 }); },
  whisper() { burst({ f: 3400, q: 1.6, a: 0.3, d: 0.9, peak: 0.05, sweep: 0.8, pan: -0.4 }); },
  shutter() { burst({ f: 1500, q: 2, d: 0.08, peak: 0.3 }); burst({ f: 1300, q: 2, d: 0.08, peak: 0.3, at: 0.11 }); },
  rumble() { burst({ f: 120, q: 0.7, type: 'lowpass', a: 0.1, d: 1.0, peak: 0.5 }); },
  step(at = 0) { tone({ f: 95, d: 0.12, peak: 0.25, drop: 0.6, at }); burst({ f: 800, q: 1, d: 0.05, peak: 0.12, at }); },
  steps() { for (let i = 0; i < 3; i++) SFX.step(i * 0.38); },
  silence() { if (wind) { const t = now(); wind.gain.setTargetAtTime(0.0001, t, 0.3); wind.gain.setTargetAtTime(0.16, t + 3, 1.5); } },
  stretch() { burst({ f: 260, q: 3, a: 0.3, d: 1.0, peak: 0.18, sweep: 2.5 }); },
  page() { burst({ f: 900, q: 0.6, a: 0.05, d: 0.55, peak: 0.35, sweep: 3 }); burst({ f: 3000, q: 1, a: 0.2, d: 0.3, peak: 0.08, at: 0.2 }); },
  tear() {
    // a long fibrous rip: crackling bursts riding a rising band of noise
    burst({ f: 900, q: 0.8, a: 0.02, d: 1.3, peak: 0.45, sweep: 3.5 });
    for (let k = 0; k < 18; k++) burst({ f: 2200 + Math.random() * 3000, q: 4, a: 0.002, d: 0.03, peak: 0.12 + Math.random() * 0.12, at: k * 0.065 + Math.random() * 0.03, pan: (Math.random() - 0.5) * 0.8 });
    tone({ f: 60, d: 0.9, peak: 0.25, drop: 0.5, at: 0.2 });
  },
  chime() { felt([196, 233.1, 293.7], 0.9); },
};

function felt(notes, gap = 1.3) {
  notes.forEach((f, i) => {
    const det = 1 + (Math.random() - 0.5) * 0.006;
    tone({ f: f * det, type: 'triangle', a: 0.02, d: 3.2, peak: 0.09, at: i * gap, drop: 0.995 });
    tone({ f: f * 2.003, type: 'sine', a: 0.02, d: 1.8, peak: 0.025, at: i * gap, drop: 0 });
  });
}

function startBeds() {
  // dry distant wind
  const w = src(true);
  const lp = ctx.createBiquadFilter(); lp.type = 'bandpass'; lp.frequency.value = 420; lp.Q.value = 0.6;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
  const lg = ctx.createGain(); lg.gain.value = 180;
  lfo.connect(lg).connect(lp.frequency);
  wind = ctx.createGain(); wind.gain.value = 0.0001;
  wind.gain.setTargetAtTime(0.16, ctx.currentTime, 2);
  w.connect(lp).connect(wind).connect(bus);
  w.start(); lfo.start();
  // paper rustle tied to scroll speed
  rustle = src(true);
  const hp = ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 2600; hp.Q.value = 0.7;
  rustleGain = ctx.createGain(); rustleGain.gain.value = 0;
  rustle.connect(hp).connect(rustleGain).connect(bus);
  rustle.start();
  // candle: sparse soft crackle
  const crackle = () => {
    if (!started) return;
    if (ctx.state === 'running' && Math.random() < 0.6) burst({ f: 4000 + Math.random() * 3000, q: 3, a: 0.001, d: 0.02, peak: 0.03 + Math.random() * 0.04, pan: -0.5 });
    setTimeout(crackle, 200 + Math.random() * 1400);
  };
  crackle();
  // three detuned felt-piano notes, rarely
  const drone = () => { if (started && ctx.state === 'running' && !Voice.isReady()) felt([146.8, 174.6, 155.6], 1.6); droneTimer = setTimeout(drone, 26000 + Math.random() * 14000); };
  droneTimer = setTimeout(drone, 4000);
}

async function renderOffline(log, duration) {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const rate = 44100;
  ctx = new OAC(2, Math.ceil(rate * duration), rate);
  offline = true;
  noiseBuf = noise(3);
  master = ctx.createGain(); master.gain.value = 0.55;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16;
  bus = ctx.createGain(); bus.gain.value = 0.9;
  bus.connect(comp).connect(master).connect(ctx.destination);
  started = true;
  // beds
  const w = src(true);
  const lp = ctx.createBiquadFilter(); lp.type = 'bandpass'; lp.frequency.value = 420; lp.Q.value = 0.6;
  wind = ctx.createGain(); wind.gain.value = 0.0001; wind.gain.setTargetAtTime(0.16, 0, 2);
  w.connect(lp).connect(wind).connect(bus); w.start();
  rustle = src(true);
  const hp = ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 2600; hp.Q.value = 0.7;
  rustleGain = ctx.createGain(); rustleGain.gain.value = 0;
  rustle.connect(hp).connect(rustleGain).connect(bus); rustle.start();
  for (let t = 0.3; t < duration; t += 0.2 + Math.random() * 1.4) { base = t; burst({ f: 4000 + Math.random() * 3000, q: 3, a: 0.001, d: 0.02, peak: 0.03 + Math.random() * 0.04, pan: -0.5 }); }
  for (let t = 4; t < duration - 4; t += 28) { base = t; felt([146.8, 174.6, 155.6], 1.6); }
  let lastR = -1;
  for (const e of log) {
    if (e.t >= duration) continue;
    base = e.t;
    if (e.rustle !== undefined) {
      const v = Math.min(0.22, e.rustle * 0.25);
      if (Math.abs(v - lastR) > 0.004) { rustleGain.gain.setTargetAtTime(v, e.t, 0.06); lastR = v; }
    } else if (SFX[e.name]) { try { SFX[e.name](); } catch (err) { /* keep rendering */ } }
  }
  base = 0;
  const buf = await ctx.startRendering();
  // 16-bit WAV
  const ch = [buf.getChannelData(0), buf.getChannelData(1)], n = buf.length;
  const out = new DataView(new ArrayBuffer(44 + n * 4));
  const str = (o, x) => { for (let i = 0; i < x.length; i++) out.setUint8(o + i, x.charCodeAt(i)); };
  str(0, 'RIFF'); out.setUint32(4, 36 + n * 4, true); str(8, 'WAVEfmt '); out.setUint32(16, 16, true);
  out.setUint16(20, 1, true); out.setUint16(22, 2, true); out.setUint32(24, rate, true); out.setUint32(28, rate * 4, true);
  out.setUint16(32, 4, true); out.setUint16(34, 16, true); str(36, 'data'); out.setUint32(40, n * 4, true);
  for (let i = 0, o = 44; i < n; i++) for (let c = 0; c < 2; c++, o += 2) out.setInt16(o, Math.max(-1, Math.min(1, ch[c][i])) * 32767, true);
  let bin = ''; const bytes = new Uint8Array(out.buffer);
  for (let i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
  return btoa(bin);
}

const SAMPLE = { page: ['page-turn', 0.8], knock: ['knock-three', 0.9], thread: ['thread-pull', 0.7], heart: ['heart-thump', 0.9],
  creak: ['door-creak', 0.6], scrape: ['door-creak', 0.5], fold2: ['paper-fold', 0.7], rumble: ['thunder-roll', 0.5], shutter: ['door-creak', 0.4] };

export const Audio = {
  Voice,
  get ctx() { return ctx; },
  record() { recLog = []; },
  log() { return recLog; },
  renderOffline,
  get on() { return started && volume > 0.001; },
  async start() {
    if (started) { if (ctx.state !== 'running') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      ctx = new AC();
      noiseBuf = noise(3);
      master = ctx.createGain(); master.gain.value = volume;
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16;
      bus = ctx.createGain(); bus.gain.value = 0.9;
      bus.connect(comp).connect(master).connect(ctx.destination);
      started = true;
      await ctx.resume();
      startBeds();
      await Voice.init(ctx, master);
      if (!Voice.isReady()) SFX.knock();
      document.documentElement.classList.add('sound-on');
    } catch (e) { started = false; }
  },
  setVolume(v) {
    volume = v;
    if (master) master.gain.setTargetAtTime(v * v, ctx.currentTime, 0.08);
  },
  play(name) {
    if (recLog) { recLog.push({ t: performance.now() / 1000, name }); return; }
    if (!started || !ctx || ctx.state !== 'running' || volume < 0.01) return;
    // recorded foley where it exists, procedural paper sounds for the rest
    const sample = SAMPLE[name];
    if (sample && Voice.isReady()) { Voice.sfx(sample[0], { gain: sample[1] }).then((ok) => { if (!ok) try { SFX[name] && SFX[name](); } catch (e) { /* */ } }); return; }
    try { SFX[name] && SFX[name](); } catch (e) { /* audio failure is silent */ }
  },
  rustle(speed) {
    if (recLog) { recLog.push({ t: performance.now() / 1000, rustle: speed }); return; }
    if (!rustleGain) return;
    rustleGain.gain.setTargetAtTime(Math.min(0.22, speed * 0.25), ctx.currentTime, 0.06);
  },
  suspend() { if (ctx && ctx.state === 'running') ctx.suspend(); },
  resume() { if (ctx && started && volume > 0.01) ctx.resume(); },
};
