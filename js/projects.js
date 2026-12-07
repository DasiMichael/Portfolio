// The case studies behind the Work page. One entry per project: js/project.js turns an entry into its detail page
// (#project-<slug>). The order here is the order of the Work page, and "Next project" wraps from the last to the first.
//
// THE TEXT BELOW IS A FIRST DRAFT, written from what each design shows. Replace anything that isn't accurate
// (facts, wording, role). Keep it short: this is a designer's portfolio, so the pictures lead. About one sentence for the
// overview and the outcome, and one short line under each approach point (roughly 100 words a project).
//
// Fields: slug (the URL), title, tagline (one line, shown beside the headline), card (the colour behind the screenshot),
// ip (the screenshot's top inset on the card, in design units: see css/work.css), meta (small facts beside the headline),
// overview (paragraph), approach (3 points), outcome (paragraphs),
// image (the cover: src/width/height/alt, also used on the Work page's card).
//
// "The full design" section: either `full` (a tall design, a whole page: it scrolls inside its frame; add `phone: true` to
// hold a mobile page inside a phone) or, when there is no
// `full`, the cover image shown whole. `crops` are the pictures under it: a crop is either { src, width, height, alt, wide }
// (a slice of the design, kept in its own proportions) or { x, y, zoom, wide } (the cover zoomed into: x / y are the point
// to zoom into, in % of the image). `wide` spans both columns.

