import { createElement as h } from 'react';

// Native controls keep keyboard behavior and work in the downloaded HTML without hydration.
export function Plans({items}) {
  return h('div',{className:'ic-plans'},
    h('fieldset',null,h('legend',null,'Billing period'),
      ['Monthly','Yearly'].map((label,i) => h('label',{key:label},
        h('input',{type:'radio',name:'period',value:label,defaultChecked:!i}),label))),
    h('div',null,items.map(({ name, detail, annual },i) => h('article',{key:i},
      h('h3',null,name), h('p',{className:'monthly'},detail), h('p',{className:'yearly'},annual)))));
}

export function Collection({ items, label, previews=false }) {
  // Limit duplicate data URLs in offline exports. Larger collections retain
  // the original radio controls without embedding a second set of photos.
  const thumbs=previews && items.length>1 && items.length<=6 &&
    items.every(item=>item.src) && items.reduce((n,item)=>n+item.src.length,0)<1400000;
  return h('div',{className:thumbs?'ic-collection ir-plates':'ic-collection',role:'region','aria-label':label},
    items.map((item,i) => h('label',{key:i},
      h('input',{type:'radio',name:'collection',defaultChecked:!i,'aria-label':'View '+(i+1)}),
      h('figure',null, item.src ? h('img',{src:item.src,alt:'',loading:'lazy'}) : h('blockquote',null,item.quote),
        h('figcaption',null,item.author || (i+1)+' / '+items.length)),
      thumbs && h('img',{src:item.src,className:'ir-thumb','data-inset':true,alt:'',loading:'lazy'}))));
}

export function CatalogSteps({ items }) {
  return h('ol',{className:'ic-steps'},items.map(({name,detail},i) => h('li',{key:i},
    h('small',null,String(i+1).padStart(2,'0')),h('h3',null,name),h('p',null,detail))));
}

