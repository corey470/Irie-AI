// Template showcase — the ten finished sites the builder shows before
// anyone signs up. Each one is a real template in shared/templates.js
// rendered against a demo business, so the preview is the generator
// itself rather than a picture of it.
//
// `poster` and `loop` are the tiles used on the homepage and in the
// projects shelf. `preview` is the route for the full-page demo.

import { buildSite } from './generate.js';

export const SHOWCASE = [
  {
    id: 'mono',
    templateId: 'mono',
    title: 'Modular home builder',
    kind: 'website',
    poster: '/showcase/mono.jpg',
    loop: '/showcase/mono.mp4',
    business: {
      name: 'Fold & Frame',
      industry: 'studio',
      city: 'Denver',
      phone: '(303) 555-0164',
      email: 'hello@foldandframe.com',
      headline: 'Homes drawn off-site, finished to the millimetre',
      description:
        'Modular homes and garden studios, designed as one system and assembled in weeks. Fixed drawings, fixed price, no weather delays.',
      services: ['Modular homes', 'Garden studios', 'Site planning', 'Interior fit-out'],
      hoursText: 'Mon–Fri 9–6',
      tone: 'premium',
    },
  },
  {
    id: 'terra',
    templateId: 'terra',
    title: 'Forest conservation',
    kind: 'website',
    poster: '/showcase/terra.jpg',
    loop: '/showcase/terra.mp4',
    business: {
      name: 'Canopy Trust',
      industry: 'nonprofit',
      city: 'Portland',
      phone: '(503) 555-0119',
      email: 'hello@canopytrust.org',
      headline: 'Every acre we protect is one the next generation keeps',
      description:
        'A land trust protecting working forest, restoring creek banks, and keeping the trails open to everyone. Members fund the work directly.',
      services: ['Land protection', 'Creek restoration', 'Community programs', 'Stewardship'],
      hoursText: 'Mon–Thu 9–5',
      tone: 'warm',
    },
  },
  {
    id: 'katachi',
    templateId: 'katachi',
    title: 'Furniture studio',
    kind: 'website',
    poster: '/showcase/katachi.jpg',
    loop: '/showcase/katachi.mp4',
    business: {
      name: 'Katachi Studio',
      industry: 'studio',
      city: 'Brooklyn',
      phone: '(718) 555-0133',
      email: 'studio@katachi.nyc',
      headline: 'Furniture with a quiet join and a long life',
      description:
        'A small workshop making tables, seating and storage in solid timber. Drawn for a room, made in the same building, repaired for as long as you own it.',
      services: ['Tables', 'Seating', 'Storage', 'Commissions'],
      hoursText: 'Tue–Sat 10–6',
      tone: 'premium',
    },
  },
  {
    id: 'gigi',
    templateId: 'fizz',
    title: 'Energy drink brand',
    kind: 'website',
    poster: '/showcase/gigi.jpg',
    loop: '/showcase/gigi.mp4',
    business: {
      name: 'Gigi',
      industry: 'brand',
      city: 'Los Angeles',
      phone: '(213) 555-0177',
      email: 'hi@gigi.drinks',
      headline: 'A short can with somewhere to be',
      description:
        'Four flavours, no fillers, made in small runs. Caffeine from green tea and a ingredient list you can read out loud.',
      services: ['The original', 'Citrus', 'Berry', 'Wholesale'],
      hoursText: 'Mon–Fri 9–5',
      tone: 'direct',
    },
  },
  {
    id: 'essence',
    templateId: 'essence',
    title: 'Fine dining',
    kind: 'website',
    poster: '/showcase/essence.jpg',
    loop: '/showcase/essence.mp4',
    business: {
      name: 'Ember',
      industry: 'restaurant',
      city: 'Paris',
      phone: '+33 1 42 60 80 80',
      email: 'reserve@ember.paris',
      headline: 'One menu, written each morning',
      description:
        'A twenty-four seat room on Queen Street. Six courses, local fish and vegetables, and a wine list that changes with the weather.',
      services: ['The tasting menu', 'Wine pairing', 'Private room', 'Gift cards'],
      hoursText: 'Wed–Sun 5:30–10',
      tone: 'premium',
    },
  },
  {
    id: 'spacex',
    templateId: 'spacex',
    title: 'Space Company',
    kind: 'talking',
    poster: '/showcase/spacex.jpg',
    loop: '/showcase/spacex.mp4',
    business: {
      name: 'Orbital Field',
      industry: 'tech',
      city: 'Hawthorne',
      phone: '(310) 555-0144',
      email: 'missions@orbitalfield.com',
      headline: 'Small satellites, launched on a schedule',
      description:
        'A launch and payload team flying rideshare missions to low earth orbit. Fixed windows, published telemetry, and a mission manager on every flight.',
      services: ['Rideshare launches', 'Payload integration', 'Ground stations', 'Mission support'],
      hoursText: 'Mon–Fri 8–6',
      tone: 'direct',
    },
  },
  {
    id: 'stillness',
    templateId: 'stillness',
    title: 'Meditation app',
    kind: 'talking',
    poster: '/showcase/stillness.jpg',
    loop: '/showcase/stillness.mp4',
    business: {
      name: 'Stillness',
      industry: 'tech',
      city: 'San Francisco',
      phone: '(415) 555-0188',
      email: 'hello@stillness.app',
      headline: 'Ten minutes back in your day',
      description:
        'A small library of guided sessions, a timer that stays quiet, and a nightly wind-down. No streak guilt, no upsell mid-breath.',
      services: ['Daily sessions', 'Sleep wind-down', 'Breathwork', 'The timer'],
      hoursText: 'Always open',
      tone: 'warm',
    },
  },
  {
    id: 'speakwell',
    templateId: 'optimus',
    title: 'AI agency',
    kind: 'talking',
    poster: '/showcase/speakwell.jpg',
    loop: '/showcase/speakwell.mp4',
    business: {
      name: 'Speakwell',
      industry: 'tech',
      city: 'Austin',
      phone: '(512) 555-0199',
      email: 'new@speakwell.studio',
      headline: 'A receptionist that never misses the call',
      description:
        'We build and run the voice layer for local businesses: answered calls, booked appointments, and a weekly report of what callers actually asked.',
      services: ['Voice agents', 'Bookings', 'Call reporting', 'Local integrations'],
      hoursText: 'Mon–Fri 9–6',
      tone: 'direct',
    },
  },
  {
    id: 'vibe-bistro',
    templateId: 'bistro',
    title: 'Burger bar',
    kind: 'talking',
    poster: '/showcase/vibe-bistro.jpg',
    loop: '/showcase/vibe-bistro.mp4',
    business: {
      name: 'Vibe',
      industry: 'restaurant',
      city: 'Austin',
      phone: '(512) 555-0121',
      email: 'hey@vibeburger.com',
      headline: 'Burgers with the music up',
      description:
        'Smash burgers, crinkle fries and a loud room on East Sixth. Open late, walk-ins welcome, and a takeaway window when the dining room is full.',
      services: ['Smash burger', 'Crinkle fries', 'Shakes', 'Takeaway'],
      hoursText: 'Daily 11–late',
      tone: 'warm',
    },
  },
  {
    id: 'tonys-dental',
    templateId: 'auralink',
    title: 'Dental clinic',
    kind: 'talking',
    poster: '/showcase/tonys-dental.jpg',
    loop: '/showcase/tonys-dental.mp4',
    business: {
      name: "Tony's Dental",
      industry: 'dental',
      city: 'Austin',
      phone: '(512) 555-0142',
      email: 'frontdesk@tonysdental.com',
      headline: 'Gentle dental care for the whole family',
      description:
        'Cleanings, exams and whitening on Main Street. Ask us anything or book a visit, day or night: our assistant answers on the first ring.',
      services: ['Dental checkup', 'Teeth cleaning', 'Whitening', 'Emergency visit'],
      hoursText: 'Mon–Thu 8–5, Fri 8–2',
      tone: 'warm',
    },
  },
];

