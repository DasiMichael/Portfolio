import * as THREE from 'three';
import { renderProject, projectSlug, projectTitle } from './project.js';
import { attachSymbiote } from './symbiote.js';

/* ------------------------------------------------------------------
   Layout, in design units on the 1728 x 1117 frame from the PDF.
   ------------------------------------------------------------------ */
const DESIGN  = { w: 1728, h: 1117 };
const HEAD    = { x: 535.5, y: 190.8, w: 660.9, h: 736.3 };           // head.webp box
const GOO_NATURAL_LENGTH = 350.8;                                      // rope length at which the goo is not stretched
const GOO_TRUNK_R = 22;                                                // trunk radius

const CFG = {
  maxYaw:   THREE.MathUtils.degToRad(11),   // subtle: the head only leans toward the cursor
  maxPitch: THREE.MathUtils.degToRad(6.5),
  rootInset: 0.035,       // goo root sits this fraction of the head width inside the silhouette
  headOmega: 7.5,         // head turn speed (critically damped)
  relief: 0.2,            // relief depth as a fraction of head width
  pillOmega: 4.5,         // button glide speed (critically damped: no bounce; lower = lazier)
  pillFollowsCursor: false, // false: the "About Me" button stays put under the headline (true brings back the chase, with the goo rope)
  fov: 20,
};
const DRAG = { yaw: THREE.MathUtils.degToRad(30), pitch: THREE.MathUtils.degToRad(19) };   // touch-drag range (the mouse tilt is maxYaw / maxPitch)

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const STILL = new URLSearchParams(location.search).has('still');
const BLINK_EVERY = 7;                      // seconds between blinks
const BLINK_FREEZE = new URLSearchParams(location.search).get('blink');   // ?blink=0.6 holds the eyelids that closed (debugging)
// 0 = open, 1 = shut: closes fast (70 ms), opens a little slower (120 ms), once every BLINK_EVERY seconds (first one after ~2.5s)
function blinkAmount(t) {
  if (BLINK_FREEZE !== null) return +BLINK_FREEZE || 0;
  if (reduceMotion || STILL) return 0;
  const p = (t - 2.5) % BLINK_EVERY;
  if (t < 2.5 || p > 0.19) return 0;
  const k = p < 0.07 ? p / 0.07 : 1 - (p - 0.07) / 0.12;
  return k * k * (3 - 2 * k);
}

// Touch devices and portrait windows: static button under the text, no goo, no cursor chase.
const mobileMQ = matchMedia('(hover: none), (max-aspect-ratio: 9/10)');
let mobile = mobileMQ.matches;
mobileMQ.addEventListener('change', (e) => { mobile = e.matches; });
const clamp = THREE.MathUtils.clamp;

/* ------------------------------------------------------------------
   DOM + renderer
   ------------------------------------------------------------------ */
const hero   = document.getElementById('hero');
const canvas = document.getElementById('gl');
const pill   = document.getElementById('pill');
const root   = document.documentElement;
// the "About Me" button: dark symbiote tendrils reach for a pointing-hand cursor when the pointer comes near (js/symbiote.js; its options are at the top of that file)
const pillFx = pill ? attachSymbiote(pill) : null;
const aboutEl  = document.getElementById('about-view');
const headSlot = document.getElementById('head');          // the About portrait <img>: the head's footprint on that page
const footSlot = document.getElementById('contact-head');  // the Contact footer's avatar <img>: the head's footprint there
const slotOf = (mode) => (mode === 'about' ? headSlot : mode === 'contact' ? footSlot : null);   // pages the live head sits in

const workEl = document.getElementById('work-view');
const contactEl = document.getElementById('contact-view');
const projEl = document.getElementById('project-view');
const TITLES = { home: document.title, about: 'Behind the chrome — Dasi Michael Mauklo', work: 'Selected work — Dasi Michael Mauklo', contact: 'Contact — Dasi Michael Mauklo' };
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
} catch (err) {
  console.warn('WebGL unavailable, keeping static hero.', err);
}

const view = { w: 1, h: 1, s: 1 };   // s = px per design unit

// One page, two views. The single 3D head lives in both: `e` (0..1) says how far it has moved from its home pose
// to the About portrait's box (kT = size ratio, cx/cy = centre). While the About view is showing (e = 1) the box
// is re-read from the <img> slot every frame, so the head simply sits in the page and scrolls with it.
const xf = { active: false, dir: 'in', mode: root.classList.contains('is-about') ? 'about' : root.classList.contains('is-work') ? 'work' : root.classList.contains('is-contact') ? 'contact' : root.classList.contains('is-project') ? 'project' : 'home', slug: '', e: 0, kT: 1, cx: 0, cy: 0, t0: 0, lines: [], timer: 0 };
if (slotOf(xf.mode)) xf.e = 1;
const titleOf = (m) => (m === 'project' ? projectTitle(projectSlug()) : TITLES[m]);
if (xf.mode === 'project') xf.slug = projectSlug();
if (xf.mode !== 'home') document.title = titleOf(xf.mode);

function layout() {
  const w = hero.clientWidth, h = hero.clientHeight;
  const portrait = w / h < 0.9;
  view.w = w; view.h = h;
  view.s = portrait ? w / 1400 : Math.min(w / DESIGN.w, h / DESIGN.h);
  document.documentElement.style.setProperty('--u', view.s + 'px');
  if (!renderer) return;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.position.z = (h / 2) / Math.tan(THREE.MathUtils.degToRad(CFG.fov / 2));
  camera.updateProjectionMatrix();
  if (slotOf(xf.mode) && !xf.active) trackAbout(); else placeHead();
}

// About / Contact: put the head exactly on that page's slot (viewport coords == world coords, hero is fixed at 0,0)
function trackAbout() {
  const r = (slotOf(xf.mode) || headSlot).getBoundingClientRect();
  xf.kT = r.width / (HEAD.w * view.s);
  xf.cx = r.left + r.width / 2 - view.w / 2;
  xf.cy = view.h / 2 - (r.top + r.height / 2);
  placeHead();
}

// design units -> world px (origin = hero centre, y up). The z = 0 plane maps 1:1 to CSS px.
function d2w(dx, dy, out = new THREE.Vector2()) {
  const sx = (view.w - DESIGN.w * view.s) / 2 + dx * view.s;
  const sy = (view.h - DESIGN.h * view.s) / 2 + dy * view.s;
  return out.set(sx - view.w / 2, view.h / 2 - sy);
}

/* ------------------------------------------------------------------
   Small physics helpers
   ------------------------------------------------------------------ */
// exact critically damped spring (no overshoot, frame-rate independent)
function smoothDamp(s, target, omega, dt) {
  const x = s.v - target;
  const e = Math.exp(-omega * dt);
  const t = (s.vel + omega * x) * dt;
  s.vel = (s.vel - omega * t) * e;
  s.v = target + (x + t) * e;
}

/* ------------------------------------------------------------------
   Scene
   ------------------------------------------------------------------ */
const scene  = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(CFG.fov, 1, 10, 8000);

const headGroup = new THREE.Group();   // rotates; pivot sits behind the face, near the neck
const headMesh  = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 128, 143));
headMesh.renderOrder = 1;
headGroup.add(headMesh);
scene.add(headGroup);

let headMat, headDepth, goo, gooPos, gooD, gooN, gooMat;
const headLook = { yaw: { v: 0, vel: 0 }, pitch: { v: 0, vel: 0 }, roll: { v: 0, vel: 0 } };
const eyeLook = { x: { v: 0, vel: 0 }, y: { v: 0, vel: 0 } };       // gaze, smoothed faster than the head so the eyes lead it

function placeHead() {
  if (!headMat) return;
  const K = 1 + (xf.kT - 1) * xf.e;                     // 1 = home size, xf.kT = About size
  const wpx = HEAD.w * view.s * K, hpx = HEAD.h * view.s * K;
  const c = d2w(HEAD.x + HEAD.w / 2, HEAD.y + HEAD.h / 2);
  if (xf.e) { c.x += (xf.cx - c.x) * xf.e; c.y += (xf.cy - c.y) * xf.e; }
  const pivotY = 0.16 * hpx, pivotZ = 0.14 * wpx;
  headMesh.scale.set(wpx, hpx, 1);
  headMesh.position.set(0, pivotY, pivotZ);
  headGroup.position.set(c.x, c.y - pivotY, -pivotZ);
  headMat.uniforms.uSize.value.set(wpx, hpx);
  headMat.uniforms.uDisp.value = wpx * CFG.relief;
  headGroup.userData.center = c;
  headGroup.userData.size = { w: wpx, h: hpx };
}

