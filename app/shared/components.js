import { Layout, layoutCss } from './layoutTree.js';
import { createElement as h } from 'react';

export const componentNames = {hero:'Hero',services:'Services',about:'About',footer:'Footer',
  showcase:'Showcase',gallery:'Gallery',pricing:'Pricing',steps:'Steps',faq:'FAQ',visit:'Contact',reviews:'Reviews'};
export function canCompose(site) {
  const d=site?.design;
  return Boolean(d?.edition==='studio' && d.business && !d.sourceTemplate && !d.pagePlan && !d.cinematic && !site.media?.scene);
}
export function allBindings(site) {
  if (!canCompose(site)) return {};
  const slots=componentSlots(site);
  for(const {type,hidden} of site.sections) {
    if (!hidden && Object.hasOwn(componentNames,type) && !slots[type] && type!=='services') slots[type]=['title','content'];
  }
  return slots;
}
export function componentSlots(site) {
  const slots = {};
  const design = site.design;
  if (!canCompose(site)) return slots;
  const photo = site.media?.image || design.business.photo;
  const visible = key=>site.sections.some(s=>s.type===key && !s.hidden);
  const previous=design.components?.hero;
  if (!site.media?.video && (!photo || !/^https?:/i.test(photo) || design.direction?.hero==='center')) {
    slots.hero = ['title','intro','actions'];
    if (photo && (previous ? (previous.tree ? previous.bindings.includes('photo') : previous.groups.flat().includes('photo')) : design.direction?.hero!=='center' && (design.layout!=='type' || site.media?.image || design.direction?.hero))) slots.hero.push('photo');
  }
  if (visible('services') && (design.serviceDetails || design.business.services)?.length) slots.services = ['title','items'];
  if (visible('about')) slots.about = ['title','story'];
  slots.footer = ['identity','note','action','top'];
  return slots;
}

// The same slot tree drives the in-app preview and the portable React source.
// A model can rearrange bound content, but never supplies HTML, JS, styles or links.
export function ComponentGrid({spec,slots}) {
  return h('div',{className:'ir-grid'},spec.groups.map((group,i)=>
    h('div',{className:columnClass(group),key:i},group.map(name=>slots[name] || null))));
}
export function columnClass(group) {
  return 'ir-column' + (group.includes('photo')?' ir-image-column':'');
}
export function renderPiece(key,spec,slots,components) {
  const View = components?.[key] || (spec.tree ? Layout : ComponentGrid);
  return h(View,{spec,slots});
}

