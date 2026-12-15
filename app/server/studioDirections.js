// Compositions are suggestions to the author and executable local alternatives.
// The server's normal layout parser checks the same expressions on both paths.
import {TEMPLATES} from '../shared/templates.js';
import {contentProfile, composition} from './composition.js';

const directions = {
  auralink: ['row(44,pad(title,intro,actions),frame(photo))', 'modern', 76, 650, 'services', 'grid'],
  bistro: ['row(48,accent(title,intro,actions),photo)', 'modern', 100, 800, 'services', 'list'],
  crosshaven: ['ink(row(60,title,end(intro,actions)))', 'classic', 88, 400, 'about', 'list'],
  encore: ['center(title,frame(intro,actions))', 'editorial', 112, 400, 'services', 'list'],
  essence: ['row(57,photo,pad(title,intro,actions))', 'editorial', 100, 400, 'gallery', 'list'],
  fizz: ['row(47,pad(title,intro,actions),photo)', 'modern', 112, 800, 'gallery', 'grid'],
  folio: ['stack(title,row(60,intro,end(actions)))', 'modern', 112, 650, 'gallery', 'grid'],
  hously: ['frame(row(54,title,stack(intro,actions)))', 'modern', 76, 500, 'services', 'list'],
  hugo: ['center(title,intro,actions)', 'classic', 76, 500, 'services', 'grid'],
  katachi: ['row(46,pad(title,intro,actions),photo)', 'editorial', 100, 400, 'gallery', 'grid'],
  mono: ['row(45,stack(title,intro,actions),photo)', 'modern', 88, 800, 'services', 'list'],
  nexus: ['center(title,intro,actions)', 'modern', 88, 800, 'pricing', 'grid'],
  optimus: ['stack(title,row(52,intro,end(actions)))', 'modern', 112, 800, 'gallery', 'list'],
  spacex: ['coverLeft(title,intro,actions,photo)', 'modern', 88, 800, 'services', 'list'],
  stillness: ['row(50,photo,center(title,intro,actions))', 'classic', 76, 400, 'services', 'grid'],
  stillpoint: ['narrow(center(title,intro,actions))', 'editorial', 100, 400, 'about', 'list'],
  terra: ['stack(row(62,title,pad(intro,actions)),photo)', 'classic', 88, 400, 'services', 'list'],
  launch: ['coverLeft(title,intro,actions,photo)', 'modern', 88, 800, 'about', 'list'],
  cover: ['coverCenter(title,intro,actions,photo)', 'classic', 76, 400, 'services', 'grid'],
  split: ['row(56,photo,pad(title,intro,actions))', 'classic', 76, 400, 'services', 'list'],
  type: ['row(58,title,ink(intro,actions))', 'modern', 88, 650, 'services', 'spotlight'],
};

const palettes = {
  launch: ['#071526', '#f5f8fc', '#b9daff'],
  cover: ['#211c23', '#fbf4ed', '#ffdfc3'],
  split: ['#fcf0df', '#421e17', '#97301c'],
  type: ['#f1faf8', '#133745', '#006462'],
};

