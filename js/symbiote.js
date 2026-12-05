// Symbiote tendrils: dark, living filaments that stretch from a button to a pointing-hand cursor.
//
//   import { attachSymbiote } from './symbiote.js';
//   const fx = attachSymbiote(document.querySelector('#my-button'), { maxStrands: 12, color: '#000' });
//   fx.config.proximityRadius = 300;      // every option can be changed live
//   fx.destroy();                         // removes the canvas, listeners and cursor
//
// It only reads the button's bounding box every frame (so the button can move, scale or be restyled freely) and draws
// on its own transparent canvas, placed in the DOM just before the button, so the button's markup and styles are never
// touched. The strands melt out of the button's own face and take the colour of the exact spot they leave from (read from
// the button's svg artwork, or its background colour: see `colorAt`). No hover, no effect: touch input and reduced motion are skipped,
// and it switches itself off whenever the button is hidden.
//
// How it works: when the pointer comes within `proximityRadius` of the button, strands start from points on its
// perimeter (mostly on the side facing the pointer) and their heads race to the hand. Each strand is a chain of points
// that spring toward a curve between its anchor and the hand: loose strands bow and sway (`slack`, `wave`), taut ones run
// straight and thin out. A strand snaps when the hand is further than its stretch limit, or when the pointer leaves the
// zone; the free end then whips back into the button. Some strands grow thin side-filaments (`branches`).

// ---------------------------------------------------------------- config
export const DEFAULTS = {
  maxStrands: 11,          // main strands alive at once (more as the pointer gets closer)
  branches: 2,             // up to this many thin side-filaments on each strand (0 = none)
  proximityRadius: 240,    // px from the button's edge at which the effect wakes up
  maxStretch: 340,         // px: a strand snaps when its anchor-to-hand distance passes this (each strand varies +-25%)
  slack: 0.14,             // extra length: 0 = straight cords, 0.3 = loose and bowing
  wave: 1,                 // how much loose strands weave and sway (0 = still)
  snapSpeed: 14,           // how fast a snapped or released strand whips back (higher = faster)
  growSpeed: 1500,         // px/s: how fast a strand's head travels to the hand
  thickness: 6,            // px: width of a strand where it leaves the button
  color: 'auto',           // 'auto': each strand takes the colour of the part of the button it grows out of; or any CSS colour
  highlight: 'auto',       // the thin gloss along one edge: 'auto' (a lighter tone of the strand), any CSS colour, or '' for none
  melt: 1,                 // size of the pool where a strand leaves the button (0 = none)
  layer: 'above',          // 'above': the strands melt out of the button's own face; 'below': they slide out from under it
  colorAt: null,           // (u, v) => CSS colour: what the button looks like at u, v in 0..1 (default: read the button's <svg>, else its background)
  hand: true,             // swap the page cursor for the pointing hand while the pointer is near the button
  drag: true,             // the strands haul the hand toward the button (the real pointer can't move, so the hand is drawn by the script)
  dragReach: 170,         // px: how far the strands can pull the hand off the real pointer, toward the button
  dragSpeed: 1.3,         // how fast the pull builds once strands are attached (per second; higher = quicker)
  segments: 16,            // points per strand (smoothness)
  zIndex: null,            // canvas z-index; null = just below the button's
};

// ---------------------------------------------------------------- helpers
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rnd = (a, b) => a + Math.random() * (b - a);

