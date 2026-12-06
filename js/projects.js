// The case studies behind the Work page. One entry per project: js/project.js turns an entry into its detail page
// (#project-<slug>). The order here is the order of the Work page, and "Next project" wraps from the last to the first.
//
// THE TEXT BELOW IS A FIRST DRAFT, written from what each design shows. Replace anything that isn't accurate
// (facts, wording, role).
//
// Fields: slug (the URL), title, tagline (one line, shown beside the headline), card (the colour behind the screenshot),
// ip (the screenshot's top inset on the card, in design units: see css/work.css), meta (small facts beside the headline),
// overview / challenge (paragraphs), approach (3 points), outcome (paragraphs),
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
    meta: [['Role', 'Product and visual design'], ['Type', 'Mobile web app'], ['By', 'Beere Softwares'], ['Platform', 'Mobile web and Android']],
    overview: [
      'Anfani is an AI-powered matching platform for scholarships, fellowships, grants, internships, accelerators and competitions. Every opportunity is verified, the matching is personalised, and it is free to start. This case study shows it where most of its people will meet it: on a phone.',
    ],
    challenge: [
      'Finding the right opportunity is slow and scattered. Listings sit across dozens of sites, some are out of date, a few are scams, and deadlines slip by unnoticed.',
      'The product had to make that search feel light and trustworthy on a small screen, and get someone from the first headline to the first match without reading a manual.',
    ],
    approach: [
      ['One promise, up front', '“Find Fellowships That Perfectly Fit Your Goals” opens the page, with the highlighted word changing as it types. Two clear actions sit right under it, Get Started and Download on Play Store, so the thumb always has an obvious next move.'],
      ['Six features, six colours', 'Opportunity Discovery, Smart Reminder, AI Support, Personalised Experience, Verified Opportunity and Opportunity Management each get their own colour, an icon badge and a bold hand-drawn shape. The cards stack in a single column, so every one reads as its own idea.'],
      ['Plain, honest pricing', 'Free at $0 a month lists exactly what you get. Pro and Enterprise are marked Coming Soon, with the extras they will add, so nobody has to guess what is paid and what is not.'],
    ],
    full: { src: 'assets/anfani-full.jpg', width: 780, height: 12364, alt: 'The full Anfani mobile page in light mode, from the hero to the footer', phone: true },
    crops: [
      { src: 'assets/anfani-d1.jpg', width: 1400, height: 700, alt: 'Three phones showing Anfani’s feature cards: Smart Reminder System, AI Support System, Personalized Experience and Verified Opportunity System', wide: true },
      { src: 'assets/anfani-d2.jpg', width: 1400, height: 1050, alt: 'Two phones showing Anfani’s pricing: the Free plan, and the Pro and Enterprise plans marked Coming Soon' },
      { src: 'assets/anfani-d3.jpg', width: 1400, height: 1050, alt: 'Two phones showing Anfani’s Our Features section and its dark footer with sections and socials' },
    ],
    outcome: [
      'A mobile-first front door that says what Anfani does in one line, shows the whole product in six colourful cards, and keeps the offer simple: start free, with more on the way.',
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
      'Footfall is a mobile web app that checks a street before a small business spends a naira on it. You pick what you want to open, drop a pin on a map of Lagos, set the cash you can put in, and it scores the idea against that street.',
    ],
    challenge: [
      'Most small shops don’t fail because the owner is lazy. They fail because the idea doesn’t fit the street: who lives there, what they spend each week, who already sells it, and what the road costs to run on.',
      'The app had to turn five hard questions into one answer a first-time shop owner can act on, in three taps, on a phone, with no spreadsheet.',
    ],
    approach: [
      ['Three short steps', 'What are you opening, where, and how much can you put in. Nothing is picked for you, the map starts from your own location, and a step marker shows how far along you are, so the report is never more than three taps away.'],
      ['One score, five checks', 'Demand, spending power, competition, friction and payback blend into a fit score out of 100, drawn as a ring of dots. Each check is a card you swipe through with one big number on it, from purchases a week to how long the cash takes to come back. Payback simply reads “Never” when the numbers don’t work.'],
      ['Show the work', 'Details lists the rows behind each card and marks every number as live from OpenStreetMap, from your own field check, or as sample data. A street map with rivals, buyers and friction layers shows where the pressure is, and you can enter the rivals and rent you saw to re-check.'],
    ],
    full: { src: 'assets/footfall-full.jpg', width: 780, height: 2720, alt: 'The full Footfall report: the fit score ring, the verdict, the five check cards and the field-check form', phone: true, dark: true },
    crops: [
      { src: 'assets/footfall-d1.jpg', width: 1400, height: 700, alt: 'Three phones showing Footfall’s three steps: what are you opening, where would you open on a map of Lagos, and how much can you put in', wide: true },
      { src: 'assets/footfall-d2.jpg', width: 1400, height: 1050, alt: 'Two phones showing the Competition and Payback check cards under a fit score of 52 out of 100, marked Risky' },
      { src: 'assets/footfall-d3.jpg', width: 1400, height: 1050, alt: 'Two phones showing Footfall’s details list of nearby pharmacies and the street map with its Rivals, Buyers and Friction layers' },
    ],
    outcome: [
      'A working prototype that tells a shop owner, in under a minute, whether an idea fits a street and what fits better. It runs on sample data for six Lagos streets with live OpenStreetMap layers on top, so the figures are illustrative, not measured.',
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
      'ZeViB is a prevention product from WarAID Foundation. It helps young people in Lagos recognise online pressure early, and make a safer next move when something doesn’t feel right.',
    ],
    challenge: [
      'Online pressure rarely looks dangerous at first. It arrives in the group chat, the DMs and the new connection, and young people are often left to work out what is okay on their own.',
      'The site had to teach the warning signs without lecturing or frightening anyone, and feel like it belongs to the people it is for.',
    ],
    approach: [
      ['Put the reader in control', 'The headline hands the power back: “Your space. Your rules.” Small notes like “You set the boundaries” and “You deserve to feel safe online” keep the tone warm and on the reader’s side.'],
      ['A clear path in four steps', 'See the risk, know the signs, break the cycle, build safer communities. The same four steps run across the page, so a first-time visitor always knows where they are and what comes next.'],
      ['A bold, friendly look', 'A black canvas with one confident orange, big friendly type, and a hand-drawn illustration of three friends and a phone. It reads as serious about the subject, and light in how it talks about it.'],
    ],
    crops: [
      { x: 14, y: 42, zoom: 1.9, wide: true },
      { x: 80, y: 60, zoom: 1.85 },
      { x: 55, y: 96, zoom: 2.6 },
    ],
    outcome: [
      'The first-stage launch is planned for 10 December 2026. The design gives the team a front door that explains the idea in a sentence, and a clear path from there into the warning signs, with room to grow into the rest of the programme.',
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
      'Beere is a digital growth partner that designs thoughtful websites for other businesses. Its own site had to show that care in the first impression, and make the next step obvious.',
    ],
    challenge: [
      'Agency websites tend to look alike. Beere needed a home page that explains what it does in one line, builds trust quickly, and gives a visitor an easy way to start a project or book a call.',
    ],
    approach: [
      ['Say it plainly', 'A centred headline, “Your Digital Growth Partners”, with one calm line under it. Two actions sit right below: start a project, or book a call. Nothing competes with them.'],
      ['Show it, don’t just claim it', 'Small cards float around a phone: projects shipped, current availability, a performance snapshot, a design in progress. They give the page proof and a little life without crowding the headline.'],
      ['Quiet, confident styling', 'A light, airy canvas with fine grid lines, a dark primary button, and a single soft lilac accent. Generous space lets the words and the product carry the page.'],
    ],
    crops: [
      { x: 50, y: 30, zoom: 1.9, wide: true },
      { x: 50, y: 92, zoom: 2.1 },
      { x: 18, y: 72, zoom: 2.4 },
    ],
    outcome: [
      'The home page gives Beere one clear story and two obvious next steps. It is a calm, confident base to grow the rest of the site from.',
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
      'Qweek is a premium same-day delivery service for individuals and small businesses in London, with no advance booking required. This case study covers its web app: how someone books a courier in about a minute, follows the driver on a map, and how the brand carries through every screen.',
    ],
    challenge: [
      'Sending something urgent is a stressful moment. People want to see the pickup, the drop-off and the driver without working through a long form, and businesses want to book again and again without friction.',
      'The product also needed an identity that feels as quick and dependable as the promise.',
    ],
    approach: [
      ['Start from the problem', 'The work ran through four stages. Discover: user interviews, market research and problem finding. Define: personas, a problem statement and feature prioritisation. Design: branding and wireframes. Deliver: hi-fi mockups and documentation.'],
      ['Book in 60 seconds', 'The headline is the promise: “Book Your Delivery in 60 Seconds”. The booking page is two short steps, pickup and drop-off, then package details, with a live map beside the form and the driver one tap away by message or call.'],
      ['A bold, simple identity', 'Qweek Red (#e02427) on Qweek Black (#0d0e0e) and a soft Light Grey (#f5f5f5), with a K mark built from forward-pointing chevrons. The app stays calm and light; the brand supplies the energy.'],
    ],
    full: { src: 'assets/qweek-full.jpg', width: 1400, height: 17892, alt: 'The full Qweek case-study design, from the hero to the brand guidelines' },
    crops: [
      { src: 'assets/qweek-d1.jpg', width: 1400, height: 800, alt: 'Qweek process: Discover, Define, Design and Deliver, each with its tasks and timeline', wide: true },
      { src: 'assets/qweek-d2.jpg', width: 1400, height: 1050, alt: 'Qweek web app on a laptop: the Book Your Delivery page with a map and driver card' },
      { src: 'assets/qweek-d3.jpg', width: 1400, height: 1050, alt: 'Qweek brand colours: Qweek Red, Qweek Black and Qweek Light Grey' },
    ],
    outcome: [
      'A web app and a brand system that make the headline believable: a short booking flow, a map you can trust, and a red-and-black identity that is easy to recognise.',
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
      'The Visionary Leadership Conference (VLC) 2025 is a women’s leadership event, held across more than one city. This is its event website: where people learn what it is, see where and when it happens, and register.',
    ],
    challenge: [
      'An event site has one job: get the right people to register. It had to build excitement, show the speakers and host cities, and lay out the ticket options clearly, all on one page that feels as professional as the event itself.',
    ],
    approach: [
      ['Lead with the date', 'A countdown to VLC 2025 sits above the headline, “Visions, Leadership & Community Conference 2025”, with two clear actions: Register Now and Learn More. A photo grid of people frames the hero.'],
      ['Show the people and places', 'Host-city cards for London, Lagos and Accra carry the dates and a View Details button, and a Featured Speakers section follows. The navigation covers General, Registration, Applications and Help & Support.'],
      ['Make the choice easy', 'Three tickets, Standard, Premium and VIP, are shown side by side with what each includes, so the differences read at a glance. A sponsors strip closes the page.'],
    ],
    full: { src: 'assets/visionary-full.jpg', width: 1400, height: 8793, alt: 'The full VLC 2025 event website design, from the hero to the footer' },
    crops: [
      { src: 'assets/visionary-d1.jpg', width: 1400, height: 790, alt: 'VLC 2025 brand: Satoshi typography with plum, black and white colours', wide: true },
      { src: 'assets/visionary-d2.jpg', width: 1400, height: 1050, alt: 'VLC 2025 host cities section with six city cards and dates' },
      { src: 'assets/visionary-d3.jpg', width: 1400, height: 1050, alt: 'VLC 2025 ticket options, Standard, Premium and VIP, and the sponsors strip' },
    ],
    outcome: [
      'One event site that carries a visitor from the countdown to a ticket choice. Plum, black and white, set in Satoshi, keep it professional and warm.',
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
      'Console.AI is an AI-powered platform. Its website introduces a verifiable computer for the age of AI agents, and makes the case for trusting AI only once it has been verified.',
    ],
    challenge: [
      'Trust and security in AI is a hard subject to explain quickly. The site had to state the promise in a line, show why the problem is real, and still feel like a product people would want to try.',
    ],
    approach: [
      ['Lead with the promise', '“Verify to Trust AI” sits on a near-black canvas with one calm call to action, Get Started, and a Trusted By row beneath. The section that follows, “Verifiable Computer Verifies”, explains the idea in three steps.'],
      ['Name the problem, then answer it', 'A light section, “New AI Workflows Equal New Threats”, lists the risks plainly: model extraction, backdoors, jailbreaks, hallucination, bias, social engineering and more, with a View solutions button.'],
      ['A quiet, technical look', 'Near-black with an indigo glow, soft purple panels, glassy navigation (Overview, Technologies, Testimonial, Resources) and a single white button. It reads as serious without being cold.'],
    ],
    full: { src: 'assets/console-full.jpg', width: 1400, height: 6610, alt: 'The full Console.AI website design, from the hero to the footer' },
    crops: [
      { src: 'assets/console-d1.jpg', width: 1400, height: 700, alt: 'Console.AI visuals: an AI-driven design headline, a call-to-action card and the product on a laptop', wide: true },
      { src: 'assets/console-d2.jpg', width: 1400, height: 1050, alt: 'Console.AI hero: Verify to Trust AI, with the navigation and a Verifiable Computer Verifies section' },
      { src: 'assets/console-d3.jpg', width: 1400, height: 1050, alt: 'Console.AI problem section listing new AI threats, with a View solutions button' },
    ],
    outcome: [
      'A landing page that makes a hard idea easy to follow: promise first, then the problem, then the way in. The dark, glowing style gives the product a clear identity.',
    ],
  },
];