export const SHOWCASE_BY_ID = Object.fromEntries(SHOWCASE.map((s) => [s.id, s]));

export const WEBSITE_SHOWCASE = SHOWCASE.filter((s) => s.kind === 'website');
export const TALKING_SHOWCASE = SHOWCASE.filter((s) => s.kind === 'talking');

export const demoHref = (id) => `/demo/${id}`;

// A finished demo site, generated in the browser from the same shared
// engine the product uses. Pure data in, pure data out.
export function demoSiteFor(id) {
  const entry = SHOWCASE_BY_ID[id];
  if (!entry) return null;
  return buildSite({
    business: entry.business,
    templateId: entry.templateId,
    tone: entry.business.tone,
    animation: 2,
  });
}

export function demoMetaFor(id) {
  const entry = SHOWCASE_BY_ID[id];
  if (!entry) return null;
  return {
    id: entry.id,
    title: entry.title,
    templateId: entry.templateId,
    kind: entry.kind,
    poster: entry.poster,
    loop: entry.loop,
  };
}
// The agent side of the showcase: real recorded calls, one per trade.
// `templateId` is an agent template id from shared/templates.js.
export const AGENT_SHOWCASE = [
  {
    id: 'hvac',
    templateId: 'hvac',
    title: 'Plumbing & HVAC line',
    business: 'Summit Heating & Air',
    job: 'Repairs and emergencies',
    tag: '24/7',
    audio: '/audio/hero/hvac.mp3',
  },
  {
    id: 'salon',
    templateId: 'salon',
    title: 'Salon booking',
    business: 'Golden Hour Salon',
    job: 'Cuts, color and blowouts',
    tag: 'Booking',
    audio: '/audio/hero/salon.mp3',
  },
  {
    id: 'law',
    templateId: 'law',
    title: 'Law firm intake',
    business: 'Reyes & Co',
    job: 'After-hours intake',
    tag: 'Intake',
    audio: '/audio/hero/law.mp3',
  },
  {
    id: 'agency',
    templateId: 'business',
    title: 'AI agency demo line',
    business: 'Northline AI',
    job: 'Books demo calls',
    tag: 'Sales',
    audio: null,
  },
];

export const AGENT_SHOWCASE_BY_ID = Object.fromEntries(AGENT_SHOWCASE.map((a) => [a.id, a]));
