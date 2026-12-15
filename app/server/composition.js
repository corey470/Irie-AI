import {useOpening} from '../shared/catalogOpenings.js';
import {validateTree} from './layoutCompiler.js';

export const object = (properties) => ({
  type: 'object',
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
export const pick = (...values) => ({
  type: typeof values[0] === 'number' ? 'integer' : 'string',
  enum: values,
});
const string = {type: 'string'};
const fail = (message) => {
  throw Object.assign(new Error(message), {code: 'design_input'});
};

export function conforms(spec, value) {
  if (spec.enum) return spec.enum.includes(value);
  if (spec.type === 'string') return typeof value === 'string' && value.length <= 360;
  if (spec.type === 'array')
    return Array.isArray(value) && value.length <= 32 && value.every((x) => conforms(spec.items, x));
  return (
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).length === spec.required.length &&
    spec.required.every((k) => Object.hasOwn(value, k) && conforms(spec.properties[k], value[k]))
  );
}

export function compositionSchema(slots, sections) {
  const panel = object({
    layout: string,
    size: pick(32, 40, 48, 56, 64, 76, 88, 100, 112),
    weight: pick(400, 500, 650, 800),
  });
  return object({
    order: {type: 'array', items: sections.length ? pick(...sections) : string},
    paper: string,
    ink: string,
    accent: string,
    font: pick('modern', 'classic', 'editorial'),
    radius: pick(0, 6, 14, 24, 36),
    space: pick(0, 12, 24, 40, 64),
    gap: pick(12, 18, 24, 32, 44),
    focus: pick(20, 35, 50, 65, 80),
    horizon: pick(20, 35, 50, 65, 80),
    photoHeight: pick(30, 40, 50, 60),
    fullWidth: pick('hero', 'none'),
    services: pick('list', 'grid', 'spotlight'),
    heroFit: pick('contain', 'cover'),
    galleryFit: pick('contain', 'cover'),
    sections: object(Object.fromEntries(Object.keys(slots).map((key) => [key, panel]))),
  });
}

export const instructions = [
  'Set paper, ink and accent to original #RRGGBB colors. Paper and ink need at least 4.5:1 contrast. Use accent for buttons.',
  'Order must contain every provided body section exactly once. Hero and footer stay at the ends.',
  'Make an identifiable opening, a clear next action and a second section designed for the visitor task. Choose one visual motif, not a sequence of identically padded boxes. Keep the hero headline larger than all section headings.',
  'For each layout write one nested expression using every listed binding once. No quotes around bindings. No markup or code.',
  'stack(a,b,...) places children vertically. row(38,a,b) gives 38% to a, rest to b. Phones stack columns and move photos last in their group.',
  'Group one or more children with center(...), narrow(...), pad(...), ink(...), accent(...), frame(...), top(...) or end(...). Colored groups include padding. Avoid extra layers.',
  'Only for a hero with a photo, coverLeft(title,intro,actions,photo), coverRight(...) or coverCenter(...) puts a paper panel over a full photograph. Use as the outermost expression. Other hero layouts can be freely nested.',
  'Only when photo is bound, example layouts: row(54,pad(title,intro,actions),photo) or stack(title,row(65,photo,ink(intro,actions))). For body sections try asymmetric type scales, whitespace and contrasting bands. Avoid repeated cards.',
  'Set heroFit and galleryFit independently. Choose contain for products and drawings so the viewer sees the whole object. Use cover for immersive scenes. Never obscure the focal point.',
  'Services can use list, equal grid or spotlight. Spotlight gives the first offering more room and type emphasis. Leave room for a wide services section.',
  'Size is headline pixels, photoHeight is viewport width percent, focus and horizon are photo crop center percentages.',
].join(' ');

// Parse a small layout language without running any model text. The existing
// tree validator enforces numeric ranges, depth and one use of every binding.
function parseLayout(source, key, bindings, gap) {
  const tokens = source.match(/[a-zA-Z]+|[0-9]+|[(),]|[^\s]/g) || [];
  let pos = 0,
    overlay;
  const bad = () => fail('Check the grouping and bindings for ' + key + '.');
  const take = (token) => {
    if (tokens[pos++] !== token) bad();
  };
  const group = {
    stack: {},
    pad: {padding: 48},
    center: {align: 'center', padding: 36},
    narrow: {width: 74, padding: 24},
    ink: {tone: 'ink', padding: 44},
    accent: {tone: 'accent', padding: 44},
    frame: {line: 1, padding: 32},
    top: {vertical: 'start'},
    end: {vertical: 'end'},
  };
  function read(depth) {
    if (depth > 8) bad();
    const name = tokens[pos++];
    if (bindings.includes(name)) return name;
    const cover = key === 'hero' && !depth && ['coverLeft', 'coverCenter', 'coverRight'].includes(name);
    if (!cover && !Object.hasOwn(group, name) && name !== 'row') bad();
    take('(');
    let style = group[name];
    if (name === 'row') {
      const width = tokens[pos++];
      if (!/^\d{2}$/.test(width)) bad();
      style = {split: Number(width)};
      take(',');
    }
    const children = [read(depth + 1)];
    while (tokens[pos] === ',') {
      pos++;
      children.push(read(depth + 1));
    }
    take(')');
    if (cover) {
      if (!children.includes('photo') || children.length < 2) bad();
      overlay = name.slice(5).toLowerCase();
      return {
        style: {gap: 0},
        children: [
          {
            style: {padding: 48, gap, align: overlay === 'center' ? 'center' : 'left', tone: 'paper'},
            children: children.filter((x) => x !== 'photo'),
          },
          'photo',
        ],
      };
    }
    return {style, children};
  }
  const tree = read(0);
  if (pos !== tokens.length) bad();
  try {
    return {tree: validateTree(tree, bindings), overlay};
  } catch (error) {
    if (error.code !== 'design_input') throw error;
    fail(key + ' · ' + error.message + ' Use ' + bindings.join(', ') + '.');
  }
}

function luminance(hex) {
  if (!/^#[a-f0-9]{6}$/i.test(hex)) fail('Use six hexadecimal digits for each color.');
  return hex
    .slice(1)
    .match(/../g)
    .reduce((total, pair, i) => {
      const v = parseInt(pair, 16) / 255;
      return total + [0.2126, 0.7152, 0.0722][i] * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    }, 0);
}

// Give the designer the content shape without resending the original business data.
export function contentProfile(site, slots) {
  const visible = site.sections.filter((s) => !s.hidden);
  const offerings = site.design.serviceDetails?.length
    ? site.design.serviceDetails
    : site.design.business.services || [];
  const hasPhoto = slots.hero?.includes('photo');
  const lineArt = hasPhoto && site.design.catalog === 'mono' && !site.media?.image;
  const collection = visible.find((s) => s.type === 'gallery')?.photos?.length || 0;
  const canRetain = useOpening(site, site.media?.image || site.design.business.photo);
  const signature = {
    katachi: 'product detail print over a room photograph',
    optimus: 'illustrated interactive waveform and portfolio link',
    stillness: 'sunrise mark and landscape fade',
    mono: 'plan drawing and model index',
    terra: 'curved landscape, field notes and conservation mark',
    spacex: 'orbit drawing and launch sequence',
  };
  return {
    opening: canRetain
      ? 'Hero layout can also be exactly remix to recompose the existing signature artwork and links, or exactly original to preserve the opening. This keeps the original opening and theme, while you compose and reorder everything below it. Consider this after a lost comparison or a lost signature detail. Honor explicit opening changes.'
      : 'Build the hero with the listed bindings.',
    canRetain,
    originalFeature: canRetain ? signature[site.design.catalog] : undefined,
    headlineLength: site.design.headline?.length || 0,
    offerings: offerings.length,
    descriptions: offerings.filter((o) => o.detail?.trim()).length,
    steps: visible.find((s) => s.type === 'steps')?.items?.length || 0,
    collection,
    art: lineArt ? 'drawing' : hasPhoto ? 'photo' : 'type',
    treatment: !hasPhoto
      ? 'Design a typographic poster. Do not reference photo. Pair a large title and short introduction with the primary action. Prefer one purposeful band of color.'
      : lineArt
        ? 'Keep the complete drawing beside the text, away from any overlay. Use the offering list as an architectural index.'
        : collection && site.design.catalog === 'katachi'
          ? 'Treat the room as editorial photography. Keep the focal subject unobstructed. A large gallery with thumbnail navigation will show the individual pieces.'
          : 'Preserve the focal point. Show the title, introduction and action before tall images on phones.',
  };
}

export function composition(plan, slots, sections, profile = {}) {
  if (!conforms(compositionSchema(slots, sections), plan)) fail('Invalid composition fields.');
  if (plan.order.length !== sections.length || new Set(plan.order).size !== sections.length)
    fail('Place every body section exactly once.');
  const [bg, fg, accent] = [plan.paper, plan.ink, plan.accent].map(luminance);
  if ((Math.max(bg, fg) + 0.05) / (Math.min(bg, fg) + 0.05) < 4.5)
    fail('Increase contrast between ink and paper.');
  const line =
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.round(
          0.78 * parseInt(plan.paper.slice(i, i + 2), 16) + 0.22 * parseInt(plan.ink.slice(i, i + 2), 16)
        )
          .toString(16)
          .padStart(2, '0')
      )
      .join('');
  const colors = [plan.paper, plan.ink, plan.accent, accent > 0.179 ? '#000000' : '#ffffff', line];
  const trees = {},
    styles = {};
  const remix = profile.canRetain === true && plan.sections.hero?.layout === 'remix';
  const keepOpening = remix || (profile.canRetain === true && plan.sections.hero?.layout === 'original');
  for (const [key, bindings] of Object.entries(slots)) {
    if (key === 'hero' && keepOpening) continue;
    const {layout, size, weight} = plan.sections[key];
    const {tree, overlay} = parseLayout(layout, key, bindings, plan.gap);
    trees[key] = tree;
    // Keep the type scale proportional when a model gives equally loud
    // headings to every block. These are maxima, not fixed font sizes.
    const display = Math.max(56, plan.sections.hero?.size || 64);
    const cap = key === 'footer' ? 40 : Math.min(64, Math.round(display * 0.75));
    styles[key] = {
      size: key === 'hero' ? display : Math.min(size, cap),
      editorial: true,
      drawing: key === 'hero' && profile.art === 'drawing',
      simpleIndex: key === 'services' && profile.descriptions === 0,
      compactSteps: key === 'steps' && profile.steps >= 3,
      largeGallery: key === 'gallery' && profile.collection > 0,
      weight,
      directed: true,
      overlay,
      bleed: key === 'hero' && plan.fullWidth === 'hero',
      contain:
        (key === 'gallery' && plan.galleryFit === 'contain') ||
        (key === 'hero' && (plan.heroFit === 'contain' || profile.art === 'drawing')),
      photoHeight: plan.photoHeight,
      spotlight: key === 'services' && plan.services === 'spotlight',
      list: key === 'services' && plan.services === 'list',
    };
  }
  return {trees, styles, colors, order: plan.order, keepOpening, remix};
}
