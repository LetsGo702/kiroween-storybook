// The one moment CSS paper can't do: the page you've been holding open tears down its red seam,
// in true 3D, with a fibrous torn core, and the two halves peel toward you and fall away -
// and you are inside the house. three.js (r128) on a transparent WebGL canvas over the stage.
// Driven purely by a progress value 0..1 (scroll), so it reverses like everything else.

let THREE = null, renderer, scene, camera, halves = [], loading = null, ready = false, canvas, W = 0, H = 0, texImg = null;
const SRC = 'vendor/three.min.js';

function loadThree() {
  if (window.THREE) return Promise.resolve(window.THREE);
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = SRC; s.async = true;
    s.onload = () => res(window.THREE); s.onerror = rej;
    document.head.appendChild(s);
  });
}

const VERT = `
uniform float uProg; uniform float uSide; uniform float uAspect; uniform float uFly;
varying vec2 vUv; varying float vShade; varying float vD;
float hh(float x) { return fract(sin(x * 127.1) * 43758.5453); }
float vn(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hh(i), hh(i + 1.0), f); }
// an irregular rip: a slow wander, uneven teeth of varying size, and fine fibre jitter
float tearX(float v) { return 0.5 + 0.05 * (vn(v * 3.1) - 0.5) + 0.028 * (vn(v * 17.0 + 4.0) - 0.5) * (0.4 + vn(v * 5.0)) + 0.008 * (vn(v * 90.0) - 0.5); }
void main() {
  vUv = uv;
  float t = tearX(uv.y);
  // distance from the tear edge, measured away from it on this half (0 at the tear)
  float d = (uSide < 0.0) ? (t - uv.x) : (uv.x - t);
  vD = d;
  // the curl front travels outward from the tear; the strip between the tear and the front rolls up
  float R = 0.15;
  float F = uProg * 1.25 - 0.02 * sin(uv.y * 9.0 + uSide);
  float s = F - d;
  vec3 p = vec3((uv.x - 0.5) * uAspect, (uv.y - 0.5), 0.0);
  vShade = 1.0;
  if (s > 0.0) {
    float a = s / R;
    float hx = (uSide < 0.0) ? (t - F) : (t + F);        // hinge line in uv.x
    float off = R * sin(min(a, 3.14159));
    float z = R * (1.0 - cos(min(a, 3.14159)));
    if (a > 3.14159) { off = -(s - 3.14159 * R); z = 2.0 * R; }  // past half a turn: lies back over itself
    float ux = (uSide < 0.0) ? hx + off : hx - off;
    p.x = (ux - 0.5) * uAspect;
    p.z = z * 1.6;
    vShade = 0.55 + 0.45 * cos(min(a, 3.14159) * 0.9);
  }
  // finally the halves fall away toward the reader and out of view
  float f = uFly * uFly;
  p.x += uSide * f * 1.6;
  p.z += f * 2.2;
  p.y -= f * 0.5;
  float ang = uSide * f * 1.2;
  p.xz = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * p.xz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

const FRAG = `
uniform sampler2D uTex; uniform vec4 uCrop; uniform float uSide; uniform float uAlpha;
varying vec2 vUv; varying float vShade; varying float vD;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main() {
  // fibres: a ragged band past the tear edge where paper hairs still reach across
  // (noise only near the tear: this shader covers the whole screen, and most of it is plain page)
  if (vD < 0.0) {
    float hair = n(vec2(vUv.y * 900.0, vD * 40.0)) * 0.7 + n(vec2(vUv.y * 260.0, 3.0)) * 0.3;
    if (vD < -0.012 * hair || hair < 0.55) discard;
  }
  vec3 col = texture2D(uTex, vec2(uCrop.x + vUv.x * uCrop.z, 1.0 - (uCrop.y + (1.0 - vUv.y) * uCrop.w))).rgb;
  // the torn core is lighter, unpainted card
  float core = vD < 0.017 ? smoothstep(0.016, 0.0, vD + 0.004 * n(vec2(vUv.y * 120.0, 1.0))) : 0.0;
  col = mix(col, vec3(0.95, 0.9, 0.79), core * 0.9);
  if (vD < 0.0) col = vec3(0.93, 0.88, 0.76);
  if (!gl_FrontFacing) col = vec3(0.9, 0.84, 0.7) * (0.85 + 0.15 * n(vUv * 300.0));
  col *= vShade;
  gl_FragColor = vec4(col, uAlpha);
}`;

// One WebGL context for the life of the page; the page texture is loaded near spread 06 and released
// (with the drawing buffer) when the reader is elsewhere.
const PHONE = Math.min(screen.width, screen.height) < 600 || matchMedia('(pointer: coarse)').matches;
let tex = null;
const later = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 1000 }) : setTimeout(f, 60));
export function prepare(texUrl) {
  if (!loading) {
    loading = loadThree().then((T) => {
      THREE = T;
      canvas = document.getElementById('tear');
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !PHONE, premultipliedAlpha: false, powerPreference: 'low-power' });
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, PHONE ? 1.25 : 1.75));
      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(38, 1, 0.05, 50);
      for (const side of [-1, 1]) {
        const mat = new THREE.ShaderMaterial({
          vertexShader: VERT, fragmentShader: FRAG, transparent: true, side: THREE.DoubleSide,
          uniforms: { uProg: { value: 0 }, uSide: { value: side }, uAspect: { value: 1 }, uFly: { value: 0 },
            uTex: { value: null }, uCrop: { value: new THREE.Vector4(0, 0, 1, 1) }, uAlpha: { value: 1 } },
        });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 90, 90), mat);
        m.renderOrder = side;
        scene.add(m);
        halves.push(m);
      }
    }).catch(() => { loading = null; });
  }
  loading.then(() => {
    if (tex || !renderer) return;
    const t = tex = new THREE.Texture();
    t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
    for (const m of halves) m.material.uniforms.uTex.value = t;
    const im = new Image();
    im.crossOrigin = 'anonymous'; im.src = texUrl;
    // decoded off the main thread, and the first real render is done ahead of time while the page is hidden:
    // compiling the shaders and uploading the texture used to land as a 200 ms stall in the middle of the turn
    const go = () => {
      if (tex !== t) return;
      t.image = im; t.needsUpdate = true; texImg = im;
      later(() => {
        if (tex !== t) return;
        const vw = innerWidth, vh = innerHeight;
        if (vw !== W || vh !== H) resize(vw, vh);
        for (const m of halves) m.material.uniforms.uAlpha.value = 0;
        canvas.style.visibility = 'hidden';
        renderer.render(scene, camera);
        ready = true;
      });
    };
    (im.decode ? im.decode().then(go, go) : (im.onload = go));
  });
  return loading;
}
export function release() {
  if (!tex) return;
  ready = false;
  tex.dispose(); tex = null; texImg = null;
  for (const m of halves) m.material.uniforms.uTex.value = null;
  if (renderer) { renderer.setSize(1, 1, false); renderer.renderLists.dispose(); }
  W = H = 0;
  if (canvas) canvas.style.visibility = 'hidden';
}

function resize(vw, vh) {
  W = vw; H = vh;
  renderer.setSize(vw, vh, false);
  camera.aspect = vw / vh;
  // place the camera so a unit-high sheet at z=0 exactly fills the screen
  camera.position.set(0, 0, 0.5 / Math.tan((camera.fov * Math.PI) / 360));
  camera.updateProjectionMatrix();
  const aspect = vw / vh;
  // crop the flat illustration of spread 06 around the stitched doorway, filling the screen
  const imgA = 2; // F06 is 2:1
  const ch = 0.92, cw = Math.min(1, (ch * aspect) / imgA);
  const cx = Math.min(1 - cw, Math.max(0, 0.735 - cw / 2)), cy = Math.max(0, 0.56 - ch / 2);
  for (const m of halves) {
    m.material.uniforms.uAspect.value = aspect;
    m.material.uniforms.uCrop.value.set(cx, cy, cw, ch);
    m.geometry.dispose();
    m.geometry = new THREE.PlaneGeometry(aspect, 1, 90, 90);
  }
}

// prog: 0 = sheet whole, 1 = gone. alpha fades the sheet in over the zooming book.
export function render(prog, alpha, vw, vh) {
  if (!ready) return false;
  if (vw !== W || vh !== H) resize(vw, vh);
  const show = alpha > 0.001 && prog < 0.999;
  canvas.style.visibility = show ? 'visible' : 'hidden';
  if (!show) return true;
  const tearP = Math.min(1, prog / 0.72), fly = Math.max(0, (prog - 0.55) / 0.45);
  for (const m of halves) {
    const u = m.material.uniforms;
    u.uProg.value = tearP; u.uFly.value = fly; u.uAlpha.value = alpha;
  }
  renderer.render(scene, camera);
  return true;
}

export const isReady = () => ready;
export const texBytes = () => (ready && texImg ? texImg.width * texImg.height * 4 : 0);
