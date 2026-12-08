// Scroll animation for the Work page's project cards.
// As a project scrolls into view its card opens like a window (a small rounded rectangle that grows to the full
// card), the screenshot inside zooms out and drifts up into place, the title's letters rise one after another, and
// the description and link fade up after it. When a card scrolls away it shrinks and dims a little, so the next one
// feels like it is coming forward. Progress is smoothed (it eases toward where the scroll puts it) so the motion
// glides rather than tracking the wheel exactly. The page replays the entrance each time Work is opened.
// All the visuals live in css/work.css (html.scroll-fx); this file only measures the scroll and sets custom
// properties on each <article class="project">:
//   --e  entrance (0 closed -> 1 open), eased     --t  title letters (0 -> 1)     --d  description / link (0 -> 1)
//   --m  position while on screen (0 below the fold -> 1 gone above), for the image's slow parallax
//   --x  exit (0 -> 1) as the card leaves the top
// Plain scroll position drives it, nothing is hidden when it is off, and reduced motion skips it entirely.
const root = document.documentElement;
const view = document.getElementById('work-view');
const stage = view && view.querySelector('.work-stage');
const projects = view ? [...view.querySelectorAll('.project')] : [];

if (view && stage && projects.length && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  root.classList.add('scroll-fx', 'fx-ready');             // (index.html already added scroll-fx before first paint)

  // the title, one span per letter (the heading keeps its text for screen readers)
  for (const p of projects) {
    const title = p.querySelector('.p-title');
    if (!title) continue;
    const text = title.textContent;
    title.setAttribute('aria-label', text);
    title.style.setProperty('--cn', Math.max(0, [...text].length - 1));
    title.textContent = '';
    [...text].forEach((ch, i) => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.setAttribute('aria-hidden', 'true');
      s.style.setProperty('--ci', i);
      s.textContent = ch === ' ' ? ' ' : ch;
      title.appendChild(s);
    });
  }

  const items = projects.map((el) => ({
    el, card: el.querySelector('.p-card'), title: el.querySelector('.p-title'),
    after: [...el.querySelectorAll('.p-desc, .p-link')],           // the description and the link share one state
    e: 0, x: 0, m: 0, settled: false, sig: '', off: 0, h: 1,
  }));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (t) => t * t * (3 - 2 * t);

  let running = false, last = 0, hold = 0;                       // hold: the entrance waits until this time

  // Each card's layout position and height, measured once (and again when the layout changes) instead of on every frame:
  // reading them mid-frame, between the style writes, forced the browser to recalculate styles once per card per frame.
  let geomDirty = true;
  function measure() {
    for (const it of items) { it.off = it.card.offsetTop; it.h = it.card.offsetHeight; }
    geomDirty = false;
  }
  function targets(it, stageTop, vh) {                            // (innerHeight forces a layout in Chrome: read it once per frame, not per card)
    const top = stageTop + it.off;                                // layout position: unaffected by the card's own scale
    const h = it.h;
    const span = Math.max(vh * 0.5, 240);
    return {
      e: clamp((vh * 0.97 - top) / span),                         // opens as it rises from the bottom edge
      x: clamp(-top / (h * 0.95)),                                // closes a little as it leaves the top
      m: clamp((vh - top) / (vh + h)),
    };
  }
  // push one card's state into its custom properties (only when it has changed: a card nowhere near the screen costs nothing)
  function write(it) {
    const e = smooth(it.e).toFixed(4), x = smooth(it.x).toFixed(4), m = it.m.toFixed(4);
    const sig = e + '|' + x + '|' + m;
    if (sig !== it.sig) {
      it.sig = sig;
      // Each value goes only on the elements that use it. Custom properties are inherited, so one set on the whole project
      // made the browser restyle every element inside it (the title's letters too) on every frame of a scroll.
      const cs = it.card.style;
      cs.setProperty('--e', e); cs.setProperty('--x', x); cs.setProperty('--m', m);
      const t = smooth(clamp((it.e - 0.3) / 0.7)).toFixed(4);
      if (t !== it.t) { it.t = t; if (it.title) it.title.style.setProperty('--t', t); }
      if (it.title) it.title.style.opacity = (1 - 0.7 * smooth(it.x)).toFixed(3);
      const d = smooth(clamp((it.e - 0.58) / 0.42)).toFixed(4);
      for (const n of it.after) { n.style.setProperty('--d', d); n.style.setProperty('--x', x); }
    }
    const settled = it.e > 0.998 && it.x < 0.002;               // fully open: drop the clip so the focus ring shows
    if (settled !== it.settled) { it.settled = settled; it.el.classList.toggle('settled', settled); }
  }
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const waiting = now < hold;
    let busy = waiting;
    const kE = 1 - Math.exp(-dt * 4.2), kM = 1 - Math.exp(-dt * 7);
    if (geomDirty) measure();
    const stageTop = stage.getBoundingClientRect().top;           // the layout reads of the frame, all before any writes
    const vh = innerHeight;
    for (const it of items) {
      const t = targets(it, stageTop, vh);
      const te = waiting ? 0 : t.e;
      it.e += (te - it.e) * kE;
      it.x += (t.x - it.x) * kM;
      it.m += (t.m - it.m) * kM;
      if (Math.abs(te - it.e) > 0.0008 || Math.abs(t.x - it.x) > 0.0008 || Math.abs(t.m - it.m) > 0.0008) busy = true;
      else { it.e = te; it.x = t.x; it.m = t.m; }
      write(it);
    }
    if (busy && root.classList.contains('is-work')) requestAnimationFrame(frame);
    else running = false;
  }

  function kick() {
    if (running || !root.classList.contains('is-work')) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }

  // every time Work opens, the cards start closed and open once the page has finished appearing
  function replay() {
    // (written to the page right now, not on the next frame: the route can switch inside a rAF callback, and the page
    // would then paint once with the previous visit's open cards before the first frame of ours runs)
    geomDirty = true;                                             // (the page was hidden: measure it afresh)
    for (const it of items) { it.e = 0; it.x = 0; it.m = 0; write(it); }
    // behind the preloader cover nothing should play: wait for it to lift first
    hold = root.classList.contains('is-loading') ? Infinity : performance.now() + 650;
    kick();
  }
  addEventListener('preloader:lift', () => { hold = performance.now() + 350; kick(); });   // the cover is on its way up

  let was = root.classList.contains('is-work');
  new MutationObserver(() => {
    const now = root.classList.contains('is-work');
    if (now && !was) replay();
    was = now;
  }).observe(root, { attributes: true, attributeFilter: ['class'] });

  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', () => { geomDirty = true; kick(); });
  // a card's height changes when its picture arrives (stacked layout) or the text reflows: measure again then
  const ro = new ResizeObserver(() => { geomDirty = true; kick(); });
  items.forEach((it) => ro.observe(it.card));
  if (was) replay();
  else for (const it of items) it.card.style.setProperty('--e', 0);

  // Work's pictures: fetched and decoded in the background once the page has settled (one per idle moment), so opening
  // Work never waits for them and never stutters while they decode. Skipped on Save-Data and slow connections.
  const idle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 4000 }) : setTimeout(fn, 250));
  function warm() {
    const c = navigator.connection;
    if (c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''))) return;
    const imgs = [...view.querySelectorAll('.p-card img')];
    let i = 0;
    const next = () => {
      if (i >= imgs.length) return;
      const img = imgs[i++];
      img.loading = 'eager';
      (img.decode ? img.decode() : Promise.resolve()).catch(() => {}).then(() => idle(next));
    };
    idle(next);
  }
  if (root.classList.contains('is-loading')) addEventListener('preloader:done', () => idle(warm), { once: true });
  else idle(warm);
}

