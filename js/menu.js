// Mobile menu (see css/menu.css): opens and closes the full-screen menu behind the hamburger button.
const burger = document.getElementById('burger');
const menu = document.getElementById('menu');

if (burger && menu) {
  const root = document.documentElement;
  const links = [...menu.querySelectorAll('.menu-nav a')];
  links.forEach((a, i) => a.style.setProperty('--i', i));
  const narrow = matchMedia('(max-width: 1099px)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let isOpen = false, goTimer = 0;

  const currentRoute = () => (location.hash === '#about' ? 'about' : location.hash === '#work' ? 'work' : location.hash === '#contact' ? 'contact' : location.hash.startsWith('#project-') ? 'work' : 'home');

  function setOpen(v, quick = false) {
    if (v === isOpen) return;
    isOpen = v;
    if (v) {
      // the flood starts at the button and has to reach the farthest corner
      const r = burger.getBoundingClientRect();
      const bx = r.left + r.width / 2, by = r.top + r.height / 2;
      menu.style.setProperty('--bx', bx + 'px');
      menu.style.setProperty('--by', by + 'px');
      menu.style.setProperty('--R', Math.hypot(Math.max(bx, innerWidth - bx), Math.max(by, innerHeight - by)) + 24 + 'px');
      const cur = currentRoute();
      links.forEach((a) => { if (a.dataset.route === cur) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    }
    menu.classList.toggle('quick', quick);
    menu.classList.toggle('open', v);
    root.classList.toggle('menu-open', v);
    burger.setAttribute('aria-expanded', String(v));
    burger.setAttribute('aria-label', v ? 'Close menu' : 'Menu');
    menu.setAttribute('aria-hidden', String(!v));
    menu.inert = !v;
    if (v) setTimeout(() => { if (isOpen) links[0].focus({ preventScroll: true }); }, reduce ? 0 : 450);
    else burger.focus({ preventScroll: true });
  }

  menu.inert = true;
  burger.addEventListener('click', () => setOpen(!isOpen));

  // a link: fold the menu away first, then follow it, so the page transition isn't played underneath a menu
  menu.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a) return;
    if (a.dataset.viaMenu) { delete a.dataset.viaMenu; return; }      // the re-sent click: let main.js route it
    e.preventDefault();
    e.stopPropagation();
    setOpen(false, true);
    clearTimeout(goTimer);
    goTimer = setTimeout(() => { a.dataset.viaMenu = '1'; a.click(); }, reduce ? 0 : 300);
  });

  addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen) setOpen(false); });
  addEventListener('popstate', () => setOpen(false, true));
  narrow.addEventListener('change', () => { if (!narrow.matches) setOpen(false, true); });
}