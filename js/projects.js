// The case studies behind the Work page. One entry per project: js/project.js turns an entry into its detail page
// (#project-<slug>). The order here is the order of the Work page, and "Next project" wraps from the last to the first.
//
// THE TEXT BELOW IS A FIRST DRAFT, written from what each design shows. Replace anything that isn't accurate
// (facts, wording, role), and add your own images: `cover` is the screenshot on the Work page's card, `shots` is
// the set shown on the case study (the first is the full design; `crops` zoom into parts of it). A crop is
// { x, y, zoom, wide }: x / y are the point to zoom into (% of the image), zoom is how far in, wide spans both columns.
//
// Fields: slug (the URL), title, tagline (one line, shown beside the headline), card (the colour behind the screenshot),
// ip (the screenshot's top inset on the card, in design units: see css/work.css), meta (small facts beside the headline),
// overview / challenge (paragraphs), approach (3 points), crops, outcome (paragraphs), image (width/height/alt).

export const PROJECTS = [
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
  placeholder(3, '#e4ecdc'),
  placeholder(4, '#f0e0d2'),
  placeholder(5, '#d8e3ee'),
];

// projects 3-5: the same page, with "coming soon" text until their details are added above
function placeholder(n, card) {
  const id = String(n).padStart(2, '0');
  return {
    slug: String(n),
    title: `Project ${id}`,
    tagline: 'Case study coming soon.',
    card, ip: 25,
    image: { src: 'assets/work-placeholder.svg', width: 1440, height: 900, alt: `Project ${id}: screenshot coming soon` },
    meta: [['Role', 'To be added'], ['Type', 'To be added'], ['For', 'To be added'], ['Status', 'Coming soon']],
    overview: ['The story of this project is on its way.'],
    challenge: ['What the project needed to solve will be written up here.'],
    approach: [
      ['The thinking', 'How the problem was approached.'],
      ['The design', 'The key decisions behind the interface.'],
      ['The detail', 'The finishing touches that make it feel right.'],
    ],
    crops: [{ x: 30, y: 30, zoom: 1.8, wide: true }, { x: 75, y: 40, zoom: 1.8 }, { x: 50, y: 85, zoom: 2 }],
    outcome: ['What came of it will be added here.'],
  };
}
