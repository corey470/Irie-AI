import { createElement as h } from 'react';
import { heroPhoto, playHeroVideo } from './heroMedia.js';
import { visitorRequestTypes } from './visitorRequests.js';
import { nextStepId } from './visitorNextStep.js';

function Ask({ mia, topic }) {
  return mia && h('button',{type:'button',className:'scratch-ask','data-mia-topic':topic},'Ask '+mia+' about '+topic, h('span',{'aria-hidden':true},' ↗'));
}

function Picture({ src, hero = false }) {
  const image = heroPhoto(src);
  return image && h('img',{src:image,alt:'',loading:hero ? undefined : 'lazy',fetchPriority:hero ? 'high' : undefined,decoding:hero ? undefined : 'async'});
}

function HeroMedia({ photo, video, immersive }) {
  return (photo || video) && h('figure',{className:'scratch-media'},
    video ? h('video',{src:video,poster:photo || undefined,controls:!immersive,muted:true,playsInline:true,preload:'metadata',
      'aria-label':'Hero video',...(immersive ? {'data-hero-background':'',loop:true,ref:playHeroVideo} : {})})
      : h(Picture,{src:photo,hero:true}));
}

export function ScratchOpening({ composition, design, photo, video, links, offerings, services, sectionHeading, serviceAction }) {
  const {business,headline,intro} = design;
  const hero = h(HeroMedia,{photo,video,immersive:composition==='field-guide'});
  const meta = (design.kicker || business.city) && h('p',{className:'scratch-location'},design.kicker || business.city);
  const copy = h('div',{className:'scratch-lead'},meta,h('h1',null,headline),intro && h('p',{className:'scratch-intro'},intro),links);
  const opener = {'data-visual':Boolean(photo || video),'data-piece':'hero','data-cover-shade':design.direction?.shade || undefined};
  if (composition === 'field-guide') {
    return h('section',{...opener,className:'designed-hero scratch-hero scratch-field'},hero,copy,
      services && !serviceAction && h('a',{className:'scratch-field-link',href:'#services'},sectionHeading,h('span',{'aria-hidden':true},' ↓')));
  }
  if (composition === 'job-board') {
    return h('section',{...opener,className:'designed-hero scratch-hero scratch-dispatch'},
      h('div',{className:'scratch-dispatch-lead'},copy,hero),
      services && h('ul',{className:'scratch-dispatch-index','aria-label':sectionHeading},offerings.slice(0,3).map(({name},i) =>
        h('li',{key:i},h('a',{href:'#scratch-job-'+(i+1)},name,h('span',{'aria-hidden':true},' ↘'))))));
  }
  if (composition === 'counter-menu') {
    return h('section',{...opener,className:'designed-hero scratch-hero scratch-counter'},copy,hero);
  }
  if (composition === 'exhibit') {
    return h('section',{...opener,className:'designed-hero scratch-hero scratch-exhibit'},hero,copy);
  }
  if (['workflow','program','service-index'].includes(composition)) {
    return h('section',{...opener,className:'designed-hero scratch-hero scratch-index'},copy,hero,
      services && h('nav',{'aria-label':sectionHeading,className:'scratch-index-nav'},offerings.slice(0,3).map(({name},i)=>
        h('a',{key:i,href:'#scratch-entry-'+(i+1)},name,h('span',{'aria-hidden':true},' ↘')))));
  }
  return h('section',{...opener,className:'designed-hero scratch-hero scratch-conversation'},copy,hero);
}

function RowPicture({ item, children }) {
  return h('div',{className:'scratch-row-body'},
    h('div',null,item.detail && h('p',null,item.detail),item.story && item.story !== item.detail && h('p',null,item.story),children),
    h(Picture,{src:item.image}));
}

const hasNotes = item => Boolean(item.detail || item.story);

