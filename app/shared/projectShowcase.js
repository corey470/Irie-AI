import { createElement as h, Fragment } from 'react';

const number = i => String(i+1).padStart(2,'0');
const photo = (src,alt) => src && h('img',{src,alt,loading:'lazy'});
const media = item => item.image ? photo(item.image,item.name) :
  h('span',{className:'work-art','data-print':item.mark,'aria-hidden':true},h('b',null,item.name));
const story = item => h('div',{className:'work-copy'},
  h('span',{className:'work-kicker'},item.detail),item.story && h('p',null,item.story));

// The same controls work in React, saved HTML, and the source ZIP without a runtime.
function projects(items) {
  return h('div',{className:'work-projects'},items.map((item,i)=>{
    const id='work-story-'+i;
    return h('article',{key:i},
      h('button',{type:'button',className:'work-open',popoverTarget:id,'aria-haspopup':'dialog'},
        h('span',{className:'work-frame'},media(item)),
        h('span',{className:'work-caption'},item.name,h('span',{'aria-hidden':true},'↗')),
        h('span',{className:'work-kicker'},item.detail)),
      h('div',{id,popover:'auto',role:'dialog','aria-label':item.name,className:'work-dialog'},
        h('button',{type:'button',className:'work-close',popoverTarget:id,popoverTargetAction:'hide','aria-label':'Close '+item.name},'×'),
        h('div',{className:'work-frame'},media(item)),
        h('div',{className:'work-notes'},h('h3',null,item.name),story(item))));
  }));
}

function schedule(item) {
  return h('div',{className:'work-program'},
    h('span',{className:'work-kicker'},item.detail),
    item.story.split('\n').filter(line=>line.trim()).map((line,i)=>{
      const [time,event,...place]=line.split('|');
      return h('div',{key:i,className:'work-performance'},h('span',null,time.trim()),
        h('strong',null,event?.trim()),h('span',null,place.join('|').trim()));
    }));
}

function selection(items,mode,title) {
  return h('div',{className:'work-switch',role:'group','aria-label':title},
    items.map((item,i)=>h(Fragment,{key:i},
      h('label',{className:'work-option'},
        h('input',{type:'radio',name:'work-choice',defaultChecked:i===0,'aria-controls':'work-view-'+i}),
        h('span',{'aria-hidden':true},number(i)),item.name),
      h('div',{className:'work-view','data-mark':item.mark,id:'work-view-'+i,role:'region','aria-label':item.name},
        mode==='schedule'?schedule(item):
        mode==='demo'?h('div',{className:'work-screen'},h('h3',null,item.detail),h('p',null,item.story),
          item.mark && h('span',{className:'work-source'},item.mark)):
        h(Fragment,null,
          h('div',{className:'work-frame'},media(item)),
          h('div',{className:'work-description'},h('h3',null,item.name),story(item)))))));
}

export function Showcase({section}) {
  const {mode,items,photo:src,heading,rhythm={}}=section;
  if(!items?.length)return null;
  let content;
  if (['portfolio','spread','posters'].includes(mode)) content=projects(items);
  else if (mode==='ledger') content=items.map((item,i)=>h('details',{key:i,name:'work-case'},
    h('summary',null,h('span',{className:'work-kicker'},number(i)),item.name),story(item)));
  else if (mode==='checklist') content=h('div',{className:'work-list'},photo(src,''),
    h('div',null,items.map((item,i)=>h('label',{key:i},
      h('input',{type:'checkbox'}),h('span',null,h('strong',null,item.name),h('small',null,item.detail),h('span',null,item.story)))),
      h('output',null,'All items checked')));
  else content=selection(items,mode,heading);
  return h('div',{className:'work','data-mode':mode,style:{
    '--work-gap':(Number(rhythm.inset)||24)+'px',
    '--work-radius':(Number(rhythm.radius)||8)+'px',
    '--work-leading':Math.max(.95,Math.min(1.15,Number(rhythm.lineHeight)||1.05)),
  }},content);
}