// The button's outline is treated as a pill (a rectangle with fully rounded ends, which also covers circles).
function pillGeom(r) {
  const hw = r.width / 2, hh = r.height / 2;
  return { cx: r.left + hw, cy: r.top + hh, hw, hh, rad: Math.min(hw, hh) };
}
// distance from a point to the outline (negative = inside)
function pillDistance(g, x, y) {
  const dx = Math.max(Math.abs(x - g.cx) - (g.hw - g.rad), 0), dy = Math.max(Math.abs(y - g.cy) - (g.hh - g.rad), 0);
  return Math.hypot(dx, dy) - g.rad;
}
// the point where a ray from the centre at `theta` leaves the outline, and the outward normal there
function pillPoint(g, theta, inset, out) {
  const wide = g.hw >= g.hh;
  const dx = wide ? Math.cos(theta) : Math.sin(theta), dy = wide ? Math.sin(theta) : Math.cos(theta);   // work with the long axis as x
  const half = wide ? g.hh : g.hw, cap = (wide ? g.hw : g.hh) - half;
  let t = Infinity, nx = 0, ny = 0;
  if (Math.abs(dy) > 1e-6) {
    const tt = half / Math.abs(dy);
    if (Math.abs(dx * tt) <= cap) { t = tt; nx = 0; ny = Math.sign(dy); }
  }
  if (t === Infinity) {                                       // on one of the round ends
    const ccx = (dx >= 0 ? 1 : -1) * cap, b = dx * ccx;
    t = b + Math.sqrt(Math.max(b * b - (ccx * ccx - half * half), 0));
    const px = dx * t - ccx, py = dy * t, l = Math.hypot(px, py) || 1;
    nx = px / l; ny = py / l;
  }
  t -= inset;
  const lx = dx * t, ly = dy * t;                             // local (long axis = x)
  out.x = g.cx + (wide ? lx : ly); out.y = g.cy + (wide ? ly : lx);
  out.nx = wide ? nx : ny; out.ny = wide ? ny : nx;
  return out;
}

// ---------------------------------------------------------------- colour
let colorProbe = null;
function parseColor(str) {                                 // any CSS colour -> [r, g, b]
  colorProbe = colorProbe || document.createElement('canvas').getContext('2d');
  colorProbe.clearRect(0, 0, 1, 1);
  colorProbe.fillStyle = '#000'; colorProbe.fillStyle = str;
  colorProbe.fillRect(0, 0, 1, 1);
  const d = colorProbe.getImageData(0, 0, 1, 1).data;
  return [d[0], d[1], d[2]];
}
const mix = (c, to, t) => [c[0] + (to - c[0]) * t, c[1] + (to - c[1]) * t, c[2] + (to - c[2]) * t];
const rgba = (c, a = 1) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;

// What the button looks like at (u, v): the button's own <svg> artwork is drawn once into a small canvas and read back,
// so a strand can take the colour of the exact spot it grows out of. Without an svg, the button's background colour is used.
function makeSampler(button) {
  const svg = button.querySelector('svg');
  let px = null, W = 0, H = 0;
  const bg = parseColor(getComputedStyle(button).backgroundColor);
  const flat = getComputedStyle(button).backgroundColor.startsWith('rgba(0, 0, 0, 0') ? null : bg;
  if (svg) {
    const vb = svg.viewBox && svg.viewBox.baseVal && svg.viewBox.baseVal.width ? svg.viewBox.baseVal : null;
    const r = button.getBoundingClientRect();
    const aspect = vb ? vb.width / vb.height : r.width / r.height || 3;
    W = 560; H = Math.max(2, Math.round(W / aspect));
    const clone = svg.cloneNode(true);
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', W); clone.setAttribute('height', H);
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement('canvas'); c.width = W; c.height = H;
        const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, W, H);
        px = x.getImageData(0, 0, W, H).data;
      } catch (e) { px = null; }                             // a tainted canvas: fall back to the flat colour
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone));
  }
  return (u, v) => {
    if (px) {
      const cx = clamp(Math.round(u * (W - 1)), 1, W - 2), cy = clamp(Math.round(v * (H - 1)), 1, H - 2);
      let r = 0, g = 0, b = 0, n = 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const o = ((cy + j) * W + cx + i) * 4;
        if (px[o + 3] > 40) { r += px[o]; g += px[o + 1]; b += px[o + 2]; n++; }
      }
      if (n) return [r / n, g / n, b / n];
    }
    return flat;
  };
}

