// Hand-tracking diagnostics, shared by handtest.html (full) and the book's ?debug=1 corner overlay.
// Reads the live state of the same module the book uses (hands.js); draws the mirrored camera with
// raw (grey) and smoothed (amber) landmarks, the pinch point and a pinch meter with thresholds.

import Hands, { TUNE, CONNECT } from './hands.js';

const css = `
.hd { font: 12px/1.35 ui-monospace, Consolas, monospace; color: #e9d9b5; background: rgba(16,12,18,.88); border: 1px solid #51445F; border-radius: 8px; padding: 10px; }
.hd canvas { display: block; width: 100%; background: #000; border-radius: 4px; }
.hd table { border-collapse: collapse; width: 100%; margin-top: 6px; }
.hd td { padding: 1px 4px; vertical-align: top; }
.hd td:first-child { color: #b9a88a; white-space: nowrap; }
.hd .ok { color: #9fd49a; } .hd .bad { color: #ff8b7a; } .hd .warn { color: #E7A13F; }
.hd .meter { position: relative; height: 14px; background: #2a2230; border-radius: 3px; margin: 6px 0 2px; }
.hd .meter i { position: absolute; top: 0; bottom: 0; left: 0; background: #E7A13F; border-radius: 3px; }
.hd .meter b { position: absolute; top: -3px; bottom: -3px; width: 2px; background: #B64037; }
.hd .meter b.off { background: #54716C; }
.hd .log { max-height: 220px; overflow: auto; margin-top: 6px; background: #0b090c; padding: 4px 6px; border-radius: 4px; white-space: pre-wrap; }
.hd.compact { position: fixed; z-index: 90; right: 8px; bottom: 8px; width: 250px; padding: 6px; font-size: 10.5px; pointer-events: none; opacity: .92; }
.hd.compact .log { max-height: 70px; }
`;

