export const SITE_STARTS = [
  { id: 'original', label: 'Design from scratch', detail: 'Astra chooses the composition for this business.' },
  { id: 'cover', label: 'Image-led', detail: 'A full-width opening image and a compact introduction.' },
  { id: 'feature', label: 'Split feature', detail: 'An editorial split with copy beside the hero image.' },
  { id: 'type', label: 'Type-led', detail: 'A large headline and a direct route to the main action.' },
];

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