export function studioPlan(site, slots, alternate = false, locked = false, repair = false) {
  const d = site.design,
    profile = contentProfile(site, slots);
  const theme = TEMPLATES.find((t) => t.id === d.catalog)?.theme;
  const photo = slots.hero?.includes('photo');
  const key = theme ? d.catalog : Object.hasOwn(palettes, d.layout) ? d.layout : photo ? 'split' : 'type';
  const [lead, font, size, weight, first, mode] = directions[key];
  const [paper, ink, accent] = theme ? [theme.bg, theme.ink, theme.accent] : palettes[key];
  const order = site.sections.filter((s) => !s.hidden).map((s) => s.type);
  const priority = alternate && order.includes(d.destination) ? d.destination : first;
  if (order.includes(priority)) order.unshift(...order.splice(order.indexOf(priority), 1));
  let hero = lead;
  if (alternate || photo !== lead.includes('photo')) {
    hero = photo
      ? lead.startsWith('row')
        ? 'stack(pad(title,intro,actions),photo)'
        : 'row(49,pad(title,intro,actions),photo)'
      : lead.includes('row')
        ? 'narrow(title,intro,actions)'
        : 'row(58,title,pad(intro,actions))';
  }
  if (repair) hero = photo ? 'row(50,photo,pad(title,intro,actions))' : 'stack(title,intro,actions)';
  if (profile.canRetain && !alternate && !repair) hero = 'remix';
  if (locked) hero = 'original';
  const simple = repair || profile.headlineLength > 42;
  const wide = alternate || mode === 'grid';
  const layout = {
    hero,
    services: wide ? 'stack(title,items)' : 'row(32,top(title),items)',
    about: alternate ? 'frame(title,story)' : key === 'launch' ? 'stack(title,story)' : 'row(36,title,story)',
    gallery: alternate ? 'row(30,top(title),content)' : 'stack(title,content)',
    faq: 'row(36,top(title),content)',
    steps: alternate ? 'stack(title,content)' : 'row(32,top(title),content)',
    footer: alternate
      ? 'ink(stack(identity,note),row(60,action,top))'
      : 'ink(row(58,stack(identity,note),stack(action,top)))',
  };
  return {
    order,
    heroFit: profile.art === 'drawing' || repair ? 'contain' : 'cover',
    galleryFit: 'contain',
    font,
    paper,
    ink,
    accent,
    radius: ['hugo', 'stillness', 'auralink'].includes(key) ? 24 : 0,
    space: 24,
    gap: simple ? 12 : 24,
    focus: 50,
    horizon: 50,
    photoHeight: repair ? 30 : lead.startsWith('stack') ? 40 : 50,
    fullWidth: hero.startsWith('cover') || key === 'bistro' ? 'hero' : 'none',
    services: alternate ? (mode === 'grid' ? 'list' : 'grid') : mode,
    sections: Object.fromEntries(
      Object.entries(slots).map(([k, b]) => [
        k,
        {
          layout: layout[k] || 'stack(' + b.join(',') + ')',
          size: k === 'hero' ? (simple ? 56 : size) : k === 'footer' ? 40 : k === order[0] ? 56 : 40,
          weight: k === 'hero' ? weight : font === 'modern' ? 650 : 400,
        },
      ])
    ),
  };
}

export function localComposition(site, slots, alternate, locked, repair) {
  const plan = studioPlan(site, slots, alternate, locked, repair);
  const sections = site.sections.filter((s) => !s.hidden).map((s) => s.type);
  const spec = composition(plan, slots, sections, contentProfile(site, slots));
  return {plan, spec};
}

// Visible design objectives, never instructions to invent missing content.
// These checks are identical in both viewing orders. Do not identify which
// side was generated or expose the author's choices to the independent judge.
export function designCriteria(site, profile) {
  const sections = new Set(site.sections.filter((s) => !s.hidden).map((s) => s.type));
  const checks = [
    'Look for a deliberate relationship between the headline, the action and the next section on each screen. An earlier button alone is not a win.',
  ];
  if (profile.canRetain && profile.originalFeature)
    checks.push(
      'Check whether the ' +
        profile.originalFeature +
        ' or an equally purposeful replacement supports the goal. Preserve the functions of the original links.'
    );
  if (profile.art === 'drawing')
    checks.push(
      'Keep the full plan legible, including the outer lines. Check that the model index is easy to scan.'
    );
  if (profile.art === 'type')
    checks.push(
      'Look for intentional line breaks and varied scale. Avoid a generic column with several headings competing at the same size.'
    );
  if (profile.collection)
    checks.push(
      'The gallery needs a visible focal image and a clear way to browse the collection. Keep controls distinguishable from captions.'
    );
  if (profile.steps)
    checks.push(
      'Make the sequence easy to follow on a phone. Separate the process visually from the service choices.'
    );
  if (sections.has('pricing'))
    checks.push('Readers should be able to match a price to its plan and see the billing interval.');
  if (sections.has('faq'))
    checks.push('Questions should read as interactive rows, with a clear separation from surrounding copy.');
  if (sections.has('services') && profile.offerings > 1)
    checks.push(
      profile.descriptions
        ? 'Keep offering names more prominent than details. Make neighboring offerings easy to compare.'
        : 'Make the short offering names read as an index. Avoid large empty cards.'
    );
  return checks;
}
