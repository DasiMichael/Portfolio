// Dark / light theme. The site follows the visitor's system setting (prefers-color-scheme), live: if their device flips between
// light and dark, so does the site. The switch (the round button, or the pill inside the phone menu) overrides that: the choice
// is remembered in localStorage and from then on wins over the system.
// The theme is first applied by the small inline script in index.html's <head>, before anything paints, so there is no flash
// of the wrong colours; this module handles the switch and the live following. The colours themselves are in css/tokens.css.
// Other scripts that draw their own colours (js/dust.js) listen for the "themechange" event on window.
const root = document.documentElement;
const btns = [...document.querySelectorAll('[data-theme-toggle]')];   // the round button, and the one inside the phone menu
const meta = document.querySelector('meta[name="theme-color"]');
const COLOR = { dark: '#202020', light: '#ebe9e4' };               // the browser bar's colour, = --bg
const system = window.matchMedia ? matchMedia('(prefers-color-scheme: light)') : null;
let fadeTimer = 0;

export const theme = () => (root.dataset.theme === 'light' ? 'light' : 'dark');
const systemNow = () => (window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');   // asked fresh each time, never a stale answer
// The visitor's own choice, if they made one AND the system setting is still what it was then ('themeSys'). If the system has
// changed since (they turned dark mode on or off on their device), the old choice is dropped and the system wins again.
const chosen = () => {
  try {
    const t = localStorage.getItem('theme');
    if (t !== 'light' && t !== 'dark') return null;
    if (localStorage.getItem('themeSys') !== systemNow()) { localStorage.removeItem('theme'); localStorage.removeItem('themeSys'); return null; }
    return t;
  } catch (e) { return null; }
};

function sync() {
  const t = theme();
  if (meta) meta.setAttribute('content', COLOR[t]);
  const label = t === 'light' ? 'Switch to dark mode' : 'Switch to light mode';
  for (const b of btns) {
    b.setAttribute('aria-label', label);
    const txt = b.querySelector('.menu-theme-label');
    if (txt) txt.textContent = t === 'light' ? 'Dark mode' : 'Light mode';
  }
}

// show theme t (with a short cross-fade of the colours); `remember` stores it as the visitor's own choice
function apply(t, remember) {
  if (remember) { try { localStorage.setItem('themeSys', systemNow()); localStorage.setItem('theme', t); } catch (e) { /* private mode: the choice just isn't remembered */ } }
  if (t === theme()) { sync(); return; }
  root.classList.add('theme-anim');
  clearTimeout(fadeTimer);
  fadeTimer = setTimeout(() => root.classList.remove('theme-anim'), 450);
  root.dataset.theme = t;
  sync();
  dispatchEvent(new CustomEvent('themechange', { detail: t }));
}

sync();
for (const b of btns) b.addEventListener('click', () => apply(theme() === 'light' ? 'dark' : 'light', true));

// the system setting changed: follow it, unless the visitor has chosen for themselves
const onSystem = () => { if (system && !chosen()) apply(systemNow(), false); };
if (system) { if (system.addEventListener) system.addEventListener('change', onSystem); else if (system.addListener) system.addListener(onSystem); }
// Not every browser announces the change while the page is in the background (iPhone Safari / Chrome often wait, or never
// say), so also look again whenever the page comes back to the front. Cheap: it only acts when the answer differs.
document.addEventListener('visibilitychange', () => { if (!document.hidden) onSystem(); });
addEventListener('focus', onSystem);
addEventListener('pageshow', onSystem);

// another tab changed the choice: follow
addEventListener('storage', (e) => {
  if (e.key === 'theme' && (e.newValue === 'light' || e.newValue === 'dark')) apply(e.newValue, false);
});