/* ---------- head: depth relief generated from the PNG's silhouette ---------- */
// Squared Euclidean distance transform (Felzenszwalb & Huttenlocher), 1-D pass.
function edt1d(f, n, v, z, out) {
  let k = 0;
  v[0] = 0; z[0] = -1e20; z[1] = 1e20;
  for (let q = 1; q < n; q++) {
    let s;
    for (;;) {
      const p = v[k];
      s = ((f[q] + q * q) - (f[p] + p * p)) / (2 * q - 2 * p);
      if (s <= z[k] && k > 0) k--; else break;
    }
    k++; v[k] = q; z[k] = s; z[k + 1] = 1e20;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    out[q] = (q - v[k]) * (q - v[k]) + f[v[k]];
  }
}

function boxBlur(a, W, H, r, passes) {
  const tmp = new Float32Array(a.length);
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < H; y++) {            // horizontal
      let sum = 0, cnt = 0;
      for (let x = -r; x <= r; x++) { if (x >= 0 && x < W) { sum += a[y * W + x]; cnt++; } }
      for (let x = 0; x < W; x++) {
        tmp[y * W + x] = sum / cnt;
        const add = x + r + 1, rem = x - r;
        if (add < W) { sum += a[y * W + add]; cnt++; }
        if (rem >= 0) { sum -= a[y * W + rem]; cnt--; }
      }
    }
    for (let x = 0; x < W; x++) {            // vertical
      let sum = 0, cnt = 0;
      for (let y = -r; y <= r; y++) { if (y >= 0 && y < H) { sum += tmp[y * W + x]; cnt++; } }
      for (let y = 0; y < H; y++) {
        a[y * W + x] = sum / cnt;
        const add = y + r + 1, rem = y - r;
        if (add < H) { sum += tmp[add * W + x]; cnt++; }
        if (rem >= 0) { sum -= tmp[rem * W + x]; cnt--; }
      }
    }
  }
}

// Inflate the alpha silhouette into a dome, then sculpt the main facial features on top.
function buildDepth(image) {
  const W = 256, H = Math.round(W * image.height / image.width);
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, W, H);
  const px = ctx.getImageData(0, 0, W, H).data;

  const sq = new Float64Array(W * H);
  for (let i = 0; i < W * H; i++) sq[i] = px[i * 4 + 3] > 127 ? 1e9 : 0;
  const col = new Float64Array(Math.max(W, H)), outv = new Float64Array(Math.max(W, H));
  const v = new Int32Array(Math.max(W, H)), z = new Float64Array(Math.max(W, H) + 1);
  for (let x = 0; x < W; x++) {
    for (let y = 0; y < H; y++) col[y] = sq[y * W + x];
    edt1d(col, H, v, z, outv);
    for (let y = 0; y < H; y++) sq[y * W + x] = outv[y];
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) col[x] = sq[y * W + x];
    edt1d(col, W, v, z, outv);
    for (let x = 0; x < W; x++) sq[y * W + x] = outv[x];
  }

  let dmax = 0;
  const dist = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) { dist[i] = Math.sqrt(sq[i]); if (dist[i] > dmax) dmax = dist[i]; }

  // Outline samples (head-local coords, x/y in -0.5..0.5): places the goo can grow out of.
  const ring = [];
  for (let i = 0; i < W * H; i++) if (dist[i] > 0 && dist[i] <= 1.6) ring.push(i);
  const stride = Math.max(1, Math.floor(ring.length / 180));
  const edge = [];
  for (let k = 0; k < ring.length; k += stride) {
    const i = ring[k];
    edge.push([((i % W) + 0.5) / W - 0.5, 0.5 - (Math.floor(i / W) + 0.5) / H]);
  }

  // [u, v, amplitude, sigmaU, sigmaV]  (u,v in head.webp uv, v measured from the top)
  const features = [
    [0.50, 0.595, 0.34, 0.050, 0.060],   // nose
    [0.50, 0.500, 0.10, 0.030, 0.080],   // nose bridge
    [0.50, 0.700, 0.10, 0.100, 0.030],   // lips
    [0.50, 0.865, 0.10, 0.100, 0.050],   // chin
    [0.36, 0.425, 0.07, 0.080, 0.025],   // brow L
    [0.65, 0.425, 0.07, 0.080, 0.025],   // brow R
    [0.30, 0.600, 0.08, 0.090, 0.080],   // cheek L
    [0.70, 0.600, 0.08, 0.090, 0.080],   // cheek R
    [0.37, 0.475, -0.05, 0.050, 0.025],  // eye socket L
    [0.64, 0.475, -0.05, 0.050, 0.025],  // eye socket R
  ];
  const hgt = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (dist[i] === 0) continue;
      const t = Math.min(1, dist[i] / (dmax * 0.8));
      let h = Math.sqrt(Math.max(0, 2 * t - t * t));          // dome
      const u = (x + 0.5) / W, vv = (y + 0.5) / H;
      for (const [fu, fv, a, su, sv] of features) {
        h += a * Math.exp(-(((u - fu) ** 2) / (2 * su * su) + ((vv - fv) ** 2) / (2 * sv * sv))) * t;
      }
      hgt[i] = Math.max(0, h);
    }
  }
  boxBlur(hgt, W, H, 4, 3);

  let hmax = 0;
  for (let i = 0; i < hgt.length; i++) if (hgt[i] > hmax) hmax = hgt[i];
  const data = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {                      // GL rows run bottom -> top
    for (let x = 0; x < W; x++) data[(H - 1 - y) * W + x] = Math.round(255 * hgt[y * W + x] / hmax);
  }
  const tex = new THREE.DataTexture(data, W, H, THREE.RedFormat, THREE.UnsignedByteType);
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return { tex, W, H, data, hmax, edge };
}

const HEAD_VERT = /* glsl */`
  uniform sampler2D uDepth;
  uniform vec2 uTexel;
  uniform vec2 uSize;
  uniform float uDisp;
  uniform mat3 uRot;
  varying vec2 vUv;
  varying vec3 vNormalRot;
  varying vec3 vNormalRest;
  void main() {
    vUv = uv;
    float h  = texture2D(uDepth, uv).r;
    float hx = texture2D(uDepth, uv + vec2(uTexel.x, 0.)).r - texture2D(uDepth, uv - vec2(uTexel.x, 0.)).r;
    float hy = texture2D(uDepth, uv + vec2(0., uTexel.y)).r - texture2D(uDepth, uv - vec2(0., uTexel.y)).r;
    float dzdx = hx * uDisp / (2. * uTexel.x * uSize.x);
    float dzdy = hy * uDisp / (2. * uTexel.y * uSize.y);
    vNormalRest = normalize(vec3(-dzdx, -dzdy, 1.));
    vNormalRot  = uRot * vNormalRest;
    vec4 mv = modelViewMatrix * vec4(position + vec3(0., 0., h * uDisp), 1.);
    gl_Position = projectionMatrix * mv;
  }
`;

// The PNG already carries a studio-chrome reflection. When the head turns we shift that
// lighting by the *change* in normal (so the pose facing the camera is the untouched PNG)
// and sweep a soft glint across the metal.
const HEAD_FRAG = /* glsl */`
  uniform sampler2D uMap;
  uniform vec3 uLight;
  uniform vec2 uGaze;                       // where the eyes look: x right, y up, each -1..1
  uniform float uBlink;                     // 0 = eyes open, 1 = shut
  varying vec2 vUv;
  varying vec3 vNormalRot;
  varying vec3 vNormalRest;
  float glint(vec3 n) {
    vec3 r = reflect(vec3(0., 0., -1.), n);
    return pow(max(dot(r, uLight), 0.), 14.);
  }
  // The eyes are part of the PNG, so looking around is a small local warp of the texture: inside each eye
  // opening the picture is slid toward the gaze (a few pixels at most), fading to nothing at the lids so the
  // eyelids and the skin around them stay put and the irises glide within the whites.
  const vec2 EYE_L = vec2(.3645, .5242);    // iris centres in texture coords (1188 x 1324 px)
  const vec2 EYE_R = vec2(.6507, .5242);
  vec2 eyeShift(vec2 uv, vec2 c) {
    float m = 1. - smoothstep(.35, 1., length((uv - c) / vec2(.062, .028)));
    return uGaze * vec2(.0092, .0038) * m;
  }
  // A blink is another local warp, and only the eyelid moves: the upper lid comes down over the eye (a thin band of skin
  // above the opening is squeezed down with it, ending well below the brow, so the brows stay exactly where they are)
  // while the eye itself is squashed into the shrinking gap below the lid.
  float blinkY(vec2 uv, vec2 c) {
    float mx = 1. - smoothstep(.55, 1., abs(uv.x - c.x) / .07);
    float top = c.y + .026, bot = c.y - .022, band = top + .018;
    float lid = mix(top, bot, uBlink * mx);
    float y = uv.y;
    if (y >= band) return y;                                                       // brow and forehead: untouched
    if (y >= lid) return top + (y - lid) * (band - top) / max(band - lid, 1e-4);   // the lid's skin, squeezed
    if (y > bot) return bot + (y - bot) * (top - bot) / max(lid - bot, 1e-4);      // the eye, squashed
    return y;
  }
  void main() {
    vec2 suv = vUv - eyeShift(vUv, EYE_L) - eyeShift(vUv, EYE_R);
    suv.y += (blinkY(vUv, EYE_L) - vUv.y) + (blinkY(vUv, EYE_R) - vUv.y);
    vec4 c = texture2D(uMap, suv);
    if (c.a < 0.01) discard;
    vec3 nr = normalize(vNormalRot), n0 = normalize(vNormalRest);
    float lum = dot(c.rgb, vec3(.299, .587, .114));
    float shade = dot(nr, uLight) - dot(n0, uLight);
    vec3 col = c.rgb * (1. + .30 * shade);
    col += max(glint(nr) - glint(n0), 0.) * (.25 + .6 * lum) * .55;
    gl_FragColor = vec4(col, c.a);
  }
`;

