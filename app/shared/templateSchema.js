// The editable shape of a template.
//
// A template is two things: a theme (how it looks) and a plan (what is on the
// page). Both are plain data, so they can be generated from a description,
// edited by hand, previewed live, and saved.

export const FONT_STACKS = [
  { id: 'geist', label: 'Geist Sans', display: "'Geist', 'Inter', system-ui, sans-serif", body: "'Geist', 'Inter', system-ui, sans-serif" },
  { id: 'grotesk', label: 'Space Grotesk', display: "'Space Grotesk', 'Inter', system-ui, sans-serif", body: "'Inter', system-ui, sans-serif" },
  { id: 'serif', label: 'Playfair Display', display: "'Playfair Display', Georgia, serif", body: "'Inter', system-ui, sans-serif" },
  { id: 'garamond', label: 'Cormorant Garamond', display: "'Cormorant Garamond', Georgia, serif", body: "'Inter', system-ui, sans-serif" },
  { id: 'dm-sans', label: 'DM Sans', display: "'DM Sans', 'Inter', system-ui, sans-serif", body: "'DM Sans', system-ui, sans-serif" },
  { id: 'manrope', label: 'Manrope', display: "'Manrope', 'Inter', system-ui, sans-serif", body: "'Inter', system-ui, sans-serif" },
  { id: 'mono', label: 'Geist Mono', display: "'Geist Mono', ui-monospace, monospace", body: "'Inter', system-ui, sans-serif" },
  { id: 'system', label: 'System Sans', display: 'system-ui, -apple-system, sans-serif', body: 'system-ui, -apple-system, sans-serif' },
];

// The motion profiles. Each one moves differently, so two templates never
// feel the same — that is the point.
export const MOTION_IDS = ['cinematic', 'crisp', 'calm', 'bold', 'editorial'];

