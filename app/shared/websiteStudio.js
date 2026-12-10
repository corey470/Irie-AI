export const SITE_STARTS = [
  { id: 'original', label: 'Design from scratch', detail: 'Astra chooses the composition for this business.' },
  {
    id: 'cover', label: 'Image-led', detail: 'A full-width photograph, serif headings, and service cards.',
    needsPhoto: true, design: { layout: 'cover', palette: 'midnight', type: 'serif', servicesLayout: 'tiles' },
  },
  {
    id: 'feature', label: 'Split feature', detail: 'A photograph beside the headline, warm tones, and a service list.',
    needsPhoto: true, design: { layout: 'split', palette: 'clay', type: 'serif', servicesLayout: 'rows' },
  },
  {
    id: 'type', label: 'Type-led', detail: 'A big headline, cool tones, and a featured service.',
    design: { layout: 'type', palette: 'coast', type: 'sans', servicesLayout: 'feature' },
  },
];

export const SITE_STARTERS = SITE_STARTS.filter(({ design }) => design);
export const siteStarter = (id) => SITE_STARTERS.find((item) => item.id === id);

export const SITE_MOTION = [
  { value: 1, label: 'Still', detail: 'A static page with quick, direct navigation.' },
  { value: 2, label: 'Editorial', detail: 'Section entrances and a paced sequence through services.' },
  { value: 3, label: 'Cinematic', detail: 'Scroll-linked image movement and a more pronounced service sequence.' },
];

export function normaliseStudio(input = {}) {
  const { start, animation, model, direction, booking } = input || {};
  return {
    start: SITE_STARTS.some((item) => item.id === start) ? start : 'original',
    animation: SITE_MOTION.some((item) => item.value === Number(animation)) ? Number(animation) : 2,
    model: typeof model === 'string' ? model.trim().slice(0, 120) : '',
    direction: typeof direction === 'string' ? direction.trim().slice(0, 450) : '',
    booking: typeof booking === 'string' ? booking.trim().slice(0, 600) : '',
  };
}
