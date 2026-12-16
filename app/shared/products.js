// The product family. One catalogue, used by the homepage, the header menu,
// the footer and every product landing page — so a product can never drift
// out of sync between the places it appears.
//
// `kind` is the project type a "Start your build" button on that page
// creates: 'agent', 'website' or 'both'.

export const PRODUCTS = [
  {
    id: 'receptionist',
    title: 'A phone that answers',
    to: '/ai-receptionist-builder',
    label: 'AI Receptionist Builder',
    short: 'Receptionists',
    accent: '#31c8df',
    kind: 'agent',
    blurb: 'A phone agent that answers, books, and takes messages — 24/7.',
    description:
      'A voice agent for a business phone. You describe the business, Irie AI writes the prompt, picks a voice, wires the tools, and hands you a number that answers.',
    points: [
      'Answers calls day and night',
      'Books, reschedules and cancels',
      'Takes messages and routes emergencies',
    ],
    cta: 'Build a receptionist',
  },
  {
    id: 'website',
    title: 'A site, written for you',
    to: '/ai-website-builder',
    label: 'AI Website Builder',
    short: 'Websites',
    accent: '#167e6c',
    kind: 'website',
    blurb: 'A one-page site, written from the business’s real details.',
    description:
      'A polished one-page website for a local business. Irie AI researches it, picks a template, writes every section, and publishes it on its own link.',
    points: ['One polished page', 'Real details, never invented reviews', 'Host it with us or download it'],
    cta: 'Build a website',
  },
  {
    id: 'talking',
    title: 'A site that answers back',
    to: '/talking-websites',
    label: 'Talking Websites',
    short: 'Talking websites',
    accent: '#7c5cff',
    kind: 'both',
    blurb: 'A website whose visitors can press Talk and be answered.',
    description:
      'A website with a receptionist attached. Visitors press Talk on the page, ask a question, and book — without leaving the site.',
    points: ['Talk button on every page', 'Same voice and knowledge', 'Book without leaving the site'],
    cta: 'Build a talking site',
  },
  {
    id: 'retell',
    title: 'Built in your Retell account',
    to: '/retell-ai-builder',
    label: 'Retell AI Builder',
    short: 'Retell AI Builder',
    accent: '#d97706',
    kind: 'agent',
    blurb: 'The agent, built inside your own Retell AI account.',
    description:
      'Everything the receptionist builder does, with the finished agent landing in your Retell dashboard. You keep the numbers, the logs, and the billing.',
    points: ['Prompt, voice and tools wired', 'Built in your own Retell account', 'You keep the numbers and logs'],
    cta: 'Build on Retell',
  },
  {
    id: 'integrations',
    title: 'Choose your providers',
    to: '/integrations',
    label: 'Integrations',
    short: 'Integrations',
    accent: '#156d95',
    kind: 'agent',
    blurb: 'Connect Retell for calls and Cal.com for bookings.',
    description:
      'Choose a model for writing and design, test a voice in Retell and link a Cal.com event when you are ready for bookings.',
    points: ['Booking and scheduling', 'Retell call history', 'Model and media providers'],
    cta: 'See the integrations',
  },
];

export const productById = (id) => PRODUCTS.find((p) => p.id === id) || null;

// The build entry point for a product — a signup link that carries the
// product's kind so the builder opens in the right mode.
export const buildLink = (product, extra = '') =>
  `/signup?kind=${product.kind}${extra ? `&${extra}` : ''}`;