export const CATALOG_CSS = `
.designed-site[data-template] :is(h1,h2,h3,p,summary,nav a,blockquote,li,dd,.designed-cta){overflow-wrap:anywhere}
.designed-site[data-template] :is(.designed-section,.designed-hero,.designed-nav)>*{min-width:0}
.designed-site .ic-actions {display:flex;gap:.85rem;align-items:center;flex-wrap:wrap;margin-top:1.7rem}
.designed-site .ic-actions .designed-cta{margin:0;align-self:stretch;justify-content:center}
.designed-site .ic-actions .ic-second {background:transparent;color:inherit!important;border:1px solid currentColor}
.ic-kicker{display:inline-block;font:600 .78rem/1.5 system-ui;letter-spacing:.11em;text-transform:uppercase;margin-bottom:1.35rem}
.ic-nav{display:none}
.designed-site .ic-steps,.ic-plans>div {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,13rem),1fr));padding:0;gap:1rem;list-style:none;margin:0}
.ic-steps li,.ic-plans article{padding:1.5rem;border:1px solid var(--line);border-radius:1.25rem}
.ic-steps small{display:grid;place-items:center;width:2.4rem;aspect-ratio:1;border:1px solid currentColor;border-radius:50%}
.ic-steps h3,.ic-plans h3{font:500 1.6rem/1.2 var(--face);margin:1.2rem 0 .6rem}
.ic-plans fieldset{border:none;display:flex;gap:1rem;align-items:center;flex-wrap:wrap;margin:0 0 2rem;padding:0}
.ic-plans legend{margin-bottom:.5rem}
.ic-plans label,.ic-collection label{cursor:pointer}
.ic-plans label{display:flex;align-items:center;gap:.45rem;padding:.5rem 1rem;border:1px solid var(--line);border-radius:3rem}
.ic-plans label:has(:checked){border-color:currentColor}
.ic-plans input,.ic-collection input{accent-color:var(--ink);width:1rem;height:1rem;cursor:pointer}
.ic-plans:not(:has([value=Yearly]:checked)) .yearly,.ic-plans:has([value=Yearly]:checked) .monthly{display:none}
.ic-collection{display:flex;gap:.35rem;align-items:end;justify-content:center;position:relative;height:clamp(21rem,50vw,36rem)}
.ic-collection label{display:grid;place-items:center;height:2.5rem;width:2.5rem}
.ic-collection figure{display:none;position:absolute;inset:0 0 3rem;overflow:auto}
.ic-collection :checked+figure{display:flex;flex-direction:column;justify-content:center;gap:.75rem}
.ic-collection img{width:100%;height:calc(100% - 2.3rem);object-fit:cover;border-radius:1rem}
.ic-collection blockquote{font:400 clamp(1.45rem,3vw,3rem)/1.28 var(--face);margin:auto 0 1rem}
.ic-collection figcaption{text-align:center}
.designed-site[data-template] .designed-section:is(#steps,#pricing) {grid-template-columns:1fr;gap:2rem}
.designed-site[data-template] .designed-faq summary {list-style:none;display:flex;gap:1rem;justify-content:space-between}
.designed-faq summary:after{content:'+'}.designed-faq details[open] summary:after{content:'−'}
.designed-site[data-template="stillness"] {--paper:#faf9f5!important;--ink:#183c34!important;--accent:#173e34!important;--accent-ink:#fff!important;--line:#d4ded4!important}
.designed-site[data-template="stillness"] .designed-nav {min-height:4.6rem}
.designed-site[data-template="stillness"] .designed-brand {font-size:1.9rem;letter-spacing:-.05em}
.designed-site[data-template="stillness"] .designed-hero[data-layout=type] {background:radial-gradient(ellipse at 50% 100%,#cfdec3,transparent 70%),#f0eee5;color:#122f28}
.designed-site[data-template="stillness"] .designed-hero[data-layout=cover] {min-height:calc(100svh - 4.6rem);color:#122f28}
.designed-site[data-template="stillness"] .designed-hero-media::after {background:linear-gradient(180deg,#f8f7eeea 0%,#f3f5e8cb 49%,#f4f6ed8c 72%,#f8f8ed38)}
.designed-site[data-template="stillness"] .designed-hero h1 {font:400 clamp(3.1rem,6.5vw,5.7rem)/1.02 Georgia,serif;letter-spacing:-.06em;max-width:15ch}
.designed-site[data-template="stillness"] .designed-hero p {font-size:clamp(1rem,1.6vw,1.3rem);line-height:1.6}
.designed-site:is([data-template=stillness],[data-template=hugo],[data-template=terra],[data-template=nexus],[data-template=essence]) .ic-actions{justify-content:center}
.designed-site[data-template="stillness"] .ic-actions .designed-cta {border-radius:3rem;min-height:3.4rem;padding-inline:1.8rem;background:#173e34;color:#fff!important}
.designed-site[data-template="stillness"] .ic-actions .ic-second {background:#fcfbf4eb;color:#153b32!important}
.designed-site[data-template="stillness"] .designed-section:is(#services,#faq) {grid-template-columns:1fr;max-width:min(72rem,90%);gap:2.5rem}
.designed-site[data-template="stillness"] #faq{max-width:min(48rem,90%)}
.designed-site[data-template="stillness"] .designed-section h2 {font:400 clamp(2.1rem,4vw,3.6rem)/1.07 Georgia,serif;text-align:center;letter-spacing:-.04em}
.designed-site[data-template="stillness"] .designed-services{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,22rem),1fr));gap:1.5rem}
.designed-site[data-template="stillness"] .designed-services li {border:1px solid var(--line);border-radius:1rem;background:white;padding:1.75rem}
.designed-site[data-template="stillness"] .designed-services p{color:#39574e}
.designed-site[data-template="bistro"] .designed-hero {background:#ff622e;color:#1d140d;border:0;box-shadow:none;border-radius:1.4rem}
.designed-site[data-template="bistro"] .designed-hero h1 {font:950 clamp(3rem,6.7vw,7.3rem)/.91 system-ui;letter-spacing:-.07em}
.designed-site[data-template="bistro"] .designed-hero-copy {align-self:center}
.designed-site[data-template="bistro"] .ic-actions .designed-cta:first-child {background:#1d140d;color:#fff9e7!important}
.designed-site[data-template="bistro"] .designed-services{background:none;gap:1rem;border:none}
.designed-site[data-template="bistro"] .designed-services li{border:2px solid var(--ink);border-radius:1rem;box-shadow:3px 3px var(--ink);text-transform:uppercase;font-weight:850}
.designed-site[data-template="bistro"] .designed-services p {text-transform:none;color:var(--ink)}
.designed-site[data-template="nexus"] .ic-actions .designed-cta:first-child{background:#62f5c4;color:#071c19!important}
.designed-site[data-contrast=true] .ic-actions a.designed-cta{color:#fff!important;background:#121416!important;border:1px solid white}
.designed-site[data-compact=true] .designed-hero .designed-hero-copy h1{font-size:clamp(2.3rem,5vw,4.4rem);overflow-wrap:anywhere}
@media(max-width:720px){
 .designed-site[data-template] .designed-nav{display:flex;justify-content:space-between;gap:.6rem;position:relative;z-index:2}
 .designed-site[data-template] .designed-nav>nav{display:none}
 .ic-nav{display:block;flex:none}
 .ic-nav summary{font-size:.9rem;padding:.7rem;cursor:pointer}
 .ic-nav nav{position:absolute;top:95%;right:0;width:min(18rem,90vw);background:var(--paper);color:var(--ink);border:1px solid var(--line);box-shadow:0 15px 36px #0002;border-radius:.75rem;display:grid;gap:0;padding:.7rem}
 .ic-nav a{padding:.7rem}
 .designed-site[data-template] .ic-actions a{flex:1 1 11rem}
}
`;
