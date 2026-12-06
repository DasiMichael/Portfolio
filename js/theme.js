// Dark / light theme: the round button (bottom right) flips <html data-theme> and remembers the choice in localStorage.
// The theme is first applied by the small inline script in index.html's <head>, before anything paints, so there is no flash
// of the wrong colours; this module only handles the button. The colours themselves are in css/tokens.css.
// Other scripts that draw their own colours (js/dust.js) listen for the "themechange" event on window.
const root = document.documentElement;
const btn = document.getElementById('theme-toggle');
const meta = document.querySelector('meta[name="theme-color"]');
const COLOR = { dark: '#202020', light: '#ebe9e4' };               // the browser bar's colour, = --bg
let fadeTimer = 0;

export const theme = () => (root.dataset.theme === 'light' ? 'light' : 'dark');

function sync() {
  const t = theme();
  if (meta) meta.setAttribute('content', COLOR[t]);
  if (btn) btn.setAttribute('aria-label', t === 'light' ? 'Switch to dark mode' : 'Switch to light mode');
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
if (btn) btn.addEventListener('click', () => set(theme() === 'light' ? 'dark' : 'light'));

// another tab changed it: follow
addEventListener('storage', (e) => {
  if (e.key === 'theme' && (e.newValue === 'light' || e.newValue === 'dark') && e.newValue !== theme()) {
    root.dataset.theme = e.newValue;
    sync();
    dispatchEvent(new CustomEvent('themechange', { detail: e.newValue }));
  }
});