export const SECTION_CATALOGUE = [
  { block: 'nav', name: 'Navigation', blurb: 'The bar at the top with the links and the call to action.' },
  { block: 'nav:bar', name: 'Navigation — bar', blurb: 'A solid bar across the top.' },
  { block: 'nav:overlay', name: 'Navigation — overlay', blurb: 'Sits over the hero instead of above it.' },
  { block: 'nav:transparent', name: 'Navigation — transparent', blurb: 'Transparent, so the hero runs underneath it.' },
  { block: 'hero:split', name: 'Hero — split', blurb: 'Headline on one side, a photo panel on the other.' },
  { block: 'hero:cinematic', name: 'Hero — cinematic', blurb: 'A full-bleed photo with the headline over it.' },
  { block: 'hero:poster', name: 'Hero — poster', blurb: 'Photo-forward, like a poster.' },
  { block: 'hero:immersive', name: 'Hero — immersive', blurb: 'A tall photo you scroll into.' },
  { block: 'hero:centered', name: 'Hero — centred', blurb: 'Everything stacked and centred.' },
  { block: 'hero:booking', name: 'Hero — booking', blurb: 'Centred with the hours and booking made easy.' },
  { block: 'hero:personal', name: 'Hero — personal', blurb: 'A person-led introduction with a portrait.' },
  { block: 'hero:portrait', name: 'Hero — portrait', blurb: 'A tall portrait beside the text.' },
  { block: 'hero:wordmark', name: 'Hero — wordmark', blurb: 'The name as the headline.' },
  { block: 'hero:minimal', name: 'Hero — minimal', blurb: 'The quietest hero there is.' },
  { block: 'hero:wide-photo', name: 'Hero — wide photo', blurb: 'Centred text above a full-width photo.' },
  { block: 'hero:bold', name: 'Hero — bold', blurb: 'A block of colour with huge type.' },
  { block: 'hero:oversized', name: 'Hero — oversized', blurb: 'Enormous type with the details on a rule beneath.' },
  { block: 'hero:dreamy', name: 'Hero — dreamy', blurb: 'Soft gradients and a glow behind the text.' },
  { block: 'hero:fullscreen', name: 'Hero — fullscreen', blurb: 'A full-height opening.' },
  { block: 'trust', name: 'Trust bar', blurb: 'A short row of reasons to believe.' },
  { block: 'marquee', name: 'Marquee', blurb: 'A scrolling strip of words.' },
  { block: 'services:cards', name: 'Services — cards', blurb: 'What the business offers, as cards.' },
  { block: 'services:price', name: 'Services — priced', blurb: 'Services with a price beside each.' },
  { block: 'services:feature', name: 'Services — feature', blurb: 'One service leads, the rest follow.' },
  { block: 'services:tiles', name: 'Services — tiles', blurb: 'Tiled services with no card chrome.' },
  { block: 'services:numbered', name: 'Services — numbered', blurb: 'Services as a numbered list.' },
  { block: 'services:list', name: 'Services — list', blurb: 'A plain, quiet list of services.' },
  { block: 'services:soft', name: 'Services — soft', blurb: 'Rounded, gentle service cards.' },
  { block: 'menu:cards', name: 'Menu — cards', blurb: 'A menu laid out as cards.' },
  { block: 'menu:tasting', name: 'Menu — tasting', blurb: 'A menu laid out as a tasting list.' },
  { block: 'pillars:numbered', name: 'Pillars', blurb: 'The things the business is built on.' },
  { block: 'specs', name: 'Built to spec', blurb: 'Capabilities, laid out as cards.' },
  { block: 'stats', name: 'Statistics', blurb: 'Three or four numbers that matter.' },
  { block: 'stats:band', name: 'Statistics — band', blurb: 'The numbers on a tinted band.' },
  { block: 'stats:impact', name: 'Statistics — impact', blurb: 'The numbers on a dark band.' },
  { block: 'results', name: 'Results', blurb: 'The outcomes the business delivers.' },
  { block: 'about:panel', name: 'About — panel', blurb: 'The story of the business.' },
  { block: 'about:split', name: 'About — split', blurb: 'The story and the points side by side.' },
  { block: 'about:bio', name: 'About — biography', blurb: 'A personal introduction.' },
  { block: 'bio', name: 'Biography', blurb: 'A personal introduction.' },
  { block: 'story', name: 'Story', blurb: 'How the business began.' },
  { block: 'story:orange', name: 'Story — warm', blurb: 'How the business began, on a warm band.' },
  { block: 'process', name: 'How it works', blurb: 'Three steps, numbered.' },
  { block: 'gallery', name: 'Gallery', blurb: 'A grid of photographs.' },
  { block: 'gallery:grid', name: 'Gallery — grid', blurb: 'A grid of photographs.' },
  { block: 'gallery:quiet', name: 'Gallery — quiet', blurb: 'One wide picture and a thin strip.' },
  { block: 'rail', name: 'Selected work', blurb: 'A single horizontal rail of work.' },
  { block: 'work', name: 'Work', blurb: 'A grid of work.' },
  { block: 'testimonials', name: 'Testimonials', blurb: 'What clients say.' },
  { block: 'team', name: 'The team', blurb: 'Who the people are.' },
  { block: 'events', name: 'Events', blurb: 'A list of dates and places.' },
  { block: 'visit', name: 'Visit us', blurb: 'Address, phone and opening hours.' },
  { block: 'contact', name: 'Contact form', blurb: 'A contact block instead of a visit block.' },
  { block: 'schedule', name: 'Schedule', blurb: 'Sessions, classes or opening times.' },
  { block: 'principles:dark', name: 'Principles — dark', blurb: 'A dark band of beliefs.' },
  { block: 'principles:navy', name: 'Principles — navy', blurb: 'A navy band of beliefs.' },
  { block: 'signature', name: 'Signature', blurb: 'A few offerings with a flourish.' },
  { block: 'faq', name: 'Questions', blurb: 'The questions people ask most.' },
  { block: 'cta', name: 'Call to action', blurb: 'A closing band with a button.' },
  { block: 'cta:navy', name: 'Call to action — navy', blurb: 'A closing band in navy.' },
  { block: 'cta:donate', name: 'Call to action — donate', blurb: 'A closing band for giving.' },
  { block: 'footer', name: 'Footer', blurb: 'The details at the bottom.' },
];

export const DEFAULT_PLAN = [
  'nav',
  'hero:split',
  'trust',
  'services:cards',
  'stats',
  'about:panel',
  'testimonials',
  'visit',
  'faq',
  'cta',
  'footer',
];

export const DEFAULT_THEME = {
  mode: 'light',
  // The motion profile — how the page moves. Part of the theme, so a
  // template's character is never just its colours.
  motion: 'cinematic',
  bg: '#ffffff',
  surface: '#f4f6f8',
  ink: '#1c1c1e',
  muted: '#61656b',
  accent: '#31c8df',
  accentInk: '#ffffff',
  accent2: '#7c5cff',
  line: '#e2e5e9',
  radius: '14px',
  cardRadius: '18px',
  border: '1px solid #e2e5e9',
  shadow: '0 18px 40px -30px rgba(16,42,52,.45)',
  display: "'Geist', 'Inter', system-ui, sans-serif",
  body: "'Geist', 'Inter', system-ui, sans-serif",
  mono: "'Geist Mono', ui-monospace, monospace",
  displayWeight: 600,
  tracking: '-0.03em',
  caps: false,
};

const HEX = /^#[0-9a-fA-F]{6}$/;
const clampRadius = (v) => {
  const n = Number.parseFloat(String(v));
  if (!Number.isFinite(n)) return DEFAULT_THEME.radius;
  return `${Math.max(0, Math.min(40, Math.round(n)))}px`;
};

