// Dust in the charcoal: a few dozen tiny motes drifting slowly in the dark behind the page, catching a little light
// (a soft twinkle) and shifting a hair with the cursor, so the background has depth. The grain and haze underneath
// are plain CSS (see `body::before` in css/style.css). Drawn on one small 2D canvas that sits behind everything, never
// takes pointer events, and holds still for people who prefer reduced motion.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const cv = document.createElement('canvas');
cv.id = 'dust';
cv.setAttribute('aria-hidden', 'true');
document.body.prepend(cv);
const ctx = cv.getContext('2d');

// one soft round sprite, tinted warm grey, reused for every mote (a drawImage is far cheaper than a gradient per mote)
const sprite = document.createElement('canvas');
sprite.width = sprite.height = 64;
{
  const g = sprite.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(236,230,218,1)');
  grad.addColorStop(0.25, 'rgba(236,230,218,.55)');
  grad.addColorStop(1, 'rgba(236,230,218,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
}

let W = 0, H = 0, dpr = 1, motes = [];
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };     // -0.5 .. 0.5 across the window, smoothed

function seed() {
  const n = Math.round(Math.min(120, Math.max(45, (W * H) / 16000)));
  motes = Array.from({ length: n }, () => {
    const z = 0.25 + Math.random() * 0.75;           // depth: far motes are small, dim and slow
    const big = Math.random() < 0.08;                // a few out-of-focus specks
    return {
      x: Math.random() * W, y: Math.random() * H, z,
      r: big ? 7 + Math.random() * 12 : 0.7 + Math.random() * 1.6 * z,
      a: big ? 0.018 + Math.random() * 0.03 : 0.10 + Math.random() * 0.34 * z,
      vx: (Math.random() - 0.5) * 7 * z,
      vy: -(1.5 + Math.random() * 6) * z,
      ph: Math.random() * 6.28, tw: 0.4 + Math.random() * 1.1,
    };
  });
}

function resize() {
  dpr = Math.min(devicePixelRatio || 1, 1.5);
  W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  seed();
  if (reduce) draw(0, 0);
}

function draw(dt, t) {
  ctx.clearRect(0, 0, W, H);
  mouse.x += (mouse.tx - mouse.x) * Math.min(1, dt * 1.6);
  mouse.y += (mouse.ty - mouse.y) * Math.min(1, dt * 1.6);
  for (const m of motes) {
    m.x += m.vx * dt; m.y += m.vy * dt;
    const pad = m.r + 4;
    if (m.x < -pad) m.x = W + pad; else if (m.x > W + pad) m.x = -pad;
    if (m.y < -pad) m.y = H + pad; else if (m.y > H + pad) m.y = -pad;
    const tw = 0.65 + 0.35 * Math.sin(t * m.tw + m.ph);        // slow twinkle as it turns in the light
    const px = m.x - mouse.x * 26 * m.z, py = m.y - mouse.y * 18 * m.z;   // parallax: near motes shift more
    ctx.globalAlpha = m.a * tw;
    const d = m.r * 2.4;
    ctx.drawImage(sprite, px - d / 2, py - d / 2, d, d);
  }
  ctx.globalAlpha = 1;
}

resize();
addEventListener('resize', resize);

if (!reduce) {
  addEventListener('pointermove', (e) => { mouse.tx = e.clientX / W - 0.5; mouse.ty = e.clientY / H - 0.5; }, { passive: true });
  let last = performance.now();
  const tick = (now) => {
    const dt = Math.min((now - last) / 1000, 1 / 20);
    last = now;
    draw(dt, now / 1000);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
