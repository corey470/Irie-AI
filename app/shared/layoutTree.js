import { createElement as h } from 'react';

// React in the preview and source generation walk the exact same checked tree.
export function walkLayout(tree,element,binding) {
  let n=0;
  function visit(node) {
    const id='layout-'+(++n);
    if(typeof node==='string') return element('div',{className:'ir-slot ir-'+node,key:id},[binding(node)]);
    return element('div',{className:'ir-box '+id,key:id},node.children.map(visit),node.style);
  }
  return visit(tree);
}
export function Layout({spec,slots}) {
  return walkLayout(spec.tree,(tag,attrs,children)=>h(tag,attrs,...children),name=>slots[name] || null);
}

export function layoutCss(key,spec) {
  const root='.designed-site[data-template][data-edition] [data-piece="'+key+'"]';
  const lines=[];
  const add=(selector,style)=>lines.push(root+selector+'{'+style+'}');
  const paint=tone=>tone==='ink'?'background:var(--ink);color:var(--paper)':tone==='accent'?
    'background:var(--accent);color:var(--accent-ink)':'background:var(--paper);color:var(--ink)';
  add('','display:block;position:relative;isolation:isolate;width:var(--page-wrap);max-width:none;min-height:0;margin:0 auto;padding:0;border:0;box-shadow:none;border-radius:0;'+paint(spec.surface));
  add('::before','display:none');
  if(key!=='hero' && key!=='footer') add('#'+key+'.designed-section','width:var(--page-wrap);max-width:none;display:block;padding:0');
  if(key==='footer') add(' .ir-slot.ir-action a.designed-cta','background:var(--paper)!important;color:var(--ink)!important;border:1px solid currentColor');
  add(' :is(.ir-slot,.ir-box)','min-width:0;max-width:100%;overflow-wrap:anywhere');
  add(' .ir-slot>*','margin:0;min-width:0;max-width:100%');
  add(' .ir-slot :is(h1,h2,.ir-identity)','font:500 clamp(32px,'+spec.size/14+'vw,'+spec.size+'px)/1.025 var(--art-font,var(--face));text-align:inherit;letter-spacing:-.045em;text-transform:none;overflow-wrap:anywhere;text-wrap:balance;margin:0;max-width:none');
  add(' .ir-slot p','font:400 clamp(16px,1.2vw,19px)/1.55 system-ui;color:inherit;max-width:60ch;margin:0;text-align:inherit');
  add(' .ir-slot .designed-hero-copy','padding:0;width:auto;margin:0;text-align:inherit');
  add(' .ir-slot .ic-actions','margin:0;justify-content:var(--action-side,start);gap:12px');
  add(' .ir-slot a.designed-cta','display:inline-flex;justify-content:center;align-items:center;max-width:100%;padding:.9em 1.4em;margin:0;min-height:48px;font:600 15px/1.35 system-ui;overflow-wrap:anywhere;text-align:center;border-radius:var(--art-radius,8px);background:var(--accent)!important;color:var(--accent-ink)!important;border:1px solid transparent');
  add(' .ir-slot a.ic-second','background:var(--paper)!important;color:var(--ink)!important;border-color:var(--line)');
  add(' .ir-slot.ir-photo','min-height:clamp(380px,46vw,740px);position:relative;align-self:stretch;overflow:hidden;border-radius:var(--art-radius,0)');
  add(' .ir-photo .designed-hero-media','position:absolute;inset:0;height:100%;width:100%;min-height:0;margin:0;aspect-ratio:auto');
  add(' .ir-photo .designed-hero-media::after','display:none');
  add(' .ir-photo img','object-fit:cover;object-position:'+spec.focus+'% '+spec.horizon+'%');
  add(' .ir-top','text-decoration:underline;text-underline-offset:4px');
  add(' .ir-items ol.ir-items','display:grid;list-style:none;grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr));gap:var(--art-gap,24px);counter-reset:item;padding:0');
  add(' .ir-items li','counter-increment:item;min-width:0;text-align:left;border-top:1px solid currentColor;padding-block:1em;font:500 clamp(22px,2vw,32px)/1.15 var(--art-font,var(--face))');
  add(' .ir-items li::before','content:counter(item,decimal-leading-zero);display:block;font:500 12px/1 ui-monospace,monospace;margin-bottom:1.25rem');
  add(' .ir-items li p','font-size:16px;margin-top:.8em');
  add(' .ir-slot summary','cursor:pointer');
  add(' .ir-slot .designed-copy','color:inherit');
  walkLayout(spec.tree,(tag,{key:id},children,s)=>{
    if(!s) return;
    const grid=s.split?'minmax(0,'+s.split+'fr) minmax(0,'+(100-s.split)+'fr)':'repeat('+(s.columns||1)+',minmax(0,1fr))';
    const body=['display:grid','grid-template-columns:'+grid,'align-content:'+(s.vertical||'center'),
      'gap:'+(s.gap??spec.gap)+'px','padding:clamp(0px,'+(s.padding||0)/12+'vw,'+(s.padding||0)+'px)',
      'border-radius:'+(s.radius||0)+'px','margin-inline:auto','width:'+(s.width||100)+'%'];
    if(s.line) body.push('border:'+s.line+'px solid var(--line)');
    if(s.tone) body.push(paint(s.tone));
    if(s.align) body.push('text-align:'+s.align,'--action-side:'+s.align);
    add(' .'+id,body.join(';'));
    if(s.align==='center') add(' .'+id+' .ir-slot p','margin-inline:auto');
  },()=>null);
  if (spec.directed) {
    add(' .ir-slot :is(h1,h2,.ir-identity)', 'font-weight:'+spec.weight+';letter-spacing:-.04em');
    add(' .ir-slot.ir-photo', 'min-height:clamp(360px,'+spec.photoHeight+'vw,810px)');
    add(' .ir-slot .ic-kicker','color:inherit;letter-spacing:.1em;line-height:1.35');
    add(' .ir-slot .ir-items li', 'color:inherit');
    if (spec.contain && key==='hero') add(' .ir-photo .designed-hero-media img','object-fit:contain;object-position:center');
    if (spec.contain && key==='gallery') add(' .ir-slot :is(.ic-collection,.designed-gallery) img','object-fit:contain;border-radius:0');
    if (spec.largeGallery) {
      add(' .ir-slot .ic-collection','height:clamp(24rem,58vw,48rem)');
      add(' .ir-slot .designed-gallery','grid-template-columns:repeat(2,minmax(0,1fr))');
    }
    if (spec.list) add(' .ir-items ol.ir-items','grid-template-columns:1fr');
    if (spec.spotlight) {
      add(' .ir-items ol.ir-items','grid-template-columns:1fr');
      add(' .ir-items li:first-child','font-size:clamp(28px,3.6vw,54px);letter-spacing:-.036em');
      lines.push('@media(min-width:1020px){');
      add(' .ir-items ol.ir-items','grid-template-columns:1.25fr 1fr');
      add(' .ir-items li:first-child','grid-row:span 2');
      lines.push('}');
    }
    if (key==='hero' && !spec.bindings.includes('photo')) {
      add(' > .ir-box','min-height:clamp(360px,53svh,650px);padding-block:clamp(40px,5vw,84px)');
    }
    if (spec.bleed) add('', 'width:100%;border-radius:0');
    if (spec.overlay) {
      // A photo behind a solid, legible type panel. Reading order stays intact on phones.
      const side = {left:'start',right:'end',center:'center'}[spec.overlay];
      lines.push('@media(min-width:761px){');
      add(' > .ir-box','grid-template-columns:1fr;align-items:center;isolation:isolate');
      add(' > .ir-box > *','grid-area:1/1');
      add(' > .ir-box > .ir-photo','z-index:-1;min-height:clamp(560px,53vw,820px)');
      add(' > .ir-box > .ir-box','justify-self:'+side+';width:min(88%,43rem);margin:clamp(24px,5vw,88px);background:var(--paper);color:var(--ink)');
      lines.push('}');
    }
  }
  lines.push('@media(max-width:760px){');
  add(' .ir-box.ir-box','grid-template-columns:minmax(0,1fr);width:100%;gap:min(20px,'+spec.gap+'px)');
  add(' .ir-box .ir-slot.ir-photo','min-height:0;aspect-ratio:1.45;order:2');
  add(' .ir-slot :is(h1,h2,.ir-identity)','font-size:clamp(30px,'+Math.min(11.8,spec.size/5)+'vw,52px)');
  add(' .ir-box .ir-slot p','font-size:16px');
  if (spec.directed) {
    if (spec.compactSteps) {
      add(' .ir-slot .ic-steps','grid-template-columns:1fr;gap:0');
      add(' .ir-slot .ic-steps li','display:grid;grid-template-columns:2rem 1fr;gap:.35rem .75rem;align-items:start;padding:1rem 0;border:0;border-top:1px solid currentColor;border-radius:0');
      add(' .ir-slot .ic-steps small','grid-row:span 2;width:2rem');
      add(' .ir-slot .ic-steps h3','margin:0;font-size:1.35rem;line-height:1.3');
    }
    add(' .ir-box.ir-box','padding-inline:min(5vw,20px)');
    add(' .ir-box .ir-box.ir-box','padding-inline:min(3vw,12px)');
    add(' .ir-slot.ir-photo','min-height:0');
    add(' .ir-slot .ic-actions','flex-wrap:wrap');
  }
  lines.push('}');
  return lines.join('\n');
}

