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
  if(key==='visit') add('#visit.designed-section','padding:clamp(24px,4vw,64px)');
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
    // A call to action must separate from its panel as well as its text.
    if (spec.editorial && key==='hero' && s.tone) {
      const [fill,text]=s.tone==='accent'?['accent-ink','accent']:s.tone==='ink'?['paper','ink']:['accent','accent-ink'];
      body.push('--ir-fill:var(--'+fill+');--ir-text:var(--'+text+')');
    }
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
  if (spec.editorial) {
    // Keep card and list content subordinate to the section label. Give
    // body blocks a consistent minimum separation even in dense layouts.
    if (key!=='hero' && key!=='footer') {
      const space = Number.isFinite(spec.sectionSpace) ? Math.min(96,Math.max(48,spec.sectionSpace)) : 80;
      add('#'+key+'.designed-section','margin-block:clamp(40px,'+space/16+'vw,'+space+'px)');
    }
    add(' .ir-title h2','line-height:1.06;text-wrap:balance');
    add(' .ir-title h2+p','margin-top:1em');
    add(' .ir-slot :is(h1,h2,.ir-identity)','font-kerning:normal');
    add(' .ir-slot .ic-actions a.designed-cta','line-height:1.25;padding:1em 1.6em');
    if (key==='hero') {
      add(' .ir-actions .ic-actions a.designed-cta:first-child','background:var(--ir-fill,var(--accent))!important;color:var(--ir-text,var(--accent-ink))!important;border:1px solid currentColor');
      add(' .ir-actions .ic-actions a.designed-cta.ic-second','background:transparent!important;color:inherit!important;border:1px solid currentColor');
      add(' .ir-title h1','line-height:1.01;letter-spacing:-.052em');
      add(' .ir-intro p','max-width:40ch;font-size:clamp(17px,1.45vw,22px)');
      add(' .ir-actions .ic-actions a.designed-cta','min-height:52px;padding:.95em 1.8em;font-size:16px');
      lines.push('.designed-site:is([data-template="fizz"],[data-template="bistro"])[data-edition] [data-piece="hero"] > .ir-box.ir-box{gap:0}');
      lines.push('.designed-site:is([data-template="fizz"],[data-template="bistro"],[data-template="crosshaven"])[data-edition] [data-piece="hero"] .ir-slot.ir-actions .ic-actions a.designed-cta{font-size:18px;min-height:56px}');
      lines.push('.designed-site[data-template="folio"][data-edition] [data-piece="hero"] > .ir-box.ir-box{padding-inline:0}');
      if (spec.rhythm) {
        const {radius,inset,lineHeight}=spec.rhythm;
        if ([radius,inset,lineHeight].every(Number.isFinite)) {
          add(' .ir-slot.ir-actions .ic-actions a.designed-cta','border-radius:'+radius+'px;padding-inline:'+inset+'px');
          add(' .ir-slot.ir-title h1','line-height:'+Math.max(.94,Math.min(1.1,lineHeight)));
        }
      }
      const accent=(id,selector,style,sample=false)=>lines.push(root.replace('[data-template]','[data-template="'+id+'"]'+(sample?':is([data-sample],[data-template-art])':''))+selector+'{'+style+'}');
      accent('bistro',' .ir-slot.ir-title h1','font-style:italic;text-transform:uppercase;font-weight:950;letter-spacing:-.06em');
      accent('bistro',' .ir-actions .ic-actions a.designed-cta','box-shadow:4px 5px 0 var(--paper)');
      if (spec.bindings.includes('photo')) {
        accent('auralink',' > .ir-box > .ir-box','background:#eaf2f8;color:#152b38;border-radius:24px;padding:clamp(24px,3vw,64px)',true);
        accent('hugo',' .ir-slot.ir-photo','border-radius:43% 57% 39% 61% / 58% 39% 61% 42%;overflow:hidden');
        accent('stillpoint',' .ir-slot.ir-photo','border-radius:50% 50% 0 0 / 42% 42% 0 0;overflow:hidden');
        accent('encore',' .ir-title h1','font-style:italic');
        accent('encore',' .ir-title::before','content:"";display:block;width:42%;height:21px;margin-bottom:1.6rem;background:repeating-linear-gradient(var(--ink) 0 1px,transparent 1px 5px)');
      } else {
        // Keep illustrations in their own grid tracks, even when the text wraps.
        const poster=(sel,style)=>spec.print ? add(sel,style) : accent('folio',sel,style);
        const art=spec.print
          ? 'repeating-radial-gradient(circle at 55% 48%,transparent 0 4px,var(--accent) 4px 7px),repeating-radial-gradient(circle at 45% 52%,transparent 0 4px,var(--accent) 4px 7px)'
          : 'radial-gradient(circle at 38% 38%,#2548ff 0 35%,transparent 35.2%),radial-gradient(circle at 62% 62%,#ff6048 0 35%,transparent 35.2%),repeating-radial-gradient(circle at center,#161626 0 1px,transparent 1px 6px)';
        poster(' > .ir-box::after','content:"";display:block;aspect-ratio:1;width:min(100%,36rem);margin:auto;border-radius:50%;background:'+art+';background-blend-mode:multiply');
        lines.push('@media(min-width:761px){');
        poster(' > .ir-box.ir-box','grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);align-items:center');
        poster(' > .ir-box::after','grid-column:2;grid-row:1/4');
        poster(' > .ir-box > *','grid-column:1');
        poster(' .ir-title h1','max-width:11ch');
        lines.push('}@media(max-width:760px){');
        poster(' > .ir-box::after','width:min(68vw,20rem)');
        lines.push('}');
        if(spec.print) {
          add(' > .ir-box::after','border-radius:0;aspect-ratio:4/5;max-height:64svh;background-color:var(--paper)');
          add(' .ir-slot.ir-title h1','text-transform:uppercase;font-weight:900;letter-spacing:-.065em');

          add(' .ir-title h1','color:var(--accent)');
          add(' .ir-intro p','font-family:ui-monospace,monospace');
          // Keep a strip of the poster above the lineup on small screens.
          lines.push('@media(max-width:760px){',
            root.replace('[data-template]','[data-template][data-template-art]')+' > .ir-box::after{width:100%;aspect-ratio:6;max-height:72px}',
            '}');
        }
      }
      if (spec.bleed && !spec.overlay && spec.bindings.includes('photo')) {
        add(' > .ir-box.ir-box', 'gap:0');
        add(' > .ir-box > .ir-box', 'padding-block:clamp(32px,5vw,80px)');
      }
      if(spec.cinematic && spec.overlay) {
        lines.push('@media(min-width:761px){');
        // Preserve white text contrast while the photo loads or if it fails.
        add(' > .ir-box.ir-box','background:#0a1422');
        add(' > .ir-box > .ir-box','background:transparent;padding:0;color:white');
        add(' > .ir-box > .ir-photo::before','content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(90deg,#090b12d9,#090b1294 52%,#090b1222)');
        accent('crosshaven',' > .ir-box > .ir-photo::before','background:linear-gradient(90deg,#061429ec,#061429aa 52%,#06142924)');
        if(spec.overlay==='center')add(' > .ir-box > .ir-photo::before','background:#090b12a8');
        lines.push('}@media(max-width:760px){');
        // Keep the building visible beneath the title without cropping to a portrait.
        accent('hously',' > .ir-box.ir-box','background:#121921;padding:0;gap:0');
        accent('hously',' > .ir-box > .ir-box.ir-box','background:transparent;color:white;z-index:1;padding:2.5rem 6vw 0');
        accent('hously',' > .ir-box > .ir-slot.ir-photo','margin-top:0;aspect-ratio:1.32');
        accent('hously',' > .ir-box > .ir-photo::before','content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(#121921,transparent 50%)');
        lines.push('}');
      }
      if (spec.drawing) {
        add(' .ir-photo','background:#fff;border:1px solid var(--line)');
        add(' .ir-photo .designed-hero-media img','box-sizing:border-box;padding:clamp(16px,3vw,52px)');
        add(' .ir-photo::after','content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,#1421130a 0 1px,transparent 1px 28px),repeating-linear-gradient(90deg,#1421130a 0 1px,transparent 1px 28px)');
      }
      if (!spec.bindings.includes('photo')) {
        // CSS-only ornaments belong to the catalog, never to model output.
        const hero='.designed-site[data-template][data-edition] [data-piece="hero"]';
        const motif=(template,selector,styles)=>lines.push(hero.replace('[data-template]','[data-template="'+template+'"]')+selector+'{'+styles+'}');
        motif('nexus',' > .ir-box','background:radial-gradient(ellipse at 50% 125%,color-mix(in srgb,var(--accent) 20%,transparent),transparent 66%),radial-gradient(var(--line) .8px,transparent .9px) 0 0/19px 19px');
        motif('encore',' .ir-title::before','content:"";display:block;width:min(48rem,83%);height:25px;margin:0 auto 1.75rem;background:repeating-linear-gradient(to bottom,var(--accent) 0 1px,transparent 1px 6px)');
        motif('folio',' .ir-title h1::after','content:"";display:inline-block;width:.65em;height:.65em;border-radius:100%;background:var(--accent);margin-left:.22em');
        motif('stillpoint',' > .ir-box','border-block:0');
        motif('stillpoint',' .ir-title::before','content:"";display:block;width:62px;height:88px;margin:0 auto 24px;border:1px solid currentColor;border-radius:32px 32px 0 0;background:linear-gradient(135deg,transparent 52%,var(--line) 52%)');
        motif('hously',' .ir-title h1','max-width:13ch;letter-spacing:-.065em');
        lines.push(hero.replace('[data-template]','[data-template="hugo"][data-sample]')+' .ir-title::before{content:"";display:block;width:100px;height:86px;margin:0 auto 24px;transform:rotate(-12deg);background:radial-gradient(ellipse 28px 22px at 50% 73%,var(--accent) 96%,transparent),radial-gradient(ellipse 10px 15px at 36% 22%,var(--accent) 94%,transparent),radial-gradient(ellipse 10px 15px at 64% 22%,var(--accent) 94%,transparent),radial-gradient(ellipse 9px 13px at 13% 45%,var(--accent) 94%,transparent),radial-gradient(ellipse 9px 13px at 87% 45%,var(--accent) 94%,transparent)}');
        motif('encore',' .ir-slot.ir-title h1','font-size:clamp(68px,12vw,182px)');
        motif('nexus',' .ir-slot.ir-title h1','max-width:13ch;margin-inline:auto');
        motif('hugo',' .ir-title h1','max-width:14ch;margin-inline:auto');
        motif('crosshaven',' .ir-title h1','font-style:italic');
        motif('stillpoint',' .ir-title::before','width:90px;height:120px;border-radius:60px 60px 0 0');
        lines.push('@media(min-width:901px){');
        lines.push(hero.replace('[data-template]','[data-template="hugo"][data-sample]')+' > .ir-box.ir-box{width:100%;padding-right:44%;text-align:left;min-height:min(48vw,680px);--action-side:start}');
        lines.push(hero.replace('[data-template]','[data-template="hugo"][data-sample]')+' .ir-title::before{position:absolute;right:19%;top:calc(50% - 43px);transform:rotate(-16deg) scale(3.35)}');
        motif('stillpoint',' .ir-title::before','position:absolute;width:32%;height:80%;top:10%;right:7%;border-radius:50% 50% 0 0;margin:0;background:linear-gradient(135deg,transparent 52%,var(--line) 52%),repeating-linear-gradient(90deg,var(--line) 0 1px,transparent 1px 24px)');
        motif('stillpoint',' > .ir-box.ir-box','width:100%;padding-right:42%;text-align:left;min-height:min(52vw,750px)');
        motif('stillpoint',' .ir-slot.ir-title h1','font-size:clamp(64px,6.8vw,116px)');
        motif('stillpoint',' .ir-box .ir-slot p','margin-inline:0');
        motif('stillpoint',' .ir-slot .ic-actions','justify-content:flex-start');
        lines.push('}');

        add(' .ir-title h1','font-size:clamp(48px,'+Math.max(6,spec.size/12)+'vw,'+Math.max(80,spec.size)+'px);line-height:.98');
        add(' > .ir-box','border-block:1px solid var(--line)');
      }
    }
    if (key==='about') add(' .ir-story p','font-size:clamp(18px,1.65vw,25px);line-height:1.44;max-width:42ch;text-wrap:pretty');
    if (key==='steps') {
      const sequence=(id,selector,styles)=>lines.push(root.replace('[data-template]','[data-template="'+id+'"]')+selector+'{'+styles+'}');
      sequence('crosshaven',' > .ir-box.ir-box.layout-1','background:var(--ink);color:var(--paper);padding:clamp(24px,4vw,72px)');
      sequence('crosshaven',' .ir-slot .ic-steps li','border:0;border-radius:0;border-top:1px solid;padding-inline:0');
      sequence('crosshaven',' .ir-slot .ic-steps small','font:normal clamp(22px,3vw,36px)/1 Georgia,serif;white-space:nowrap;width:auto;justify-content:start;aspect-ratio:auto;border:none');
      sequence('encore',' .ic-steps','display:block;border-bottom:1px solid var(--line)');
      sequence('encore',' .ir-slot .ic-steps li','border:0;border-top:1px solid var(--line);border-radius:0;display:grid;grid-template-columns:2.5rem 1fr;gap:12px;padding:1.6rem 0;align-items:baseline');
      sequence('encore',' .ic-steps li small','grid-row:span 2;border:0');
      sequence('encore',' .ic-steps li h3','font-size:clamp(24px,2.8vw,44px);font-style:italic;margin:0');
      sequence('encore',' .ic-steps li p','margin:0');
      sequence('hugo',' .ic-steps small','background:var(--accent);color:var(--accent-ink)');
    }
    if (key==='pricing') {
      const plans=root.replace('[data-template]','[data-template="auralink"]');
      lines.push(plans+' .ic-plans article:nth-child(2){background:var(--accent);color:var(--accent-ink)}');
      lines.push(plans+' .ic-plans article h3{font-size:clamp(24px,2.8vw,44px);margin-top:0;letter-spacing:-.035em}');
    }
    if (key==='services') {
      const serviceStyle=(id,sel,css)=>lines.push(root.replace('[data-template]','[data-template="'+id+'"]')+sel+'{'+css+'}');
      serviceStyle('folio',' .ir-slot .ir-items li::before','color:var(--accent);font:bold clamp(36px,5vw,84px)/1 system-ui;letter-spacing:-.05em;margin-bottom:.32em');
      if (!spec.list) {
        const sample=root.replace('[data-template]','[data-template="folio"]:is([data-sample],[data-template-art])')+' .ir-slot .ir-items li';
        lines.push(sample+'::before{content:"";display:block;aspect-ratio:1.46;margin-bottom:24px;background:repeating-radial-gradient(ellipse at 50% 86%,#f4c38b 0 6%,#9c321b 6% 9%)}');
        lines.push(sample+':nth-child(2)::before{background:repeating-radial-gradient(ellipse at 0 100%,#032754 0 4%,#aae6f8 4% 6%,#356bc1 6% 8%)}');
        lines.push(sample+':nth-child(3)::before{background:conic-gradient(from 45deg,#151326 0 25%,#ed644a 0 50%,#ffe791 0 75%,#395543 0) 0 0/33.333% 50%}');
      }
      serviceStyle('nexus',' .ir-slot .ir-items li','border-color:var(--accent);position:relative');
      serviceStyle('nexus',' .ir-slot .ir-items li::before','content:"";position:absolute;top:-5px;width:10px;height:10px;border-radius:50%;background:var(--accent)');
      serviceStyle('fizz',' .ir-items.ir-slot ol li','border:2px solid;padding:1.25rem;font-weight:800');
      serviceStyle('fizz',' .ir-slot .ir-items li::before','display:block;content:"";width:32px;height:32px;border:2px solid;border-radius:50%;background:var(--accent)');
      serviceStyle('fizz',' .ir-slot .ir-items li:nth-child(2)::before','background:#ff9797');
      serviceStyle('fizz',' .ir-slot .ir-items li:nth-child(3)::before','background:#ff652c');
      add(' .ir-items li','padding-block:1.1em;line-height:1.16;letter-spacing:-.024em');
      add(' .ir-items li::before','margin-bottom:1em;letter-spacing:.075em');
      add(' .ir-items li p','letter-spacing:normal;line-height:1.5;margin-top:.55rem;max-width:42ch');
      if (spec.list) {
        add(' .ir-items ol.ir-items','gap:0');
        add(' .ir-items li','display:grid;grid-template-columns:2.5rem minmax(0,1fr);gap:.1em;padding-block:.78em;align-items:baseline');
        add(' .ir-items li::before','margin:0');
      }
      if(spec.simpleIndex && !spec.list) {
        add(' .ir-items li','display:flex;align-items:baseline;gap:1rem;padding-block:1em');
        add(' .ir-items li::before','margin:0');
      }
    }
    if (key==='gallery') {
      add(' .ir-slot .designed-gallery:has(img:first-child:nth-last-child(2))','grid-template-columns:repeat(2,minmax(0,1fr))');
      add(' .ir-slot .designed-gallery:has(img:first-child:nth-last-child(2)) img','height:auto;aspect-ratio:1.38');
      // Avoid full-width square spacers around landscape collections.
      add(' .ir-slot .designed-gallery:has(img:only-child)','grid-template-columns:1fr');
      add(' .ir-slot .designed-gallery img:only-child','grid-column:auto;grid-row:auto;aspect-ratio:auto;height:auto');
      add(' .ir-slot .designed-gallery:has(img:nth-child(4))','grid-template-columns:repeat(4,minmax(0,1fr))');
      add(' .ir-slot .designed-gallery:has(img:nth-child(4)) img','height:auto;aspect-ratio:1.25');
      add(' .ir-slot .designed-gallery:has(img:nth-child(4)) img:first-child:nth-last-child(odd)','height:100%;aspect-ratio:auto');
      lines.push('@media(max-width:760px){');
      add(' .ir-slot .designed-gallery:has(img:first-child:nth-last-child(2))','grid-template-columns:1fr');
      add(' .ir-slot .designed-gallery:has(img:nth-child(4))','grid-template-columns:repeat(2,minmax(0,1fr))');
      add(' .ir-slot .designed-gallery:has(img:nth-child(4)) img:first-child:nth-last-child(odd)','grid-row:auto;aspect-ratio:1.65');
      lines.push('}');
      add(' .ir-plates','height:clamp(24rem,54vw,46rem);gap:clamp(3px,1vw,12px)');
      add(' .ir-plates figure','inset:0 0 5rem');
      add(' .ir-plates figcaption','font:500 12px/1.4 ui-monospace,monospace;letter-spacing:.12em');
      add(' .ir-plates label','width:min(16%,7rem);height:4rem;min-width:0;border-bottom:2px solid transparent;padding-bottom:5px');
      add(' .ir-plates label:has(input:checked)','border-color:currentColor');
      add(' .ir-plates input','position:absolute;opacity:0;width:1px;height:1px');
      add(' .ir-plates label:has(input:focus-visible)','outline:2px solid currentColor;outline-offset:1px');
      add(' .ir-plates label img.ir-thumb','width:100%;height:3.25rem;border-radius:0;object-fit:cover;opacity:.65');
      add(' .ir-plates label:is(:hover,:has(input:checked)) img.ir-thumb','opacity:1');
    }
  }
  lines.push('@media(max-width:760px){');
  add(' .ir-box.ir-box','grid-template-columns:minmax(0,1fr);width:100%;gap:min(20px,'+spec.gap+'px)');
  add(' .ir-box .ir-slot.ir-photo','min-height:0;aspect-ratio:1.45;order:2');
  // Mobile WebKit cannot infer the width of this grid item from its absolute child.
  if (key==='hero') add(' .ir-box .ir-slot.ir-photo','width:100%');
  add(' .ir-slot :is(h1,h2,.ir-identity)','font-size:clamp(30px,'+Math.min(11.8,spec.size/5)+'vw,52px)');
  add(' .ir-box .ir-slot p','font-size:16px');
  if (spec.directed) {
    if (spec.compactSteps) {
      add(' .ir-slot .ic-steps','grid-template-columns:1fr;gap:0');
      add(' .ir-slot .ic-steps li','display:grid;grid-template-columns:2rem 1fr;gap:.35rem .75rem;align-items:start;padding:1rem 0;border:0;border-top:1px solid currentColor;border-radius:0');
      add(' .ir-slot .ic-steps small','grid-row:span 2;width:2rem');
      add(' .ir-slot .ic-steps h3','margin:0;font-size:1.35rem;line-height:1.3');
    }
    if(spec.editorial) {
      if (key==='hero' && spec.bindings.includes('photo')) {
        add(' > .ir-box.ir-box','padding-inline:0');
        if (spec.mobilePhoto) add(' .ir-box .ir-slot.ir-photo','aspect-ratio:1.08');
        if (spec.contain) add(' .ir-box .ir-slot.ir-photo','aspect-ratio:1');
      }
      add(' .ir-slot .ic-actions','gap:.65rem');
      add(' .ir-slot .ic-actions a.designed-cta','width:100%');
      add(' .ir-title h1','font-size:clamp(38px,11.5vw,56px)');
      add(' .ir-title h2','font-size:clamp(28px,8vw,38px)');
      add(' .ir-slot .ir-items','grid-template-columns:1fr;gap:0');
      add(' .ir-items li','padding-block:.85rem');
      add(' .ir-slot .ir-plates','height:clamp(21rem,90vw,32rem)');
    }
    add(' .ir-box.ir-box',spec.editorial && key!=='hero' && key!=='footer' ? 'padding-inline:0' : 'padding-inline:min(5vw,20px)');
    add(' .ir-box .ir-box.ir-box','padding-inline:min(3vw,12px)');
    add(' .ir-slot.ir-photo','min-height:0');
    add(' .ir-slot .ic-actions','flex-wrap:wrap');
  }
  lines.push('}');
  return lines.join('\n');
}

export function artCss(art) {
  if(!art || !art.font) return '';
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
