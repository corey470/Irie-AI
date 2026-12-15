// Demo imagery for the templates.
//
// These are the photographs the original template previews shipped with,
// vendored so the demos render offline. They are placeholders for a demo
// business — a real project can set its own `business.images` and replace
// them wholesale. The paths are stable so a generated site can be exported
// without rewriting them.

const gallery = (slug, n) => Array.from({ length: n }, (_, i) => `/site-images/${slug}/${i + 1}.webp`);

export const SITE_IMAGES = {
  stillpoint: { hero: null, example: '/site-images/stillpoint/example.jpg', gallery: ['/site-images/stillpoint/1.jpg', '/site-images/stillpoint/2.jpg'] },
  encore: { hero: null, example: '/site-images/encore/example.jpg', gallery: [] },
  hously: { hero: null, example: '/site-images/hously/example.jpg', gallery: ['/site-images/hously/1.jpg', '/site-images/hously/2.jpg'] },
  crosshaven: { hero: null, example: '/site-images/crosshaven/example.jpg', gallery: [] },
  hugo: { hero: null, example: '/site-images/hugo/example.jpg', gallery: [] },
  mono: { hero: '/site-images/mono/hero.webp', gallery: gallery('mono', 5) },
  terra: { hero: '/site-images/terra/hero.webp', gallery: gallery('terra', 3) },
  katachi: { hero: '/site-images/katachi/hero.webp', gallery: gallery('katachi', 5) },
  fizz: { hero: '/site-images/fizz/hero.webp', example: '/site-images/fizz/pulse.webp', gallery: gallery('fizz', 5) },
  essence: { hero: '/site-images/essence/hero.webp', gallery: gallery('essence', 5) },
  spacex: { hero: '/site-images/spacex/hero.webp', gallery: gallery('spacex', 5) },
  stillness: { hero: '/site-images/stillness/hero.webp', gallery: gallery('stillness', 5) },
  bistro: { hero: '/site-images/bistro/hero.webp', gallery: gallery('bistro', 5) },
  auralink: { hero: '/site-images/auralink/hero.webp', example: '/site-images/auralink/relay.webp', gallery: [] },
  // The agency template is a type-led design; its gallery shows the work
  // itself, so it borrows the showcase posters rather than stock photos.
  optimus: {
    hero: null,
    gallery: ['/showcase/speakwell.jpg', '/showcase/tonys-dental.jpg', '/showcase/vibe-bistro.jpg', '/showcase/mono.jpg'],
  },
};

export function siteImagesFor(templateId) {
  return SITE_IMAGES[templateId] || null;
}