/* ---------- goo: liquid-metal strands grown out of the head ---------- */
// Drawn first -> last, so the trunk sits on top. Sticky like cheese / spider silk: many slim filaments
// grow out of the head and clamp onto the pill from every side (`ang` = where on the pill's rim each one
// grips, `hook` = how far it swings out around the rim before gripping). They go taut and thin as the
// pill is dragged, neck down at one spot and snap (each at its own stretch `br`), recoil into the head
// and the pill with a bead on the broken ends, and regrow when the pill comes back.
//   r radius vs the trunk   sw slack swirl   rs spread at the head root   delay growth delay   phase wobble offset
const N_FIL = 32;
const STRANDS = [];
for (let j = 0; j < N_FIL; j++) {
  const f = (n) => (j * n) % 1;                                     // cheap deterministic variety
  STRANDS.push({
    r: 0.06 + 0.05 * f(0.37),
    ang: ((j + 0.5 * f(0.61)) / N_FIL) * Math.PI * 2 + 0.35,
    hook: 0.6 + 0.8 * f(0.53),
    rs: f(0.71) * 2 - 1,
    sw: (f(0.43) * 2 - 1) * 1.8,
    phase: j * 1.7,
    br: 2.1 + 1.8 * f(0.29),
    wait: 1.1 * f(0.31),                                            // seconds after hover starts before it launches
    dur: 0.3 + 0.5 * f(0.47),                                       // seconds it takes to reach the button
  });
}
const GOO_NX = 72;
const gooState = STRANDS.map(() => ({ snapped: false, t: 0, reg: 1, sB: 0.5, clock: 0, grace: 0 }));
function resetGoo() {
  gooState.forEach((S, k) => { S.snapped = false; S.t = 0; S.reg = 1; S.clock = 0; S.grace = 0; S.sB = 0.32 + 0.36 * ((k * 0.618) % 1); });
}
resetGoo();

const GOO_VERT = /* glsl */`
  attribute float aSide;   // -1 .. +1 across the strand
  attribute float aD;      // distance from the root, in design units
  attribute vec2 aN;       // screen-space normal pointing to side +1
  varying float vSide;
  varying float vD;
  varying vec2 vN;
  void main() {
    vSide = aSide; vD = aD; vN = aN;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;

// Each strand is shaded as a round tube. Near the head it is the same studio chrome as the avatar
// (so it reads as the avatar's own metal swelling out of it), then it darkens into black symbiote.
const GOO_FRAG = /* glsl */`
  uniform float uTime;
  uniform float uAlpha;
  varying float vSide;
  varying float vD;
  varying vec2 vN;

  vec3 chromeEnv(vec3 r) {
    float h = r.y * .5 + .5;
    vec3 c = mix(vec3(.05), vec3(.92), smoothstep(.44, .60, h));
    c += smoothstep(.80, .92, h) * .35;
    float bx = smoothstep(.20, .26, r.x) * (1. - smoothstep(.48, .54, r.x))
             * smoothstep(.08, .16, r.y) * (1. - smoothstep(.62, .70, r.y));
    c = mix(c, vec3(1.), bx * .9);
    return c * (.78 + .22 * smoothstep(-.8, .8, r.x));
  }

  void main() {
    float side = vSide;
    float z = sqrt(max(1. - side * side, 0.));
    vec3 n = normalize(vec3(vN * side, z));
    vec3 V = vec3(0., 0., 1.);
    vec3 r = reflect(-V, n);

    vec3 chrome = chromeEnv(r);

    vec3 L = normalize(vec3(-.45, .65, .62));
    vec3 R = reflect(-L, n);
    float rv = max(dot(R, V), 0.);
    float diff = max(dot(n, L), 0.);
    float rim = pow(1. - z, 3.);
    float bx = smoothstep(.16, .22, r.x) * (1. - smoothstep(.40, .46, r.x))
             * smoothstep(.20, .26, r.y) * (1. - smoothstep(.55, .62, r.y));
    vec3 goo = vec3(.010, .010, .014) + diff * .045 + pow(rv, 9.) * .16 + pow(rv, 80.) * 1.1
             + rim * vec3(.20, .22, .28) + bx * .55;

    float m = 1. - smoothstep(4., 38., vD);            // a short chrome collar at the root -> black symbiote
    vec3 col = mix(goo, chrome, m);

    float aa = fwidth(side);
    // hairline filaments are only a couple of pixels wide: keep them black and glossy, with a thin
    // cool highlight along one edge so they still read against the dark page
    float wire = smoothstep(.30, .75, aa);
    float edge = smoothstep(.15, .85, side * .5 + .5);
    vec3 ink = vec3(.012, .012, .016) + vec3(.20, .23, .30) * pow(edge, 3.) * .75 + vec3(.5) * pow(max(dot(r, normalize(vec3(-.45,.65,.62))), 0.), 24.) * .5;
    col = mix(col, ink, wire);
    float a = 1. - smoothstep(1. - aa * 1.5, 1., abs(side));
    a *= uAlpha * smoothstep(0., 26., vD);             // the root dissolves into the head's own chrome
    if (a < .003) discard;
    gl_FragColor = vec4(col, a);
  }
