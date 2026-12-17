// Compositions are suggestions to the author and executable local alternatives.
// The server's normal layout parser checks the same expressions on both paths.
import {TEMPLATES} from '../shared/templates.js';
import {contentProfile, composition} from './composition.js';

import guides from '../shared/openDesignProfiles.json' with {type:'json'};

const guideByLayout = {
  auralink:'linear.app', bistro:'nike', crosshaven:'ibm', encore:'oura', folio:'figma',
  hously:'apple', hugo:'airbnb', stillpoint:'oura', split:'airbnb', type:'figma',
};
const photoOpenings = {
  crosshaven:'coverLeft(title,intro,actions,photo)',
  hously:'coverCenter(title,intro,actions,photo)',
  encore:'row(52,photo,pad(title,intro,actions))',
  hugo:'row(48,pad(title,intro,actions),photo)',
  stillpoint:'row(46,stack(title,intro,actions),photo)',
};

const directions = {
  auralink: ['row(45,pad(title,intro,actions),photo)', 'modern', 76, 650, 'services', 'grid'],
  bistro: ['row(45,accent(title,intro,actions),photo)', 'modern', 100, 800, 'services', 'list'],
  crosshaven: ['ink(row(62,title,end(intro,actions)))', 'classic', 112, 400, 'about', 'list'],
  encore: ['center(title,intro,actions)', 'editorial', 112, 400, 'services', 'list'],
  essence: ['row(57,photo,pad(title,intro,actions))', 'editorial', 100, 400, 'gallery', 'list'],
  fizz: ['row(47,accent(title,intro,actions),photo)', 'modern', 112, 800, 'services', 'grid'],
  folio: ['stack(title,intro,actions)', 'modern', 112, 650, 'gallery', 'grid'],
  hously: ['accent(row(66,title,end(intro,actions)))', 'classic', 112, 400, 'services', 'list'],
  hugo: ['center(title,intro,actions)', 'classic', 100, 400, 'services', 'grid'],
  katachi: ['row(46,pad(title,intro,actions),photo)', 'editorial', 100, 400, 'gallery', 'grid'],
  mono: ['row(45,stack(title,intro,actions),photo)', 'modern', 88, 800, 'services', 'list'],
  nexus: ['center(title,intro,actions)', 'modern', 112, 800, 'services', 'grid'],
  optimus: ['stack(title,row(52,intro,end(actions)))', 'modern', 112, 800, 'gallery', 'list'],
  spacex: ['coverLeft(title,intro,actions,photo)', 'modern', 88, 800, 'services', 'list'],
  stillness: ['row(50,photo,center(title,intro,actions))', 'classic', 76, 400, 'services', 'grid'],
  stillpoint: ['stack(title,intro,actions)', 'editorial', 100, 400, 'about', 'list'],
  terra: ['stack(row(62,title,pad(intro,actions)),photo)', 'classic', 88, 400, 'services', 'list'],
  launch: ['coverLeft(title,intro,actions,photo)', 'modern', 112, 800, 'about', 'list'],
  cover: ['coverLeft(title,intro,actions,photo)', 'classic', 88, 400, 'services', 'grid'],
  split: ['row(58,photo,end(pad(title,intro,actions)))', 'classic', 88, 400, 'services', 'list'],
  type: ['stack(title,intro,actions)', 'modern', 112, 650, 'services', 'list'],
};

const palettes = {
  launch: ['#071526', '#f5f8fc', '#b9daff'],
  cover: ['#1a241e', '#fff7e9', '#eedbad'],
  split: ['#fcf0df', '#421e17', '#97301c'],
  type: ['#fffae9', '#19191b', '#d73419'],
};