const keyFor = value => (value || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();

export function ScratchOfferings({ composition, section, offerings, guide, photo, mia }) {
  const rows = offerings.map(item => {
    const match = guide?.items.find(entry => keyFor(entry.name) === keyFor(item.name));
    return {...item,image:match?.image,story:match?.detail === item.detail ? '' : match?.detail};
  });
  const title = h('div',{className:'scratch-section-title'},h('h2',null,section.heading),section.body && h('p',null,section.body));
  const sectionProps = {id:'services',className:'scratch-offerings'};
  if (composition === 'job-board') {
    const firstOpen = rows.findIndex(hasNotes);
    return h('section',sectionProps,title,
      h('ol',{className:'scratch-jobs'},rows.map((item,i) => {
        const label = h('h3',null,item.name);
        const index = h('span',{'aria-hidden':true},String(i+1).padStart(2,'0'));
        const ask = h(Ask,{mia,topic:item.name});
        return h('li',{key:i,id:'scratch-job-'+(i+1)},hasNotes(item)
          ? h('details',{open:i===firstOpen,name:'job-notes'},h('summary',null,index,label),h(RowPicture,{item},ask))
          : h('div',{className:'scratch-flat-item'},index,label,ask));
      })));
  }
  if (composition === 'counter-menu') {
    const featured = rows.find(item=>item.image && item.image!==photo);
    return h('section',sectionProps,
      featured && h('figure',{className:'scratch-menu-feature'},h(Picture,{src:featured.image}),h('figcaption',null,featured.name)),
      h('div',{className:'scratch-menu-copy'},title,
        h('ul',{className:'scratch-menu'},rows.map((item,i) =>
          h('li',{key:i},h('div',null,h('h3',null,item.name),item.detail && h('p',null,item.detail),h(Ask,{mia,topic:item.name})),
            h(Picture,{src:item.image}))))));
  }
  if (['program','workflow','service-index','exhibit'].includes(composition)) {
    return h('section',sectionProps,title,
      h('div',{className:'scratch-entry-list'},rows.map((item,i)=>
        h('article',{id:'scratch-entry-'+(i+1),key:i},
          h('h3',null,item.name),h(RowPicture,{item},h(Ask,{mia,topic:item.name}))))));
  }
  if (composition === 'conversation') {
    return h('section',sectionProps,title,
      h('div',{className:'scratch-topics'},rows.map((item,i) =>
        hasNotes(item) ? h('details',{key:i,name:'topics'},
          h('summary',null,h('h3',null,item.name)),h(RowPicture,{item},h(Ask,{mia,topic:item.name})))
          : h('div',{key:i,className:'scratch-flat-item'},h('h3',null,item.name),h(Ask,{mia,topic:item.name})))));
  }
  return h('section',sectionProps,title,
    h('ol',{className:'scratch-trail'},rows.map((item,i) =>
      h('li',{key:i},h('h3',null,item.name),h(RowPicture,{item},h(Ask,{mia,topic:item.name}))))));
}

export function ScratchGuide({ composition, section, mia, offerings }) {
  const approvedTopics = new Set(offerings.map(item=>keyFor(item.name)));
  const items = section.items || [];
  const title = h('h2',null,section.heading);
  if (composition === 'field-guide') {
    const feature = items.find(item=>item.image) || items[0];
    return h('section',{id:'showcase',className:'scratch-guide scratch-field-notes'},h(Picture,{src:feature?.image}),
      h('div',null,title,items.map((item,i)=>h('details',{key:i},
        h('summary',null,item.name),h('p',null,item.detail),item.story && item.story !== item.detail && h('p',null,item.story),
        approvedTopics.has(keyFor(item.name)) && h(Ask,{mia,topic:item.name})))));
  }
  return h('section',{id:'showcase',className:'scratch-guide'},title,
    h('dl',null,items.map((item,i) => h('div',{key:i},h('dt',null,item.name),h('dd',null,item.detail,
      item.story && item.story !== item.detail && h('p',null,item.story),
      !approvedTopics.has(keyFor(item.name)) && h(Picture,{src:item.image}),
      approvedTopics.has(keyFor(item.name)) && h(Ask,{mia,topic:item.name}))))));
}

export const SCRATCH_COMPOSITION_CSS = `
.designed-site[data-composition]{--inset:clamp(1.25rem,6vw,7rem);--page-wrap:min(calc(100% - var(--inset)*2),92rem);}
.designed-site[data-composition] .designed-nav{border:0;min-height:4.4rem;align-items:center}
.designed-site[data-composition] .designed-nav>.ic-nav{display:none}
.designed-site[data-composition] .designed-brand{font-size:clamp(1rem,2vw,1.55rem)}
.designed-site[data-composition] .scratch-hero,.designed-site[data-composition] .scratch-offerings,.designed-site[data-composition] .scratch-guide{position:relative;isolation:isolate}
.designed-site[data-composition] .scratch-hero{margin:0}
.designed-site[data-composition] .scratch-hero h1{font-size:clamp(3rem,8vw,9rem);line-height:.88;letter-spacing:-.065em;overflow-wrap:anywhere;text-wrap:balance}
.scratch-lead,.scratch-media,.scratch-row-body>*{min-width:0}
.scratch-location{font-size:.77rem;font-weight:700;letter-spacing:.13em;text-transform:uppercase;margin-bottom:1.1rem!important}
.scratch-intro{max-width:37ch;font-size:clamp(1rem,1.65vw,1.35rem);margin-top:1.3rem!important}
.scratch-media :is(img,video),.scratch-row-body img,.scratch-menu img,.scratch-menu-feature img,.scratch-field-notes img{display:block;width:100%;object-fit:cover}
.scratch-hero .designed-cta{background:var(--accent);color:var(--accent-ink)!important;border-radius:0}
.designed-site[data-composition] .designed-foot .designed-cta{color:inherit!important;background:transparent;border:1px solid currentColor}
.designed-site[data-composition] #visit .designed-cta{background:transparent;color:inherit!important;border:1px solid currentColor}
.scratch-hero .designed-cta.ic-second{background:transparent;color:inherit!important;border:1px solid currentColor}
.designed-site[data-composition] .designed-section:not([data-variant]){border-bottom:0}
.scratch-offerings,.scratch-guide{padding:clamp(3.25rem,7vw,8rem) var(--inset)}
.designed-site[data-composition] :is(.scratch-offerings,.scratch-guide) h2{font:500 clamp(2.6rem,6vw,6.7rem)/.94 var(--face);letter-spacing:-.055em;text-wrap:balance;overflow-wrap:anywhere}
.scratch-section-title p{margin-top:1rem!important;max-width:44ch}
.scratch-row-body{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:center;gap:clamp(1rem,3.5vw,4rem);padding-block:.65rem 1.75rem}
.scratch-row-body:not(:has(img)){grid-template-columns:minmax(0,1fr)}
.scratch-row-body img{max-height:15rem;aspect-ratio:3/2}
.scratch-row-body p,.scratch-guide dd,.scratch-guide details p{max-width:52ch;overflow-wrap:anywhere}
.scratch-row-body p+p,.scratch-guide dd p,.scratch-guide details p+p{margin-top:.55rem}
.scratch-ask{display:inline-flex;align-items:center;text-align:start;color:inherit;background:transparent;border:0;border-bottom:1px solid currentColor;min-height:44px;padding:.4rem .2rem;font:600 .88rem/1.35 system-ui,sans-serif;cursor:pointer;margin-top:.55rem;text-wrap:pretty}
.scratch-ask:hover{border-bottom-width:2px}
.scratch-ask:focus-visible,.scratch-offerings summary:focus-visible,.scratch-guide summary:focus-visible{outline:2px solid currentColor;outline-offset:4px}
.scratch-guide dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr));gap:2rem;margin-top:2rem}
.scratch-guide dl>div{border-top:1px solid currentColor;padding-top:.9rem}
.scratch-guide dd img{display:block;width:min(100%,20rem);margin-top:1rem;aspect-ratio:16/10;object-fit:cover}
.scratch-guide dt{font-weight:700;margin-bottom:.5rem}
.scratch-offerings summary,.scratch-guide summary{cursor:pointer}
.scratch-offerings summary h3{font:inherit}
.scratch-offerings summary::-webkit-details-marker{display:none}

/* Field guide. The landscape flows under the masthead into a trail of options. */
.designed-site[data-composition=field-guide]{--face:Georgia,serif;background:#14251f;color:#f9f1df;--line:#697c66}
[data-composition=field-guide] .designed-nav{position:absolute;z-index:2;inset:0 0 auto;color:#fff8e7}
.scratch-field{display:grid;align-content:end;grid-template-columns:1fr;min-height:min(52rem,88svh);padding:7rem var(--inset) clamp(4rem,10vw,10rem);background:#1c352c;color:#fff8e7;overflow:clip}
.scratch-field .scratch-media{position:absolute;inset:0;z-index:-2;overflow:hidden}
.scratch-field .scratch-media :is(img,video){block-size:100%;object-position:center 54%}
.scratch-field[data-visual=true]::before{content:'';position:absolute;inset:0;z-index:-1;background:linear-gradient(180deg,#0a1812c9,transparent 29%,#14251f36 47%,#14251f 100%),linear-gradient(90deg,#10201988,transparent 85%)}
.scratch-field[data-visual=false]{background:linear-gradient(156deg,#243e34,#14251f 72%)}
.scratch-field h1{max-width:13ch;font-family:Georgia,serif;text-wrap:initial!important}
.scratch-field .designed-cta{background:#ebddad;color:#18261d!important}
.scratch-field-link{position:absolute;inset:auto var(--inset) 1rem auto;border-bottom:1px solid currentColor;display:flex;gap:1rem;align-items:center;min-height:44px}
[data-composition=field-guide] .scratch-offerings{display:grid;grid-template-columns:minmax(0,.7fr) minmax(0,1.3fr);gap:clamp(2rem,8vw,9rem)}
.scratch-trail{list-style:none;margin:0 0 0 .5rem;padding:0;border-left:1px solid #9aa78a}
.scratch-trail li{padding:0 0 1.2rem clamp(1.5rem,5vw,5rem);position:relative}
.scratch-trail li::before{content:'';position:absolute;left:-.36rem;top:.55rem;width:.65rem;height:.65rem;border-radius:50%;background:#ebddad}
.scratch-trail h3{font:500 clamp(1.6rem,4vw,3rem)/1.08 Georgia,serif}
.scratch-trail img{border-radius:50% 50% 0 0 / 22% 22% 0 0;object-position:center}
.scratch-field-notes{background:#e7dfc5;color:#192c25;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:center;gap:clamp(2rem,7vw,8rem)}
.scratch-field-notes:not(:has(img)){grid-template-columns:1fr}
.scratch-field-notes img{aspect-ratio:5/4;clip-path:polygon(0 8%,100% 0,97% 100%,3% 95%)}
.scratch-field-notes h2{margin-bottom:1.4rem}
.scratch-field-notes details{border-top:1px solid #736e54}
.scratch-field-notes summary{padding:.75rem 0;font-weight:650}
.scratch-field-notes details p{margin-bottom:.6rem}

/* Dispatch board. Utility typography, service indexes, and expandable job notes. */
.designed-site[data-composition=job-board]{--face:'Arial Narrow','Helvetica Neue',system-ui,sans-serif;background:#eae6da;color:#17201e;--line:#777c69}
.scratch-dispatch{grid-template-columns:1fr;color:#17201e;background:#eae6da;padding:0 var(--inset)}
.scratch-dispatch-lead{display:grid;align-items:center;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);min-height:min(37rem,72svh);gap:clamp(1rem,3vw,4rem);border-block:2px solid}
.scratch-dispatch[data-visual=false] .scratch-dispatch-lead{grid-template-columns:1fr}
.scratch-dispatch .scratch-lead{padding:2.5rem 0}
.scratch-dispatch .scratch-media{margin-block:1.5rem;width:100%;clip-path:polygon(5% 0,100% 0,100% 86%,94% 100%,0 100%,0 12%)}
.scratch-dispatch .scratch-media :is(img,video){aspect-ratio:1.52;object-position:center}
.scratch-dispatch h1{font-weight:900;text-transform:uppercase;font-stretch:condensed;font-size:clamp(3rem,7vw,8.25rem)!important;text-wrap:initial!important}
.scratch-dispatch .designed-cta{background:#c9f447;color:#17201e!important;border:1px solid}
.scratch-dispatch-index{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,12rem),1fr));list-style:none;padding:0;margin:0!important;background:#c9f447;gap:1px}
.scratch-dispatch-index a{min-height:3.25rem;display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:.6rem 1rem;border:1px solid #17201e;font:700 .82rem/1.2 ui-monospace,monospace}
.scratch-dispatch-index a:hover{background:#17201e;color:#c9f447}
[data-composition=job-board] .scratch-offerings{display:grid;grid-template-columns:minmax(0,.55fr) minmax(0,1.45fr);gap:clamp(1rem,5vw,6rem)}
[data-composition=job-board] .scratch-guide{background:#17201e;color:#ebeedf}
.scratch-jobs{list-style:none;padding:0;margin:0}
.scratch-jobs>li{border-top:1px solid #777c69;scroll-margin-top:1rem}
.scratch-jobs summary,.scratch-topics summary,.scratch-flat-item{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:1rem;padding:.9rem 0;list-style:none;font-size:clamp(1.1rem,2.6vw,2rem);font-weight:650}
.scratch-flat-item>.scratch-ask{margin:0;font-size:.78rem}
.scratch-jobs :is(summary,.scratch-flat-item)>span{font:600 .75rem ui-monospace,monospace}
.scratch-jobs summary::after,.scratch-topics summary::after{content:'+';font:400 1.5rem system-ui,sans-serif}
.scratch-jobs details[open] summary::after,.scratch-topics details[open] summary::after{content:'−'}
.scratch-jobs li:target summary{background:#c9f447}
.scratch-dispatch-lead::after{content:'';position:absolute;z-index:-1;inset:0;opacity:.25;background:repeating-linear-gradient(135deg,transparent 0 13px,#8a9876 13px 14px);mask-image:linear-gradient(90deg,transparent 48%,#000 100%);pointer-events:none}

/* Counter menu. A red print masthead, arched food photography, and a menu down the page. */
.designed-site[data-composition=counter-menu]{--face:Georgia,serif;background:#fff3d9;color:#531514;--line:#a5624a}
.scratch-counter{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,.75fr);align-items:center;gap:clamp(.75rem,5vw,6rem);min-height:min(44rem,80svh);padding:clamp(2.5rem,7vw,7rem) var(--inset);color:#fff0d3;background:#8b211e;border-bottom:.55rem solid #e6aa50}
.scratch-counter[data-visual=false]{grid-template-columns:1fr}
.scratch-counter h1{font-family:Georgia,serif;font-weight:700;max-width:12ch}
.scratch-counter .scratch-media{border-radius:49% 49% 10% 10% / 38% 38% 10% 10%;overflow:hidden;outline:1px solid #f4bf80;outline-offset:.55rem;transform:rotate(4deg)}
.scratch-counter .scratch-media :is(img,video){aspect-ratio:4/4.8}
.scratch-counter .designed-cta{background:#f8dab1;color:#641918!important;border-radius:999px}
[data-composition=counter-menu] .scratch-offerings{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);gap:clamp(1.5rem,7vw,8rem);background:#fff3d9}
[data-composition=counter-menu] .scratch-offerings:not(:has(.scratch-menu-feature img)){grid-template-columns:1fr}
.scratch-menu-feature:not(:has(img)){display:none}
.scratch-menu-feature{align-self:center;max-width:37rem}
.scratch-menu-feature img{aspect-ratio:1.15;border-radius:50%}
.scratch-menu-feature figcaption{text-align:center;margin-top:.6rem;font:italic 1.1rem Georgia,serif}
.scratch-menu{list-style:none;padding:0;margin-top:1.65rem!important}
.scratch-menu li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.85rem;align-items:center;border-top:1px dashed #a5624a;padding:.85rem 0}
.scratch-menu h3{font:700 clamp(1.4rem,3vw,2.15rem)/1.1 Georgia,serif}
.scratch-menu p{margin-top:.25rem}
.scratch-menu li img{width:clamp(4.25rem,11vw,9rem);aspect-ratio:1;clip-path:circle(50%)}
[data-composition=counter-menu] .scratch-guide{background:#f4dba9;border-block:1px solid #9e4b3c}

/* A conversation. Centered, quiet type with a low panoramic window and open topic rows. */
.designed-site[data-composition=conversation]{--face:Georgia,serif;background:#f0ece0;color:#25302b;--line:#8b9785}
.scratch-conversation{display:grid;grid-template-columns:1fr;justify-items:center;text-align:center;padding:clamp(3.5rem,8vw,8rem) var(--inset) 0;background:#e8e9dc;color:#25302b}
.scratch-conversation .scratch-lead{position:relative;z-index:1}
.scratch-conversation h1{font-family:Georgia,serif;font-weight:400;max-width:14ch;margin-inline:auto!important}
.scratch-conversation .scratch-intro{margin-inline:auto}
.scratch-conversation .ic-actions{justify-content:center}
.scratch-conversation .designed-cta{background:#32463c;color:#faf4e7!important;border-radius:999px}
.scratch-conversation .scratch-media{width:min(72rem,100%);margin-top:clamp(1.7rem,4vw,4rem);overflow:hidden;border-radius:49% 49% 0 0 / 26% 26% 0 0}
.scratch-conversation .scratch-media :is(img,video){aspect-ratio:2.75;object-position:center 60%}
[data-composition=conversation] .scratch-offerings{max-width:60rem;margin-inline:auto;text-align:center}
.scratch-topics{margin-top:2.4rem;text-align:left}
.scratch-topics :is(details,.scratch-flat-item){border-top:1px solid #8b9785}
.scratch-topics :is(summary,.scratch-flat-item){grid-template-columns:minmax(0,1fr) auto;font:500 clamp(1.45rem,3vw,2.5rem)/1.15 Georgia,serif}
[data-composition=conversation] .scratch-guide{background:#d9dfd0;text-align:center}
[data-composition=conversation] .scratch-guide dl{margin-inline:auto;max-width:60rem;text-align:left}

/* Subject-driven alternatives for artwork, scheduled events, software and
   briefs whose first decision is choosing an offering. */
.designed-site[data-composition=exhibit]{--face:Georgia,serif;--line:#a89a82;background:#eee9dc;color:#25261f}
.scratch-exhibit{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(0,.85fr);align-items:end;gap:clamp(1.2rem,4vw,4.5rem);padding:clamp(1rem,4vw,3rem) var(--inset) clamp(3rem,7vw,7rem);background:#eee9dc;color:#25261f}
.scratch-exhibit[data-visual=false]{grid-template-columns:1fr}
.scratch-exhibit .scratch-media{width:100%;clip-path:polygon(0 0,100% 0,100% 86%,83% 100%,0 100%)}
.scratch-exhibit .scratch-media :is(img,video){aspect-ratio:1.35}
.designed-site[data-composition] .scratch-exhibit h1{font-size:clamp(3rem,6.5vw,7.25rem);font-family:Georgia,serif}
[data-composition=exhibit] .scratch-guide{background:#ded6c5}
.scratch-exhibit .designed-cta{background:#473c2b;color:#fffaec!important}
.designed-site[data-composition=workflow]{--face:ui-monospace,monospace;--line:#5b7b75;background:#142825;color:#dbf1e1}
.designed-site[data-composition=program]{--face:'Arial Narrow',system-ui,sans-serif;--line:#b0654c;background:#fae7cd;color:#63221c}
.designed-site[data-composition=service-index]{--face:system-ui,sans-serif;--line:#8a96a2;background:#e9eef1;color:#172e3d}
.scratch-index{grid-template-columns:minmax(0,1fr);padding:clamp(2.2rem,7vw,7rem) var(--inset) clamp(1.5rem,5vw,5rem)}
.scratch-index[data-visual=true]{grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);gap:clamp(1rem,4vw,4.5rem);align-items:center}
.scratch-index .scratch-media :is(img,video){aspect-ratio:1.7}
.scratch-index-nav{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:1px;margin-top:clamp(1.8rem,4vw,4rem);border-bottom:1px solid currentColor}
.scratch-index-nav a{display:flex;flex:1 1 13rem;justify-content:space-between;align-items:center;gap:1rem;min-height:46px;padding:.8rem;border-top:1px solid currentColor}
.scratch-index-nav a:hover,.scratch-index-nav a:focus-visible{text-decoration:underline}
[data-composition=program] .scratch-index{background:#a62d27;color:#fff9e6}
[data-composition=program] .scratch-index h1{text-transform:uppercase;font-weight:860}
[data-composition=program] .scratch-index .designed-cta{background:#f5d696;color:#531410!important}
[data-composition=program] .scratch-offerings{border-top:.35rem dashed #a62d27}
[data-composition=workflow] .scratch-index{background:#142825;color:#dbf1e1;background-image:repeating-linear-gradient(0deg,transparent 0 20px,#28433d 20px 21px)}
[data-composition=workflow] .scratch-lead{container-type:inline-size}
[data-composition=workflow] .scratch-index h1{font:650 clamp(2rem,11cqi,7.7rem)/.95 ui-monospace,monospace!important;max-width:17ch}
[data-composition=workflow] .scratch-index .designed-cta{background:#b9fdd1;color:#182f29!important}
[data-composition=service-index] .scratch-index{background:#e9eef1;color:#172e3d}
[data-composition=service-index] .scratch-index h1{max-width:14ch}
[data-composition=service-index] .scratch-index .designed-cta{background:#213e58;color:#fff!important}
.scratch-entry-list{display:grid;grid-template-columns:minmax(0,1fr);margin-top:2rem}
.scratch-entry-list article{border-top:1px solid var(--line);padding-top:1rem;min-width:0}
.scratch-entry-list h3{font:550 clamp(1.5rem,3vw,3rem)/1.05 var(--face);overflow-wrap:anywhere}
[data-composition=workflow] .scratch-entry-list article{padding-left:clamp(.7rem,4vw,4rem);border-left:1px solid #5b7b75}
[data-composition=program] .scratch-entry-list article{border-top-style:dashed}
@media(min-width:47rem){
 [data-composition=exhibit] .scratch-entry-list{grid-template-columns:1.2fr 1fr .8fr;gap:1.4rem}
 [data-composition=exhibit] .scratch-entry-list .scratch-row-body{grid-template-columns:1fr}
 [data-composition=service-index] .scratch-offerings,[data-composition=workflow] .scratch-offerings{display:grid;grid-template-columns:minmax(0,.7fr) minmax(0,1.3fr);gap:3rem}
}
@media(prefers-reduced-motion:no-preference){
 .designed-site:is([data-level="2"],[data-level="3"]) :is(.scratch-field,.scratch-counter)[data-visual=false] .scratch-lead{animation:scratch-index-reveal .7s ease-out both}
 .designed-site:is([data-level="2"],[data-level="3"]) .scratch-field .scratch-media img{animation:scratch-pan 4s ease-out both}
 .designed-site:is([data-level="2"],[data-level="3"]) .scratch-dispatch-index{animation:scratch-reveal .65s ease-out both}
 .designed-site:is([data-level="2"],[data-level="3"]) .scratch-counter .scratch-media{animation:scratch-plate .9s ease-out both}
 .designed-site:is([data-level="2"],[data-level="3"]) .scratch-conversation .scratch-media{animation:scratch-reveal 1s ease-out both}

 .designed-site:is([data-level="2"],[data-level="3"]) .scratch-exhibit .scratch-media,.designed-site:is([data-level="2"],[data-level="3"]) .scratch-index-nav{animation:scratch-index-reveal .7s ease-out both}
 @keyframes scratch-index-reveal{from{transform:translateY(10px);opacity:.58}to{transform:translateY(0);opacity:1}}
 @keyframes scratch-pan{from{transform:scale(1.08)}to{transform:scale(1)}}
 @keyframes scratch-reveal{from{clip-path:inset(0 0 48% 0);opacity:.65}to{clip-path:inset(0);opacity:1}}
 @keyframes scratch-plate{from{transform:translateY(10px) rotate(-3deg);opacity:.7}to{transform:translateY(0) rotate(4deg);opacity:1}}
}
@media(max-width:46rem){
 .designed-site[data-composition] .designed-nav{display:flex;min-height:3.7rem;flex-direction:row}
 .designed-site[data-composition] .designed-nav>nav{display:none}
 .designed-site[data-composition] .designed-nav>.ic-nav{display:block;position:relative}
 .designed-site[data-composition] .ic-nav summary{min-height:44px;display:grid;place-items:center;cursor:pointer}
 .designed-site[data-composition] .ic-nav>nav{position:absolute;z-index:10;display:grid;inset:.2rem 0 auto auto;top:100%;width:max-content;max-width:min(20rem,84vw);padding:1rem;background:#242f29;color:#fff8ed;gap:.3rem}
 .designed-site[data-composition] .ic-nav>nav a{display:flex;align-items:center;min-height:44px}
 .designed-site[data-composition] .scratch-hero h1{font-size:clamp(2.9rem,12vw,5.5rem)}
 .scratch-field{min-height:76svh;padding-top:6.5rem;padding-bottom:5rem}
 .scratch-field[data-visual=true]::before{background:linear-gradient(180deg,#0a1812cc,transparent 24%,#14251f76 43%,#14251f 95%)}
 .scratch-field .scratch-media :is(img,video){object-position:54% center}
 [data-composition=field-guide] .scratch-offerings,.scratch-field-notes,[data-composition=job-board] .scratch-offerings,[data-composition=counter-menu] .scratch-offerings,.scratch-dispatch-lead,.scratch-counter{grid-template-columns:1fr}
 .scratch-field-notes img{max-height:15rem}
 .scratch-row-body{grid-template-columns:1fr}
 .scratch-row-body img{max-height:12rem}
 .scratch-dispatch .scratch-lead{padding:1.6rem 0 .45rem}
 .scratch-dispatch h1{font-size:clamp(2.7rem,11vw,4.75rem)!important}
 .scratch-dispatch .scratch-media{margin-block:.3rem 1.1rem}
 .scratch-dispatch .scratch-media :is(img,video){aspect-ratio:1.52}
 .scratch-dispatch-index a{min-height:2.75rem}
 .scratch-counter .scratch-media{width:min(100% - 1.5rem,22rem);justify-self:center;margin-top:1rem}
 .scratch-counter .scratch-media :is(img,video){aspect-ratio:1.3;object-position:center 64%}
 .scratch-menu-feature{display:none}
 .scratch-conversation .scratch-media :is(img,video){aspect-ratio:1.6}
 .scratch-exhibit,.scratch-index[data-visual=true]{grid-template-columns:1fr}
 .scratch-exhibit .scratch-lead{grid-row:1}

}

.scratch-field[data-visual=true][data-cover-shade=true]::before{background:linear-gradient(90deg,#0b1712b8 0 58%,#0b17122e 100%),linear-gradient(0deg,#14251f,transparent 65%)}
@media(max-width:760px){
 .scratch-field[data-visual=true][data-cover-shade=true]::before{background:linear-gradient(0deg,#14251f,#0b1712bd 58%,#0b171285)}
}
.scratch-next-step{scroll-margin-top:1rem;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:clamp(1.5rem,5vw,5rem);padding:clamp(1.5rem,5vw,4rem);margin-block:clamp(2rem,6vw,5rem);border-block:1px solid var(--line)}
.scratch-next-step h2{font:500 clamp(2.25rem,5vw,4.5rem)/1 var(--face);letter-spacing:-.035em;text-wrap:balance}
.scratch-next-step h2+p,.scratch-next-step dl{margin-top:1rem}
.scratch-next-step fieldset{border:0;padding:0;margin:0;min-inline-size:0}
.scratch-next-step legend{font-weight:700;margin-bottom:.5rem;padding:0}
.scratch-next-step label{display:flex;align-items:flex-start;gap:.65rem;min-height:44px;padding:.6rem 0;border-top:1px solid var(--line);cursor:pointer}
.scratch-next-step input{height:1.1rem;width:1.1rem;flex:none;margin:.2rem 0 0;accent-color:var(--accent)}
.scratch-next-detail{display:block;width:fit-content;min-height:44px;padding:.6rem 0;text-decoration:underline!important;text-underline-offset:.2em;font-weight:600}
.scratch-next-note{font-size:.92rem;margin-top:1rem!important}
.scratch-request-links{display:flex;flex-wrap:wrap;gap:.4rem 1.25rem}
.scratch-next-step .scratch-ask{margin-left:0;display:flex;width:fit-content}
@media(max-width:760px){.scratch-next-step{grid-template-columns:1fr}}
/* Keep long product names intact in a narrow editorial column. */
@media(min-width:46.01rem){
 .designed-site[data-guide][data-composition] .scratch-exhibit{
   grid-template-columns:minmax(0,1.32fr) minmax(0,1fr);align-items:center}
 .designed-site[data-guide][data-composition] .scratch-exhibit h1{
   font-size:clamp(2.35rem,5.3vw,6.5rem);line-height:1.04;word-break:normal;text-wrap:balance}
 .designed-site[data-guide] .scratch-exhibit[data-visual=false]{grid-template-columns:1fr}
}
`;

export function ScratchNextStep({ action, mia, acceptsRequests }) {
  const headingId = nextStepId+'-title';
  return h('section',{id:nextStepId,tabIndex:-1,className:'scratch-next-step designed-wrap','aria-labelledby':headingId},
    h('div',null,h('h2',{id:headingId},action.label),h('p',null,action.intro),
      action.facts.length>0 && h('dl',{className:'designed-contact'},action.facts.flatMap(({label,value})=>[
        h('dt',{key:label},label),h('dd',{key:label+'-value'},value),
      ])),
      action.hasServices && h('a',{className:'scratch-next-detail',href:'#services'},'Review the options'),
      action.guide && h('a',{className:'scratch-next-detail',href:action.guide.href},action.guide.label)),
    h('div',null,
      h('fieldset',null,h('legend',null,'Your checklist'),action.checklist.map((task,i)=>
        h('label',{key:i},h('input',{type:'checkbox'}),h('span',null,task)))),
      action.destination
        ? h('a',{className:'designed-cta',href:action.destination.href},action.destination.label)
        : h('p',{className:'scratch-next-note'},'Use this checklist to prepare. Confirm arrangements with the business.'),
      acceptsRequests && h('div',{className:'scratch-request-links'},Object.values(visitorRequestTypes).map(({action:label})=>
        h('button',{key:label,type:'button',className:'scratch-ask','data-mia-topic':label},label))),
      action.offerings && mia
        ? h('button',{type:'button',className:'scratch-ask','data-mia-topic':action.label},'Start with '+mia+' ↗')
        : h(Ask,{mia,topic:action.label})));
}
