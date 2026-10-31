// Recorded audio on top of the procedural paper foley (audio.js):
//   - one storyteller voice queue: never two voice clips at once; a spread's passages are read in order
//     once the spread has settled; a page turn fades the voice out and clears the queue; rapid turning
//     can't stack clips (settle delay + a minimum gap after any stop)
//   - music loops that rotate through the book, crossfading; ducked under the voice
//   - sample SFX with take rotation, also ducked under the voice
// Everything is silent until the reader starts sound (the ribbon / first tap), like the rest of the book.
// Every voice start/stop is logged with AudioContext times so tests can prove there is no overlap.

const BASE = 'assets/audio/';
let ctx = null, out = null, M = null, ready = false;
let REV = '';  // cache-buster from the manifest, so re-generated clips with the same names are re-fetched
let voiceBus, musicBus, sfxBus;
const buffers = new Map(), loading = new Map();
const takeIdx = {};
let voiceVol = 1, musicVol = 0.55;

const V = {
  cur: null,          // { key, src, gain, start, end }
  queue: [],          // [{ key, file, dur, kind }]
  lastStop: -1,
  log: [],            // { key, start, end } in ctx seconds; end updated when a clip is cut short
  spread: null, spreadSince: 0, readSpread: null,
  musicKey: null, music: null, gen: 0,
};

// Decoded audio is big (48 kHz float: a minute of stereo music is 23 MB), so only a budget's worth is kept:
// least recently used clips go first, never the one playing, queued or looping as music.
const PHONE = Math.min(screen.width, screen.height) < 600 || matchMedia('(pointer: coarse)').matches;
const BUDGET = (PHONE ? 30 : 120) * 1048576;
const used = new Map();
const bytesOf = (b) => b.length * b.numberOfChannels * 4;
function trim() {
  let total = 0; for (const b of buffers.values()) total += bytesOf(b);
  if (total <= BUDGET) return;
  const keep = new Set([V.cur && V.cur.file, V.musicFile, ...V.queue.map((q) => q.file)]);
  for (const [f] of [...used.entries()].sort((a, b) => a[1] - b[1])) {
    if (total <= BUDGET) break;
    if (keep.has(f) || !buffers.has(f)) continue;
    total -= bytesOf(buffers.get(f)); buffers.delete(f); used.delete(f);
  }
}
// phones: music is folded to mono at 22 kHz (a quarter of the memory; phone speakers cannot tell)
async function slim(b) {
  if (!PHONE || b.duration < 20 || typeof OfflineAudioContext === 'undefined') return b;
  try {
    const rate = 22050, oc = new OfflineAudioContext(1, Math.ceil(b.duration * rate), rate);
    const s = oc.createBufferSource(); s.buffer = b; s.connect(oc.destination); s.start();
    return await oc.startRendering();
  } catch (e) { return b; }
}

async function load(file, dur) {
  used.set(file, performance.now());
  if (buffers.has(file)) return buffers.get(file);
  if (loading.has(file)) return loading.get(file);
  const p = fetch(BASE + file + REV + (dur ? '-' + Math.round(dur * 1000) : '')).then((r) => { if (!r.ok) throw new Error(r.status + ' ' + file); return r.arrayBuffer(); })
    .then((ab) => new Promise((res, rej) => ctx.decodeAudioData(ab, res, rej)))
    .then(slim)
    .then((b) => { buffers.set(file, b); loading.delete(file); used.set(file, performance.now()); trim(); return b; })
    .catch((e) => { loading.delete(file); throw e; });
  loading.set(file, p);
  return p;
}

const canOgg = (() => { try { return !!document.createElement('audio').canPlayType('audio/ogg; codecs=opus'); } catch (e) { return false; } })();

export async function init(audioCtx, destination) {
  if (ctx) return;
  ctx = audioCtx; out = destination;
  voiceBus = ctx.createGain(); voiceBus.gain.value = voiceVol; voiceBus.connect(out);
  musicBus = ctx.createGain(); musicBus.gain.value = musicVol; musicBus.connect(out);
  sfxBus = ctx.createGain(); sfxBus.gain.value = 1; sfxBus.connect(out);
  try {
    const r = await fetch(BASE + 'manifest.json', { cache: 'no-cache' });
    M = await r.json();
    REV = '?v=' + encodeURIComponent(((M.voice && M.voice.id) || '') + '-' + (M.bytes || ''));
    ready = true;
  } catch (e) { ready = false; }
}