`;

function buildGoo() {
  const secs = GOO_NX + 1;
  const vertCount = STRANDS.length * secs * 2;
  const aSide = new Float32Array(vertCount);
  const index = [];
  STRANDS.forEach((_, k) => {
    const base = k * secs * 2;
    for (let i = 0; i < secs; i++) {
      aSide[base + i * 2] = -1; aSide[base + i * 2 + 1] = 1;
      if (i < GOO_NX) { const a = base + i * 2; index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
  });
  const geo = new THREE.BufferGeometry();
  gooPos = new THREE.BufferAttribute(new Float32Array(vertCount * 3), 3).setUsage(THREE.DynamicDrawUsage);
  gooD   = new THREE.BufferAttribute(new Float32Array(vertCount), 1).setUsage(THREE.DynamicDrawUsage);
  gooN   = new THREE.BufferAttribute(new Float32Array(vertCount * 2), 2).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', gooPos);
  geo.setAttribute('aSide', new THREE.BufferAttribute(aSide, 1));
  geo.setAttribute('aD', gooD);
  geo.setAttribute('aN', gooN);
  geo.setIndex(index);
  gooMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uAlpha: { value: 0 } },
    vertexShader: GOO_VERT, fragmentShader: GOO_FRAG,
    transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
  });
  goo = new THREE.Mesh(geo, gooMat);
  goo.frustumCulled = false;
  goo.renderOrder = 2;
  scene.add(goo);
}

/* ------------------------------------------------------------------
   Pointer
   ------------------------------------------------------------------ */
const pointer = { active: false, x: 0, y: 0, t: 0 };    // CSS px inside the hero; t = last move (ms)

window.addEventListener('pointermove', (e) => {
  pointer.t = performance.now();
  const r = hero.getBoundingClientRect();
  pointer.x = e.clientX - r.left;
  pointer.y = e.clientY - r.top;
  pointer.active = true;
}, { passive: true });
// Touch screens: there is no hover, so the head is a trackball instead. Put a finger on it and drag (in a circle, if you
// like) and it turns to follow, a lot further than the mouse tilt, while staying exactly where it is. Let go and it eases
// back. A touch that starts on the head doesn't scroll the page; anywhere else it still does.
const headDrag = { on: false, x: 0, y: 0 };
function overHead(x, y) {                                       // x, y in hero px
  if (!headMat || noHead(xf.mode) || xf.active) return false;
  const c = headGroup.userData.center, sz = headGroup.userData.size;
  if (!c || !sz) return false;
  const wx = x - view.w / 2, wy = view.h / 2 - y;
  return ((wx - c.x) / (sz.w * 0.6)) ** 2 + ((wy - c.y) / (sz.h * 0.6)) ** 2 <= 1;
}
function dragAt(touch) {
  const r = hero.getBoundingClientRect();
  headDrag.x = touch.clientX - r.left; headDrag.y = touch.clientY - r.top;
}
window.addEventListener('touchstart', (e) => {
  if (root.classList.contains('menu-open') || e.touches.length !== 1 || e.target.closest('a, button, input, textarea, select')) return;
  const r = hero.getBoundingClientRect(), t = e.touches[0];
  if (!overHead(t.clientX - r.left, t.clientY - r.top)) return;
  headDrag.on = true; dragAt(t);
  if (e.cancelable) e.preventDefault();
}, { passive: false });
window.addEventListener('touchmove', (e) => {
  if (!headDrag.on) return;
  dragAt(e.touches[0]);
  if (e.cancelable) e.preventDefault();
}, { passive: false });
const dragEnd = () => { headDrag.on = false; };
window.addEventListener('touchend', dragEnd);
window.addEventListener('touchcancel', dragEnd);

const release = () => { pointer.active = false; };
document.documentElement.addEventListener('mouseleave', release);
window.addEventListener('blur', release);
window.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') release(); });
window.addEventListener('pointercancel', release);

/* ------------------------------------------------------------------
   Simulation state
   ------------------------------------------------------------------ */
const pillState = { p: new THREE.Vector2(), v: new THREE.Vector2(), ready: false };
const sag = { x: { v: 0, vel: 0 }, y: { v: 0, vel: 0 } };    // lag of the rope's belly
const A = new THREE.Vector2(), B = new THREE.Vector2(), C = new THREE.Vector2();
const tmpV = new THREE.Vector3(), restPill = new THREE.Vector2(), target = new THREE.Vector2();
let sheen = 0.5, time = 0;

const reveal = { v: 0, vel: 0 };                              // 0 = no goo, 1 = fully grown
const rootS = { x: { v: 0, vel: 0 }, y: { v: 0, vel: 0 } };   // smoothed goo root on the head outline
let rootSnap = true;

// The goo grows out of whichever point on the head outline is closest to (tx, ty),
// nudged slightly inside the silhouette so the base is tucked into the metal.
function rootWorld(tx, ty, out, dt) {
  let best = Infinity, bx = 0, by = 0;
  for (const [lx, ly] of headDepth.edge) {
    tmpV.set(lx, ly, 0);
    headMesh.localToWorld(tmpV);
    const d = (tmpV.x - tx) ** 2 + (tmpV.y - ty) ** 2;
    if (d < best) { best = d; bx = tmpV.x; by = tmpV.y; }
  }
  const c = headGroup.userData.center;
  const ix = c.x - bx, iy = c.y - by, il = Math.hypot(ix, iy) || 1;
  const inset = CFG.rootInset * HEAD.w * view.s;
  const gx = bx + (ix / il) * inset, gy = by + (iy / il) * inset;
  if (rootSnap) {
    rootS.x.v = gx; rootS.y.v = gy; rootS.x.vel = rootS.y.vel = 0; rootSnap = false;
  } else {
    smoothDamp(rootS.x, gx, 14, dt);                           // slides along the outline instead of jumping
    smoothDamp(rootS.y, gy, 14, dt);
  }
  return out.set(rootS.x.v, rootS.y.v);
}

// Where the button sits when it is not chasing the cursor: centred just under the
// descender of "Designer" (design y 1008), on desktop and mobile alike.
function restPillWorld(out) {
  const top = (view.h - DESIGN.h * view.s) / 2;
  const gap = Math.max(20, 22 * view.s);
  const half = Math.max(32.5 * view.s, 20);          // half the pill height (min 40px tall, see CSS)
  return out.set(0, view.h / 2 - (top + 1008 * view.s + gap + half));
}

function updateHead(dt) {
  const c = headGroup.userData.center;
  let yaw, pitch, roll, gx = 0, gy = 0;
  if (xf.active) {
    yaw = pitch = 0;                                // squares up to the camera as it settles into the About page
  } else if (headDrag.on) {
    // finger on the head: turn toward it, measured against the head's own size so a small circle swings it all the way round
    const sz = headGroup.userData.size;
    const nx = (headDrag.x - view.w / 2 - c.x) / (sz.w * 0.5);
    const ny = (c.y - (view.h / 2 - headDrag.y)) / (sz.h * 0.5);
    const k = reduceMotion ? 0.35 : 1;
    yaw   = DRAG.yaw   * Math.tanh(nx * 1.15) * k;
    pitch = DRAG.pitch * Math.tanh(ny * 1.15) * k;
    gx = Math.tanh(nx * 1.8) * k; gy = -Math.tanh(ny * 1.8) * k;
  } else if (pointer.active) {
    // pointer (screen px) -> world px relative to the face centre
    const wx = pointer.x - view.w / 2, wy = view.h / 2 - pointer.y;
    const nx = (wx - c.x) / (DESIGN.w * view.s * 0.45);
    const ny = (c.y - wy) / (DESIGN.h * view.s * 0.45);
    const k = reduceMotion ? 0.35 : 1;
    yaw   = CFG.maxYaw   * Math.tanh(nx * 1.3) * k;
    pitch = CFG.maxPitch * Math.tanh(ny * 1.3) * k;
    gx = Math.tanh(nx * 1.6) * k; gy = -Math.tanh(ny * 1.6) * k;       // eyes: subtle, but a touch ahead of the head
  } else if (STILL) {
    yaw = pitch = 0;                                // ?still: frozen pose, for diffing against the design
  } else {
    yaw   = Math.sin(time * 0.55) * 0.04;           // idle sway
    pitch = Math.sin(time * 0.8 + 1.2) * 0.02;
    gx = Math.sin(time * 0.37 + 0.6) * 0.35; gy = Math.sin(time * 0.53) * 0.2;   // idle: a lazy wander
  }
  roll = -yaw * 0.12;
  smoothDamp(eyeLook.x, gx, 13, dt);
  smoothDamp(eyeLook.y, gy, 13, dt);
  headMat.uniforms.uGaze.value.set(eyeLook.x.v, eyeLook.y.v);
  headMat.uniforms.uBlink.value = blinkAmount(time);
  smoothDamp(headLook.yaw,   yaw,   CFG.headOmega, dt);
  smoothDamp(headLook.pitch, pitch, CFG.headOmega, dt);
  smoothDamp(headLook.roll,  roll,  CFG.headOmega, dt);
  headGroup.rotation.set(headLook.pitch.v, headLook.yaw.v, headLook.roll.v, 'YXZ');
  headGroup.updateMatrixWorld(true);
  headMat.uniforms.uRot.value.setFromMatrix4(headGroup.matrixWorld);
  // light direction drifts a little with the gaze so the glint sweeps the metal
  headMat.uniforms.uLight.value.set(0.35 - headLook.yaw.v * 0.4, 0.55 + headLook.pitch.v * 0.4, 0.75).normalize();
}

function updatePill(dt) {
  restPillWorld(restPill);
  if (!pillState.ready) { pillState.p.copy(restPill); pillState.ready = true; }

  // The button stays put (the tendrils that reach for the cursor are js/symbiote.js, an overlay on the button).
  // CFG.pillFollowsCursor brings back the old behaviour: the button chases the cursor, tethered to the head by liquid metal.
  const chasing = CFG.pillFollowsCursor && pointer.active && !mobile && !reduceMotion && xf.mode === 'home';
  if (chasing) target.set(pointer.x - view.w / 2, view.h / 2 - pointer.y);
  else target.copy(restPill);
  smoothDamp(reveal, chasing ? 1 : 0, 5.5, dt);
  const showGoo = !mobile && reveal.v > 0.004 && !xf.active && xf.mode === 'home';

  // critically damped glide: eases out, never overshoots
  const e = Math.exp(-CFG.pillOmega * dt);
  for (const k of ['x', 'y']) {
    const x = pillState.p[k] - target[k];
    const t = (pillState.v[k] + CFG.pillOmega * x) * dt;
    pillState.v[k] = (pillState.v[k] - CFG.pillOmega * t) * e;
    pillState.p[k] = target[k] + (x + t) * e;
  }

  // ---- goo rope: nearest point on the head -> pill (only while hovering) ----
  goo.visible = showGoo;
  if (showGoo) {
    B.copy(pillState.p);
    rootWorld(B.x, B.y, A, dt);
    const L0 = GOO_NATURAL_LENGTH * view.s;
    const dx = B.x - A.x, dy = B.y - A.y;
    const L = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / L, ny = dx / L;
    // belly of the rope: trails behind the motion, droops under its own weight, bulges when slack
    const slack = Math.max(0, L0 - L);
    const bulge = Math.min(slack, L0 * 0.5) * 0.3;
    const taut = THREE.MathUtils.smoothstep(L / L0, 0.9, 1.7);   // a stretched rope pulls straight
    const tx = -pillState.v.x * 0.05 * (1 - 0.6 * taut) + nx * bulge;
    const ty = -pillState.v.y * 0.05 * (1 - 0.6 * taut) + ny * bulge - L * 0.035 * (1 - taut);
    smoothDamp(sag.x, tx, 6, dt);
    smoothDamp(sag.y, ty, 6, dt);
    C.set((A.x + B.x) / 2 + sag.x.v, (A.y + B.y) / 2 + sag.y.v);
    updateGoo(L, L0, Math.hypot(pillState.v.x, pillState.v.y), reveal.v, dt);
  } else {
    resetGoo();
    rootSnap = true;                                         // next growth starts fresh at the nearest point
    sag.x.v = sag.y.v = sag.x.vel = sag.y.vel = 0;
  }

  // ---- the chrome pill itself ----
  const speed = Math.hypot(pillState.v.x, pillState.v.y);
  const lean = clamp(pillState.v.x / 1200, -1, 1) * 2.5;               // deg: a gentle tilt into the motion
  const stretch = 1 + Math.min(speed / 7000, 0.04);
  const sx = view.w / 2 + pillState.p.x, sy = view.h / 2 - pillState.p.y;
  pill.style.transform =
    `translate3d(${sx.toFixed(2)}px, ${sy.toFixed(2)}px, 0) rotate(${lean.toFixed(2)}deg) scale(${stretch.toFixed(3)}, ${(1 / Math.sqrt(stretch)).toFixed(3)})`;
  sheen += (clamp(0.5 - pillState.v.x / 1500, 0, 1) - sheen) * Math.min(1, dt * 6);
  pill.style.setProperty('--sheen', sheen.toFixed(3));
}

function updateGoo(L, L0, speed, g, dt) {
  const u = view.s;
  const r = L / L0;
  const sm = THREE.MathUtils.smoothstep;
  const trunkR = GOO_TRUNK_R * u;
  const tension = sm(r, 0.9, 1.7);                                // 0 = slack, 1 = pulled taut
  // volume is conserved: a stretched strand thins; a slack one fattens a little as it shortens
  const thinS = r >= 1 ? clamp(Math.pow(1 / r, 0.5), 0.35, 1) : clamp(Math.pow(r, 0.6), 0.4, 1);
  const hw = Math.max(217 * u, 108) / 2, hh = Math.max(65 * u, 40) / 2;   // half size of the pill (same as the CSS)
  const rootSpread = 12 * u;                                      // filaments leave the head a little apart
  const moving = performance.now() - pointer.t < 140;             // the cursor is being moved right now
  const abx = B.x - A.x, aby = B.y - A.y, abl = Math.hypot(abx, aby) || 1;
  const abnx = -aby / abl, abny = abx / abl;
  const rootGrow = sm(g, 0, 0.3);                                 // the swelling at the head
  const pos = gooPos.array, dArr = gooD.array, nArr = gooN.array;

  for (let k = 0; k < STRANDS.length; k++) {
    const st = STRANDS[k], S = gooState[k];
    const base = k * (GOO_NX + 1) * 2;

    // ---- life cycle: grow -> stretch -> neck -> snap -> recoil -> heal & regrow ----
    const q = r / st.br;                                          // 1 = about to snap
    S.clock = g > 0.02 ? S.clock + dt : 0;                        // time since this hover began
    S.grace = Math.max(0, S.grace - dt);
    if (!S.snapped) {
      S.reg = Math.min(1, S.reg + dt * 2.2);
      if (q >= 1 && g > 0.85 && S.grace <= 0) { S.snapped = true; S.t = 0; }
    } else {
      S.t += dt;
      // the symbiote lunges back for the button as soon as the cursor moves (or the button comes close again),
      // each strand at its own moment; a short grace period stops it snapping straight away again
      if (S.t > 0.3 && ((moving && Math.random() < dt * 5) || (q < 0.8 && S.t > 0.4))) {
        S.snapped = false; S.reg = -Math.random() * 0.7; S.sB = 0.3 + Math.random() * 0.4; S.grace = 1.0;
      }
    }
    const recoil = S.snapped ? Math.exp(-8 * S.t) : 1;            // the two halves whip back
    const aEnd = S.snapped ? S.sB * recoil : 2;                   // head-side stub reaches this far
    const bStart = S.snapped ? 1 - (1 - S.sB) * recoil : -1;      // pill-side stub starts here
    const dead = S.snapped && recoil < 0.012;

    const prog = clamp((S.clock - st.wait) / st.dur, 0, 1);       // each strand launches and lands on its own clock
    const reach = 1.06 * Math.min(sm(prog, 0, 1), sm(S.reg, 0, 1), sm(g, 0, 0.5));
    const neckAmt = Math.pow(sm(q, 0.5, 1), 1.2);                 // the strand pinches before it lets go
    const slackAmt = 1 - 0.8 * tension;                           // slack strands swirl, taut ones run straight
    const wobAmp = st.trunk ? 1 : 0.55;
    const beadAt = ((time * 0.07 + st.phase * 0.37) % 1);         // a droplet slowly crawling along each taut filament
    const beadAmp = st.trunk ? 0 : 0.9 * tension;

    // ---- this strand's path: head root -> swings out around the pill's rim -> grips it from that side ----
    const ca = st.trunk ? 0 : Math.cos(st.ang), sa = st.trunk ? 0 : Math.sin(st.ang);
    const bx = B.x + ca * hw * 0.96, by = B.y + sa * hh * 0.96;   // grip point, right on the rim
    const onl = Math.hypot(ca / hw, sa / hh) || 1;
    const onx = ca / hw / onl, ony = sa / hh / onl;               // outward normal of the rim there
    const hookLen = st.hook * (hh + 46 * u) * (1 - 0.5 * tension);
    const hx = bx + onx * hookLen, hy = by + ony * hookLen;
    const ax = A.x + abnx * st.rs * rootSpread, ay = A.y + abny * st.rs * rootSpread;
    // strands gripping the far side of the pill must go round it (over or under), not through it
    const along = onx * (abx / abl) + ony * (aby / abl);
    const farAmt = st.trunk ? 0 : sm(along, -0.15, 0.55);
    const side = (onx * abnx + ony * abny) >= 0 ? 1 : -1;
    const ext = (Math.abs(abnx) * hw + Math.abs(abny) * hh + 26 * u) * farAmt * (0.85 + 0.3 * st.hook);
    const p1x = ax + (C.x - ax) * 0.667 + abnx * side * ext, p1y = ay + (C.y - ay) * 0.667 + abny * side * ext;
    const p2x = (bx + (C.x - bx) * 0.667) * 0.2 + hx * 0.8 + abnx * side * ext * 0.5,
          p2y = (by + (C.y - by) * 0.667) * 0.2 + hy * 0.8 + abny * side * ext * 0.5;

    for (let i = 0; i <= GOO_NX; i++) {
      const s = i / GOO_NX, m = 1 - s;
      const k0 = m * m * m, k1 = 3 * m * m * s, k2 = 3 * m * s * s, k3 = s * s * s;
      const px = k0 * ax + k1 * p1x + k2 * p2x + k3 * bx;
      const py = k0 * ay + k1 * p1y + k2 * p2y + k3 * by;
      let tx = 3 * m * m * (p1x - ax) + 6 * m * s * (p2x - p1x) + 3 * s * s * (bx - p2x);
      let ty = 3 * m * m * (p1y - ay) + 6 * m * s * (p2y - p1y) + 3 * s * s * (by - p2y);
      const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      const nx = -ty, ny = tx;

      const d = s * L;                                              // px from the root
      const flare = 1 + (st.trunk ? 2.0 : 0.5) * Math.exp(-d / (70 * u));   // meniscus where it leaves the head
      const wob = 1 + wobAmp * (0.14 * Math.sin(d / (46 * u) - time * 2.6 + st.phase)
                              + 0.06 * Math.sin(d / (19 * u) + time * 4.4 + st.phase));
      const tip = Math.sqrt(clamp((reach - s) / 0.06, 0, 1));       // rounded, growing tip
      let shape = 1, vis = 1;
      if (S.snapped) {
        // two stubs with a bead on each broken end
        vis = Math.max(Math.sqrt(clamp((aEnd - s) / 0.045, 0, 1)), Math.sqrt(clamp((s - bStart) / 0.045, 0, 1)));
        const ba = (s - (aEnd - 0.02)) / 0.03, bb = (s - (bStart + 0.02)) / 0.03;
        shape = 1 + 1.3 * (Math.exp(-ba * ba) + Math.exp(-bb * bb));
        if (dead) vis = 0;
      } else {
        const nk = (s - S.sB) / 0.2;
        shape = 1 - 0.92 * neckAmt * Math.exp(-nk * nk);
        const bk = (s - beadAt) / 0.03;
        shape *= 1 + beadAmp * Math.exp(-bk * bk);
      }
      let w = trunkR * st.r * thinS * flare * wob * shape * tip * vis * rootGrow;
      if (w > 0.01) w = Math.max(w, 0.65);                          // never thinner than a hairline
      else w = 0;

      const swirl = st.sw * trunkR * 0.55 * Math.pow(Math.sin(Math.PI * s), 0.9)
                  * Math.sin(s * 6.5 + st.phase - time * 0.9) * slackAmt;
      const lat = swirl * rootGrow;
      const cx = px + nx * lat, cy = py + ny * lat;

      const a = base + i * 2, b = a + 1;
      pos[a * 3] = cx - nx * w; pos[a * 3 + 1] = cy - ny * w; pos[a * 3 + 2] = 0;
      pos[b * 3] = cx + nx * w; pos[b * 3 + 1] = cy + ny * w; pos[b * 3 + 2] = 0;
      dArr[a] = dArr[b] = d / u;
      nArr[a * 2] = nArr[b * 2] = nx; nArr[a * 2 + 1] = nArr[b * 2 + 1] = ny;
    }
  }
  gooPos.needsUpdate = gooD.needsUpdate = gooN.needsUpdate = true;
  gooMat.uniforms.uTime.value = time;
  gooMat.uniforms.uAlpha.value = sm(g, 0, 0.12);
}


/* ------------------------------------------------------------------
   Views + transition: Home <-> About
   Both views live in this one document and share the one 3D head, so nothing is ever swapped for a lookalike.
   Going to About: the head scales/glides into the About portrait's slot, and the two title words (clones) scale
   down into the About headline's two lines, deleting and retyping themselves ("Product" -> "Behind",
   "Designer" -> "the chrome."). Targets are read from the About layout in the DOM. Then the About page fades in
   around them (the clones stay put underneath/over the real headline until that fade is done) and from then on
   the head just tracks its slot. Going back runs the same thing in reverse.
   ------------------------------------------------------------------ */
const XF = {
  dur: 1.3,                 // seconds for the scale/glide
  headDelay: 0.05,
  navAt: 1.45,              // seconds until the About view takes over
};
const XF_LINES = [          // typewriter timings per title line (seconds)
  { delay: 0.00, eraseAt: 0.05, eraseRate: 0.040, typeAt: 0.34, typeRate: 0.060 },
  { delay: 0.06, eraseAt: 0.12, eraseRate: 0.035, typeAt: 0.44, typeRate: 0.060 },
];
const easeInOut = (t) => t * t * t * (t * (t * 6 - 15) + 10);   // smootherstep: gentle start AND landing
let ready = false;          // 3D layer is up and running
let want = xf.mode;         // the view the URL asks for

function measureHero(el) {                       // a hero title word: centred text, line-height 1
  const cs = getComputedStyle(el);
  const range = document.createRange(); range.selectNodeContents(el);
  return { left: range.getBoundingClientRect().left, top: el.getBoundingClientRect().top,
           size: parseFloat(cs.fontSize), family: cs.fontFamily, weight: cs.fontWeight, text: el.textContent };
}
function measureAbout(el) {                      // a line of the About headline (block span, taller line box)
  const cs = getComputedStyle(el), r = el.getBoundingClientRect();
  const size = parseFloat(cs.fontSize), lh = parseFloat(cs.lineHeight) || size * 1.2;
  return { left: r.left, top: r.top + (lh - size) / 2,
           size, family: cs.fontFamily, weight: cs.fontWeight, text: el.textContent };
}

function clearClones() {
  clearTimeout(xf.timer);
  xf.lines.forEach((L) => L.el.remove());
  xf.lines = [];
  aboutEl.classList.remove('entering', 'leaving');
}

function startTransition(dir) {
  clearClones();
  const inbound = dir === 'in';
  if (!inbound) window.scrollTo(0, 0);                       // the portrait slot / headline must be on screen
  xf.dir = dir;

  const r = headSlot.getBoundingClientRect();                // where the head goes (About) or comes from
  xf.kT = r.width / (HEAD.w * view.s);
  xf.cx = r.left + r.width / 2 - view.w / 2;
  xf.cy = view.h / 2 - (r.top + r.height / 2);

  const heroEls = [...hero.querySelectorAll('.product, .designer')];
  const aboutEls = [...aboutEl.querySelectorAll('.headline span')];
  xf.lines = XF_LINES.map((tm, i) => {
    const hm = measureHero(heroEls[i]), am = measureAbout(aboutEls[i]);
    const from = inbound ? hm : am, to = inbound ? am : hm;
    const el = document.createElement('div');
    el.className = 'xfer-line';
    el.innerHTML = '<span class="xfer-text"></span><i class="xfer-caret"></i>';
    // set once at the larger of the two sizes and moved/scaled with a transform (smooth, sub-pixel, no re-layout)
    const base = Math.max(from.size, to.size);
    el.style.fontFamily = from.family; el.style.fontWeight = from.weight; el.style.fontSize = base + 'px';
    hero.insertBefore(el, canvas);                          // under the 3D canvas: the title passes BEHIND the head, never over it
    heroEls[i].style.visibility = 'hidden';
    return Object.assign({}, tm, { el, base, text: el.firstChild, caret: el.lastChild, from, to, old: from.text, neu: to.text });
  });

  // the button (and with it the goo) gets out of the way
  pill.style.transition = inbound ? 'opacity .25s ease' : 'none';
  pill.style.opacity = '0';
  pill.style.pointerEvents = 'none';
  if (!inbound) aboutEl.classList.add('leaving');            // the rest of the page fades away
  xf.t0 = performance.now();
  xf.active = true;
}

const XF_FREEZE = new URLSearchParams(location.search).get('xf');   // ?xf=0.8 freezes the transition at 0.8s (debug)

function stepTransition(now) {
  const t = XF_FREEZE !== null ? +XF_FREEZE : (now - xf.t0) / 1000;
  const p = easeInOut(clamp((t - XF.headDelay) / XF.dur, 0, 1));
  xf.e = xf.dir === 'in' ? p : 1 - p;
  for (const L of xf.lines) {
    const e = easeInOut(clamp((t - L.delay) / XF.dur, 0, 1));
    const x = L.from.left + (L.to.left - L.from.left) * e, y = L.from.top + (L.to.top - L.from.top) * e;
    const sc = (L.from.size + (L.to.size - L.from.size) * e) / L.base;
    L.el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${sc.toFixed(4)})`;

    // typewriter: delete the old word from the end, then type the new one
    const erased = t < L.eraseAt ? 0 : Math.floor((t - L.eraseAt) / L.eraseRate);
    const wiped = erased >= L.old.length;
    let s = L.old;
    if (t >= L.eraseAt) s = wiped ? '' : L.old.slice(0, L.old.length - erased);
    if (wiped && t >= L.typeAt) s = L.neu.slice(0, Math.min(L.neu.length, Math.floor((t - L.typeAt) / L.typeRate) + 1));
    if (wiped) { L.el.style.fontFamily = L.to.family; L.el.style.fontWeight = L.to.weight; }   // from here on, the new word's face
    L.text.textContent = s;
    L.caret.style.display = t >= L.eraseAt && t < XF.navAt - 0.2 ? 'inline-block' : 'none';
  }
  placeHead();
  if (t >= XF.navAt && XF_FREEZE === null) finishTransition();
}

