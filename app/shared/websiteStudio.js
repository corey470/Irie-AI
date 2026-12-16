import {siteImagesFor} from './siteImages.js';
import {starterShowcase} from './showcaseExamples.js';
import { WORKSPACE_TEMPLATES, workspaceExample } from './workspaceTemplates.js';
import { authoredTemplateFor } from './authored/index.js';
import { OPEN_ROAD_VERSION } from './authored/openRoad.js';
import { SIGNAL_BLOOM_VERSION } from './authored/signalBloom.js';

export const SITE_STARTS = [
  { id: 'original', label: 'Design from scratch', detail: 'Irie AI plans the page around the business and its source material.' },
  {
    id: 'open-road', label: 'Open Road',
    detail: 'Travel editorial with a split page, three landscapes, and room for an itinerary.',
    hasSampleDraft: true, needsPhoto: true,
    design: { sourceTemplate: OPEN_ROAD_VERSION },
  },
  {
    id: 'signal-bloom', label: 'Signal Bloom',
    detail: 'An Irie Sites release page with condensed type, brass accents, and a staged reveal.',
    hasSampleDraft: true,
    design: { sourceTemplate: SIGNAL_BLOOM_VERSION },
  },
  {
    id: 'launch', label: 'Launch', detail: 'A full-bleed hero, an image-led mission chapter, and numbered capabilities.',
    needsPhoto: true, hasSampleDraft: true,
    design: { layout: 'launch', palette: 'launch', type: 'sans', servicesLayout: 'numbered' },
  },
  {
    id: 'cover', hasSampleDraft: true, label: 'Image-led', detail: 'A full-width photograph, serif headings, and service cards.',
    needsPhoto: true, design: { layout: 'cover', palette: 'midnight', type: 'serif', servicesLayout: 'tiles' },
  },
  {
    id: 'feature', hasSampleDraft: true, label: 'Split feature', detail: 'A photograph beside the headline, warm tones, and a service list.',
    needsPhoto: true, design: { layout: 'split', palette: 'clay', type: 'serif', servicesLayout: 'rows' },
  },
  {
    id: 'type', hasSampleDraft: true, label: 'Type-led', detail: 'A big headline, cool tones, and a featured service.',
    design: { layout: 'type', palette: 'coast', type: 'sans', servicesLayout: 'feature' },
  },
];

export const SITE_STARTERS = [...SITE_STARTS.filter(({ design }) => design), ...WORKSPACE_TEMPLATES];
export const siteStarter = (id) => SITE_STARTERS.find((item) => item.id === id);

export const LAUNCH_ART = {
  photo: '/showcase/farline-launch-hero.webp',
  chapter: '/showcase/farline-payload-hangar.webp',
};

export function templateCover(id) {
  const starter=siteStarter(id);
  if (starter?.design.catalog) {
    const images=siteImagesFor(id);
    return images?.example || images?.hero;
  }
  if (id==='signal-bloom') return baseExample(id).design.business.photo;
  return starter?.needsPhoto ? baseExample(id)?.design.business?.photo : null;
}

export function starterExample(id) {
  const site=baseExample(id);
  if (!site) return null;
  site.example=true;
  site.templateLabel=siteStarter(id).label;
  const work=starterShowcase(id);
  // Put the demonstration near the content it explains, before the closing FAQ.
  const first=['folio','mono','type','optimus','hously','stillpoint','essence','katachi'].includes(id);
  site.sections.splice(first ? 0 : Math.min(1,site.sections.length),0,work);
  return site;
}

