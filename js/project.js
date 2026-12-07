// Builds a project's case-study page (#project-view) from js/projects.js, and reveals its sections as they scroll into
// view. The page's skeleton (nav bar) lives in index.html; everything in #detail-main is generated here each time a
// project is opened, so a single template serves every project. Styles: css/project.css.
import { PROJECTS } from './projects.js';

const main = document.getElementById('detail-main');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let io = null;

export const projectSlug = () => (location.hash.startsWith('#project-') ? location.hash.slice('#project-'.length) : '');
export const projectBySlug = (slug) => PROJECTS.find((p) => p.slug === slug) || PROJECTS[0];
export const projectTitle = (slug) => `${projectBySlug(slug).title} — Case study — Dasi Michael Mauklo`;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const paras = (list) => list.map((t) => `<p>${esc(t)}</p>`).join('');

// The full-screen viewer for a design: one overlay, built when it is opened and removed when it is closed.
let viewer = null;
function closeViewer() {
  if (!viewer) return;
  const { el, opener } = viewer;
  viewer = null;
  el.remove();
  document.removeEventListener('keydown', onViewerKey);
  window.removeEventListener('hashchange', closeViewer);
  if (opener && opener.focus) opener.focus({ preventScroll: true });
}
function onViewerKey(e) { if (e.key === 'Escape') closeViewer(); }
function openViewer(src, title) {
  if (viewer || !src) return;
  const el = document.createElement('div');
  el.className = 'd-viewer';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', `${title}: the full design`);
  el.innerHTML = `<button type="button" class="d-viewer-x" aria-label="Close full screen"><span aria-hidden="true">✕</span></button>
    <div class="d-viewer-sc"><img src="${esc(src.currentSrc || src.src)}" width="${src.width}" height="${src.height}" alt="${esc(src.alt)}"></div>`;
  const x = el.querySelector('.d-viewer-x');
  x.addEventListener('click', closeViewer);
  document.body.appendChild(el);
  viewer = { el, opener: document.activeElement };
  document.addEventListener('keydown', onViewerKey);
  window.addEventListener('hashchange', closeViewer);
  x.focus({ preventScroll: true });
}

export function renderProject(slug) {
  if (!main) return null;
  const i = Math.max(0, PROJECTS.findIndex((p) => p.slug === slug));
  const p = PROJECTS[i], next = PROJECTS[(i + 1) % PROJECTS.length];
  const im = p.image;
  const img = (extra = '') => `<img src="${im.src}" width="${im.width}" height="${im.height}" alt="${esc(im.alt)}" ${extra}>`;

  main.innerHTML = `
    <div class="d-hero">
      <a class="d-back" href="#work" data-route="work"><span aria-hidden="true">←</span> All work</a>
      <h1 class="d-headline"><span>${esc(p.title)}</span> <span>case study.</span></h1>
      <p class="d-lede">${esc(p.tagline)}</p>
      <dl class="d-meta">${p.meta.map(([k, v]) => `<div><dt class="d-k">${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    </div>

    <figure class="d-cover sr" style="--card: ${p.card}; --ip: ${p.ip}">${img('fetchpriority="high"')}</figure>

    <div class="d-body">
      <section class="d-sec sr"><h2 class="d-h">Overview</h2><div class="d-text">${paras(p.overview)}</div></section>
      <section class="d-sec">
        <h2 class="d-h sr">The approach</h2>
        <ol class="d-points">${p.approach.map(([h, t], n) => `
          <li class="sr" style="--si: ${n}"><span class="d-pn">0${n + 1}</span><h3>${esc(h)}</h3><p>${esc(t)}</p></li>`).join('')}
        </ol>
      </section>

      <section class="d-wide">
        <h2 class="d-h sr">The full design</h2>
        ${p.full && p.full.phone ? `
        <figure class="d-full d-scroll d-phone${p.full.dark ? ' d-dark' : ''} sr" style="--card: ${p.card}">
          <div class="d-device">
            <div class="d-island" aria-hidden="true"></div>
            <div class="d-status" aria-hidden="true"><span>9:41</span></div>
            <div class="d-scroll-in" tabindex="0" role="region" aria-label="${esc(p.title)}: the full mobile page, scrollable">
              <img src="${p.full.src}" width="${p.full.width}" height="${p.full.height}" alt="${esc(p.full.alt)}" loading="lazy">
            </div>
          </div>
          <figcaption class="d-hint" aria-hidden="true"><span class="h-d">Scroll inside the phone ↓</span><span class="h-m">Tap to open full screen</span></figcaption>
        </figure>` : p.full ? `
        <figure class="d-full d-scroll sr" style="--card: ${p.card}">
          <div class="d-scroll-in" tabindex="0" role="region" aria-label="${esc(p.title)}: the full design, scrollable">
            <img src="${p.full.src}" width="${p.full.width}" height="${p.full.height}" alt="${esc(p.full.alt)}" loading="lazy">
          </div>
          <figcaption class="d-hint" aria-hidden="true"><span class="h-d">Scroll inside to see the whole design ↓</span><span class="h-m">Tap to open full screen</span></figcaption>
        </figure>` : `
        <figure class="d-full sr" style="--card: ${p.card}">${img('loading="lazy"')}</figure>`}
        <div class="d-crops">${p.crops.map((c, n) => c.src ? `
          <figure class="d-crop d-shot sr${c.wide ? ' wide' : ''}" style="--card: ${p.card}; --ar: ${c.width} / ${c.height}; --si: ${n}"><img src="${c.src}" width="${c.width}" height="${c.height}" alt="${esc(c.alt || '')}" loading="lazy"></figure>` : `
          <figure class="d-crop sr${c.wide ? ' wide' : ''}" style="--card: ${p.card}; --zx: ${c.x}%; --zy: ${c.y}%; --zs: ${c.zoom}; --si: ${n}">${img('loading="lazy" alt=""')}</figure>`).join('')}
        </div>
      </section>

      <section class="d-sec sr"><h2 class="d-h">The outcome</h2><div class="d-text">${paras(p.outcome)}</div></section>

      <a class="d-next sr" href="#project-${esc(next.slug)}" data-route="project" aria-label="Next project: ${esc(next.title)}">
        <span class="d-next-k">Next project</span>
        <span class="d-next-t">${esc(next.title)}</span>
        <span class="d-next-a" aria-hidden="true">↗</span>
      </a>
      <p class="d-foot">© ${new Date().getFullYear()} Dasi Michael Mauklo</p>
    </div>`;

  // the hint on a scrollable design goes away once it has been scrolled
  main.querySelectorAll('.d-scroll-in').forEach((box) => {
    box.addEventListener('scroll', () => box.parentElement.classList.add('is-scrolled'), { passive: true, once: true });
  });

  // on phones and tablets, tapping the full design opens it full screen (scroll it there, pinch to zoom; ✕, Esc or back closes it)
  const small = matchMedia('(max-width: 1099px)');
  main.querySelectorAll('.d-full').forEach((fig) => {
    fig.addEventListener('click', () => { if (small.matches) openViewer(fig.querySelector('img'), p.title); });
  });

  // sections rise / the screenshots open as they come into view (skipped for reduced motion: everything just shows)
  if (io) io.disconnect();
  if (!reduce && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('sr-fx');
    io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('sr-in'); io.unobserve(e.target); }
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    main.querySelectorAll('.sr').forEach((el) => io.observe(el));
  }
  return p;
}