// ---------------------------------------------------------------- the pointing hand
// White with a dark outline, 32px, hot spot on the tip of the index finger. Outline pass first (the union of the
// shapes, stroked), then the white fill on top, so the fingers share one clean silhouette.
function handSvgUrl() {
  const shapes = `
    <rect x="10.6" y="1.8" width="4.2" height="15.5" rx="2.1"/>
    <rect x="14.5" y="9.2" width="4" height="10.5" rx="2"/>
    <rect x="18.2" y="10.6" width="4" height="9.8" rx="2"/>
    <rect x="21.8" y="12.4" width="3.7" height="9" rx="1.85"/>
    <rect x="9.6" y="14.5" width="15.9" height="14" rx="6"/>
    <rect x="7.3" y="14.6" width="4.2" height="11" rx="2.1" transform="rotate(-36 9.4 25.6)"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
    <g fill="#111" stroke="#111" stroke-width="3" stroke-linejoin="round">${shapes}</g>
    <g fill="#fff">${shapes}</g>
    <g stroke="#111" stroke-width="1" stroke-linecap="round" fill="none" opacity=".85">
      <path d="M14.6 12.6v4M18.3 13.2v3.6M21.9 14.6v3"/></g></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg.replace(/\s+/g, ' '))}`;
}
const HAND_HOT = { x: 13, y: 2 };                          // the tip of the index finger inside the 32px picture
// The page's own cursor: the hand (plain mode), or nothing at all when the hand is drawn by the script (drag mode).
let cursorStyle = null, cursorUsers = 0, hideUsers = 0;
function useHandCursor(on, hide) {
  if (on) {
    if (!cursorStyle) {
      cursorStyle = document.createElement('style');
      cursorStyle.textContent = `html.symbiote-hand, html.symbiote-hand * { cursor: url("${handSvgUrl()}") ${HAND_HOT.x} ${HAND_HOT.y}, pointer !important; }
        html.symbiote-hide, html.symbiote-hide * { cursor: none !important; }`;
      document.head.appendChild(cursorStyle);
    }
    cursorUsers++;
    document.documentElement.classList.add('symbiote-hand');
    if (hide) { hideUsers++; document.documentElement.classList.add('symbiote-hide'); }
  } else {
    if (hide && --hideUsers <= 0) { hideUsers = 0; document.documentElement.classList.remove('symbiote-hide'); }
    if (--cursorUsers <= 0) { cursorUsers = 0; document.documentElement.classList.remove('symbiote-hand'); }
  }
}

// ---------------------------------------------------------------- strands
// state: grow (head travelling to the hand) -> hold (attached) -> back (retracting) | snap (snapped, whipping back) -> dead
function makeRope(n, kind) {
  const rope = {
    kind, n, state: 'grow', age: 0, wait: 0, back: 0,
    x: new Float32Array(n), y: new Float32Array(n), vx: new Float32Array(n), vy: new Float32Array(n),
    ax: 0, ay: 0, nx: 0, ny: -1,            // anchor and its outward normal
    hx: 0, hy: 0,                           // head
    ox: 0, oy: 0,                           // where on the hand it lands
    side: Math.random() < 0.5 ? -1 : 1,     // which way it bows
    phase: rnd(0, TAU), freq: rnd(0.8, 1.5),
    len: 0, limit: 1, grow: 1, theta: 0,
    parent: null, pin: 0, kids: [],
    beads: kind === 'main' ? 1 : 0.7,
  };
  return rope;
}

