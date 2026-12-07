// Dark / light theme: the round button (bottom right) flips <html data-theme> and remembers the choice in localStorage.
// The theme is first applied by the small inline script in index.html's <head>, before anything paints, so there is no flash
// of the wrong colours; this module only handles the button. The colours themselves are in css/tokens.css.
// Other scripts that draw their own colours (js/dust.js) listen for the "themechange" event on window.
const root = document.documentElement;
const btns = [...document.querySelectorAll('[data-theme-toggle]')];   // the round button, and the one inside the phone menu
const meta = document.querySelector('meta[name="theme-color"]');
const COLOR = { dark: '#202020', light: '#ebe9e4' };               // the browser bar's colour, = --bg
let fadeTimer = 0;

export const theme = () => (root.dataset.theme === 'light' ? 'light' : 'dark');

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

function set(t) {
  root.classList.add('theme-anim');                                 // cross-fade the colours for a moment
  clearTimeout(fadeTimer);
  fadeTimer = setTimeout(() => root.classList.remove('theme-anim'), 450);
  root.dataset.theme = t;
  try { localStorage.setItem('theme', t); } catch (e) { /* private mode: the choice just isn't remembered */ }
  sync();
  dispatchEvent(new CustomEvent('themechange', { detail: t }));
}

sync();
for (const b of btns) b.addEventListener('click', () => set(theme() === 'light' ? 'dark' : 'light'));

// another tab changed it: follow
addEventListener('storage', (e) => {
  if (e.key === 'theme' && (e.newValue === 'light' || e.newValue === 'dark') && e.newValue !== theme()) {
    root.dataset.theme = e.newValue;
    sync();
    dispatchEvent(new CustomEvent('themechange', { detail: e.newValue }));
  }
});