function duck(on) {
  const t = ctx.currentTime;
  musicBus.gain.cancelScheduledValues(t);
  musicBus.gain.setTargetAtTime(on ? musicVol * 0.32 : musicVol, t, on ? 0.12 : 0.6);
  sfxBus.gain.cancelScheduledValues(t);
  sfxBus.gain.setTargetAtTime(on ? 0.55 : 1, t, on ? 0.12 : 0.5);
}

function pickTake(key, takes) {
  const i = (takeIdx[key] = ((takeIdx[key] ?? Math.floor(Math.random() * takes.length)) + 1) % takes.length);
  return takes[i];
}

// ------------------------------------------------------------------ voice
async function playNext() {
  if (!ready || V.cur || V.loading || !V.queue.length) return;
  const now = ctx.currentTime;
  if (now - V.lastStop < 0.35) { setTimeout(playNext, (0.36 - (now - V.lastStop)) * 1000); return; }
  const item = V.queue.shift();
  let buf;
  V.loading = true;  // one clip decodes at a time, so lines always play in the order they were queued
  try { buf = await load(item.file, item.dur); } catch (e) { V.loading = false; setTimeout(playNext, 0); return; }
  V.loading = false;
  // the queue may have been cleared (page turned) or something else started while decoding
  if (V.cur || item.gen !== V.gen) { if (item.gen === V.gen) V.queue.unshift(item); return; }
  const src = ctx.createBufferSource(); src.buffer = buf;
  const g = ctx.createGain(); g.gain.value = 1;
  src.connect(g).connect(voiceBus);
  const start = ctx.currentTime + 0.02;
  src.start(start);
  const entry = { key: item.key, start, end: start + buf.duration };
  V.log.push(entry); if (V.log.length > 300) V.log.shift();
  V.cur = { ...item, src, gain: g, entry };
  duck(true);
  src.onended = () => {
    if (V.cur && V.cur.src === src) {
      V.cur = null; V.lastStop = ctx.currentTime;
      if (!V.queue.length) duck(false);
      setTimeout(playNext, item.gapAfter ?? 380);
    }
  };
}

function stopVoice(fade = 0.15) {
  V.gen = (V.gen || 0) + 1;
  V.queue.length = 0;
  if (!V.cur) return;
  const { src, gain, entry } = V.cur;
  const t = ctx.currentTime;
  gain.gain.setTargetAtTime(0, t, fade / 3);
  try { src.stop(t + fade); } catch (e) { /* already stopped */ }
  entry.end = Math.min(entry.end, t + fade);
  V.cur = null; V.lastStop = t + fade;
  duck(false);
}

function enqueue(items) {
  for (const it of items) V.queue.push({ ...it, gen: V.gen || 0 });
  playNext();
}

// A one-off line (intro quip, whisper). 'skipIfBusy' drops it when the voice is speaking.
export function line(key, { skipIfBusy = true } = {}) {
  if (!ready || !M.lines[key]) return false;
  if (skipIfBusy && (V.cur || V.queue.length)) return false;
  const L = M.lines[key];
  const tk = pickTake(key, L.takes);
  enqueue([{ key, file: tk.file, dur: tk.duration, kind: 'line' }]);
  return true;
}

