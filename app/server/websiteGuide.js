import { load } from 'cheerio/slim';
import postcss from 'postcss';
import { stringify } from 'yaml';
import { approvedGuide } from '../shared/importedGuide.js';
import { businessWebsiteUrl, fetchPublicSite } from './publicSite.js';

const colorNames = {
  paper: ['color-canvas', 'color-background', 'background', 'canvas', 'paper', 'bg', 'bs-body-bg'],
  ink: ['color-ink', 'color-text', 'foreground', 'text', 'ink', 'color-foreground', 'bs-body-color'],
  accent: ['color-accent', 'color-primary', 'brand-primary', 'primary', 'accent', 'bs-primary'],
};

function color(value) {
  if (/^#[\da-f]{6}$/i.test(value)) return value.toLowerCase();
  if (/^#[\da-f]{3}$/i.test(value)) return '#' + Array.from(value.slice(1), c => c.repeat(2)).join('').toLowerCase();
  const rgb = /^rgb\(\s*(\d{1,3})[,\s]+(\d{1,3})[,\s]+(\d{1,3})\s*\)$/i.exec(value);
  if (rgb && rgb.slice(1).every(n => Number(n) <= 255)) return '#' + rgb.slice(1).map(n => Number(n).toString(16).padStart(2,'0')).join('');
  return {white:'#ffffff',black:'#000000'}[value.toLowerCase()] || '';
}

function pixels(value, upper) {
  if (value === '0') return 0;
  const match = /^(\d*\.?\d+)(px|rem)$/.exec(value);
  if (!match) return undefined;
  const size = Math.round(Number(match[1]) * (match[2] === 'rem' ? 16 : 1));
  return size <= upper ? size : undefined;
}

function styles(sheets) {
  const vars = new Map();
  const base = new Map();
  const headings = new Map();
  const buttons = new Map();
  const sections = new Map();
  for (const sheet of sheets) {
    let root;
    try { root = postcss.parse(sheet); } catch { continue; }
    root.walkRules(rule => {
      for (let parent = rule.parent; parent?.type !== 'root'; parent = parent?.parent) {
        if (!parent || (parent.type === 'atrule' && parent.name !== 'layer')) return;
      }
      const selectors = rule.selectors;
      const isRoot = selectors.some(s => /^:root$|^:host$|^html$|^body$/.test(s));
      const isButton = selectors.some(s => /^(?:button|\.(?:btn|button|cta)(?:-primary)?|\.primary-cta)$/.test(s));
      for (const {type,prop,value} of rule.nodes || []) {
        if (type !== 'decl') continue;
        if (isRoot && prop.startsWith('--')) vars.set(prop, value.trim());
        if (isRoot) base.set(prop, value.trim());
        if (selectors.includes('h1')) headings.set(prop, value.trim());
        if (isButton) buttons.set(prop, value.trim());
        if (selectors.includes('section')) sections.set(prop, value.trim());
      }
    });
  }
  const resolve = (value = '', depth = 0) => {
    if (depth > 5) return '';
    const match = /^var\(\s*(--[\w-]+)(?:,\s*(.+))?\s*\)$/.exec(value);
    return match ? resolve(vars.get(match[1]) || match[2]?.trim(), depth + 1) : value;
  };
  const token = names => names.map(name => resolve(vars.get('--' + name)));
  const property = (map, ...names) => names.map(name => resolve(map.get(name)));
  return {token, property, base, headings, buttons, sections};
}

function measuredGuide(sheets) {
  const {token,property,base,headings,buttons,sections} = styles(sheets);
  const palette = {
    paper: [...property(base,'background-color','background'), ...token(colorNames.paper)].map(color).find(Boolean),
    ink: [...property(base,'color'), ...token(colorNames.ink)].map(color).find(Boolean),
    accent: [...token(colorNames.accent), ...property(buttons,'background-color','background')].map(color).find(Boolean),
  };
  if (!palette.paper || !palette.ink || !palette.accent)
    throw new Error('Irie couldn’t identify background, text and accent colors in this page’s styles. Try another page or upload a DESIGN.md.');

  const stack = [
    ...property(headings,'font-family'), ...token(['font-display','font-heading','heading-font']),
    ...property(base,'font-family'), ...token(['font-sans','font-family','bs-body-font-family']),
  ].find(Boolean) || '';
  const family = stack.split(',')[0].trim().replace(/^(['"])(.*)\1$/, '$2');
  const namedFont = /^[a-z0-9][a-z0-9 .-]{0,56}$/i.test(family) ? family : null;
  const face = /(?:^|,\s*)serif$/i.test(stack) || /georgia|garamond|playfair|fraunces/i.test(family)
    ? 'serif' : /condensed|narrow/i.test(family) ? 'condensed' : 'sans';
  const declaredWeight = property(headings,'font-weight')[0];
  const weight = Number(declaredWeight === 'bold' ? 700 : declaredWeight === 'normal' ? 400 : declaredWeight);
  const tracking = property(headings,'letter-spacing')[0];
  const trackingValue = /^-?\d*\.?\d+em$/.test(tracking) ? parseFloat(tracking) : undefined;
  const corner = [...token(['radius','radius-md','border-radius','rounded','bs-border-radius']), ...property(buttons,'border-radius')]
    .map(value => pixels(value,64)).find(value => value !== undefined);
  const gap = [...property(sections,'padding-block'), ...token(['spacing-section','section-spacing','section-gap','space-section'])]
    .map(value => pixels(value,220)).find(value => value >= 24);
  const validWeight = Number.isInteger(weight) && weight >= 100 && weight <= 950;
  const validTracking = Number.isFinite(trackingValue) && Math.abs(trackingValue) <= .15;
  const guide = approvedGuide({...palette, layout:'auto', face, family:namedFont || 'Arial',
    weight:validWeight ? weight : 600, tracking:validTracking ? trackingValue : 0, radius:corner ?? 0, gap:gap ?? 80});
  if (!guide) throw new Error('The extracted text and background did not pass the contrast check. Try another page or upload a DESIGN.md.');
  const defaults = [
    !namedFont && 'typeface', !validWeight && 'heading weight', !validTracking && 'letter spacing',
    corner === undefined && 'button corners', gap === undefined && 'section spacing',
  ].filter(Boolean);
  return {guide,defaults};
}

export async function generateWebsiteGuide(input, fetchSource = fetchPublicSite, signal) {
  const url = businessWebsiteUrl(input);
  const page = await fetchSource(url, {
    accept:'text/html', types:['text/html','application/xhtml+xml'], maxBytes:900_000, timeout:6500, signal,
  });
  const $ = load(page.body.toString('utf8'));
  const sources = [];
  $('link[rel="stylesheet"][href], style').slice(0,24).each((_, node) => {
    const tag = $(node);
    if (tag.attr('media') && tag.attr('media') !== 'all') return;
    if (node.name === 'style') {
      sources.push(tag.text().slice(0,180_000));
      return;
    }
    try {
      const href = new URL(tag.attr('href'), page.url);
      if (href.origin === page.url.origin && sources.filter(entry => entry instanceof URL).length < 4) sources.push(href);
    } catch { /* Ignore invalid stylesheet URLs. */ }
  });
  const sheets = await Promise.all(sources.map(async source => {
    if (typeof source === 'string') return source;
    try {
      const result = await fetchSource(source, {
        accept:'text/css', types:['text/css'], maxBytes:375_000, timeout:4000, origin:page.url.origin, signal,
      });
      return result.body.toString('utf8');
    } catch { return ''; }
  }));
  signal?.throwIfAborted();
  const {guide,defaults} = measuredGuide(sheets);
  const source = page.url.origin + page.url.pathname;
  const family = guide.family + (guide.face === 'serif' ? ', serif' : ', sans-serif');
  const yaml = stringify({
    name:page.url.hostname,
    colors:{canvas:guide.paper,ink:guide.ink,accent:guide.accent},
    typography:{display:{fontFamily:family,fontWeight:guide.weight,letterSpacing:guide.tracking+'em'}},
    rounded:{small:guide.radius+'px'},
    spacing:{section:guide.gap+'px'},
  });
  const notes = defaults.length ? '\nIrie defaults: ' + defaults.join(', ') + '.\n' : '';
  const markdown = '---\n'+yaml+'---\n\n# Website design reference\n\nSource: '+source+
    '\n\n## Layout\n\nChoose the composition around the needs of the business and its visitors.\n'+notes;
  return {guide,defaults,source,markdown};
}