function finishTransition() {
  xf.active = false;
  hero.querySelectorAll('.product, .designer').forEach((n) => { n.style.visibility = ''; });
  if (xf.dir === 'in') {
    xf.mode = 'about'; xf.e = 1;
    root.classList.add('is-about');
    document.title = TITLES.about;
    window.scrollTo(0, 0);
    aboutEl.classList.add('entering');                       // the rest of About rises in; the clones hold the headline meanwhile
    revealIn('about', '.headline span');
    xf.timer = setTimeout(clearClones, 700);
  } else {
    xf.mode = 'home'; xf.e = 0;
    root.classList.remove('is-about');
    document.title = TITLES.home;
    clearClones();
    pill.style.transition = 'opacity .5s ease';              // the button fades back in
    pill.style.opacity = ''; pill.style.pointerEvents = '';
    setTimeout(() => { pill.style.transition = ''; }, 600);
  }
  if (want !== xf.mode) go(want);                            // the user went Back/Forward meanwhile
}

// no animation: reduced motion, 3D not up yet / unavailable
function showRoute(target) {
  clearClones();
  xf.active = false;
  hero.querySelectorAll('.product, .designer').forEach((n) => { n.style.visibility = ''; });
  pill.style.transition = ''; pill.style.opacity = ''; pill.style.pointerEvents = '';
  xf.mode = target; xf.e = slotOf(target) ? 1 : 0;
  root.classList.toggle('is-about', target === 'about');
  root.classList.toggle('is-work', target === 'work');
  root.classList.toggle('is-contact', target === 'contact');
  root.classList.toggle('is-project', target === 'project');
  if (target === 'project') { xf.slug = projectSlug(); renderProject(xf.slug); }   // the case study for the URL's project
  document.title = titleOf(target);
  if (target !== 'home') window.scrollTo(0, 0);
  if (headMat) { if (slotOf(target)) trackAbout(); else placeHead(); }
}