/**
 * Coerce a theme into something safe to render.
 *
 * Colours must really be colours, radii must be numbers, and the font stacks
 * come from the curated list — so a generated template can never inject a
 * broken stylesheet.
 */
export function validateTheme(input = {}) {
  const t = { ...DEFAULT_THEME, ...(input || {}) };
  const out = { ...DEFAULT_THEME };

  for (const key of ['bg', 'surface', 'ink', 'muted', 'accent', 'accentInk', 'accent2', 'line']) {
    if (HEX.test(String(t[key] || ''))) out[key] = String(t[key]).toLowerCase();
  }
  out.mode = t.mode === 'dark' ? 'dark' : 'light';
  out.motion = MOTION_IDS.includes(t.motion) ? t.motion : DEFAULT_THEME.motion;
  out.radius = clampRadius(t.radius);
  out.cardRadius = clampRadius(t.cardRadius);
  out.caps = Boolean(t.caps);
  out.displayWeight = [400, 500, 600, 700, 800].includes(Number(t.displayWeight))
    ? Number(t.displayWeight)
    : DEFAULT_THEME.displayWeight;
  out.tracking = typeof t.tracking === 'string' && t.tracking.length <= 12 ? t.tracking : DEFAULT_THEME.tracking;
  out.border = `1px solid ${out.line}`;
  out.shadow = typeof t.shadow === 'string' && t.shadow.length <= 200 ? t.shadow : DEFAULT_THEME.shadow;

  const font =
    FONT_STACKS.find((f) => f.id === t.font) ||
    FONT_STACKS.find((f) => f.id === String(t.display || '').toLowerCase()) ||
    // Models often answer with a family name rather than a stack.
    FONT_STACKS.find((f) => String(t.display || '').toLowerCase().includes(f.id));
  if (font) {
    out.display = font.display;
    out.body = font.body;
  } else {
    // Accept a raw stack, but only from the curated list's character set.
    const safe = (v, fallback) =>
      typeof v === 'string' && /^[\w\s'",.-]+$/.test(v) && v.length <= 120 ? v : fallback;
    out.display = safe(t.display, DEFAULT_THEME.display);
    out.body = safe(t.body, DEFAULT_THEME.body);
  }
  out.mono = "'Geist Mono', ui-monospace, monospace";
  return out;
}

/**
 * Keep the plan to known section blocks, in order, without duplicates.
 *
 * Models return the plan in more than one shape — a list of strings like
 * "hero:centered", or a list of objects like {type, variant}. Both are
 * accepted, because dropping a perfectly good plan over a formatting
 * difference would be silly.
 */
export function validatePlan(input) {
  const known = new Set(SECTION_CATALOGUE.map((s) => s.block));
  const list = Array.isArray(input) ? input : DEFAULT_PLAN;
  const out = [];

  for (const raw of list) {
    let block = '';
    if (typeof raw === 'string') {
      block = raw.trim().toLowerCase();
    } else if (raw && typeof raw === 'object') {
      const type = String(raw.type || raw.block || '').trim().toLowerCase();
      const variant = String(raw.variant || '').trim().toLowerCase();
      block = type ? (variant ? `${type}:${variant}` : type) : '';
      // Some models put the whole "hero:centered" in the type field.
      if (block.includes(':') && !variant) block = block;
    }
    if (!known.has(block)) continue;
    if (out.includes(block)) continue;
    // A page has one navigation and one footer, even if the model offers a
    // variant of each.
    const type = block.split(':')[0];
    if ((type === 'nav' || type === 'footer') && out.some((b) => b.split(':')[0] === type)) continue;
    out.push(block);
  }

  // A page needs an opening and a closing to make sense. Check by type, so
  // "nav:bar" counts as a navigation and does not get a second one.
  const hasType = (type) => out.some((b) => b.split(':')[0] === type);
  if (!hasType('nav')) out.unshift('nav');
  if (!hasType('footer')) out.push('footer');
  return out;
}

/** A template as the editor stores it. */
export function normaliseTemplate(input = {}, { userId } = {}) {
  return {
    id: String(input.id || `tpl_${Date.now().toString(36)}`),
    userId: userId || null,
    label: String(input.label || 'My template').slice(0, 40),
    tagline: String(input.tagline || '').slice(0, 80),
    look: String(input.look || '').slice(0, 400),
    theme: validateTheme(input.theme),
    plan: validatePlan(input.plan),
    createdAt: input.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

/** The public shape of a saved template. */
export function publicTemplate(t) {
  return {
    id: t.id,
    label: t.label,
    tagline: t.tagline,
    look: t.look,
    theme: t.theme,
    plan: t.plan,
    custom: true,
  };
}
