// Designing a template from a description.
//
// The model is given the exact shape it must return, and the result is
// validated before it reaches the page — a generated template can never carry
// a broken colour or a section the renderer does not know.

import { chatJson } from './llm.js';
import {
  DEFAULT_PLAN,
  FONT_STACKS,
  MOTION_IDS,
  SECTION_CATALOGUE,
  validatePlan,
  validateTheme,
} from '../shared/templateSchema.js';

const SECTION_NAMES = SECTION_CATALOGUE.map((s) => `${s.block} — ${s.name}`).join('\n');

const HERO_VARIANTS = [
  'split', 'cinematic', 'poster', 'immersive', 'centered', 'booking',
  'personal', 'portrait', 'wordmark', 'minimal', 'wide-photo', 'bold',
  'oversized', 'dreamy', 'fullscreen',
];

// Which variant fits which block, and why. The model chooses one per
// section — this is what makes a designed site rather than a recoloured one.
const VARIANT_GUIDE = [
  '',
  'Each section has variants. Choose one per section, and make the choices',
  'match the description — do not use the default for everything.',
  '',
  'hero:split        headline beside a photo panel. The safe, balanced choice.',
  'hero:cinematic    full-bleed photo, headline over it. Dramatic. Use for bold brands.',
  'hero:centered     everything centred, no photo. Calm and simple.',
  'hero:booking      centred with the hours and chips made prominent. For booking businesses.',
  'hero:personal     a person-led introduction with a portrait. For owner-led trades.',
  'hero:wordmark     the business name as a huge headline. Minimal and confident.',
  'hero:minimal      just a headline and a line. The quietest option.',
  '',
  'services:cards    services as bordered cards. The usual.',
  'services:price    a price list with a rule between rows. Use when prices matter.',
  'services:tiles    a tight grid of blocks with no card chrome.',
  'services:numbered a numbered run down the page. For process-led businesses.',
  'services:list     a plain quiet list of names.',
  'services:soft     rounded, generous, quiet cards on a tinted band.',
  '',
  'about:panel       the story beside a panel.',
  'about:bio         a personal biography.',
  '',
  'cta:default       the closing call to action.',
  'cta:donate        the closing call to action, for giving.',
].join('\n');
const FONT_NAMES = FONT_STACKS.map((f) => `${f.id} — ${f.label}`).join('\n');