export const SHOWCASE_CSS = `
.work{--font:var(--art-font,var(--face,system-ui));--rule:var(--line,#ccc);font:400 16px/1.5 system-ui,sans-serif;text-align:left;isolation:isolate;min-width:0;container-type:inline-size}
.work *{box-sizing:border-box;min-width:0;overflow-wrap:anywhere}
.work :is(button,summary,label){cursor:pointer;touch-action:manipulation}
.work button{font:inherit;text-transform:none;letter-spacing:normal;color:inherit;background:none;border:none;text-align:left;padding:0;width:auto;box-shadow:none}
.work :is(button,summary):focus-visible,.work label:has(input:focus-visible){outline:3px solid currentColor;outline-offset:4px}
.work .work-kicker,.work .work-source{display:block;font:550 12px/1.5 ui-monospace,monospace;letter-spacing:.06em;text-transform:uppercase}
.work h3,.work .work-caption{font:500 clamp(26px,3.1vw,53px)/var(--work-leading) var(--font);letter-spacing:-.04em;margin:0;text-transform:none}
.work .work-copy p,.work .work-screen p{font:400 clamp(16px,1.32vw,21px)/1.55 system-ui;margin:.65rem 0 0;max-width:52ch;color:inherit}
.work .work-frame{display:block;overflow:hidden;background:var(--paper);border-radius:var(--work-radius);position:relative}
.work .work-frame img,.work .work-art{width:100%;height:100%;object-fit:cover;display:block;margin:0;border-radius:0;transition:transform .45s ease}
.work .work-projects{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,18rem),1fr));gap:calc(1.6 * var(--work-gap)) var(--work-gap)}
.work button.work-open{display:block;width:100%}
.work .work-open .work-frame{aspect-ratio:1.3}
.work .work-caption{display:flex;align-items:baseline;justify-content:space-between;gap:10px;font-size:clamp(24px,2.3vw,40px);margin:18px 0 6px}
.work .work-caption>span{font:400 24px/1 system-ui;flex:none}
.work .work-open:is(:hover,:focus-visible) .work-frame>*{transform:scale(1.045)}
.work .work-dialog{width:min(900px,92vw);max-height:90svh;overflow:auto;overscroll-behavior:contain;position:fixed;inset:0;margin:auto;background:var(--paper);color:var(--ink);border:none;padding:0;border-radius:var(--work-radius)}
.work .work-dialog::backdrop{background:#090b12bd;backdrop-filter:blur(6px)}
.work .work-dialog .work-frame{border-radius:0;max-height:53svh;background:var(--paper)}
.work .work-dialog .work-frame img{max-height:53svh;object-fit:contain}
.work .work-dialog .work-notes{padding:clamp(24px,4vw,52px)}
.work .work-dialog .work-copy{margin-top:1rem}
.work button.work-close{position:sticky;top:12px;float:right;margin:12px 12px -56px 0;display:grid;place-items:center;background:#fff;color:#161616;width:44px;height:44px;border-radius:50%;font:400 28px/1 system-ui;box-shadow:0 2px 12px #0003;z-index:1}
.work[data-mode=spread] .work-open .work-frame{aspect-ratio:4/5;border-radius:0}
.work[data-mode=spread] .work-caption{font-weight:900;font-style:italic;text-transform:uppercase}
.work[data-mode=posters] .work-frame{aspect-ratio:1.22;background:#e6e3dd;border-radius:0;display:grid;place-items:center}
.work[data-mode=posters] .work-dialog .work-frame{width:100%;aspect-ratio:1.8}
.work .work-art{display:flex;align-items:flex-start;justify-content:flex-start;position:relative;isolation:isolate;width:55%;height:87%;background:#f5dfae;box-shadow:2px 4px 0 #fff8ee,5px 8px 0 #a99f90,12px 20px 26px #15101742;transform:rotate(-6deg);padding:6%;color:#7d2414}
.work-art b{font:700 clamp(18px,2.1vw,40px)/.97 Georgia,serif;letter-spacing:-.055em;max-width:10ch}
.work-art:before{content:"";position:absolute;inset:48% 0 0;z-index:-1;background:repeating-radial-gradient(ellipse at 50% 100%,#832814 0 5%,transparent 5.5% 10%)}
.work .work-art[data-print=tidal]{transform:rotate(6deg);background:#0c3158;color:#b7eff6}
.work .work-art[data-print=tidal]:before{background:repeating-radial-gradient(ellipse at 0 100%,#93e6fb 0 4%,#174a9c 4% 8%)}
.work .work-art[data-print=cut]{transform:rotate(0);background:#f9a888;color:#141124}
.work .work-art[data-print=cut]:before{background:conic-gradient(from 45deg,#151326 0 25%,#ed644a 0 50%,#ffe791 0 75%,#395543 0) 0 0/33.33% 50%}
.work .work-switch{display:flex;gap:8px;flex-wrap:wrap;align-items:stretch}
.work .work-option{position:relative;display:flex;align-items:center;justify-content:center;gap:.85em;min-height:48px;padding:.8em 1.25em;margin:0;border:1px solid var(--rule);border-radius:var(--work-radius);font:550 16px/1.25 system-ui;letter-spacing:normal;text-transform:none;color:inherit;transition:background .22s}
.work .work-option>span{font:500 11px ui-monospace,monospace}
.work .work-option input{display:block;position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0;opacity:0;cursor:pointer;appearance:auto;pointer-events:auto}
.work .work-option:hover{border-color:currentColor}
.work .work-option:has(:checked){background:var(--ink);color:var(--paper);border-color:var(--ink)}
.work .work-view{order:1;display:none;flex:1 0 100%;max-width:100%;margin-top:calc(var(--work-gap) - 8px);align-items:center;gap:clamp(24px,4vw,72px)}
.work .work-option:has(:checked)+.work-view{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(0,1fr)}
.work .work-view .work-frame{aspect-ratio:1.45;width:100%}
.work .work-description .work-copy{margin-top:1.35rem}
.work[data-mode=plans] .work-frame{background:white;border:1px solid var(--rule);border-radius:0}
.work[data-mode=plans] .work-frame img{object-fit:contain}
.work[data-mode=timeline] .work-option,.work[data-mode=plans] .work-option{flex:1;border:0;border-bottom:2px solid var(--rule);border-radius:0;justify-content:start;padding-inline:.6em}
.work[data-mode=timeline] .work-option:has(:checked),.work[data-mode=plans] .work-option:has(:checked){border-color:currentColor;background:none;color:inherit;font-weight:750}
.work[data-mode=timeline] .work-frame{border-radius:0;aspect-ratio:1.7}
.work[data-mode=sequence] .work-frame{aspect-ratio:1.24}
.work[data-mode=sequence] .work-description{order:-1}
.work[data-mode=sequence] .work-option:has(:checked)+.work-view{grid-template-columns:minmax(0,1fr) minmax(0,1.4fr)}
.work[data-mode=lens] .work-frame{background:#151515;aspect-ratio:1.65}
.work[data-mode=lens] .work-frame img{object-position:70% 50%}
.work[data-mode=lens] #work-view-1 img{transform:scale(1.65);transform-origin:75% 15%}
.work[data-mode=lens] #work-view-2 img{transform:scale(2.35);transform-origin:85% 72%}
.work[data-mode=route] .work-option{border-radius:50px}
.work[data-mode=route] .work-option:has(:checked)+.work-view{display:block}
.work[data-mode=route] .work-frame{aspect-ratio:2.45}
.work[data-mode=route] .work-description{display:grid;grid-template-columns:1fr 1.55fr;gap:20px;margin-top:24px}
.work[data-mode=route] .work-description .work-copy{margin:0}
.work[data-mode=demo] .work-view,.work[data-mode=schedule] .work-view{grid-template-columns:1fr!important}
.work .work-screen{padding:clamp(24px,4.5vw,80px);border-radius:var(--work-radius);background:var(--ink);color:var(--paper)}
.work .work-screen p{margin-top:1.3rem}
.work .work-source{border-top:1px solid currentColor;padding-top:1.3rem;margin-top:2rem}
.work .work-performance{display:grid;grid-template-columns:1fr 2.5fr 1.3fr;gap:16px;align-items:baseline;border-bottom:1px solid var(--rule);padding:clamp(18px,2vw,34px) 0}
.work .work-performance strong{font:500 clamp(24px,3.2vw,56px)/1.05 var(--font);letter-spacing:-.045em}
.work .work-performance span:last-child{text-align:right}
.work .work-program>.work-kicker{padding:20px;background:var(--accent);color:var(--accent-ink);border-radius:3px}
.work[data-mode=flavours] .work-frame{background:#cef992;display:grid;place-items:center;aspect-ratio:1.55;min-height:16rem}
.work[data-mode=flavours] .work-view[data-mark=ruby] .work-frame{background:#ff9caa}
.work[data-mode=flavours] .work-view[data-mark=orange] .work-frame{background:#ff7e49}
.work[data-mode=flavours] .work-art{background:radial-gradient(circle,transparent 0 44%,#161616 44.5% 45.5%,transparent 46% 52%,#161616 52.5% 53.5%,transparent 54%),repeating-conic-gradient(from 0deg,#161616 0 1deg,transparent 1deg 12deg);border-radius:50%;box-shadow:none;aspect-ratio:1;width:auto;height:80%;max-width:92%;align-items:center;justify-content:center;color:#111}
.work[data-mode=flavours] .work-art b{background:white;font:900 italic clamp(20px,3vw,48px)/1 system-ui;text-transform:uppercase;padding:.15em;text-align:center}
.work[data-mode=flavours] .work-art:before{display:none}
.work[data-mode=ledger] details{border-top:1px solid var(--rule)}
.work[data-mode=ledger] summary{display:flex;align-items:center;gap:4%;padding:1em 0;font:400 clamp(23px,3vw,50px)/1.1 var(--font);letter-spacing:-.035em;list-style:none}
.work[data-mode=ledger] summary:after{content:"+";margin-left:auto}
.work[data-mode=ledger] details[open] summary:after{content:"−"}
.work[data-mode=ledger] .work-copy{padding:0 0 2.5rem 7%;max-width:54rem}
.work .work-list{display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:clamp(28px,5vw,72px)}
.work .work-list img{width:100%;aspect-ratio:1.18;object-fit:cover;border-radius:var(--work-radius)}
.work .work-list label{display:flex;gap:1em;padding:1.4em 0;align-items:baseline;border-top:1px solid var(--rule)}
.work .work-list input{appearance:auto;accent-color:var(--accent);height:22px;width:22px;flex:none;cursor:pointer;margin:0;align-self:flex-start}
.work .work-list strong,.work .work-list small{display:block;line-height:1.2}
.work .work-list strong{font:500 clamp(23px,2vw,36px)/1.1 var(--font);letter-spacing:-.035em}
.work .work-list small{font-weight:650;margin:.65em 0}
.work .work-list input:checked+span strong{text-decoration:line-through}
.work .work-list output{display:block;padding:12px 18px;background:var(--ink);color:var(--paper);border-radius:var(--work-radius)}
.work .work-list:has(input:not(:checked)) output{display:none}
@container(max-width:660px){
  .work .work-switch .work-option:has(:checked)+.work-view,.work .work-list,.work .work-view .work-description{grid-template-columns:1fr}
  .work .work-option{flex:1 1 7rem;font-size:14px;padding:10px 8px;gap:6px}
  .work .work-option>span{display:none}
  .work[data-mode=timeline] .work-option,.work[data-mode=plans] .work-option{flex:1 1 5rem}
  .work .work-view .work-frame{min-height:0}

  .work .work-view .work-frame{aspect-ratio:1.35}
  .work .work-view .work-description{order:1;gap:6px}
  .work .work-description .work-copy{margin-top:.7rem}
  .work .work-performance{grid-template-columns:1fr 3fr;gap:8px}
  .work .work-performance span:last-child{grid-column:2;text-align:left}
  .work .work-dialog .work-frame{aspect-ratio:1.2}
}
@media(prefers-reduced-motion:reduce){.work *{transition:none!important}}
`;