export function studioPlan(site, slots, alternate = false, locked = false, repair = false) {
  const d = site.design,
    profile = contentProfile(site, slots);
  const theme = TEMPLATES.find((t) => t.id === d.catalog)?.theme;
  const photo = slots.hero?.includes('photo');
  const key = theme ? d.catalog : Object.hasOwn(palettes, d.layout) ? d.layout : photo ? 'split' : 'type';
  const [base, font, size, weight, first, mode] = directions[key];
  const lead = photo && Object.hasOwn(photoOpenings,key) ? photoOpenings[key] : base;
  const [paper, ink, accent] = theme ? [theme.bg, theme.ink, theme.accent] : palettes[key];
  const order = site.sections.filter((s) => !s.hidden).map((s) => s.type);
  const work=site.sections.find(s=>s.type==='showcase' && !s.hidden);
  if (!site.example && order.includes('visit')) order.push(...order.splice(order.indexOf('visit'),1));
  const opener=work && ['portfolio','posters','plans','schedule','sequence'].includes(work.mode);
  // Give the primary action a short path to the offerings. Keep the
  // editorial order for examples, and respect the editor's alternate layout.
  const offerFirst = d.templateArt && !site.example && ['type','crosshaven'].includes(key) && order.includes('services');
  const priority = alternate && order.includes(d.destination) ? d.destination
    : offerFirst ? 'services' : opener ? 'showcase' : first;
  if (order.includes(priority)) order.unshift(...order.splice(order.indexOf(priority), 1));
  if (!alternate && d.templateArt && !site.example && key==='nexus' && order.includes('gallery')) {
    // Follow the options with the actual work, before the detailed guide.
    order.splice(order.indexOf('gallery'),1);
    order.splice(order.indexOf('services')+1,0,'gallery');
  }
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
  const projectIndex = ['folio', 'mono', 'katachi', 'optimus'].includes(key);
  const layout = {
    hero,
    services: wide ? 'stack(title,items)' : 'row(32,top(title),items)',
    about: alternate ? 'frame(title,story)' : 'row(32,top(title),story)',
    gallery: alternate || projectIndex ? 'row(28,top(title),content)' : 'stack(title,content)',
    showcase: !alternate && (['ledger','demo','schedule'].includes(work?.mode) || work?.linkedServices)
      ? 'row(31,top(title),content)' : 'stack(title,content)',
    faq: 'row(36,top(title),content)',
    steps: alternate || ['crosshaven','encore'].includes(key) ? 'stack(title,content)' : 'row(32,top(title),content)',
    footer: alternate
      ? 'ink(stack(identity,note),row(60,action,top))'
      : ['encore', 'essence', 'stillpoint', 'nexus', 'hugo', 'stillness', 'launch'].includes(key)
        ? 'row(60,stack(identity,note),end(action,top))'
        : 'ink(row(58,stack(identity,note),stack(action,top)))',
  };
  return {
    order,
    heroFit: profile.art === 'drawing' || ['auralink','fizz'].includes(key) || repair ? 'contain' : 'cover',
    galleryFit: ['spacex','bistro','essence','stillness','hously','stillpoint'].includes(key) ? 'cover' : 'contain',
    font,
    paper,
    ink,
    accent,
    radius: ['hugo', 'stillness', 'auralink'].includes(key) ? 24 : 0,
    space: ['bistro', 'nexus', 'fizz'].includes(key) ? 12 : ['encore', 'stillpoint', 'essence'].includes(key) ? 40 : 24,
    gap: simple ? 12 : ['encore', 'hugo', 'stillpoint', 'type'].includes(key) ? 32 : 24,
    focus: 50,
    horizon: 50,
    photoHeight: repair ? 30 : lead.startsWith('stack') ? 40 : 50,
    fullWidth: hero.startsWith('cover') || ['bistro','fizz','split','essence','crosshaven','hously'].includes(key) ? 'hero' : 'none',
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
  const profile = contentProfile(site, slots);
  // The launch opening already frames the rocket and stacks copy over the photo on phones.
  if (!alternate && !repair && !site.design.catalog && site.design.layout === 'launch' &&
      slots.hero?.includes('photo') && !site.design.components?.hero && !site.design.direction?.hero) {
    profile.canRetain = true;
    plan.sections.hero.layout = 'original';
  }
  const spec = composition(plan, slots, sections, profile);
  const key = site.design.catalog || site.design.layout;
  const guide = guides.profiles[guideByLayout[key]];
  if (guide) {
    for (const [region, style] of Object.entries(spec.styles)) {
      if (region === 'hero') style.rhythm = {...guide};
      else if (region !== 'footer') style.sectionSpace = guide.section;
    }
  }
  if (spec.styles.showcase) {
    const work=site.sections.find(s=>s.type==='showcase');
    spec.styles.showcase.sectionSpace=guides.profiles[work?.guide]?.section || 80;
  }
  if (spec.styles.hero) {
    if (['launch','cover','crosshaven','hously'].includes(key)) spec.styles.hero.cinematic = true;
    if (key === 'type' && (site.example || site.design.templateArt) && !slots.hero?.includes('photo')) spec.styles.hero.print = true;
    if (key === 'split') spec.styles.hero.mobilePhoto = true;
  }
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
  if (sections.has('showcase')) checks.push(
    'Keep the interactive showcase reachable. Make its choices easy to distinguish, give the selected work enough room and separate it from adjacent lists.'
  );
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