function baseExample(id) {
  const starter = siteStarter(id);
  if (!starter) return null;

  if (starter.design.catalog) return workspaceExample(starter);
  const authored = authoredTemplateFor(starter.design);
  if (authored) return authored.example();

  if (starter.id === 'launch') {
    const name = 'Farline Orbital';
    const intro = 'Payload integration and launch planning for teams preparing their next mission.';
    return {
      example: true,
      templateId: null,
      templateLabel: starter.label,
      animation: 3,
      brand: { name, city: '', phone: '' },
      meta: { title: name, description: intro },
      design: {
        ...starter.design, edition: 'studio',
        headline: 'A new route to orbit.',
        intro,
        action: 'Explore capabilities',
        serviceDetails: [
          { name: 'Mission planning', detail: 'Define the payload requirements and launch milestones with one integration team.' },
          { name: 'Payload integration', detail: 'Coordinate fit, documentation, and handover from the lab to the launch site.' },
          { name: 'Launch operations', detail: 'Prepare the ground sequence and launch-day coordination.' },
        ],
        business: {
          name, city: '', phone: '', hours: '', address: '',
          services: ['Mission planning', 'Payload integration', 'Launch operations'],
          ...LAUNCH_ART,
        },
      },
      sections: [
        { type: 'about', heading: 'From the lab to the launch pad.', body: 'Work through the mission plan, payload fit, and launch-day requirements with the people preparing your flight.' },
        { type: 'services', heading: 'Mission capabilities', body: 'A clear path through each phase of your launch.' },
      ],
    };
  }

  if (id === 'cover' || id === 'type') {
    const lodge = id === 'cover';
    const name = lodge ? 'North Lake Lodge' : 'Offprint';
    const headline = lodge ? 'At the end of the trail.' : 'A weekend in print.';
    const intro = lodge ? 'Stay in a timber cabin above the lake. Walk to the water before breakfast.'
      : 'A two-day fair for small presses, book artists and independent magazines.';
    const offerings = lodge ? [
      ['Ridge cabin', 'A wood stove, a reading loft and a deck facing the water.'],
      ['Lake walk', 'Follow the marked path from the porch to the boathouse.'],
      ['Breakfast', 'Pick up fresh bread and local preserves at the lodge.'],
    ] : [
      ['Press market', 'Browse new titles and meet the people who made them.'],
      ['Binding workshop', 'Fold, stitch and trim a pocket book to take home.'],
      ['Artist talks', 'Three illustrators share their first editions and the sketches behind them.'],
    ];
    return {
      animation: 2, example: true, meta: {title: name, description: intro},
      design: {
        ...starter.design, edition: 'studio', headline, intro,
        action: lodge ? 'Explore the lodge' : 'View the program',
        serviceDetails: offerings.map(([name, detail]) => ({name, detail})),
        business: {name, city:'', phone:'', address:'', hours:'', services:offerings.map(([name]) => name),
          photo: lodge ? '/templates/open-road/north-cabin.webp' : ''},
      },
      sections: [{type:'services', heading: lodge ? 'Your stay' : 'On the program'}],
    };
  }

  return {
    animation: 1,
    design: {
      ...starter.design, edition: 'studio',
      headline: 'Make room for better dental care.',
      action: 'Plan your visit',
      serviceDetails: [
        {name:'Routine cleaning',detail:'A cleaning and a check of your teeth and gums.'},
        {name:'Cosmetic consultation',detail:'Talk through the changes you have in mind.'},
        {name:'Restorative dentistry',detail:'Review repair options for damaged teeth.'},
      ],
      intro: 'Cleanings, consultations and restorative care in a light-filled Austin practice.',
      business: {
        name: 'Tony’s Dental', city: 'Austin', phone: '', address: '', hours: '',
        services: ['Routine cleaning', 'Cosmetic consultation', 'Restorative dentistry'],
        photo: '/showcase/tonys-treatment-room.webp',
      },
    },
    sections: [{ type: 'services', heading: 'Plan your next visit' }],
  };
}

export const SITE_MOTION = [
  { value: 1, label: 'Still', detail: 'A static page with quick, direct navigation.' },
  { value: 2, label: 'Editorial', detail: 'Section entrances and a paced sequence through services.' },
  { value: 3, label: 'Cinematic', detail: 'A full cinematic story from scratch, with a scroll-scrubbed film and a moving service chapter when media is available.' },
];

export function normaliseStudio(input = {}) {
  const { start, animation, model, direction, booking, riseCalendar } = input || {};
  return {
    start: siteStarter(start) ? start : 'original',
    animation: SITE_MOTION.some((item) => item.value === Number(animation)) ? Number(animation) : 2,
    model: typeof model === 'string' ? model.trim().slice(0, 120) : '',
    direction: typeof direction === 'string' ? direction.trim().slice(0, 450) : '',
    booking: typeof booking === 'string' ? booking.trim().slice(0, 600) : '',
    ...(riseCalendar === true ? { riseCalendar: true } : {}),
  };
}
