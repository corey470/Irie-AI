// The brief can select these values only. Never put model output into a stylesheet.
export const choices = {
  hero: {left:'Photo left', right:'Photo right', cover:'Full cover', center:'Centered text'},
  palette: {navy:'Midnight', clay:'Terracotta', forest:'Evergreen', paper:'Monochrome'},
  type: {serif:'Serif', sans:'Sans serif'},
  services: {cards:'Cards', list:'List', accordion:'Accordion'},
};
export const labels = {hero:'Hero',palette:'Palette',type:'Headings',services:'Services'};
export const colors = {
  navy:['#101d31','#f3f6fb','#aecbff','#0b213f','#384860'],
  clay:['#fbf3e9','#492a20','#a74425','#fffaf1','#dbc4b5'],
  forest:['#103e34','#fcf9e9','#c8ed91','#123a2d','#466a5d'],
  paper:['#f9f9f6','#191a1b','#202122','#fff','#d0d0cd'],
};
export function directionOptions(site) {
  const options = {...choices};
  const photo = site.media?.image || site.design.business.photo;
  if (!photo || /^https?:/i.test(photo) || site.media?.video) {
    options.hero = site.media?.video ? {} : {center:choices.hero.center};
  }
  if (!site.sections.some(s => s.type === 'services' && !s.hidden)) delete options.services;
  else if (!site.design.serviceDetails?.some(item=>item.detail?.trim())) {
    options.services = {cards:choices.services.cards,list:choices.services.list};
  }
  return options;
}

export function directionCss(d = {}) {
  const root = '.designed-site[data-template][data-direction]';
  const styles = [];
  const rule = (selector, body) => styles.push(root + selector + ' { ' + body + ' }');
  const custom = Array.isArray(d.custom) && d.custom.length===5 &&
    d.custom.every(value=>typeof value==='string' && /^#[0-9a-f]{6}$/i.test(value));
  if (Object.hasOwn(colors,d.palette) || custom) {
    const [bg,ink,accent,text,line] = Object.hasOwn(colors,d.palette)?colors[d.palette]:d.custom;
    rule('', '--paper:'+bg+'!important;--ink:'+ink+'!important;--accent:'+accent+'!important;--accent-ink:'+text+'!important;--line:'+line+'!important');
    rule(' .designed-hero:not([data-layout=cover])','background:var(--paper);color:var(--ink)');
    rule(' .designed-services li','background:var(--paper);color:var(--ink)');
    rule(' .designed-services li p','color:inherit');
    rule(' .designed-services li::before','color:var(--ink)');
    rule(':not([data-contrast=true]) .ic-actions a.designed-cta:first-child','background:var(--accent);color:var(--accent-ink)!important;border-color:transparent');
    rule(' .ic-actions a.ic-second','background:var(--paper);color:var(--ink)!important;border:1px solid var(--line)');
  }
  if (d.type) {
    const serif = d.type === 'serif';
    rule(' :is(.designed-hero h1,.designed-section h2,.designed-brand)',serif
      ? 'font-family:Georgia,serif;font-weight:400;font-style:normal;text-transform:none;letter-spacing:-.045em;line-height:1.03'
      : 'font-family:system-ui,sans-serif;font-weight:670;font-style:normal;text-transform:none;letter-spacing:-.052em;line-height:1.02');
  }
  if (d.hero) {
    rule(' .designed-hero::before','display:none');
    rule(' .designed-hero-media','margin:0');
    const split = ['left','right'].includes(d.hero);
    rule(' .designed-hero .designed-hero-copy','align-self:center;text-align:'+(split ? 'left' : 'center'));
    rule(' .designed-hero .designed-hero-copy :is(h1,p)','margin-inline:'+(split ? '0' : 'auto'));
    rule(' .designed-hero .ic-actions','justify-content:'+(split ? 'start' : 'center'));
    if (split) {
      rule(' .designed-hero','grid-template-columns:1fr 1fr;min-height:clamp(32rem,72svh,53rem);overflow:hidden');
      rule(' .designed-hero-media::after','display:none');
      rule(' .designed-hero-copy','padding:clamp(2rem,4vw,4rem)');
      rule(':not([data-compact=true]) .designed-hero h1','font-size:clamp(2.4rem,4.6vw,4.75rem)');
      if (d.hero === 'left') rule(' .designed-hero-media','order:-1');
      styles.push('@media(max-width:760px){'+root+' .designed-hero{grid-template-columns:1fr;min-height:0}'+root+' .designed-hero-media{order:1;min-height:0;aspect-ratio:1.35}'+root+' .designed-hero-copy{padding:2rem 1.25rem}}');
    }
  }
  if (d.hero === 'cover' || (d.palette && !d.hero) || d.shade) {
    rule(' .designed-hero[data-layout=cover]','color:white;background:#131919;overflow:hidden');
    rule(' .designed-hero[data-layout=cover] .designed-hero-media::after', d.shade
      ? 'background:rgba(7,14,22,.73)' : 'background:linear-gradient(0deg,#07121aba,#07121a61)');
  }
  if (d.services && d.services !== 'accordion') {
    const cards = d.services === 'cards';
    rule(' #services.designed-section','grid-template-columns:1fr;gap:2rem');
    rule(' #services .designed-services','display:grid;grid-template-columns:'+(cards?'repeat(auto-fit,minmax(min(100%,18rem),1fr));gap:1rem':'1fr;gap:0')+';border:0;background:none');
    rule(' #services .designed-services li','box-shadow:none;min-width:0;'+(cards
      ? 'padding:1.6rem;border:1px solid var(--line);border-radius:.9rem'
      : 'padding:1.35rem 0;border:0;border-top:1px solid var(--line);border-radius:0;background:transparent;color:var(--ink)'));
  }
  return styles.join('\n');
}

export function invalid(message) {
  throw Object.assign(new Error(message), {code:'design_input'});
}
const terms = {
  hero:{left:/\bleft\b/,right:/\bright\b/,cover:/\b(cover|full[- ]bleed|full[- ]width|background (photo|image))\b/,center:/\b(center(ed)?|centre[d]?|text[- ]only)\b/},
  palette:{navy:/\b(navy|midnight|dark blue)\b/,clay:/\b(clay|terracotta|rust)\b/,forest:/\b(evergreen|forest|deep green)\b/,paper:/\b(paper|monochrome|black and white)\b/},
  type:{serif:/\bserif\b/,sans:/\bsans\b/},
  services:{cards:/\b(cards?|tiles?|grid)\b/,list:/\b(rows?|list)\b/,accordion:/\b(accordion|expandable)\b/},
};

export function readBrief(brief) {
  const text = brief.toLowerCase().replace(/sans[- ]?serif/g,'sans');
  if (/\b(no|not|avoid|don't|never|without|except|instead of|remove)\b/.test(text)) invalid('Describe the look you want using positive choices.');
  const result = {};
  for (const [key,patterns] of Object.entries(terms)) {
    const values = Object.keys(patterns).filter(value => patterns[value].test(text));
    if (values.length > 1) invalid('Choose one option for ' + labels[key].toLowerCase() + '.');
    if (values.length) result[key] = values[0];
  }
  return result;
}