export function attachSymbiote(button, options = {}) {
  const cfg = Object.assign({}, DEFAULTS, options);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;';
  const ctx = canvas.getContext('2d');
  const z = parseInt(getComputedStyle(button).zIndex, 10);
  const sampler = makeSampler(button);
  const place = () => {
    const shift = cfg.layer === 'below' ? -1 : 1;
    canvas.style.zIndex = cfg.zIndex != null ? cfg.zIndex : Number.isNaN(z) ? '' : String(z + shift);
    if (canvas.nextSibling !== button) button.parentNode.insertBefore(canvas, button);
  };
  place();

  let dpr = 1, vw = 0, vh = 0;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    vw = window.innerWidth; vh = window.innerHeight;
    canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();

  const ptr = { x: -9999, y: -9999, inWin: false, mouse: false };
  const ropes = [];
  let running = false, last = 0, time = 0, nextSpawn = 0, zoneOn = false, handOn = false, raf = 0, destroyed = false;

  // The drawn hand (drag mode): it sits on the real pointer plus an offset the strands pull toward the button.
  const handEl = document.createElement('div');
  handEl.setAttribute('aria-hidden', 'true');
  handEl.style.cssText = `position:fixed;left:0;top:0;width:32px;height:32px;pointer-events:none;z-index:2147483647;opacity:0;`
    + `background:url("${handSvgUrl()}") no-repeat;will-change:transform;`;
  document.body.appendChild(handEl);
  const cur = { x: -9999, y: -9999 };                      // where the hand is drawn (= where the strands grab)
  const off = { x: 0, y: 0, vx: 0, vy: 0 };                // how far the strands have dragged it from the real pointer
  let pull = 0, lastG = null;
  const tmpPt = {};

  function updateHand(dt, g, near, over, holding) {
    const active = cfg.drag && near && !over && holding >= 2;
    pull = clamp(pull + (active ? dt * cfg.dragSpeed : -dt * 4), 0, 1);       // lets go much faster than it grabs
    let tx = 0, ty = 0;
    if (g && pull > 0 && ptr.inWin) {
      // aim for a spot just outside the button's rim, on the side the pointer is on
      const p = pillPoint(g, Math.atan2(ptr.y - g.cy, ptr.x - g.cx), -16, tmpPt);
      const vx = p.x - ptr.x, vy = p.y - ptr.y, len = Math.hypot(vx, vy) || 1;
      const m = Math.min(len, smooth(0, 1, pull) * cfg.dragReach);
      tx = vx / len * m; ty = vy / len * m;
    }
    const k = active ? 150 : 700, c = 2 * Math.sqrt(k) * (active ? 0.5 : 0.95);    // hauled in with a little give; flung back on release
    off.vx += ((tx - off.x) * k - off.vx * c) * dt; off.vy += ((ty - off.y) * k - off.vy * c) * dt;
    off.x += off.vx * dt; off.y += off.vy * dt;
    if (!cfg.drag || (!active && pull === 0 && Math.hypot(off.x, off.y, off.vx, off.vy) < 0.8)) off.x = off.y = off.vx = off.vy = 0;
    cur.x = ptr.x + off.x; cur.y = ptr.y + off.y;
  }

  // a click while the hand rests on the button counts as a click on the button, wherever the real pointer is
  function onClick(e) {
    if (!handOn || !cfg.drag || !e.isTrusted || pull < 0.5 || !lastG || button.contains(e.target)) return;
    if (pillDistance(lastG, cur.x, cur.y) > 26) return;
    e.preventDefault(); e.stopImmediatePropagation();
    button.click();
  }
  window.addEventListener('click', onClick, true);

  const shown = () => {
    const cs = getComputedStyle(button), r = button.getBoundingClientRect();
    return r.width > 4 && r.height > 4 && cs.visibility !== 'hidden' && cs.display !== 'none'
      && parseFloat(cs.opacity) > 0.2 && cs.pointerEvents !== 'none';
  };

  function onMove(e) {
    ptr.mouse = e.pointerType !== 'touch';
    if (!ptr.mouse) { ptr.inWin = false; return; }
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.inWin = true;
    start();
  }
  const onLeave = () => { ptr.inWin = false; };
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onMove, { passive: true });
  document.documentElement.addEventListener('mouseleave', onLeave);
  window.addEventListener('blur', onLeave);
  window.addEventListener('resize', resize);

  function start() {
    if (running || destroyed || reduce) return;
    running = true; last = performance.now(); raf = requestAnimationFrame(frame);
  }

  // ---- spawning
  const INSET = 5;                                         // px: strands start this far inside the button's edge, on its face
  // the colour of the part of the button the strand grows out of (a few px inside the edge, where the metal actually is)
  function strandColor(g, p) {
    if (cfg.color !== 'auto') return parseColor(cfg.color);
    const depth = Math.max(INSET + 2, g.rad * 0.3);
    const x = p.x - p.nx * depth, y = p.y - p.ny * depth;
    const u = (x - (g.cx - g.hw)) / (g.hw * 2), v = (y - (g.cy - g.hh)) / (g.hh * 2);
    const c = cfg.colorAt ? cfg.colorAt(clamp(u, 0, 1), clamp(v, 0, 1)) : sampler(clamp(u, 0, 1), clamp(v, 0, 1));
    return c ? (typeof c === 'string' ? parseColor(c) : c) : parseColor('#8a8a8a');
  }
  function spawnMain(g) {
    const rope = makeRope(Math.max(6, cfg.segments), 'main');
    const toward = Math.atan2(ptr.y - g.cy, ptr.x - g.cx);
    // mostly the side facing the pointer, some further round; avoid piling onto an angle already in use
    let best = 0, bestScore = -1;
    for (let c = 0; c < 4; c++) {
      const th = toward + rnd(-1.35, 1.35) * (Math.random() < 0.25 ? 1.6 : 1);
      let near = 9;
      for (const o of ropes) if (o.kind === 'main' && o.state !== 'dead') near = Math.min(near, Math.abs(Math.atan2(Math.sin(th - o.theta), Math.cos(th - o.theta))));
      if (near > bestScore) { bestScore = near; best = th; }
    }
    rope.theta = best;
    rope.limit = cfg.maxStretch * rnd(0.75, 1.25);
    rope.grow = cfg.growSpeed * rnd(0.7, 1.25);
    rope.ox = rnd(-5, 5); rope.oy = rnd(-2, 7);
    const p = pillPoint(g, rope.theta, INSET, {});
    rope.ax = p.x; rope.ay = p.y; rope.nx = p.nx; rope.ny = p.ny;
    rope.hx = p.x; rope.hy = p.y; rope.len = 4;
    rope.col = strandColor(g, p);
    rope.x.fill(p.x); rope.y.fill(p.y);
    ropes.push(rope);
    const kids = Math.floor(Math.random() * (cfg.branches + 1));
    for (let k = 0; k < kids; k++) {
      const b = makeRope(Math.max(5, Math.round(cfg.segments * 0.55)), 'branch');
      b.parent = rope; b.col = rope.col; b.pin = Math.round(rope.n * rnd(0.28, 0.68));
      b.wait = rnd(0.1, 0.32); b.limit = rope.limit * 0.8; b.grow = rope.grow * 0.9;
      b.ox = rnd(-12, 12); b.oy = rnd(-4, 12);
      b.x.fill(p.x); b.y.fill(p.y); b.hx = p.x; b.hy = p.y; b.len = 4;
      rope.kids.push(b); ropes.push(b);
    }
  }

  function release(rope, snapped) {
    if (rope.state === 'back' || rope.state === 'snap' || rope.state === 'dead') return;
    rope.state = snapped ? 'snap' : 'back';
    for (const k of rope.kids) release(k, snapped);
  }

  // ---- simulation of one strand
  function step(rope, dt, hand) {
    const par = rope.parent;
    if (par && par.state === 'dead') { rope.state = 'dead'; return; }
    if (par) { rope.ax = par.x[rope.pin]; rope.ay = par.y[rope.pin]; }
    const ax = rope.ax, ay = rope.ay;
    rope.age += dt;
    if (rope.wait > 0) { rope.wait -= dt; rope.hx = ax; rope.hy = ay; }
    else if (rope.state === 'grow' || rope.state === 'hold') {
      const tx = hand.x + rope.ox, ty = hand.y + rope.oy;
      const dx = tx - rope.hx, dy = ty - rope.hy, d = Math.hypot(dx, dy);
      const mv = rope.grow * dt;
      if (d <= mv) { rope.hx = tx; rope.hy = ty; rope.state = 'hold'; }
      else { rope.hx += dx / d * mv; rope.hy += dy / d * mv; rope.state = 'grow'; }
    } else {                                                  // back / snap: the head rushes home along the strand
      const k = 1 - Math.exp(-(rope.state === 'snap' ? cfg.snapSpeed : cfg.snapSpeed * 0.55) * dt);
      rope.hx += (ax - rope.hx) * k; rope.hy += (ay - rope.hy) * k;
      if (Math.hypot(rope.hx - ax, rope.hy - ay) < 5) { rope.state = 'dead'; return; }
    }

    const dist = Math.hypot(rope.hx - ax, rope.hy - ay) || 0.001;
    if (rope.state === 'grow' || rope.state === 'hold') {
      // rope length: tightens at once when the hand comes closer, lets out slowly when it moves away (so it goes taut)
      const want = dist * (1 + cfg.slack * rope.beads);
      if (rope.state === 'grow') rope.len = Math.max(rope.len, want);           // paying out as the head travels
      else rope.len += (want - rope.len) * Math.min(1, dt * (want < rope.len ? 7 : 2.2));
      if (dist > rope.limit || (rope.state === 'hold' && dist > rope.len * 1.6)) release(rope, true);
    } else {
      rope.len += (dist * 1.1 - rope.len) * Math.min(1, dt * cfg.snapSpeed);
    }
    const slackPx = Math.max(rope.len - dist, 0);
    const bow = Math.sqrt(3 * dist * slackPx / 8) * rope.side;           // height of a parabola of that extra length
    const ux = (rope.hx - ax) / dist, uy = (rope.hy - ay) / dist, nx = -uy, ny = ux;
    const loose = clamp(slackPx / (dist * 0.25 + 1), 0.1, 1) * cfg.wave;
    const out = rope.kind === 'main' ? Math.min(dist / 220, 1) * 42 : 0;   // leave the button square-on

    const n = rope.n;
    for (let i = 0; i < n; i++) {
      const s = i / (n - 1), b4 = 4 * s * (1 - s);
      const w = Math.sin(time * rope.freq * 2.1 + rope.phase + s * 7) + 0.55 * Math.sin(time * rope.freq * 3.3 - rope.phase * 1.4 + s * 13);
      const lat = bow * b4 + w * 7 * loose * Math.sin(Math.PI * s);
      const o = 3 * s * (1 - s) * (1 - s) * out;
      const ix = ax + (rope.hx - ax) * s + nx * lat + rope.nx * o;
      const iy = ay + (rope.hy - ay) * s + ny * lat + rope.ny * o;
      if (i === 0) { rope.x[i] = ax; rope.y[i] = ay; rope.vx[i] = rope.vy[i] = 0; continue; }
      if (i === n - 1) { rope.x[i] = rope.hx; rope.y[i] = rope.hy; rope.vx[i] = rope.vy[i] = 0; continue; }
      // spring toward the ideal curve: stiff near the ends, soft and wobbly in the middle
      const k = 300 + 700 * (1 - b4) * (1 - b4), c = 2 * Math.sqrt(k) * 0.5;
      rope.vx[i] += ((ix - rope.x[i]) * k - rope.vx[i] * c) * dt;
      rope.vy[i] += ((iy - rope.y[i]) * k - rope.vy[i] * c) * dt;
      rope.x[i] += rope.vx[i] * dt; rope.y[i] += rope.vy[i] * dt;
    }
    rope.stretch = clamp(dist / Math.max(rope.len, 1) - 0.97, 0, 0.6);
    rope.dist = dist;
  }

  // ---- drawing
  const pts = [];
  function draw(rope) {
    const n = rope.n, sub = 3, m = (n - 1) * sub + 1;
    // Catmull-Rom through the points
    let c = 0;
    for (let i = 0; i < n - 1; i++) {
      const p0 = Math.max(i - 1, 0), p1 = i, p2 = i + 1, p3 = Math.min(i + 2, n - 1);
      for (let q = 0; q < sub; q++) {
        const t = q / sub, t2 = t * t, t3 = t2 * t;
        const f = (a, b, cc, d) => 0.5 * ((2 * b) + (-a + cc) * t + (2 * a - 5 * b + 4 * cc - d) * t2 + (-a + 3 * b - 3 * cc + d) * t3);
        const o = pts[c] || (pts[c] = { x: 0, y: 0, nx: 0, ny: 0, w: 0 });
        o.x = f(rope.x[p0], rope.x[p1], rope.x[p2], rope.x[p3]); o.y = f(rope.y[p0], rope.y[p1], rope.y[p2], rope.y[p3]); c++;
      }
    }
    const e = pts[c] || (pts[c] = { x: 0, y: 0, nx: 0, ny: 0, w: 0 });
    e.x = rope.x[n - 1]; e.y = rope.y[n - 1]; c++;
    const base = cfg.thickness * (rope.kind === 'main' ? 0.5 : 0.28) / Math.sqrt(1 + rope.stretch * 5);
    const grown = smooth(0, 40, rope.dist);                  // a strand that has barely left the button is still a bead
    for (let i = 0; i < c; i++) {
      const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, c - 1)];
      let tx = b.x - a.x, ty = b.y - a.y; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      const s = i / (c - 1), dpx = s * rope.dist;
      const flare = 1 + (rope.kind === 'main' ? 2.2 : 0.5) * cfg.melt * Math.exp(-dpx / 20);   // the strand pools where it melts out of the button
      const taper = 1 - 0.5 * smooth(0.55, 1, s);
      const wob = 1 + 0.14 * Math.sin(s * 22 - time * 3 + rope.phase);
      let w = Math.max(base * flare * taper * wob * grown, 0.4);
      if (rope.state === 'snap') w *= 1 + 1.4 * Math.exp(-(((1 - s) * 14) ** 2));   // a bead on the broken end
      const o = pts[i]; o.nx = -ty; o.ny = tx; o.w = w;
    }
    const col = rope.col || [20, 20, 24];
    // the pool the strand melts out of: the button's own colour at that spot, feathered into the surface around it
    if (cfg.melt > 0 && rope.kind === 'main') {
      const R = Math.max(pts[0].w * 2.4, 4), g = ctx.createRadialGradient(pts[0].x, pts[0].y, 0, pts[0].x, pts[0].y, R);
      g.addColorStop(0, rgba(col, 1)); g.addColorStop(0.5, rgba(col, 0.9)); g.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(pts[0].x, pts[0].y, R, 0, TAU); ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(pts[0].x + pts[0].nx * pts[0].w, pts[0].y + pts[0].ny * pts[0].w);
    for (let i = 1; i < c; i++) ctx.lineTo(pts[i].x + pts[i].nx * pts[i].w, pts[i].y + pts[i].ny * pts[i].w);
    const L = pts[c - 1];
    ctx.arc(L.x, L.y, L.w, Math.atan2(L.ny, L.nx), Math.atan2(L.ny, L.nx) + Math.PI, true);   // round tip, bulging forward
    for (let i = c - 1; i >= 0; i--) ctx.lineTo(pts[i].x - pts[i].nx * pts[i].w, pts[i].y - pts[i].ny * pts[i].w);
    ctx.closePath();
    ctx.fillStyle = rgba(col); ctx.fill();
    if (cfg.highlight) {
      // a tube of liquid metal: a light edge on the side facing the light (upper left), a darker one on the other
      const cl = Math.hypot(pts[c - 1].x - pts[0].x, pts[c - 1].y - pts[0].y) || 1;
      const sgn = ((-(pts[c - 1].y - pts[0].y) / cl) * -0.6 + ((pts[c - 1].x - pts[0].x) / cl) * -0.8) >= 0 ? 1 : -1;
      const edge = (side, from) => {
        ctx.beginPath();
        for (let i = from; i < c; i++) {
          const o = pts[i], x = o.x + o.nx * o.w * 0.55 * side, y = o.y + o.ny * o.w * 0.55 * side;
          if (i === from) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
      };
      edge(-sgn, 2); ctx.strokeStyle = rgba(mix(col, 0, 0.5), 0.8); ctx.lineWidth = Math.max(0.6, base * 0.4); ctx.stroke();
      edge(sgn, 2); ctx.strokeStyle = cfg.highlight === 'auto' ? rgba(mix(col, 255, 0.7), 0.95) : cfg.highlight; ctx.lineWidth = Math.max(0.6, base * 0.32); ctx.stroke();
    }
  }

  // ---- frame loop
  function frame(now) {
    raf = 0;
    if (destroyed) return;
    const dt = Math.min((now - last) / 1000, 1 / 20); last = now; time += dt;
    ctx.clearRect(0, 0, vw, vh);

    place();
    const visible = shown();
    const g = visible ? pillGeom(button.getBoundingClientRect()) : null;
    const d = g && ptr.inWin && ptr.mouse ? pillDistance(g, ptr.x, ptr.y) : Infinity;
    const near = d <= cfg.proximityRadius * (zoneOn ? 1.12 : 1);     // a little hysteresis at the zone's edge
    const over = d <= 0;
    zoneOn = near;
    lastG = g;
    let holding = 0;
    for (const r of ropes) if (r.kind === 'main' && r.state === 'hold') holding++;
    updateHand(dt, g, near, over, holding);
    // the hand stays out until it has flown back to the pointer after the zone is left
    const handWanted = cfg.hand && (near || Math.hypot(off.x, off.y) > 1.5);
    if (handWanted !== handOn) { handOn = handWanted; useHandCursor(handWanted, cfg.drag); if (handWanted) { off.x = off.y = off.vx = off.vy = 0; cur.x = ptr.x; cur.y = ptr.y; } }
    if (handOn && cfg.drag) {
      handEl.style.opacity = '1';
      handEl.style.transform = `translate(${(cur.x - HAND_HOT.x).toFixed(1)}px,${(cur.y - HAND_HOT.y).toFixed(1)}px)`;
    } else handEl.style.opacity = '0';

    const hand = { x: cur.x, y: cur.y };
    // wake up / calm down
    if (near && !over) {
      const want = Math.round(cfg.maxStrands * (0.45 + 0.55 * (1 - clamp(d / cfg.proximityRadius, 0, 1))));
      let alive = 0;
      for (const r of ropes) if (r.kind === 'main' && (r.state === 'grow' || r.state === 'hold')) alive++;
      if (alive < want && now > nextSpawn) { spawnMain(g); nextSpawn = now + rnd(50, 170); }
    } else {
      for (const r of ropes) if (r.kind === 'main' && (r.state === 'grow' || r.state === 'hold')) {
        if (r.back === 0) r.back = now + rnd(0, 300);               // each lets go at its own moment
        if (now >= r.back) release(r, false);
      }
    }
    if (near && !over) for (const r of ropes) r.back = 0;

    // anchors follow the button
    if (g) for (const r of ropes) if (r.kind === 'main' && r.state !== 'dead') {
      const p = pillPoint(g, r.theta, INSET, {}); r.ax = p.x; r.ay = p.y; r.nx = p.nx; r.ny = p.ny;
    }
    const sub = dt > 1 / 90 ? 2 : 1;
    for (let s = 0; s < sub; s++) for (const r of ropes) if (r.state !== 'dead') step(r, dt / sub, hand);
    for (let i = ropes.length - 1; i >= 0; i--) if (ropes[i].state === 'dead') ropes.splice(i, 1);

    // branches under their parents, then the strands
    for (const r of ropes) if (r.kind === 'branch' && r.wait <= 0) draw(r);
    for (const r of ropes) if (r.kind === 'main') draw(r);

    if (ropes.length || near || handOn) raf = requestAnimationFrame(frame);
    else { running = false; ctx.clearRect(0, 0, vw, vh); }
  }

  return {
    config: cfg,
    destroy() {
      destroyed = true; cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerdown', onMove);
      document.documentElement.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('blur', onLeave); window.removeEventListener('resize', resize);
      window.removeEventListener('click', onClick, true);
      if (handOn) useHandCursor(false, cfg.drag);
      handEl.remove();
      canvas.remove();
    },
  };
}