export const PROJECTS = [
  {
    slug: 'anfani',
    title: 'Anfani',
    tagline: 'Opportunities that fit your goals, in your pocket.',
    card: '#fbe3a0', ip: 25,
    image: { src: 'assets/work-anfani.jpg', width: 1400, height: 875, alt: 'Anfani on three phones: “Find Fellowships That Perfectly Fit Your Goals”, the feature cards and the pricing' },
    meta: [['Role', 'Product and visual design'], ['Type', 'Mobile web app'], ['For', 'Beere Softwares'], ['Platform', 'Mobile web and Android']],
    overview: [
      'An AI-powered platform that matches people with verified scholarships, fellowships and grants, designed for the phone.',
    ],
    approach: [
      ['One promise, up front', 'A single headline and two clear actions: Get Started and Download on Play Store.'],
      ['Six features, six colours', 'Each feature gets its own colour, badge and hand-drawn shape.'],
      ['Plain, honest pricing', 'Free is spelled out. Pro and Enterprise are marked Coming Soon.'],
    ],
    full: { src: 'assets/anfani-full.jpg', width: 780, height: 12364, alt: 'The full Anfani mobile page in light mode, from the hero to the footer', phone: true },
    crops: [
      { src: 'assets/anfani-d1.jpg', width: 1400, height: 700, alt: 'Three phones showing Anfani’s feature cards: Smart Reminder System, AI Support System, Personalized Experience and Verified Opportunity System', wide: true },
      { src: 'assets/anfani-d2.jpg', width: 1400, height: 1050, alt: 'Two phones showing Anfani’s pricing: the Free plan, and the Pro and Enterprise plans marked Coming Soon' },
      { src: 'assets/anfani-d3.jpg', width: 1400, height: 1050, alt: 'Two phones showing Anfani’s Our Features section and its dark footer with sections and socials' },
    ],
    outcome: [
      'A mobile-first front door: one line of promise, six colourful cards and a simple offer. Start free.',
    ],
  },
  {
    slug: 'footfall',
    title: 'Footfall',
    tagline: 'Check the street before you spend a naira.',
    card: '#cdebdb', ip: 25,
    image: { src: 'assets/work-footfall.jpg', width: 1400, height: 875, alt: 'Footfall on three phones: the map of Lagos, the fit score of 52 out of 100 marked Risky with the Demand card, and the street map of rival pharmacies' },
    meta: [['Role', 'Product design and prototype'], ['Type', 'Mobile web app'], ['Market', 'Lagos, Nigeria'], ['Status', 'Prototype']],
    overview: [
      'A mobile web app that scores a business idea against a street in Lagos, before you spend a naira.',
    ],
    approach: [
      ['Three short steps', 'What you’re opening, where, and how much you can put in.'],
      ['One score, five checks', 'Demand, spending power, competition, friction and payback blend into a score out of 100.'],
      ['Show the work', 'Every number is marked as live, field-checked or sample data.'],
    ],
    full: { src: 'assets/footfall-full.jpg', width: 780, height: 2720, alt: 'The full Footfall report: the fit score ring, the verdict, the five check cards and the field-check form', phone: true, dark: true },
    crops: [
      { src: 'assets/footfall-d1.jpg', width: 1400, height: 700, alt: 'Three phones showing Footfall’s three steps: what are you opening, where would you open on a map of Lagos, and how much can you put in', wide: true },
      { src: 'assets/footfall-d2.jpg', width: 1400, height: 1050, alt: 'Two phones showing the Competition and Payback check cards under a fit score of 52 out of 100, marked Risky' },
      { src: 'assets/footfall-d3.jpg', width: 1400, height: 1050, alt: 'Two phones showing Footfall’s details list of nearby pharmacies and the street map with its Rivals, Buyers and Friction layers' },
    ],
    outcome: [
      'A working prototype that tells you in under a minute whether an idea fits a street. Figures are illustrative, not measured.',
    ],
  },
  {
    slug: 'zevib',
    title: 'ZeViB',
    tagline: 'A safer digital world starts with awareness.',
    card: '#f5f2eb', ip: 30,
    image: { src: 'assets/work-zevib.jpg', width: 1800, height: 1108, alt: 'ZeViB website: “Your space. Your rules. Know the signs.”' },
    meta: [['Role', 'Product and visual design'], ['Type', 'Website'], ['For', 'WarAID Foundation'], ['Status', 'In development']],
    overview: [
      'The website for ZeViB, a prevention product from WarAID Foundation that helps young people in Lagos spot online pressure early.',
    ],
    approach: [
      ['Put the reader in control', '“Your space. Your rules.” keeps the tone warm and on their side.'],
      ['A clear path in four steps', 'See the risk, know the signs, break the cycle, build safer communities.'],
      ['A bold, friendly look', 'A black canvas, one confident orange and a hand-drawn illustration.'],
    ],
    crops: [
      { x: 14, y: 42, zoom: 1.9, wide: true },
      { x: 80, y: 60, zoom: 1.85 },
      { x: 55, y: 96, zoom: 2.6 },
    ],
    outcome: [
      'First-stage launch planned for 10 December 2026, with a clear path from the first line into the warning signs.',
    ],
  },
  {
    slug: 'beere',
    title: 'Beere',
    tagline: 'Your digital growth partners.',
    card: '#cfcce3', ip: 25,
    image: { src: 'assets/work-beere.jpg', width: 1440, height: 900, alt: 'Beere website: “Your Digital Growth Partners”' },
    meta: [['Role', 'Web and visual design'], ['Type', 'Website'], ['For', 'Beere'], ['Platform', 'Responsive web']],
    overview: [
      'The website for Beere, a digital growth partner that builds websites for other businesses. It had to show that care at first glance.',
    ],
    approach: [
      ['Say it plainly', 'One headline, one calm line and two actions: start a project or book a call.'],
      ['Show it, don’t claim it', 'Small cards around a phone give proof without crowding the headline.'],
      ['Quiet, confident styling', 'A light canvas, a dark button and one soft lilac accent.'],
    ],
    crops: [
      { x: 50, y: 30, zoom: 1.9, wide: true },
      { x: 50, y: 92, zoom: 2.1 },
      { x: 18, y: 72, zoom: 2.4 },
    ],
    outcome: [
      'One clear story and two obvious next steps: a calm base to grow the site from.',
    ],
  },
  {
    slug: 'qweek',
    title: 'Qweek',
    tagline: 'Instant delivery for your everyday emergencies.',
    card: '#ecd9d4', ip: 25,
    image: { src: 'assets/work-qweek.jpg', width: 1400, height: 875, alt: 'Qweek: a hand holding a phone showing the delivery web app, with the Qweek logo' },
    meta: [['Role', 'Product design and branding'], ['Type', 'Delivery web app'], ['Market', 'London'], ['Palette', 'Red, black, light grey']],
    overview: [
      'A premium same-day delivery service for London. This covers its web app and its brand.',
    ],
    approach: [
      ['Start from the problem', 'Discover, Define, Design, Deliver: from interviews to hi-fi mockups.'],
      ['Book in 60 seconds', 'Two short steps, a live map beside the form and the driver one tap away.'],
      ['A bold, simple identity', 'Qweek Red on Qweek Black, with a K built from forward chevrons.'],
    ],
    full: { src: 'assets/qweek-full.jpg', width: 1400, height: 17892, alt: 'The full Qweek case-study design, from the hero to the brand guidelines' },
    crops: [
      { src: 'assets/qweek-d1.jpg', width: 1400, height: 800, alt: 'Qweek process: Discover, Define, Design and Deliver, each with its tasks and timeline', wide: true },
      { src: 'assets/qweek-d2.jpg', width: 1400, height: 1050, alt: 'Qweek web app on a laptop: the Book Your Delivery page with a map and driver card' },
      { src: 'assets/qweek-d3.jpg', width: 1400, height: 1050, alt: 'Qweek brand colours: Qweek Red, Qweek Black and Qweek Light Grey' },
    ],
    outcome: [
      'A web app and a brand that make the headline believable: a short booking flow and a map you can trust.',
    ],
  },
  {
    slug: 'vlc',
    title: 'VLC 2025',
    tagline: 'A conference site that takes you from the countdown to your ticket.',
    card: '#e6d9f1', ip: 25,
    image: { src: 'assets/work-visionary.jpg', width: 1400, height: 875, alt: 'Visionary Leadership Conference 2025 website: a countdown and “Visions, Leadership & Community Conference 2025”' },
    meta: [['Role', 'Web and visual design'], ['Type', 'Event website'], ['For', 'Visionary Leadership Conference'], ['Dates', '15–16 July 2025']],
    overview: [
      'The event website for the Visionary Leadership Conference 2025, a women’s leadership event: what it is, where, when and how to register.',
    ],
    approach: [
      ['Lead with the date', 'A countdown, the headline and two actions: Register Now and Learn More.'],
      ['Show the people and places', 'Host cities London, Lagos and Accra, then the featured speakers.'],
      ['Make the choice easy', 'Standard, Premium and VIP tickets side by side.'],
    ],
    full: { src: 'assets/visionary-full.jpg', width: 1400, height: 8793, alt: 'The full VLC 2025 event website design, from the hero to the footer' },
    crops: [
      { src: 'assets/visionary-d1.jpg', width: 1400, height: 790, alt: 'VLC 2025 brand: Satoshi typography with plum, black and white colours', wide: true },
      { src: 'assets/visionary-d2.jpg', width: 1400, height: 1050, alt: 'VLC 2025 host cities section with six city cards and dates' },
      { src: 'assets/visionary-d3.jpg', width: 1400, height: 1050, alt: 'VLC 2025 ticket options, Standard, Premium and VIP, and the sponsors strip' },
    ],
    outcome: [
      'One page that carries a visitor from the countdown to a ticket choice.',
    ],
  },
  {
    slug: 'console-ai',
    title: 'Console.AI',
    tagline: 'Verify to trust AI.',
    card: '#d9dce8', ip: 25,
    image: { src: 'assets/work-console.jpg', width: 1400, height: 875, alt: 'Console.AI website shown on a laptop: “Verify to Trust AI”' },
    meta: [['Role', 'Research, user flow, branding and UI'], ['Type', 'AI web app'], ['Format', 'Landing page'], ['Theme', 'Trust and verification']],
    overview: [
      'The website for an AI platform that makes the case for trusting AI only once it has been verified.',
    ],
    approach: [
      ['Lead with the promise', '“Verify to Trust AI” on near-black, with one call to action: Get Started.'],
      ['Name the problem, then answer it', 'A light section lists the new AI threats plainly, then points to solutions.'],
      ['A quiet, technical look', 'Near-black with an indigo glow and a single white button.'],
    ],
    full: { src: 'assets/console-full.jpg', width: 1400, height: 6610, alt: 'The full Console.AI website design, from the hero to the footer' },
    crops: [
      { src: 'assets/console-d1.jpg', width: 1400, height: 700, alt: 'Console.AI visuals: an AI-driven design headline, a call-to-action card and the product on a laptop', wide: true },
      { src: 'assets/console-d2.jpg', width: 1400, height: 1050, alt: 'Console.AI hero: Verify to Trust AI, with the navigation and a Verifiable Computer Verifies section' },
      { src: 'assets/console-d3.jpg', width: 1400, height: 1050, alt: 'Console.AI problem section listing new AI threats, with a View solutions button' },
    ],
    outcome: [
      'A landing page that makes a hard idea easy to follow: the promise, the problem, then the way in.',
    ],
  },
];