// Entrance reveal: what is on screen rises into place, one piece after another (css: .rv). `skip` leaves out
// pieces something else is already carrying (the transition's typed headline).
const VIEW_EL = { home: hero, about: aboutEl, work: workEl, contact: contactEl, project: projEl };
// Work has no 3D head: the hero layer is hidden (and stops drawing) while it shows
const noHead = (m) => m === 'work' || m === 'project';
const REVEAL = {
  home:  '.product, .designer, .pill',
  about: '.bar a, .headline span, .lede, .body, .btn, .portrait figcaption',
  work:  '.bar a, .w-headline span, .w-lede',
  contact: '.bar a, .c-headline span, .c-lede, .c-details > div, .c-foot > *',
  project: '.bar a, .d-back, .d-headline span, .d-lede, .d-meta > div',
};
function revealIn(target, skip) {
  if (reduceMotion) return;
  clearTimeout(xf.rvTimer);
  document.querySelectorAll('.rv').forEach((el) => el.classList.remove('rv'));
  const els = [...VIEW_EL[target].querySelectorAll(REVEAL[target])].filter((el) => {
    if (skip && el.matches(skip)) return false;
    const r = el.getBoundingClientRect();
    return r.bottom > 0 && r.top < innerHeight;                  // only what is in view; the rest scrolls in normally
  });
  els.forEach((el, i) => { el.style.setProperty('--i', i); el.classList.add('rv'); });
  xf.rvTimer = setTimeout(() => els.forEach((el) => el.classList.remove('rv')), 1500 + els.length * 70);
}