export function mount(host, { compact = false } = {}) {
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const box = document.createElement('div');
  box.className = 'hd' + (compact ? ' compact' : '');
  box.innerHTML = `<canvas width="320" height="240"></canvas>
    <div class="meter" title="pinch distance (smoothed); red = pinch on, teal = release"><i></i><b class="on"></b><b class="off"></b></div>
    <table><tbody></tbody></table><div class="log"></div>`;
  host.appendChild(box);
  const cv = box.querySelector('canvas'), g = cv.getContext('2d');
  const tbody = box.querySelector('tbody'), logEl = box.querySelector('.log');
  const bar = box.querySelector('.meter i'), bOn = box.querySelector('.meter b.on'), bOff = box.querySelector('.meter b.off');
  const SCALE = 1.2; // meter range 0..1.2 palm
  bOn.style.left = (TUNE.pinchOn / SCALE * 100) + '%';
  bOff.style.left = (TUNE.pinchOff / SCALE * 100) + '%';
  let lastLog = -1;

  function drawLm(L, col, w) {
    g.strokeStyle = col; g.lineWidth = w; g.beginPath();
    for (const [a, b] of CONNECT) { g.moveTo(L[a].x * cv.width, L[a].y * cv.height); g.lineTo(L[b].x * cv.width, L[b].y * cv.height); }
    g.stroke();
    g.fillStyle = col;
    for (const p of L) { g.beginPath(); g.arc(p.x * cv.width, p.y * cv.height, w + 1, 0, 6.283); g.fill(); }
  }

  function frame() {
    requestAnimationFrame(frame);
    const D = Hands.dbg, v = Hands.video;
    if (v && v.videoWidth) {
      if (cv.width !== v.videoWidth || cv.height !== v.videoHeight) { cv.width = v.videoWidth; cv.height = v.videoHeight; }
      g.save(); g.translate(cv.width, 0); g.scale(-1, 1); g.drawImage(v, 0, 0, cv.width, cv.height); g.restore();
    } else { g.fillStyle = '#111'; g.fillRect(0, 0, cv.width, cv.height); }
    if (Hands.present && Hands.rawLm) {
      drawLm(Hands.rawLm, 'rgba(200,200,200,.6)', 1);
      drawLm(Hands.lm, '#E7A13F', 2);
      const L = Hands.lm, px = (L[4].x + L[8].x) / 2 * cv.width, py = (L[4].y + L[8].y) / 2 * cv.height;
      g.strokeStyle = Hands.pinch ? '#ff4d3a' : '#e9d9b5'; g.lineWidth = 3;
      g.beginPath(); g.arc(px, py, 10 + 10 * Hands.pinchAmt, 0, 6.283); g.stroke();
    }
    bar.style.width = Math.min(100, (D.pinchSmooth / SCALE) * 100) + '%';
    bar.style.background = Hands.pinch ? '#ff4d3a' : '#E7A13F';
    const st = Hands.status;
    const cls = st === 'on' ? 'ok' : st === 'loading' ? 'warn' : st === 'off' ? '' : 'bad';
    const T = D.times;
    const rows = [
      ['status', `<span class="${cls}">${st}</span> (${D.stage})`],
      ['load', `camera ${T.camera ?? '-'} ms, wasm ${T.wasm ?? '-'} ms, model ${T.model ?? '-'} ms`],
      ['engine', `${D.delegate || '-'}${D.simd === false ? ', no SIMD' : ''}${D.ios ? ', iOS' : ''}`],
      ['camera', D.videoW ? `${D.videoW}x${D.videoH}` : '-'],
      ['detect', `${D.detFps.toFixed(1)} Hz, ${D.latency.toFixed(1)} ms`],
      ['hand', Hands.present ? `<span class="ok">yes</span> ${D.handedness} ${(D.score * 100).toFixed(0)}%` : '<span class="bad">no</span>'],
      ['pinch', `raw ${D.pinchRaw.toFixed(2)}  smooth ${D.pinchSmooth.toFixed(2)}  (on < ${TUNE.pinchOn}, off > ${TUNE.pinchOff})`],
      ['gesture', `<b>${D.gesture}</b>`],
      ['travel', `dx ${D.dx.toFixed(2)}  dy ${D.dy.toFixed(2)} palm  vx ${D.vx.toFixed(1)} palm/s  (swipe at ${TUNE.swipe})`],
      ['grabbed', D.grabbed || '-'],
      ['pull-back', `${D.back.toFixed(2)} (palm ${(D.palmRatio * 100).toFixed(0)}% of start, full at ${TUNE.backFull})`],
      ['pop', Hands.pop.toFixed(2)],
      ['light', `${Hands.x.toFixed(2)}, ${Hands.y.toFixed(2)}`],
    ];
    // memory and the last errors (kept across reloads, so a crash on the reader's phone can be seen here)
    if (window.__mem && (!frame.memT || performance.now() - frame.memT > 1000)) { frame.memT = performance.now(); try { frame.mem = window.__mem(); } catch (e) { /* */ } }
    if (frame.mem) { const m = frame.mem; rows.push(['memory', `~${m.total} MB: img ${m.images}, canvas ${m.canvases}, gl ${m.webgl}, audio ${m.audio}, wasm ${m.wasm}, js ${m.jsHeap}`]); }
    const errs = (window.__book && window.__book.Mem) ? window.__book.Mem.errors() : [];
    rows.push(['errors', errs.length ? errs.slice(-5).reverse().map((e) => `<div class="${e.kind === 'closed' ? 'ok' : 'bad'}">${e.t.slice(11, 19)} ${e.kind}: ${String(e.msg).replace(/</g, '&lt;')} ${e.src || ''}</div>`).join('') : '<span class="ok">none</span>']);
    if (compact) rows.splice(1, 3);
    tbody.innerHTML = rows.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('');
    if (D.events.length && D.events[D.events.length - 1].t !== lastLog) {
      lastLog = D.events[D.events.length - 1].t;
      logEl.textContent = D.events.slice().reverse().map((e) => `${(e.t / 1000).toFixed(1).padStart(7)}s  ${e.msg}`).join('\n');
    }
  }
  frame();
  return box;
}