const SYSTEM = [
  'You design website templates for a product called Irie AI.',
  'Return only JSON, with these fields:',
  '  label    a short name for the template (one or two words)',
  '  tagline  a few words describing who it suits',
  '  look     one sentence describing the visual character',
  '  theme    an object with the colour and type fields',
  '  plan     an ordered array of STRINGS, each one a section block such as',
  '           "hero:centered" or "services:price". Never objects.',
  '  heroVariant  the hero layout you chose, spelled exactly like this:',
  '              ' + HERO_VARIANTS.join(' | '),
  '',
  'You must choose the hero layout deliberately. Pick the one the',
  'description calls for. A template that always opens the same way is the',
  'single most recognisable sign of a template nobody designed.',
  'Guidance:',
  '  dramatic, filmic, striking photography -> cinematic',
  '  bold, loud, confident, a block of colour -> bold',
  '  huge type, typographic, the name is the hero -> oversized',
  '  owner-led, family-run, meet the people -> personal',
  '  appointments, availability, book now -> booking',
  '  calm, quiet, restrained, lots of space -> minimal or centered',
  '  soft, warm, wellness, gentle -> dreamy',
  '  tall photography you scroll into -> immersive',
  '  a wide picture under the text -> wide-photo',
  '  a tall portrait beside the text -> portrait',
  '  a full-height opening -> fullscreen',
  '  plain two columns, nothing else fitting -> split',
  '',
  '  motion    how the page moves: one of ' + MOTION_IDS.join(', '),
  '           cinematic = slow clip reveals and deep parallax',
  '           crisp     = quick, confident fades',
  '           calm      = long, soft fades, nothing jumps',
  '           bold      = hard-edged reveals and skewed marquees',
  '           editorial = type-led reveals, columns moving at different speeds',
  '',
  'theme fields (all colours are six-digit hex like #1a2b3c):',
  '  mode       "light" or "dark"',
  '  bg         the page background',
  '  surface    the tint used for cards and bands',
  '  ink        the main text colour',
  '  muted      the secondary text colour',
  '  accent     the primary accent colour',
  '  accent2    the secondary accent colour',
  '  line       the colour of borders and rules',
  '  radius     corner radius in px, as a number between 0 and 40',
  '  cardRadius corner radius for cards in px, as a number between 0 and 40',
  '  display    the heading font stack',
  '  body       the body font stack',
  '  caps       true for an all-caps look',
  '  displayWeight  400, 500, 600, 700 or 800',
  '  tracking   letter spacing, like "-0.03em"',
  '',
  'Use one of these font stacks:',
  FONT_NAMES,
  '',
  'Use only these section blocks, in the order you want them:',
  SECTION_NAMES,
  VARIANT_GUIDE,
  '',
  'Rules:',
  '- Make the colours work together: readable ink on the background, an accent that stands out.',
  '- A dark template needs light ink; a light template needs dark ink.',
  '- Start with nav and end with footer. Include a hero, services, and a call to action.',
  '- Between 8 and 14 sections.',
  '- Choose the hero variant from the description, not by habit:',
  '    cinematic  — dramatic, filmic, striking, bold photography',
  '    immersive  — tall photography, you scroll into it',
  '    poster     — photo-forward, like a poster',
  '    fullscreen — a full-height opening',
  '    wide-photo — centred text above a wide picture',
  '    portrait   — a tall portrait beside the text',
  '    personal   — owner-led, family-run, "meet the people"',
  '    booking    — appointments, availability, "book now"',
  '    centered   — balanced, straightforward, calm',
  '    wordmark   — the business name is the hero, confident and minimal',
  '    minimal    — quiet, restrained, lots of space',
  '    bold       — loud, confident, a block of colour',
  '    oversized  — huge type, typographic',
  '    dreamy     — soft, warm, calm, wellness',
  '    split      — the safe balanced choice, two columns',
  '- Never use hero:split unless the description really calls for a plain',
  '  two-column hero. Every other section should vary too.',
  '- The services section should match the business: price for anything with',
  '  prices, numbered for process-led work, tiles for a capability list,',
  '  feature when one service is the headline, soft for calm businesses.',
  '',
  'Avoid the generic look. These are the things that make a template look like',
  'every other template:',
  '- Do not reach for the default sans-serif stack. Pick the one the description calls for.',
  '- Do not use a pure black or pure white background. Warm them slightly.',
  '- Do not choose a radius in the middle of the range for everything. Either sharp',
  '  corners throughout or soft ones throughout.',
  '- Do not use the same accent for every accent field. accent and accent2 should',
  '  be distinguishable, and accent should appear on the page a lot while',
  '  accent2 appears rarely.',
  '- Pick a motion profile that matches the character, not the safe one.',
].join('\n');

/** Models like "LawFirmDark" or "law_firm_dark". Make them readable. */
function tidyLabel(value) {
  const raw = String(value || '').trim();
  if (!raw) return 'New template';
  const spaced = raw
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return spaced.replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 40);
}

/**
 * Turn a description into a template.
 *
 * The description is treated as a design brief. If the model returns something
 * invalid, the parts are repaired rather than accepted blindly.
 */
export async function designTemplate(userId, description, { sample } = {}) {
  const brief = String(description || '').slice(0, 1200);
  if (!brief) {
    const err = new Error('Describe the template you want first.');
    err.code = 'template_no_description';
    throw err;
  }

  const { data } = await chatJson(userId, {
    system: SYSTEM,
    prompt: [
      `Description: ${brief}`,
      sample ? `It will be used for a business like: ${sample}.` : '',
    ]
      .filter(Boolean)
      .join('\n'),
    temperature: 0.7,
  });

  if (process.env.TENDER_DEBUG) console.log('[design] raw:', JSON.stringify(data).slice(0, 900));
  const theme = validateTheme(data?.theme);
  const plan = validatePlan(data?.plan);

  // The explicit hero choice wins, so the plan and the decision agree.
  const hero = String(data?.heroVariant || '').trim().toLowerCase();
  const heroIndex = plan.findIndex((b) => b.startsWith('hero'));
  if (heroIndex >= 0 && HERO_VARIANTS.includes(hero)) {
    plan[heroIndex] = `hero:${hero}`;
  }

  return {
    label: tidyLabel(data?.label),
    tagline: String(data?.tagline || '').slice(0, 80),
    look: String(data?.look || brief).slice(0, 400),
    theme,
    plan: plan.length >= 4 ? plan : DEFAULT_PLAN,
  };
}
