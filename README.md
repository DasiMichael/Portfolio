# Portfolio — Hero

Page 1 of the portfolio: chrome head that looks at the cursor, plus an "About Me" button that sits under the text and stays put. When the pointer comes within 240px of the button, liquid-metal symbiote tendrils (`js/symbiote.js`) melt out of the button's own face and reach for the pointer, which turns into a white pointing hand with a dark outline. Each strand takes the colour of the part of the button it grows from (read from the button's SVG artwork, `color: 'auto'`). Once they have hold, the strands drag the hand toward the button (the real pointer can't be moved, so the hand is drawn by the script and the system cursor is hidden while it is near; `drag`, `dragReach`, `dragSpeed`); a click while the hand rests on the button presses the button. Leave the zone and the hand is flung back to the pointer. Strands bow and sway while loose, go taut and thin as the hand pulls away, snap past a stretch limit (or when the pointer leaves) and whip back into the button; some have thin side-filaments. `symbiote.js` is a standalone module: `attachSymbiote(anyButton, options)` draws on its own canvas placed just above the button and only reads the button's bounding box (and its `<svg>` for colour), so it drops onto any button; the options (max strands, proximity radius, max stretch, slack, wave, snap speed, colour, melt, layer, colorAt, drag, ...) are listed with comments in `DEFAULTS` at the top of the file and can be changed live through the returned `config`. Skipped for touch and reduced motion. On touch screens (`@media (hover: none)`, end of the pill section in `css/style.css`) the button calls for a tap itself instead: it breathes (scale and brightness) and sends two chrome rings outward in turn, every 2.6s, starting once the preloader has lifted and only while Home is showing; reduced motion keeps it still. About's "My works" button does the same (only while About is showing), and the round menu button pulses for four beats each time a page appears, then rests, because it stays fixed over the text people are reading. `pillFollowsCursor` in `CFG` (`js/main.js`) switches on the old behaviour instead: the button chases the cursor, tethered to the head by liquid metal.

## Run it

No Node or Python needed. From this folder:

    powershell -NoProfile -ExecutionPolicy Bypass -File serve.ps1

then open http://localhost:5173 (it has to be served, not opened as a file,
because WebGL can't load textures from file://). Adding `?still` to the URL
freezes the head's idle sway, which is handy for comparing against the design.

To open it on your phone (same Wi-Fi), run it from an Administrator PowerShell with `-Lan` added; it prints the address to type into the phone's browser.

## Files

- `css/tokens.css`: the design tokens, linked first: colours (`--bg`, `--ink`, `--body`, `--tag`, `--mute`, `--dim`, `--foot`),
  the two font stacks (`--font-head` Ultra, `--font-body` Inter), the two easings (`--ease-out`, `--ease-spring`) and the
  1728-frame unit (`--frame-u`, which each page sets as its `--u`). Change a value there and it changes on every page.
  It holds two colour sets: dark (default) and `:root[data-theme="light"]` (warm paper, `--bg: #ebe9e4`).
- iPhone / WebKit notes (Safari and Chrome on iOS both use WebKit). The window must be what scrolls: `body { overflow-x: hidden }`
  with `height: 100%` made WebKit turn the body into its own scroll box (`scrollY` stuck at 0, so Work's scroll animation and the
  case-study reveals never ran, and the address bar couldn't collapse), so body uses `overflow-x: clip` and `min-height` instead
  (css/style.css, css/about.css). The fixed layers that hold canvases (`.hero`, `#dust`) are `100lvh` tall, the largest the viewport
  gets, so the address bar sliding away doesn't resize the WebGL canvas or re-scatter the dust. `-webkit-text-size-adjust: 100%`
  stops iOS inflating text in landscape. To test without a phone: `npx playwright install webkit`, then open the site with
  `devices['iPhone 13']` (the check that found the scroll bug was `window.scrollTo(0, 900)` followed by reading `scrollY`).
- Dark / light mode (`css/theme.css`, `js/theme.js`, the round chrome button at the end of `index.html`, bottom right on every
  desktop page; on phones it is top right on Home only, and on the other pages the same switch lives inside the open menu as a
  quiet "Light mode / Dark mode" pill, `.menu-theme`, so it doesn't compete with the menu button; every `[data-theme-toggle]`
  button is wired by `js/theme.js`): `<html data-theme="dark|light">` picks the token set. An inline script in `<head>` sets it before first paint, so nothing
  flashes: from `localStorage.theme` if the visitor has used the switch, otherwise from the system setting
  (`prefers-color-scheme`; dark if that can't be read). `js/theme.js` keeps following the system live (a device that flips
  between light and dark at sunset flips the site). The switch overrides the system, and the choice is remembered
  (`localStorage.theme`) together with the system setting at that moment (`themeSys`): the choice only counts while the system
  is still set that way, so turning dark mode on or off on the device hands control back to the system (to forget a choice by
  hand: remove both keys). The button flips it, updates
  `<meta name="theme-color">`, cross-fades the colours (`html.theme-anim`, skipped for reduced motion) and fires a
  `themechange` event, which `js/dust.js` uses to recolour its motes (pale on charcoal, dark on paper). The chrome buttons,
  the phone mockups and the project cards keep their own colours in both themes; so that their labels stay readable
  the pill / "My works" label, the burger bars and the "Scroll inside" chip are fixed white instead of `--ink`. New CSS should
  use tokens (`--ink`, `--tag`, `--rule`, ...) rather than literal greys, or it will look wrong in one theme.
- `index.html`, `css/style.css`: the page. Everything sits on the 1728x1117 design
  frame and scales with `--u` (one design unit in px).
- `js/main.js`: Three.js scene. The head is relief-mapped from the PNG's silhouette and
  leans toward the pointer. The goo is procedural: 32 hairline filaments (`N_FIL`, no thick trunk) that swing out from the head and grip the button from every side, along a spring-driven curve, chrome at the root (matching the head) fading to black symbiote. It is sticky: pulled strands go taut and thin, neck down, then snap one by one (each at its own stretch, `br` in `STRANDS`), recoil into the head and the button with a bead on the broken ends, and regrow when the button comes back.
- Preloader (`css/preloader.css`, `js/preloader.js`, markup at the top of `<body>` in `index.html`): on every full page load a charcoal cover shows the name, "Product designer" and a big percentage with a chrome progress line. The percentage follows real loading (fonts 25, head picture 25, page load 20, the 3D head 30; `main.js` announces it with `hero:ready`), takes at least 0.9s (`MIN_MS`; 0.45s on a repeat visit in the same tab, remembered in `sessionStorage.plSeen`) so it never flashes past, and lifts like a curtain with a rounded lower edge. A safety timer lifts it after 9s, and an inline script in `<head>` removes it after 10s if the script never runs. `html.is-loading` is set before first paint (and locks scrolling); `preloader:lift` / `preloader:done` events let Work's card animation wait until the cover is on its way up. Reduced motion: a plain fade.
- Loading: `assets/head.webp` is preloaded and shown at once as the static fallback (`.fb-head`); `boot()` in `js/main.js` draws the first 3D frame and only then swaps the fallback for the canvas in a single frame (no crossfade, which showed a ghosted, half-transparent double head).
- Performance (what makes it load fast and scroll smoothly; keep these when you change things):
  - Images are WebP (`assets/*.webp`, about half the bytes of the old JPG/PNG at the same look). The one exception is
    `assets/qweek-full.jpg`: that design is 17,892 px tall and WebP can't be taller than 16,383 px. To convert new images,
    use quality 86 (the head: 92 with `alpha_quality=100`, because the 3D relief is built from its alpha) and keep every side under 16,383 px.
  - `index.html` `<head>` starts the slow things early: `preconnect` to Google Fonts and jsDelivr, `preload` of `assets/head.webp`,
    `modulepreload` of three.js and the modules `main.js` imports (so they download in parallel instead of one after another),
    and the font stylesheet is non-blocking (`media="print"` swapped to `all` on load, with a `<noscript>` fallback). The
    preloader waits for that stylesheet (`sheetOk()` in `js/preloader.js`), so the page still doesn't show unstyled text.
    three.js is the `.min.js` build. If you add a module that `main.js` imports, add its `modulepreload` too.
  - `vercel.json` sets cache headers: `/assets/*` for 30 days (they only change with a new filename), `/js/*` and `/css/*` for
    5 minutes with stale-while-revalidate, so a deploy shows up quickly but repeat visits don't re-download.
  - Work's scroll animation (`js/work.js`) is written not to force layout: card positions and heights are measured once
    (`measure()`, redone on resize and when a card's size changes), never read inside the animation loop; custom properties
    are set on the card / title / description they drive, not on the shared wrapper (they inherit, so setting them high up
    restyles the whole subtree every frame), and only when their value changed. `warm()` fetches and decodes the Work covers
    one at a time while the browser is idle (not on Save-Data or 2g), so the first scroll through Work doesn't decode images.
  - Case-study images use `decoding="async"` (the tall frames are decoded off the main thread, which is what used to freeze
    scrolling) and everything below the first screen is `loading="lazy"`.
  - Measured on this machine against the previous version, throttled to a 4x slower CPU and a 4G connection: first paint
    ~2.0s -> ~1.2s, fully loaded ~6.2s -> ~3.2s, transferred 3.1 MB -> 1.5 MB on first load; on a throttled phone profile
    the largest paint went from 13.2s to 3.7s. Scrolling Work on the 4x phone profile: frames over 34 ms went from 26 to 6.
    The remaining heavy moment is the first build of the 3D head (relief map, shader compile), which runs behind the preloader.
- SEO (`<head>` of `index.html`, `robots.txt`, `sitemap.xml`, `og-image.jpg`): title and description carry the name and what you design; `canonical`
  points at `https://www.michael-folio.site/`; Open Graph and Twitter tags give link previews (`og-image.jpg`, 1200x630, made from the head and the name:
  re-make it if the name or tagline changes); a JSON-LD `Person` + `WebSite` block says who the site is about (`sameAs` lists Behance, LinkedIn and X). Home has the only `<h1>`; About, Work and Contact headlines are `<h2>` (styled by class, so they look the same). Search engines
  ignore everything after `#`, so About, Work and the case studies are not indexed on their own, and the sitemap lists only the home page; giving each
  case study a real address (a prerendered page per project) is the next step if you want them to rank. After a deploy, submit the sitemap in Google Search Console.
- Eyes: the irises are part of `assets/head.webp`, so `HEAD_FRAG` slides the picture a few pixels inside each eye
  opening toward the gaze (`uGaze`, set in `updateHead`; fades to nothing at the lids). The eyes follow the cursor a touch
  ahead of the head and wander lazily when it is idle. Strength: the `.0092, .0038` pair in `eyeShift`.
- Dusty charcoal background (all pages), kept faint: `body::before` in `css/style.css` is a sparse speckled grain (an inline
  SVG noise tile, `--grain` in `css/tokens.css`; strength = the `1.1 0 0 0 -.74` alpha row) plus a faint haze and a vignette
  (`--haze`, `--vignette`; light mode swaps them for dark specks on paper); `js/dust.js` drifts ~30-90
  tiny motes over it on a canvas behind the hero (`#dust`). They twinkle and shift slightly with the pointer. On desktop
  the cursor parts the dust, drags it along a little when it moves and lights the motes it passes; on touch screens a
  finger does the same and a tap puffs the dust outward. Reduced motion: still, no reaction.
- Blink: every 7 seconds (`BLINK_EVERY` in `js/main.js`; first blink about 2.5s after load) the head blinks: `uBlink` in `HEAD_FRAG` brings only the upper eyelid down over each eye (a thin band of skin above the opening is squeezed down with it and the eye is squashed into the closing gap; the brows and the rest of the face don't move), 70 ms shut, 120 ms open. Skipped for reduced motion; `?blink=1` holds the eyes shut for debugging.
- Touch: the head is a trackball. A finger that starts on the head and drags (in a circle, if you like) turns it up to
  30 deg / 19 deg (`DRAG` in `js/main.js`, the eyes follow) while it stays exactly in place, and it eases back on release.
  That touch doesn't scroll the page; touches elsewhere do.
- `css/about.css`: page 2, "Behind the chrome." (from `Behind the chrome.pdf`). It is a second *view* inside
  `index.html` (`#about-view`), not a separate document, so the one 3D head is shared by both views.
  On desktop (1100px and up) it sits on a 1728x1302 design frame scaled with `--u`
  (positions measured from the PDF); below that it becomes a stacked flow. The portrait `<img id="head">` is only
  the head's footprint (and the no-WebGL fallback): the live 3D head is positioned on it every frame, so it
  scrolls with the page and keeps looking at the cursor. URL: `#about` (Back/Forward and direct links work);
  `about.html` just redirects to `index.html#about`.
- Home <-> About transition (`startTransition` in `js/main.js`): clicking "About Me" scales the
  3D head down into the About portrait's slot and scales the two title words into the About headline's two lines
  while they delete and retype themselves ("Product" -> "Behind", "Designer" -> "the chrome."). Targets are measured
  from the About layout in the DOM, so it works at every window size. Then the rest of the page fades in (0.6s) while
  the typed words hold the headline's place, so there is no jump. The head never changes: it just stays where the
  animation left it. The name link / Back button run it in reverse. Reduced motion switches views instantly.
  Timings are in `XF` / `XF_LINES`; `/?xf=0.8` freezes the transition at 0.8s for debugging (click the button).
- `css/work.css`: page 3, "Made to mean something." (from `work section.pdf`), also a view inside `index.html`
  (`#work-view`, URL `#work`, reached from the About page's nav). Same technique as About: a 1728-wide frame (552 + 1000 per project tall) scaled
  by `--u` on desktop (every text box placed from the PDF's measured ink boxes), a stacked flow under 1100px. The five
  project cards are `.project` blocks (each is the first shifted down by 1000 via `--y`; `--n` in `.work-stage` is the count; `--card` is the card colour, `--ip` the
  screenshot's inset). Work has no shared element with the other views, so it crossfades (`fadeTo` in `js/main.js`);
  the 3D layer is hidden and stops drawing while Work is showing. Each card links to its case study (`#project-…`).
  Scroll animation (`js/work.js` + the end of `work.css`): each project card opens like a window as it scrolls in (a clip-path that grows
  to the full card), its screenshot zooms out and drifts up, the title's letters rise one by one, and the description and link
  fade up; as a card leaves the top it shrinks and dims. Progress is eased toward the scroll position so it glides, it replays
  every time Work opens, and it is skipped for reduced motion (everything is simply shown). The `scroll-fx` class is set by the inline script in the `<head>` (before first paint, so a direct load of `#work` never flashes the cards fully open before they close); `work.js` adds `fx-ready`, and if that hasn't appeared after 5s the class is removed so the page is simply shown.
  Screenshots: `assets/work-zevib.webp`, `assets/work-beere.webp` (top of each design, 2000 px wide, rendered from the supplied PDFs; the same PDFs give `zevib-full.webp`, `beere-full.webp` and the `-d1/-d2/-d3` browser mockups); `assets/work-qweek.webp`, `assets/work-visionary.webp`, `assets/work-console.webp` (top crops of the Behance designs); `assets/work-anfani.webp` (three light-mode phone screens of anfani.app on a yellow card, composed from live captures).
- Case studies (`css/project.css`, `js/project.js`, `js/projects.js`): every project on Work opens its own page, `#project-<slug>`
  (`#project-anfani` first, then `#project-footfall`, `#project-zevib`, `#project-beere`, `#project-qweek`, `#project-vlc`, `#project-console-ai`; the order is the order in `projects.js`), reached from the card, title link or "Explore project". One template
  serves all of them: `projects.js` holds each project's text and screenshots, `project.js` builds the page into `#detail-main`.
  The top uses the Work page's frame (headline "<Title> case study." on the left, the one-line summary and four facts on the
  right), then the cover card, Overview, The approach (three points), The full design (a tall design scrolls inside its frame, then
  detail slices), and a "Next project" band that wraps round. Sections rise as they scroll in and the
  screenshots open like a window (`html.sr-fx`, skipped for reduced motion). Work <-> a case study <-> About / Contact use the
  same morph as the other inner pages (the headline retypes into "<Title> case study."); one project to the next is a crossfade.
  **The text is a first draft written from what each design shows; check it and replace anything that isn't accurate.** To add
  a project: add an entry to `projects.js`, add its card to Work in `index.html` (a new `.project` with the next `--y`, and bump
  `--n` in `work.css`), and put its screenshot in `assets/`. The three Behance projects (Qweek, VLC 2025, Console.AI) use `full` (the whole long design in a frame that scrolls inside the page) and `crops` with `src` (slices kept in their own proportions): see the header of `projects.js`, and `assets/<name>-full.webp`, `-d1/2/3.webp`.
  **Footfall** (`assets/work-footfall.webp`, `footfall-full.webp`, `footfall-d1/2/3.webp`) is captured from the local prototype at `http://localhost:5181` (step screens, the report, details and street map) and uses the same phone frame with `dark: true` (black status strip).
  **Anfani is the mobile showcase:** its `full` has `phone: true`, so the scrolling design (`assets/anfani-full.webp`, a 390px-wide light-mode capture at 2x, stitched from viewport shots) sits inside a drawn phone (`.d-device` in `project.css`), and its cover and slices (`anfani-d1/2/3.webp`) are phone mockups on coloured backgrounds.
- `css/contact.css`: page 4, "Let's make something good." (no PDF, so designed in the same system). A view inside `index.html`
  (`#contact-view`, URL `#contact`, reached from every page's nav); 1728x960 frame on
  desktop, stacked under 1100px. Headline on the left, intro + email + links on the right (like Work), and a centred footer
  that is part of the page: the live 3D head sits on its avatar `<img id="contact-head">` the way it does on About (it
  looks at the cursor, and on touch screens it can be dragged around). Edit the address (currently dasimichael2002@gmail.com) in the `mailto:` link in
  `index.html`; Behance links to behance.net/dasimichael; LinkedIn is linkedin.com/in/dasi-michael and X is x.com/Mauklo_Dasi (the same three profiles are in the JSON-LD `sameAs` in `<head>`). There is no contact form.
- Mobile menu (`css/menu.css`, `js/menu.js`, markup at the end of `index.html`): below 1100px the inline nav on About / Work /
  Contact is replaced by a chrome hamburger button (fixed, top right). Opening it floods the screen as liquid: a chrome-edged
  blob swells out of the button, a dark one follows and fills the screen, then the links (Home, About, Work, Contact) rise
  in one by one; the button's three bars are goo-filtered (`#goo`) so they melt into an X. Closes with the button, Escape,
  or a link (the menu folds away first, then the page transition plays); the page doesn't scroll while it is open.
- Page transition between the inner pages (About / Work / Contact): `morphTo` / `stepMorph` in `js/main.js`, the same kind of
  morph as Home <-> About. The old headline's two lines (clones) glide to where the new page's headline sits, deleting and
  retyping themselves into its words (typing speed is scaled to the length of the words); the 3D head glides from one page's
  slot to the other's (About <-> Contact) or shrinks and fades away / grows back in (Work has no head); the rest of the old page
  fades while it happens, then the views swap in one frame and the new page's content rises in. The nav bar stays put. The new
  page's headline and slot are measured from its own layout (shown invisibly for a moment), and the page scrolls to the top
  first if needed. Timings: `MX` (about 1.6s). Home <-> About / Work use their own transitions.- Routing (`go`, `showRoute` in `js/main.js`): any `<a data-route="home|about|work">` pushes a history entry and switches
  view; Back/Forward and direct `#about` / `#work` links work. Other `#…` links are inert placeholders.
- `assets/head.webp`: extracted from `portfolo pdf.pdf` (the About page reuses the same image).

## Tuning (top of `js/main.js`, `CFG`)

`maxYaw` / `maxPitch` (how far the head turns), `headOmega` (turn speed),
`relief` (3D depth), `pillOmega` (how fast the button glides; lower = lazier).

