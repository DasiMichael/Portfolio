// Preloader: drives the cover in index.html (#preloader, styled in css/preloader.css).
// The percentage follows what has really loaded: the fonts, the head picture, the page itself (window load) and the 3D head
// (main.js announces it with `hero:ready`). It never flashes past: it takes at least MIN_MS, it is eased so it counts up
// smoothly, and a safety timer lifts the cover after MAX_MS whatever happens. When it lifts, `preloader:done` is fired so
// the page's own entrance animations (Work's cards) can wait for it instead of playing out of sight behind the cover.
const root = document.documentElement;
const pl = document.getElementById('preloader');

if (pl && root.classList.contains('is-loading')) {
  // The counter takes at least MIN_MS so it never just blinks past. Shorter on a repeat visit in the same tab/session: nobody needs the full show twice.
  let seen = false;
  try { seen = sessionStorage.getItem('plSeen') === '1'; sessionStorage.setItem('plSeen', '1'); } catch (e) { /* storage blocked: treat as a first visit */ }
  const MIN_MS = seen ? 450 : 900, MAX_MS = 9000;
  const num = document.getElementById('pl-num');
  const fill = pl.querySelector('.pl-bar i');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const t0 = performance.now();

  // what has loaded so far, with how much of the bar each part is worth
  const part = { fonts: [false, 25], head: [false, 25], page: [false, 20], hero: [false, 30] };
  const done = (k) => { part[k][0] = true; };

  // The fonts' stylesheet is loaded without blocking the first paint (index.html), so wait for it before asking for the fonts
  const gf = document.getElementById('gfonts');
  const sheetOk = () => (gf && !gf.sheet ? new Promise((res) => { gf.addEventListener('load', res, { once: true }); gf.addEventListener('error', res, { once: true }); }) : Promise.resolve());
  const fontsOk = () => document.fonts && document.fonts.load
    ? sheetOk().then(() => Promise.all([document.fonts.load('400 1em Ultra'), document.fonts.load('400 1em Inter')])).catch(() => {})
    : Promise.resolve();
  fontsOk().then(() => { done('fonts'); pl.classList.add('pl-ready'); });
  setTimeout(() => pl.classList.add('pl-ready'), 1200);          // never leave the counter hidden

  const img = new Image();
  img.onload = img.onerror = () => done('head');
  img.src = 'assets/head.webp';

  if (document.readyState === 'complete') done('page'); else addEventListener('load', () => done('page'));
  if (window.__heroReady) done('hero'); else addEventListener('hero:ready', () => done('hero'));

  let shown = 0, finished = false, last = t0;
  function finish() {
    if (finished) return;
    finished = true;
    num.textContent = '100';
    fill.style.setProperty('--p', 1);
    setTimeout(() => {
      pl.classList.add('is-done');
      const end = () => {
        root.classList.remove('is-loading');
        dispatchEvent(new Event('preloader:done'));
        pl.remove();
      };
      if (reduce) setTimeout(end, 350); else pl.addEventListener('transitionend', (e) => { if (e.propertyName === 'transform') end(); });
      setTimeout(() => { if (root.classList.contains('is-loading')) end(); }, 1600);   // if transitionend never comes
      dispatchEvent(new Event('preloader:lift'));
    }, 160);                                                       // a beat at 100%
  }

  function tick(now) {
    const dt = Math.min((now - last) / 1000, 0.1); last = now;
    const elapsed = now - t0;
    let target = 0, all = true;
    for (const k in part) { if (part[k][0]) target += part[k][1]; else all = false; }
    // no faster than the minimum time allows; with nothing loaded yet it creeps toward 12% so it never looks stuck
    const paced = Math.min(100, (elapsed / MIN_MS) * 100);
    target = Math.min(all ? 100 : Math.max(target, Math.min(12, elapsed / 60)), paced);
    if (elapsed > MAX_MS) target = 100;
    shown += (target - shown) * (1 - Math.exp(-dt * 7)) + dt * 4;   // eased, and always creeping forward
    shown = Math.min(shown, target);
    const v = Math.round(shown);
    if (String(v) !== num.textContent) num.textContent = v;
    fill.style.setProperty('--p', (shown / 100).toFixed(3));
    if (shown >= 99.4 && target >= 100) finish();
    else requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