export function artCss(art) {
  if(!art) return '';
  const root='.designed-site[data-template][data-edition][data-art]';
  const font=art.font==='editorial'?'IrieEditorial,Georgia,serif':art.font==='classic'?'Georgia,serif':'system-ui,sans-serif';
  return [
    art.fontData?'@font-face{font-family:IrieEditorial;src:url('+art.fontData+') format("woff2");font-display:swap}':'',
    root+'{--art-font:'+font+';--art-radius:'+art.radius+'px;--art-gap:'+art.gap+'px;--face:'+font+'!important}',
    root+' .designed-nav{min-height:4.8rem;border:0;align-items:center}',
    root+' .designed-nav .designed-brand{font-family:var(--art-font);font-size:1.7rem;letter-spacing:-.04em}',
    root+' [data-piece]{margin-block:'+art.space+'px;border-radius:var(--art-radius)}',
    root+' .designed-hero[data-piece]{margin-top:0}',
    root+' [data-piece=footer]{margin-bottom:0}',
    root+' .ic-steps li,'+root+' .ic-plans article{border-radius:var(--art-radius)}',
    root+' .ic-steps li h3,'+root+' .ic-plans article h3{font-family:var(--art-font)}',
    '@media(max-width:760px){'+root+' [data-piece]{margin-block:12px}}',
  ].join('\n');
}
