// Dust in the charcoal: a scatter of tiny motes drifting slowly in the dark behind the page, catching a little light
// (a soft twinkle). Kept deliberately faint. They react to the pointer: on desktop the cursor parts the dust, drags
// it along a little when it moves, and lights the motes it passes; on touch screens the same happens under a finger,
// and a tap puffs the dust outward. The grain and haze underneath are plain CSS (see `body::before` in css/style.css).
// One small 2D canvas behind everything, never takes pointer events, and holds still for reduced motion.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const cv = document.createElement('canvas');
cv.id = 'dust';
cv.setAttribute('aria-hidden', 'true');
document.body.prepend(cv);
const ctx = cv.getContext('2d');

// one soft round sprite, tinted warm grey (pale on the charcoal, dark on the light theme's paper), reused for every mote
// (a drawImage is far cheaper than a gradient per mote). Redrawn when the theme changes (js/theme.js).
const sprite = document.createElement('canvas');
sprite.width = sprite.height = 64;
const TINT = { dark: '236,230,218', light: '78,68,54' };
let boost = 1;                                                     // the light theme's motes are a touch fainter
function paintSprite() {
  const light = document.documentElement.dataset.theme === 'light';
  const c = TINT[light ? 'light' : 'dark'];
  boost = light ? 0.75 : 1;
  const g = sprite.getContext('2d');
  g.clearRect(0, 0, 64, 64);
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, `rgba(${c},1)`);
  grad.addColorStop(0.25, `rgba(${c},.55)`);
  grad.addColorStop(1, `rgba(${c},0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
}
paintSprite();
addEventListener('themechange', () => { paintSprite(); if (reduce) draw(0, 0); });

let W = 0, H = 0, dpr = 1, cvDpr = 0, motes = [];
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };                       // -0.5 .. 0.5 across the window, smoothed (parallax)
const ptr = { x: -1e4, y: -1e4, vx: 0, vy: 0, on: false, a: 0, touch: false, lx: 0, ly: 0, lt: 0 };

function seed() {
  const n = Math.round(Math.min(90, Math.max(32, (W * H) / 20000)));
  motes = Array.from({ length: n }, () => {
    const z = 0.25 + Math.random() * 0.75;                        // depth: far motes are small, dim and slow
    const big = Math.random() < 0.07;                             // a few out-of-focus specks
    return {
      x: Math.random() * W, y: Math.random() * H, z,
      r: big ? 7 + Math.random() * 11 : 0.7 + Math.random() * 1.5 * z,
      a: big ? 0.012 + Math.random() * 0.02 : 0.06 + Math.random() * 0.2 * z,
      vx: (Math.random() - 0.5) * 6 * z,
      vy: -(1.2 + Math.random() * 5) * z,
      dx: 0, dy: 0,                                               // velocity borrowed from the pointer (decays)
      g: 0,                                                       // glow from the pointer (decays)
      ph: Math.random() * 6.28, tw: 0.4 + Math.random() * 1.1,
    };
  });
}

function resize() {
  dpr = Math.min(devicePixelRatio || 1, 1.5);
  // the canvas is as tall as the viewport gets (100lvh, see #dust in css/style.css), so the iPhone's address bar sliding away does
  // not change it: nothing is re-scattered or redrawn at a new size while you scroll
  const nw = innerWidth, nh = cv.clientHeight || innerHeight;
  if (nw === W && nh === H && dpr === cvDpr) return;
  W = nw; H = nh; cvDpr = dpr;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  seed();
  if (reduce) draw(0, 0);
}

// a tap: a soft burst of dust outward from the touch point
function puff(x, y) {
  const R = 230;
  for (const m of motes) {
    const ox = m.x - x, oy = m.y - y, r = Math.hypot(ox, oy);
    if (r > R || r < 0.5) continue;
    const k = (1 - r / R) ** 1.5;
    m.dx += (ox / r) * k * 210 * m.z;
    m.dy += (oy / r) * k * 210 * m.z;
    m.g = Math.max(m.g, k * 1.4);
  }
}

function draw(dt, t) {
  ctx.clearRect(0, 0, W, H);
  mouse.x += (mouse.tx - mouse.x) * Math.min(1, dt * 1.6);
  mouse.y += (mouse.ty - mouse.y) * Math.min(1, dt * 1.6);

  // the pointer's influence fades in and out instead of switching, and its velocity settles back to zero
  ptr.a += ((ptr.on ? 1 : 0) - ptr.a) * Math.min(1, dt * 5);
  const calm = Math.exp(-dt * 7);
  ptr.vx *= calm; ptr.vy *= calm;
  const R = ptr.touch ? 150 : 170;                                // reach of the cursor (a finger covers more, so less)
  const damp = Math.exp(-dt * 1.7);
  const pull = Math.min(1, dt * 5);

  for (const m of motes) {
    if (ptr.a > 0.01) {
      const ox = m.x - ptr.x, oy = m.y - ptr.y, r = Math.hypot(ox, oy);
      if (r < R) {
        const k = 1 - r / R, k2 = k * k;
        if (r > 0.5) {                                            // part the dust around the pointer
          const push = 150 * k2 * ptr.a * m.z * dt;
          m.dx += (ox / r) * push; m.dy += (oy / r) * push;
        }
        m.dx += (ptr.vx * 0.10 - m.dx) * k2 * pull * ptr.a;       // and carry it along a little when the pointer moves
        m.dy += (ptr.vy * 0.10 - m.dy) * k2 * pull * ptr.a;
        m.g = Math.max(m.g, k2 * ptr.a * 1.1);                    // light the motes it passes
      }
    }
    m.x += (m.vx + m.dx) * dt; m.y += (m.vy + m.dy) * dt;
    m.dx *= damp; m.dy *= damp;
    m.g *= Math.exp(-dt * 1.8);

    const pad = m.r + 4;
    if (m.x < -pad) m.x = W + pad; else if (m.x > W + pad) m.x = -pad;
    if (m.y < -pad) m.y = H + pad; else if (m.y > H + pad) m.y = -pad;
    const tw = 0.65 + 0.35 * Math.sin(t * m.tw + m.ph);           // slow twinkle as it turns in the light
    const px = m.x - mouse.x * 22 * m.z, py = m.y - mouse.y * 15 * m.z;   // parallax: near motes shift more
    ctx.globalAlpha = Math.min(0.9, m.a * boost * tw * (1 + m.g * 2.2));
    const d = m.r * 2.4 * (1 + m.g * 0.35);
    ctx.drawImage(sprite, px - d / 2, py - d / 2, d, d);
  }
  ctx.globalAlpha = 1;
}

resize();
addEventListener('resize', resize);

if (!reduce) {
  const move = (e) => {
    const now = performance.now();
    if (ptr.on && now - ptr.lt < 120) {                           // pointer velocity in px/s, smoothed
      const dt = Math.max(0.008, (now - ptr.lt) / 1000);
      ptr.vx += ((e.clientX - ptr.lx) / dt - ptr.vx) * 0.35;
      ptr.vy += ((e.clientY - ptr.ly) / dt - ptr.vy) * 0.35;
    }
    ptr.x = ptr.lx = e.clientX; ptr.y = ptr.ly = e.clientY; ptr.lt = now;
    ptr.touch = e.pointerType === 'touch';
    ptr.on = true;
    mouse.tx = e.clientX / W - 0.5; mouse.ty = e.clientY / H - 0.5;
  };
  addEventListener('pointermove', move, { passive: true });
  addEventListener('pointerdown', (e) => { move(e); if (e.pointerType === 'touch') puff(e.clientX, e.clientY); }, { passive: true });
  const off = () => { ptr.on = false; };
  addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') off(); });
  addEventListener('pointercancel', off);
  document.documentElement.addEventListener('mouseleave', off);
  addEventListener('blur', off);

  let last = performance.now();
  const tick = (now) => {
    const dt = Math.min((now - last) / 1000, 1 / 20);
    last = now;
    draw(dt, now / 1000);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