// Called every frame with the current spread id (or null while turning / inside a transition).
// Narration starts once the spread has been still for a moment; leaving it stops the voice.
export function narrate(spreadId, settled, now) {
  if (!ready || !ctx) return;
  if (spreadId !== V.spread) {
    if (V.spread !== null && V.cur && V.cur.kind === 'narration') stopVoice();
    else if (V.spread !== null) { V.queue = V.queue.filter((q) => q.kind !== 'narration'); }
    V.spread = spreadId; V.spreadSince = now;
  }
  if (!spreadId || !settled || V.readSpread === spreadId) return;
  if (now - V.spreadSince < 900) return; // settle: rapid page turns never start a reading
  const list = M.narration[spreadId];
  if (!list) return;
  V.readSpread = spreadId;
  if (V.cur && V.cur.kind === 'line') stopVoice(0.25);
  enqueue(list.map((n) => ({ key: `${spreadId}.${n.passage}`, file: n.file, dur: n.duration, kind: 'narration', gapAfter: 520 })));
}
// The reader scrolled ahead: read from that passage on (the old clip fades out first; nothing overlaps)
export function jumpTo(spreadId, passage) {
  if (!ready || !M.narration[spreadId]) return;
  if (V.cur && V.cur.kind === 'narration' && V.cur.key === `${spreadId}.${passage}`) return;
  stopVoice(0.2);
  V.spread = spreadId; V.readSpread = spreadId;
  enqueue(M.narration[spreadId].filter((n) => n.passage >= passage).map((n) => ({ key: `${spreadId}.${n.passage}`, file: n.file, dur: n.duration, kind: 'narration', gapAfter: 520 })));
}
// After the reader goes back to a spread, it may be read again.
export function forget(spreadId) { if (V.readSpread === spreadId && V.spread !== spreadId) V.readSpread = null; }

// ------------------------------------------------------------------ music
export async function music(key, fade = 3) {
  if (!ready || !M.music[key] || V.musicKey === key) return;
  V.musicKey = key;
  const m = M.music[key];
  V.musicFile = canOgg ? m.file : m.fallback;
  let buf;
  try { buf = await load(canOgg ? m.file : m.fallback); } catch (e) { try { buf = await load(m.fallback); } catch (e2) { return; } }
  if (V.musicKey !== key) return;
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.loopStart = 0; src.loopEnd = buf.duration;
  const g = ctx.createGain(); g.gain.value = 0.0001;
  src.connect(g).connect(musicBus);
  const t = ctx.currentTime;
  src.start(t);
  g.gain.setTargetAtTime(1, t, fade / 3);
  if (V.music) { const old = V.music; old.g.gain.setTargetAtTime(0.0001, t, fade / 3); try { old.src.stop(t + fade * 2); } catch (e) { /* */ } }
  V.music = { key, src, g };
}

// ------------------------------------------------------------------ sample SFX
const lastSfx = {};
export async function sfx(key, { gain = 1, minGap = 0.25 } = {}) {
  if (!ready || !M.sfx[key]) return false;
  const now = ctx.currentTime;
  if (now - (lastSfx[key] ?? -9) < minGap) return true;
  lastSfx[key] = now;
  const tk = pickTake(key, M.sfx[key].takes);
  try {
    const buf = await load(tk.file, tk.duration);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const g = ctx.createGain(); g.gain.value = gain;
    src.connect(g).connect(sfxBus); src.start();
  } catch (e) { return false; }
  return true;
}

export function setVoiceVolume(v) { voiceVol = v; if (voiceBus) voiceBus.gain.setTargetAtTime(v, ctx.currentTime, 0.08); if (v < 0.01) stopVoice(0.1); }
// give back the decoded narration of spreads more than one away from the reader (never the clip playing or queued)
export function releaseFar(spreadId) {
  if (!ready || !M.narration[spreadId]) return;
  const at = +spreadId, keep = new Set([V.cur && V.cur.file, ...V.queue.map((q) => q.file)]);
  for (const [id, list] of Object.entries(M.narration)) {
    if (Math.abs(+id - at) <= 1) continue;
    for (const n of list) if (!keep.has(n.file) && buffers.has(n.file)) { buffers.delete(n.file); used.delete(n.file); }
  }
}
export function preload(spreadId) { if (ready && M.narration[spreadId]) for (const n of M.narration[spreadId]) load(n.file, n.duration).catch(() => {}); }
export const state = () => ({ speaking: !!V.cur, key: V.cur && V.cur.key, start: V.cur ? V.cur.entry.start : 0, dur: V.cur ? V.cur.entry.end - V.cur.entry.start : 0, queued: V.queue.length, log: V.log, music: V.musicKey, t: ctx ? ctx.currentTime : 0 });
export const isReady = () => ready;
// bytes of decoded audio held right now
export function memory() { let b = 0; for (const x of buffers.values()) b += x.length * x.numberOfChannels * 4; return b; }
export { stopVoice };