export function componentCss(key,spec) {
  if (spec.tree) return layoutCss(key,spec);
  const {groups,split,size,gap,inset,radius,align,surface,columns,rule} = spec;
  const root = '.designed-site[data-template][data-edition] [data-piece='+key+']';
  const palette = {paper:['paper','ink'],reverse:['ink','paper'],accent:['accent','accent-ink']}[surface];
  const bg = 'var(--'+palette[0]+')', fg = 'var(--'+palette[1]+')';
  const layout = groups.length===1 ? 'minmax(0,1fr)' : 'minmax(0,'+split+'fr) minmax(0,'+(100-split)+'fr)';
  const image = groups.some(group=>group.includes('photo'));
  const padding = 'clamp(22px,'+inset/14+'vw,'+inset+'px)';
  const lines = [];
  const add=(selector,body)=>lines.push(root+selector+'{'+body+'}');
  add('', 'display:block;position:relative;isolation:isolate;margin:0 auto;width:var(--page-wrap);max-width:none;min-height:0;overflow:clip;background:'+bg+';color:'+fg+';padding:0;box-shadow:none;border:0;border-radius:'+radius+'px;aspect-ratio:auto');
  add('::before','display:none');
  add(' .ir-grid','display:grid;grid-template-columns:'+layout+';gap:'+(image?0:gap)+'px;padding:'+(image?'0':padding)+';align-items:stretch;'+(rule?'border-block:1px solid color-mix(in srgb,currentColor 22%,transparent)':''));
  add(' .ir-column','min-width:0;display:flex;flex-direction:column;gap:'+gap+'px;justify-content:center;text-align:'+align+';overflow-wrap:anywhere');
  add(' .ir-column > *','margin:0;min-width:0;max-width:100%');
  add(' .ir-column :is(h1,h2,.ir-identity)','font-size:clamp(32px,'+(size/14)+'vw,'+size+'px);line-height:1.02;letter-spacing:-.046em;text-align:'+align+';text-wrap:balance;max-width:22ch;overflow-wrap:anywhere;text-transform:none');
  add(' .ir-column :is(h1,h2,p)','margin:0;'+(align==='center'?'margin-inline:auto':''));
  add(' .ir-column p','max-width:54ch;font:400 clamp(16px,1.25vw,20px)/1.55 system-ui;color:inherit');
  add(' .ir-column .ic-kicker','margin-bottom:1.2em');
  add(' .ir-column .ic-actions','justify-content:'+(align==='center'?'center':'flex-start')+';margin:0');
  add(' .ir-column a.designed-cta','background:'+fg+'!important;color:'+bg+'!important;border:1px solid transparent;border-radius:'+Math.max(radius,4)+'px;padding:.9em 1.5em;display:inline-flex;align-items:center;justify-content:center;min-height:46px;line-height:1.25;align-self:'+(align==='center'?'center':'flex-start')+';margin:0;max-width:100%;overflow-wrap:anywhere;font:600 15px/1.35 system-ui');
  add(' .ir-column a.ic-second','background:'+bg+'!important;color:'+fg+'!important;border:1px solid currentColor');
  if (key==='hero') {
    add(' .ir-grid','min-height:clamp(400px,62svh,730px)');
    add(' .ir-column:not(.ir-image-column)','padding:'+(image?padding:'0'));
    add(' .ir-image-column','position:relative;min-height:430px');
    add(' .ir-image-column .designed-hero-media','position:absolute;inset:0;height:100%;min-height:0;aspect-ratio:auto;margin:0');
    add(' .ir-image-column .designed-hero-media::after','display:none');
    add(' .ir-image-column img','object-position:50% 50%');
    add(' .designed-hero-copy','padding:0;width:100%;text-align:'+align+';align-self:auto');
  }
  if (key==='services') {
    add(' .ir-items','display:grid;list-style:none;grid-template-columns:repeat('+columns+',minmax(0,1fr));gap:'+gap+'px;counter-reset:service;padding:0');
    add(' .ir-items li','counter-increment:service;min-width:0;text-align:left;border-top:1px solid currentColor;padding-block:1rem;font:500 clamp(22px,2vw,32px)/1.18 var(--face)');
    add(' .ir-items li::before','content:counter(service,decimal-leading-zero);display:block;font:500 12px/1.2 ui-monospace,monospace;margin-bottom:1rem');
    add(' .ir-items li p','font-size:16px;margin-top:.75rem');
    add(' .ir-items summary','cursor:pointer');
  }
  if (key==='footer') {
    add(' .ir-column','align-items:'+(align==='center'?'center':'flex-start'));
    add(' .ir-top','font-size:14px;text-decoration:underline;text-underline-offset:4px;min-height:34px');
  }
  lines.push('@media(max-width:760px){');
  add(' .ir-grid','grid-template-columns:minmax(0,1fr);min-height:0;padding:'+(image?0:'28px 20px')+';gap:'+(image?0:Math.min(gap,20))+'px');
  add(' .ir-column','gap:'+Math.min(gap,20)+'px');
  add(' .ir-column :is(h1,h2,.ir-identity)','font-size:clamp(30px,'+Math.min(11,size/6)+'vw,52px)');
  add(' .ir-image-column','min-height:0;aspect-ratio:1.6;order:2');
  add(' .ir-items','grid-template-columns:1fr');
  lines.push('}');
  return lines.join('\n');
}
