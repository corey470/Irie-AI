import { brandBoardCss } from './brandBoard.js';

// Preserve the authored document, native motion and scene controls. Only the
// reviewed presentation of a selected region is replaced.
export function specialDesign(site) {
  const d=site?.design;
  return Boolean(d?.business && (d.sourceTemplate || d.pagePlan || d.cinematic || site.media?.scene));
}

export function specialTargets(site) {
  return {hero:'Hero',body:'Sections',footer:'Footer',...(site.media?.scene?{scene:'3D viewer'}:{})};
}

export function specialCss(pieces={}) {
  const rules=[];
  for (const [name,p] of Object.entries(pieces)){
    const font=p.font==='modern'?'system-ui,sans-serif':p.font==='classic'?'Georgia,serif':'"Times New Roman",serif';
    const weight=p.font==='modern'?650:400;
    const headline='font-family:'+font+'!important;font-weight:'+weight+'!important;letter-spacing:-.035em!important;line-height:1.04!important;text-wrap:balance;overflow-wrap:anywhere;';
    const scope=':is(.plan-site,.cine-site,.designed-site,body[data-template])';
    const add=(selector,body)=>rules.push(scope+' '+selector+'{'+body+'}');
    if(name==='hero') {
      rules.push('body[data-template="signal-bloom"] .hero h1{max-width:18ch}body[data-template="signal-bloom"] .hero h1 .ln{font-size:inherit;line-height:inherit}');
      add('main h1',headline+'font-size:clamp(2rem,min(10vw,'+p.title+'px),'+p.title+'px)!important');
      add(':is(.plan-hero-art,.cine-shot-media,.road-photo,.designed-hero-media) img','object-position:'+p.focus+'% '+p.horizon+'%!important');
      add(':is(.plan-actions,.cine-actions,.ic-actions)','gap:'+p.gap+'px!important;flex-wrap:wrap');
      add(':is(.hero-action,.plan-button,.cine-button,.designed-cta,.hero .btn)','border-radius:'+p.radius+'px!important;min-height:44px');
      rules.push('body[data-template="open-road"] #wrapper>section.intro>header h1{font-size:clamp(48px,6.3vw,108px)!important;letter-spacing:-.055em!important;line-height:1!important}')
      rules.push('body[data-template="open-road"] #wrapper>section.intro>header .hero-action{background:#102b23;color:#fff!important;padding:.85rem 1.45rem;border:0}body[data-template="open-road"] #wrapper>section.intro>header h1+p{text-transform:none;letter-spacing:0;font-size:1.18rem} @media(max-width:600px){body[data-template="open-road"] #wrapper>section.intro>header h1{max-width:9ch!important;font-size:clamp(36px,10.5vw,58px)!important}}');
      rules.push('body[data-template="signal-bloom"] .hero h1{font-family:"Bebas Neue",Impact,sans-serif!important;line-height:.92!important;font-size:clamp(52px,9.5vw,145px)!important;letter-spacing:0!important}body[data-template="signal-bloom"] .hero{min-height:85svh}body[data-template="signal-bloom"] .stage-photo{object-position:62% 85%;transform:scale(1.27);transform-origin:60% 100%}');
    }
    if(name==='body'){
      add('main h2',headline+'font-size:clamp(1.7rem,5vw,'+Math.round(p.title*.65)+'px)!important');
      rules.push('body[data-template="signal-bloom"] main h2{font-family:"Bebas Neue",Impact,sans-serif!important;letter-spacing:0!important;font-size:clamp(42px,7vw,106px)!important}body[data-template="open-road"] #wrapper .content p{font-size:1.1rem;color:#263931}');
      add('main section:not(:first-child) img','border-radius:'+p.radius+'px');
      add('main section:not(:first-child) p','line-height:1.65;text-wrap:pretty');
    }
    if(name==='footer') add('footer','font-family:'+font+'!important;letter-spacing:.035em;padding-block:'+Math.max(18,p.space)+'px!important;border-top:1px solid currentColor');
    if(name==='scene') rules.push('.irie-scene{padding-block:'+Math.max(20,p.space)+'px}.irie-scene summary{font-family:'+font+';font-size:1.35rem}.irie-scene model-viewer{border-radius:'+p.radius+'px;overflow:hidden}');
  }
  return rules.join('\n');
}
export function styledDocument(html,design) {
  const css=specialCss(design.special);
  const branding = (design.sourceTemplate || design.pagePlan || design.cinematic) && brandBoardCss(design.brandBoard);
  if (!css && !branding) return html;
  return html.replace('</head>',()=> (css ? '<style id="irie-region-styles">'+css+'</style>' : '')+
    (branding ? '<style>'+branding+'</style>' : '')+'</head>');
}