// Work <-> About/Home: no shared element. The old page fades out (the head with it, when it belongs to the hero layer),
// then the new one is revealed piece by piece.
function fadeTo(target) {
  const from = xf.mode;
  const outs = [VIEW_EL[from]];
  if ((noHead(target) && from !== 'home') || (from === 'contact' && target === 'home')) outs.push(hero);   // the head belongs to the hero layer
  const headIn = target === 'home' || (!noHead(target) && (noHead(from) || from === 'home'));
  xf.active = true; xf.dir = 'fade';
  outs.forEach((el) => el.classList.add('fade-out'));
  xf.timer = setTimeout(() => {
    outs.forEach((el) => el.classList.remove('fade-out'));
    showRoute(target);
    if (headIn) { hero.classList.add('fade-in'); xf.timer = setTimeout(() => hero.classList.remove('fade-in'), 500); }
    revealIn(target);
    if (want !== xf.mode) go(want);
  }, 420);                                                  // the .3s fade (css .fade-out) is over, with room to spare, before the new page appears
}

// Inner pages (About / Work / Contact) -> each other: the same kind of morph as Home <-> About. The old headline's two
// lines (clones) glide to where the new page's headline sits, deleting and retyping themselves into its words; the
// 3D head glides from one page's slot to the other's (About <-> Contact) or shrinks away / grows in (Work has no head);
// the rest of the old page fades while it happens, then the new page takes over and its content rises in. The nav
// bar stays where it is. Where the new page sits is measured from its own layout (shown invisibly for a moment).
const MX = { dur: 1.3, navAt: 1.6, headDelay: 0.22 };       // the head waits until the old page has faded
const HEADLINE = { about: '.headline span', work: '.w-headline span', contact: '.c-headline span', project: '.d-headline span' };
const lerp = (a, b, t) => a + (b - a) * t;
const slotState = (mode) => {                                   // the head's box on a page, at scroll 0
  const el = slotOf(mode);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { kT: r.width / (HEAD.w * view.s), cx: r.left + r.width / 2 - view.w / 2, cy: view.h / 2 - (r.top + r.height / 2) };
};
function measureView(mode) {                                    // headline lines + head slot of a page that is not showing
  const el = VIEW_EL[mode], keep = el.getAttribute('style');
  if (mode !== 'about') {                                       // About is parked in layout already; the others are display:none
    el.style.cssText = 'display:block;visibility:hidden;position:fixed;left:0;top:0;width:100%;overflow:hidden;pointer-events:none';
  }
  const lines = [...el.querySelectorAll(HEADLINE[mode])].map(measureAbout);
  const head = slotState(mode);
  if (mode !== 'about') { if (keep === null) el.removeAttribute('style'); else el.setAttribute('style', keep); }
  return { lines, head };
}
// everything on a page except the nav bar and the headline: these fade out first (listed in full, not taken from REVEAL,
// which no longer names Work's project cards because they animate on scroll instead)
const FADE = {
  about: '.lede, .body, .btn, .portrait figcaption',
  work: '.w-lede, .p-card, .p-title, .p-desc, .p-link',
  contact: '.c-lede, .c-details > div, .c-foot > *',
  project: '.d-back, .d-lede, .d-meta, .d-cover, .d-body',
};
const fadeSel = (mode) => FADE[mode];

function morphTo(target) {
  const from = xf.mode;
  clearClones();
  xf.active = true; xf.dir = 'wait';                            // (the head keeps tracking its slot while the page scrolls up)
  let waited = 0;
  const begin = () => {
    if (xf.mode !== from) { xf.active = false; return; }
    const oldEls = [...VIEW_EL[from].querySelectorAll(HEADLINE[from])];
    const olds = oldEls.map(measureAbout);
    if (target === 'project') renderProject(projectSlug());      // so its headline and layout can be measured
    const nu = measureView(target);
    const headA = slotState(from), headB = nu.head;

    xf.lines = olds.map((fm, i) => {
      const tm = XF_LINES[i] || XF_LINES[XF_LINES.length - 1];
      const to = nu.lines[i], old = fm.text, neu = to.text;
      const eraseRate = clamp(0.5 / Math.max(old.length, 1), 0.015, 0.04);
      const eraseEnd = tm.eraseAt + old.length * eraseRate;
      const typeAt = eraseEnd + 0.04;
      const typeRate = clamp((MX.navAt - 0.25 - typeAt) / Math.max(neu.length, 1), 0.02, 0.06);
      const el = document.createElement('div');
      el.className = 'xfer-line';
      el.innerHTML = '<span class="xfer-text"></span><i class="xfer-caret"></i>';
      const base = Math.max(fm.size, to.size);
      el.style.fontFamily = fm.family; el.style.fontWeight = fm.weight; el.style.fontSize = base + 'px';
      hero.insertBefore(el, canvas);
      return { delay: tm.delay, eraseAt: tm.eraseAt, eraseRate, typeAt, typeRate, el, base, text: el.firstChild, caret: el.lastChild, from: fm, to, old, neu };
    });
    oldEls.forEach((n) => n.classList.add('mh'));               // the clones carry the old words from the first frame
    xf.fadeEls = [...VIEW_EL[from].querySelectorAll(fadeSel(from))];
    xf.fadeEls.forEach((n) => n.classList.add('mo'));           // the rest of the old page fades away
    xf.oldEls = oldEls;
    xf.mp = { from, target, headA, headB };
    document.querySelectorAll('.nav a[data-route]').forEach((a) => { if (a.dataset.route === target) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });   // the nav already points at where we are going
    root.classList.add('xf-inner');                             // the hero layer (clones + head) shows even over Work
    xf.dir = 'morph';
    xf.t0 = performance.now();
  };
  const settle = () => {                                         // measure from the top of the page: scroll there first
    if (window.scrollY < 2 || waited > 900) { window.scrollTo(0, 0); begin(); return; }
    waited += 16; requestAnimationFrame(settle);
  };
  if (window.scrollY >= 2) window.scrollTo({ top: 0, behavior: 'smooth' });
  settle();
}

function stepMorph(now) {
  const { headA, headB, target } = xf.mp;
  const t = XF_FREEZE !== null ? +XF_FREEZE : (now - xf.t0) / 1000;
  const p = easeInOut(clamp((t - MX.headDelay) / MX.dur, 0, 1));
  for (const L of xf.lines) {
    const e = easeInOut(clamp((t - L.delay) / MX.dur, 0, 1));
    const x = lerp(L.from.left, L.to.left, e), y = lerp(L.from.top, L.to.top, e);
    const sc = lerp(L.from.size, L.to.size, e) / L.base;
    L.el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${sc.toFixed(4)})`;
    const erased = t < L.eraseAt ? 0 : Math.floor((t - L.eraseAt) / L.eraseRate);
    const wiped = erased >= L.old.length;
    let s = L.old;
    if (t >= L.eraseAt) s = wiped ? '' : L.old.slice(0, L.old.length - erased);
    if (wiped && t >= L.typeAt) s = L.neu.slice(0, Math.min(L.neu.length, Math.floor((t - L.typeAt) / L.typeRate) + 1));
    if (wiped) { L.el.style.fontFamily = L.to.family; L.el.style.fontWeight = L.to.weight; }
    L.text.textContent = s;
    L.caret.style.display = t >= L.eraseAt && t < MX.navAt - 0.2 ? 'inline-block' : 'none';
  }
  // the head: slot -> slot, or fading/shrinking away (to Work) or growing in (from Work)
  const A = headA || headB, B = headB || headA;
  if (A) {
    // (to Work) the head is completely gone early, well before the new page swaps in; (from Work) it only appears once the page is up
    const vis = headA && headB ? 1
      : headA ? 1 - easeInOut(clamp((t - 0.1) / 0.65, 0, 1))
      : easeInOut(clamp((t - 0.55) / 0.9, 0, 1));
    xf.kT = lerp(A.kT, B.kT, p) * (0.82 + 0.18 * vis);
    xf.cx = lerp(A.cx, B.cx, p); xf.cy = lerp(A.cy, B.cy, p);
    xf.e = 1;
    canvas.style.opacity = vis < 0.004 ? '0' : vis.toFixed(3);
    placeHead();
  }
  else canvas.style.opacity = '0';                              // neither page has the head (Work <-> a case study): keep it out of sight
  if (t >= MX.navAt && XF_FREEZE === null) finishMorph(target);
}

function finishMorph(target) {
  const { from } = xf.mp;
  xf.mp = null;
  xf.oldEls.forEach((n) => n.classList.remove('mh'));
  xf.fadeEls.forEach((n) => n.classList.remove('mo'));
  canvas.style.opacity = '';
  root.classList.remove('xf-inner');
  showRoute(target);                                            // drops the clones and swaps the views in the same frame: the new headline sits exactly where they were
  revealIn(target, [HEADLINE[target], '.bar a'].join(', '));
  if (want !== xf.mode) go(want);                               // the user went Back/Forward meanwhile
}
function go(target) {
  want = target;
  if (xf.active || (target === xf.mode && !(target === 'project' && projectSlug() !== xf.slug))) return;   // (another project is a change too)
  if (!ready || reduceMotion) showRoute(target);
  else if (xf.mode === 'home' && target === 'about') startTransition('in');
  else if (xf.mode === 'about' && target === 'home') startTransition('out');
  else if (xf.mode === 'project' && target === 'project') fadeTo(target);   // next project: a crossfade
  else if (xf.mode !== 'home' && target !== 'home') morphTo(target);   // About / Work / Contact
  else fadeTo(target);
}

// links with data-route push a history entry; Back/Forward (popstate) just follow the URL
const home = () => location.pathname + location.search;
const routeOf = () => (location.hash === '#about' ? 'about' : location.hash === '#work' ? 'work' : location.hash === '#contact' ? 'contact' : location.hash.startsWith('#project-') ? 'project' : 'home');
document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest('a');
  if (!a) return;
  const r = a.dataset.route;
  if (r) {
    e.preventDefault();
    if (xf.active) return;
    const hash = r === 'project' ? a.getAttribute('href') : '#' + r;           // a project's own link: #project-<slug>
    if (r === xf.mode && (r !== 'project' || hash === location.hash)) return;
    history.pushState({ v: r }, '', r === 'home' ? home() : hash);
    go(r);
  } else if (a.getAttribute('href') && a.getAttribute('href').startsWith('#') && (aboutEl.contains(a) || workEl.contains(a) || contactEl.contains(a))) {
    e.preventDefault();                                       // placeholders (#contact, #project-…) for pages that don't exist yet
  }
});
window.addEventListener('popstate', () => go(routeOf()));

if (xf.mode === 'project') renderProject(xf.slug);                  // opened straight onto a case study
const yr = document.getElementById('c-year');
if (yr) yr.textContent = new Date().getFullYear();

/* ------------------------------------------------------------------
   Boot
   ------------------------------------------------------------------ */
function heroReady() { window.__heroReady = true; window.dispatchEvent(new Event('hero:ready')); }   // tells the preloader (js/preloader.js)
async function boot() {
  layout();
  if (!renderer) { heroReady(); return; }

  const loader = new THREE.TextureLoader();
  const load = (url) => new Promise((res, rej) => loader.load(url, res, undefined, rej));
  const headTex = await load('assets/head.webp');
  headTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  headTex.generateMipmaps = true;
  headTex.minFilter = THREE.LinearMipmapLinearFilter;

  headDepth = buildDepth(headTex.image);
  headMat = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: headTex },
      uDepth: { value: headDepth.tex },
      uTexel: { value: new THREE.Vector2(1 / headDepth.W, 1 / headDepth.H) },
      uSize: { value: new THREE.Vector2(1, 1) },
      uDisp: { value: 1 },
      uRot: { value: new THREE.Matrix3() },
      uGaze: { value: new THREE.Vector2() },
      uBlink: { value: 0 },
      uLight: { value: new THREE.Vector3(0.35, 0.55, 0.75).normalize() },
    },
    vertexShader: HEAD_VERT, fragmentShader: HEAD_FRAG,
    transparent: true, side: THREE.DoubleSide,
  });
  headMesh.material = headMat;
  buildGoo();
  layout();

  if (document.fonts && document.fonts.ready) { try { await document.fonts.ready; } catch (_) {} }

  let last = performance.now();
  renderer.setAnimationLoop((now) => {
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now; time += dt;
    if (noHead(xf.mode) && !xf.active) return;              // Work: the 3D layer is hidden, so don't draw it
    if (xf.active && (xf.dir === 'in' || xf.dir === 'out')) stepTransition(now);
    else if (xf.active && xf.dir === 'morph') stepMorph(now);
    else if (slotOf(xf.mode)) trackAbout();
    updateHead(dt);
    updatePill(dt);
    renderer.render(scene, camera);
  });
  // Draw the first frame before the 3D layer is revealed: the flat fallback picture is swapped for the 3D head in a
  // single frame (the two match in the resting pose), instead of crossfading through a half-transparent, ghosted head.
  if (!(noHead(xf.mode) && !xf.active)) {
    if (slotOf(xf.mode)) trackAbout();
    updateHead(1 / 60);
    updatePill(1 / 60);
    renderer.render(scene, camera);
  }
  hero.classList.add('is-3d');
  root.classList.add('is-3d');
  ready = true;
  if (want !== xf.mode) go(want);
  heroReady();
}

let resizeRaf = 0;
new ResizeObserver(() => {
  cancelAnimationFrame(resizeRaf);
  resizeRaf = requestAnimationFrame(layout);
}).observe(hero);

boot().catch((err) => { console.error('hero boot failed', err); heroReady(); });
