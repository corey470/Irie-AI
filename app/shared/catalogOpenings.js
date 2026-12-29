import {createElement as h} from 'react';

// A new catalog revision opts in. Older saved sites and explicit layout overrides
// continue through the normal Studio renderer.
export const editorialTemplates = ['mono', 'terra', 'katachi', 'spacex', 'stillness', 'optimus'];

export function useOpening(site, photo) {
  const d = site.design;
  if (
    d.catalogVersion !== 3 ||
    !editorialTemplates.includes(d.catalog) ||
    d.components?.hero ||
    d.direction?.hero ||
    d.direction?.palette ||
    d.direction?.type ||
    site.media?.video ||
    d.highContrast ||
    d.compact
  )
    return false;
  return d.catalog === 'optimus' ? !photo || d.templateArt : Boolean(photo);
}

export function opening({design, photo, links, sections, example, offerings, sample}) {
  const {intro, headline, catalog: id, kicker} = design;
  const image = (src, alt = '') => h('img', {src, alt, fetchPriority: 'high'});
  const media = (src = photo) => h('figure', {className: 'designed-hero-media scene'},
    image(src, sample && src === photo ? 'A painter applying color with a roller to an interior wall' : ''),
    sample && src === photo && h('figcaption',{className:'paint-sample'},sample));
  const label = (text) => text && h('span', {className: 'plate'}, text);
  const caption = (text) => label(example ? text : kicker);
  const list = sections.some((s) => s.type === 'services') ? offerings.slice(0, 3) : [];
  const title = h('h1', null, headline),
    body = h('p', null, intro);
  const group = (...contents) => h('div', {className: 'designed-hero-copy editorial'}, ...contents);
  const headlineBlock = (...contents) => h('div', {className: 'opening-body'}, ...contents);
  const gallery = sections.find((s) => s.type === 'gallery')?.photos || [];
  const path = (d) =>
    h('path', {d, fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round'});
  const graphic = (viewBox, ...items) =>
    h('svg', {viewBox, 'aria-hidden': 'true', className: 'drawing'}, ...items);
  const frame = (...children) =>
    h('section', {className: 'designed-hero concept ' + id + (design.art?.remix ? ' remix' : ''), 'data-layout': 'editorial'}, ...children);
  if (id === 'mono')
    return frame(
      group(caption('Modular homes  /  Design studies'), title, body, links),
      h('div', {className: 'sketch'}, media(), example && label('01   /   Plan view')),
      list.length > 0 &&
        h(
          'div',
          {className: 'index-strip'},
          list.map(({name}, i) =>
            h('a', {key: i, href: '#offering-' + (i + 1)}, '0' + (i + 1) + '  ' + name + ' ↘')
          )
        )
    );
  if (id === 'terra')
    return frame(
      media(),
      group(caption('Field notes  /  Watershed restoration'), title, body, links),
      example &&
        h(
          'div',
          {className: 'field'},
          graphic('0 0 66 60', path('M3 50L26 10 49 50H3 M18 50L41 10 64 50H18 M33 26V58 M25 36L33 44 41 36')),
          label('Forest conservation')
        )
    );
  if (id === 'katachi')
    return frame(
      h(
        'div',
        {className: 'room'},
        media(),
        gallery.length > 0 &&
          h(
            'div',
            {className: 'sample', 'data-inset': true},
            image(gallery[3] || gallery[0]),
            example && label('Seating   /   01')
          )
      ),
      group(caption('The furniture collection'), title, body, links)
    );
  if (id === 'spacex')
    return frame(
      media(),
      graphic(
        '0 0 500 500',
        h('circle', {cx: 250, cy: 250, r: 214, fill: 'none', stroke: 'currentColor', strokeWidth: 0.8}),
        h('ellipse', {
          cx: 250,
          cy: 250,
          rx: 242,
          ry: 85,
          fill: 'none',
          stroke: 'currentColor',
          transform: 'rotate(-43 250 250)',
        }),
        h('circle', {cx: 427, cy: 85, r: 7, fill: 'currentColor'}),
        path('M250 24V49 M250 451V476 M24 250H49 M451 250H476')
      ),
      group(caption('Launch systems   /   Mission overview'), title, body, links),
      list.length > 0 &&
        h(
          'div',
          {className: 'sequence'},
          list.map(({name}, i) =>
            h('a', {key: i, href: '#offering-' + (i + 1)}, h('small', null, '0' + (i + 1)), name)
          )
        )
    );
  if (id === 'stillness')
    return frame(
      group(
        graphic(
          '0 0 100 52',
          path('M2 48H98M16 42A34 34 0 0 1 84 42M27 42A23 23 0 0 1 73 42M38 42A12 12 0 0 1 62 42')
        ),
        label(kicker),
        title,
        body,
        links
      ),
      media()
    );
  if (id === 'optimus')
    return frame(
      group(caption('Conversational design studio'), title, body, links),
      h(
        'div',
        {className: 'sound'},
        photo ? image(photo) : graphic(
          '0 0 520 520',
          ...Array.from({length: 55}, (_, i) => {
            const size = (0.5 + 0.5 * Math.cos(i * 0.38 + 1)) * (0.76 + 0.24 * Math.sin(i * 0.82));
            const x = 17 + 9 * i,
              dy = (14 + size * 148) * Math.sin(((i + 1) * Math.PI) / 56) + 3;
            return h('line', {
              key: i,
              x1: x,
              x2: x,
              y1: 260 - dy,
              y2: 260 + dy,
              stroke: 'currentColor',
              strokeWidth: 5,
              strokeLinecap: 'round',
              style: {animationDelay: i * -0.095 + 's'},
            });
          })
        ),
        gallery.length > 0 &&
          headlineBlock(
            example && label('Voice interface'),
            h('a', {href: '#gallery'}, (example ? 'Selected work' : 'Gallery') + ' ↘')
          )
      )
    );
  return null;
}

export const OPENING_CSS = `
/* Each direction has its own composition. The default editor remains intact. */
.designed-site[data-opening]{
 --page-wrap:min(91vw,98rem);--mono:ui-monospace,Menlo,monospace;--book:'Times New Roman',serif;
 .designed-nav{min-height:clamp(65px,5.8vw,96px);border-bottom:1px solid var(--line)}
 .designed-brand{font:700 clamp(24px,2.4vw,48px)/1 system-ui;letter-spacing:-.04em}
 .designed-nav nav{font-size:14px}
 .concept{width:100%;margin:0;display:grid;position:relative;align-items:center;background:var(--paper);color:var(--ink);grid-template-columns:1fr 1fr;min-height:0}
 .concept .scene{min-height:0;overflow:hidden;position:relative;width:100%;margin:0;align-self:stretch}
 .concept .scene img{width:100%;height:100%;inset:0;position:absolute;object-fit:cover;animation:none}
 .concept .editorial{position:relative;align-self:center;text-align:left;padding:0;margin:0;justify-self:stretch;z-index:2}
 .concept .editorial h1{font:550 clamp(58px,7.8vw,158px)/.94 system-ui;letter-spacing:-.035em;text-wrap:balance;max-width:100%;margin:0;overflow-wrap:anywhere}
 .concept .editorial p{font:400 clamp(16px,1.35vw,22px)/1.45 system-ui;max-width:33ch;margin:1.6rem 0 0}
 .concept .editorial .ic-actions{justify-content:flex-start;gap:12px}
 .concept .editorial .designed-cta{font:550 15px/1.2 system-ui;padding:14px 21px;min-height:48px;border-radius:0}
 .plate{display:block;font:500 clamp(11px,.86vw,15px)/1.4 var(--mono);letter-spacing:.07em;text-transform:uppercase}
 .editorial>.plate{margin-bottom:clamp(25px,3vw,70px)}
 .designed-section{padding-block:clamp(58px,7vw,140px)}
 .designed-section h2{letter-spacing:-.042em}
 .concept::before{display:none}
 .concept h1{word-spacing:.035em}
 .designed-services li:target{outline:2px solid currentColor;outline-offset:6px;scroll-margin:25vh}
 .mono{grid-template-columns:1.04fr 1fr;padding:0 4.5vw;background:#fafaf7;gap:0 4vw}
 .mono .editorial{padding:5vw 0}
 .mono .editorial h1{font-weight:710;font-size:clamp(50px,6.65vw,138px);letter-spacing:-.046em}
 .mono .plate::before{content:"";display:inline-block;width:.9em;height:.9em;background:#fd4d19;margin-right:12px;vertical-align:-1px}
 .mono .sketch{border-inline:1px solid #c4c4ba;display:grid;position:relative;align-self:stretch;min-height:45vw;background:repeating-linear-gradient(#e9e9e2 0 1px,transparent 1px 48px),repeating-linear-gradient(90deg,#e9e9e2 0 1px,transparent 1px 48px)}
 .mono .scene img{mix-blend-mode:multiply;object-fit:contain;padding:1rem 3vw 3rem}
 .mono .sketch>.plate{position:absolute;left:1rem;bottom:1rem}
 .index-strip,.sequence{display:grid;grid-column:1/-1;grid-template-columns:repeat(3,1fr);font:500 14px var(--mono);border-block:1px solid}
 .index-strip a,.sequence a{overflow-wrap:anywhere;padding:1.4rem 0}.index-strip a:hover,.sequence a:hover{text-decoration:underline}
 &[data-template="mono"] #gallery{order:0;grid-template-columns:1fr 2fr}
 &[data-template="mono"] .ic-collection img{object-fit:contain;border-radius:0}
 &[data-template="terra"]{background:#f2efde;color:#192f1d;--line:#c2c9b4!important}
 &[data-template="terra"] .designed-brand{font:bold 38px/1 var(--book);letter-spacing:-.044em}
 .terra{display:flex;justify-content:center;flex-direction:column;background:#f2efde;color:#192f1d;padding:4vw 0 0}
 .terra .editorial{order:-1;width:var(--page-wrap);display:grid;grid-template-columns:1fr 24%;gap:1.5rem 3%;align-items:end;padding:0 0 3.5vw}
 .terra .editorial h1{font:400 clamp(60px,8.6vw,175px)/.84 var(--book);letter-spacing:-.042em;grid-row:1/4;max-width:12ch}
 .terra .editorial .plate,.terra .editorial p,.terra .editorial .ic-actions{margin:0;grid-column:2}
 .terra .editorial .designed-cta{background:#223c21;color:white!important;border-radius:80px}
 .terra .scene{height:clamp(320px,36vw,760px);clip-path:ellipse(70% 100% at 50% 100%)}
 .terra .field{position:absolute;left:4.5vw;bottom:3vw;color:white;display:flex;align-items:center;gap:1rem;text-shadow:0 1px 8px #000}
 .terra .drawing{width:52px}.terra .scene::after{content:"";position:absolute;inset:0;background:linear-gradient(transparent 50%,#09180994)}
 &[data-template="terra"] #services h2,&[data-template="terra"] #faq h2{font-family:var(--book);font-weight:400}
 &[data-template="terra"] #services{grid-template-columns:1fr 1.4fr}
 &[data-template="terra"] #services summary{font:400 clamp(28px,3.4vw,60px) var(--book)}
 &[data-template="katachi"]{background:#eee6d9;color:#472d20}
 &[data-template="katachi"] .designed-brand{font:italic 38px/1 var(--book)}
 .katachi{grid-template-columns:53% 47%;background:#eee6d9;color:#442619;padding:2.5vw 4.5vw 6vw}
 .katachi .room{display:grid;position:relative;min-height:49vw}
 .katachi .sample{position:absolute;width:34%;background:#fffaf1;color:#40241b;right:-6%;bottom:-5%;padding:10px;z-index:3;transform:rotate(-6deg);box-shadow:0 8px 22px #36140422}
 .katachi .sample img{display:block;width:100%;aspect-ratio:1;object-fit:cover}
 .katachi .sample span{margin:9px 0 3px}
 .katachi .editorial{padding-left:7vw}
 .katachi .editorial h1{font:italic 400 clamp(60px,8.4vw,156px)/.87 var(--book);letter-spacing:-.044em}
 .katachi .editorial .designed-cta{border-bottom:1px solid;padding:0;background:transparent;color:inherit!important}
 .katachi .designed-cta:after{content:"↗";padding-left:1rem}
 &[data-template="katachi"] #services{display:block}
 &[data-template="katachi"] #services li{background:transparent;padding:1.5rem 0;border-top:1px solid;font:italic 2.5rem var(--book)}
 &[data-template="katachi"] #gallery .ic-collection{height:clamp(26rem,60vw,58rem)}
 &[data-template="katachi"] .ic-collection img{object-fit:contain}
 .spacex{background:#060b12;min-height:clamp(37rem,54vw,88rem);grid-template-columns:1fr;color:#fff;align-content:end}
 .spacex .scene{position:absolute;inset:0;height:100%}
 .spacex .scene:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#07090ff2,transparent 90%),linear-gradient(transparent 50%,#030610e6)}
 .spacex .drawing{position:absolute;right:1%;top:1%;width:48%;color:#ddff70}
 .spacex .editorial{padding:4.5vw}
 .spacex .editorial h1{font:790 clamp(60px,7.15vw,164px)/.91 system-ui;max-width:11ch}
 .spacex .plate{color:#daff68}
 .spacex .editorial .designed-cta{background:#d7ff61;color:#111!important}
 .sequence{position:relative;z-index:1;margin-inline:4.5vw;border-color:#ffffff66;text-transform:uppercase}
 .sequence small{color:#d7ff61;margin-right:10px}
 &[data-template="spacex"] #services{grid-template-columns:1fr}
 &[data-template="spacex"] #services h2{font:500 .9rem var(--mono);text-transform:uppercase}
 &[data-template="spacex"] #services li{font:650 clamp(28px,5vw,90px)/1.08 system-ui;letter-spacing:-.05em}
 .stillness{display:flex;flex-direction:column;background:#f6f4ec;color:#243f36;min-height:clamp(640px,60vw,1050px)}
 .stillness .editorial{text-align:center;padding:4vw 0 21vw;width:92%;margin:auto}
 .stillness .editorial .plate{margin:15px 0 25px}
 .stillness .editorial h1{font:400 clamp(56px,6.35vw,130px)/.93 var(--book);max-width:13ch;margin:auto;letter-spacing:-.042em}
 .stillness .editorial p{margin-inline:auto;max-width:44ch}
 .stillness .editorial .ic-actions{justify-content:center}
 .stillness .editorial .designed-cta{border-radius:90px}
 .stillness .drawing{width:76px;color:#ae622a}
 .stillness .scene{position:absolute;inset:auto 0 0;height:47%;mask-image:linear-gradient(transparent,black 66%)}
 .stillness .scene img{object-position:50% 78%}
 &[data-template="stillness"] .ic-steps{counter-reset:steps;grid-template-columns:1fr 1fr}
 &[data-template="stillness"] .ic-steps li{padding:1.3rem 0;border:0;border-top:1px solid var(--line);border-radius:0}
 &[data-template="optimus"]{background:#e4ddff;color:#180d39}
 &[data-template="optimus"] .designed-brand{letter-spacing:-.046em;font-weight:850}
 .optimus{background:#e4ddff;color:#180d39;grid-template-columns:1fr 1fr;padding:4.5vw;gap:2vw}
 .optimus .sound img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:50% 50% 5% 5%}
 .optimus .editorial h1{font:630 clamp(54px,7.55vw,150px)/.91 system-ui;letter-spacing:-.052em}
 .optimus .editorial .designed-cta{background:#180d39;color:white!important;border-radius:80px}
 .sound{position:relative;color:#f5ffc5;display:grid;align-items:center}
 .sound .drawing{width:100%;border-radius:50%;background:radial-gradient(ellipse at 40% 100%,#fc93ac 0%,#7928fd 38%,#3812af 75%,#23154c)}
 .sound .opening-body{position:absolute;bottom:0;left:0;right:0;display:flex;justify-content:space-between;align-items:center;color:#180d39;font-size:.9rem}
 @media(prefers-reduced-motion:no-preference){.sound:hover line{animation:irie-wave 1.8s ease-in-out infinite alternate;transform-origin:center}}
 &[data-template="optimus"] #gallery{padding-block:3vw}
 &[data-template="optimus"] #gallery .ic-collection img{border-radius:0;object-fit:contain}
 &[data-template="optimus"] #services summary{font-weight:650}
 &[data-long] .concept .editorial h1{font-size:clamp(38px,4.5vw,70px);line-height:1.04}
 .concept .editorial p,.concept .plate{overflow-wrap:anywhere}
 @media(max-width:800px){
  .concept,.terra .editorial{grid-template-columns:1fr}
  .concept .editorial{padding:40px 0;width:90vw;margin:auto;grid-template-columns:1fr;display:block}
  .concept .editorial h1{font-size:clamp(40px,12vw,78px)}
  .concept .editorial .plate{margin:0 0 24px}
  .concept .editorial p{margin-top:18px}
  .concept .editorial .ic-actions{margin-top:22px}
  .concept .editorial .designed-cta{font-size:14px}
  .mono .sketch{min-height:76vw}
  .index-strip,.sequence{font-size:clamp(10px,2.7vw,14px)}
  .index-strip a,.sequence a{text-align:center;padding:1rem 0}
  .sequence small{display:block}
  .terra{padding:0}
  .terra .scene{order:-2;height:min(65vw,330px);clip-path:ellipse(74% 100% at 50% 0%)}
  .terra .field{top:22px;bottom:auto}
  .terra .scene::after{background:linear-gradient(#091809ad,transparent 65%)}
  .terra .editorial{padding-top:28px}
  .katachi .room{min-height:min(82vw,48svh)}
  .katachi .editorial{padding-block:32px 4px}
  .katachi .sample span{font-size:9px}
  .katachi .sample{right:0;padding:6px}
  .spacex .editorial{padding-top:165px}
  .spacex .editorial h1{font-size:clamp(36px,10.8vw,74px)}
  .spacex .drawing{top:-2%;right:-3%;width:56%}
  .spacex .scene:after{background:linear-gradient(0deg,#060911 0%,#090b11ce 65%,transparent)}
  .stillness .editorial{padding:35px 0 50vw}
  .stillness .drawing{width:64px;margin-bottom:16px}
  .stillness .editorial p{margin-inline:auto}
  .stillness .scene{height:41%}
  .optimus .sound{order:-1;padding:0;margin:0 auto;width:100%;display:block}
  .optimus .sound .drawing{display:block;width:100%;height:min(52vw,310px);border-radius:54% 46% 49% 51% / 51% 65% 35% 49%}
  .optimus .sound .opening-body{position:static;margin-top:12px}
  .optimus .opening-body a{padding-block:10px}
  .optimus .editorial>.plate{display:none}
  .optimus .editorial{padding:22px 0 32px}
  &[data-template] :is(#services,#gallery,#steps){grid-template-columns:1fr}
  &[data-template="stillness"] .ic-steps{grid-template-columns:1fr}
 }
 /* Carry the opening palette through the rebuilt sections. */
 &[data-art][data-template="terra"]{--paper:#f2efde!important;--ink:#192f1d!important;--accent:#223c21!important;--accent-ink:#fff!important}
 &[data-art][data-template="optimus"]{--paper:#e4ddff!important;--ink:#180d39!important;--accent:#4211ad!important;--accent-ink:#fff!important}
 &[data-art][data-template="katachi"]{--paper:#eee6d9!important;--ink:#442619!important}
 &[data-art][data-template="stillness"]{--paper:#f6f4ec!important;--ink:#243f36!important;--accent:#243f36!important;--accent-ink:#fff!important}
 &[data-art] [data-piece] .ir-items summary{font-size:clamp(23px,2.5vw,40px)}
 &[data-art] [data-piece] .ir-items li p{font-size:1rem;line-height:1.5}
 .remix.katachi .editorial a.designed-cta{background:#402519;color:#fffaf3!important;border:0;padding:14px 24px}
 &[data-art][data-template="katachi"] [data-piece] .ir-title h2{font:italic 400 clamp(36px,4.6vw,80px)/1 var(--book)}
 &[data-art][data-template="optimus"] #gallery .ir-plates{max-width:60rem;margin:auto}
 &[data-art][data-template="stillness"] .designed-section#services{width:var(--page-wrap);max-width:none}
 &[data-art][data-template="spacex"] #services .ir-title h2{font-size:clamp(22px,2.2vw,40px);letter-spacing:-.02em;text-transform:none}
 &[data-art] .remix .editorial p{font-size:clamp(17px,1.45vw,22px)}
 /* Alternate compositions keep the artwork and its native controls. */
 @media(min-width:801px){
  .remix.mono{grid-template-columns:1fr 1.18fr;gap:0 3vw}
  .remix.mono .sketch{min-height:min(54vw,82svh);border-right:0}
  .remix.mono .scene img{padding:0 0 2rem}
  .remix.mono .editorial h1{font-size:clamp(62px,7.25vw,140px)}
  .remix.terra{padding:0;min-height:clamp(580px,80svh,990px);isolation:isolate;color:#fff;background:#142b14}
  .remix.terra .scene{position:absolute;inset:0;height:100%;clip-path:none;z-index:-1}
  .remix.terra .scene:after{background:linear-gradient(#0c210f38,#031605b5 56%,#07100969)}
  .remix.terra .editorial{display:block;text-align:center;width:min(94%,76rem);padding:6vw 2vw 10vw}
  .remix.terra .editorial h1{font:400 clamp(76px,8vw,150px)/.93 Georgia,serif;max-width:12ch;letter-spacing:-.055em;margin:24px auto}
  .remix.terra .editorial p{margin:auto;max-width:42ch;font-size:20px}
  .remix.terra .editorial .ic-actions{justify-content:center;margin-top:26px}
  .remix.terra .editorial .designed-cta{background:#edffc3;color:#112913!important}
  .remix.terra .field{bottom:2vw}
  .remix.katachi{grid-template-columns:44% 56%;align-items:center}
  .remix.katachi .room{min-height:min(48vw,70svh)}
  .remix.katachi .editorial{order:-1;padding:0 5vw 0 0}
  .remix.katachi .sample{left:-6%;right:auto;transform:rotate(5deg)}
  .remix.spacex{min-height:clamp(560px,76svh,940px);align-content:center}
  .remix.spacex .editorial{padding:4vw 4.5vw 7vw}
  .remix.spacex .editorial h1{font-size:clamp(60px,6.5vw,130px);max-width:13ch;text-transform:uppercase}
  .remix.spacex .drawing{width:min(44vw,72svh);top:5%;right:4%}
  .remix.spacex .sequence{position:absolute;bottom:0;inset-inline:0}
  .remix.stillness{min-height:clamp(660px,83svh,1000px)}
  .remix.stillness .editorial{padding:4vw 0 min(18vw,29svh)}
  .remix.stillness .scene{height:70%;mask-image:linear-gradient(transparent,#0002 25%,black 85%)}
  .remix.stillness .editorial h1{font-size:clamp(68px,6.8vw,130px)}
  .remix.optimus{grid-template-columns:44% 52%;gap:4%;padding:3vw 4.5vw 5vw}
  .remix.optimus .sound{order:-1}
  .remix.optimus .editorial .ic-actions{margin-top:32px}
  .remix.optimus .editorial a.designed-cta{font-size:17px;min-height:54px;padding:16px 32px}
  .remix.optimus .sound .drawing{border-radius:48% 48% 6% 6%;margin-bottom:2rem}
  .remix.optimus .editorial h1{font-size:clamp(58px,6.4vw,128px)}
 }
 @media(max-width:800px){
  .remix.katachi .editorial,.remix.optimus .editorial{order:-2;padding:30px 0}
  .remix.terra .scene{order:0;clip-path:none;border-radius:45% 45% 0 0}
  .remix.terra .field{top:auto;bottom:24px}
  .remix.terra .scene::after{background:linear-gradient(transparent 44%,#091809bb)}
  .remix.stillness{min-height:0}
  .remix.stillness .editorial{padding:34px 0 min(63vw,340px)}
  .remix.stillness .scene{height:56%;mask-image:linear-gradient(transparent,black 72%)}
  .remix.spacex .editorial{padding-top:min(34vw,155px)}
  .remix.spacex .editorial h1{text-transform:uppercase}
  .remix.mono .sketch{min-height:min(86vw,405px)}
  .remix.optimus .sound .drawing{width:min(76vw,320px);height:auto;aspect-ratio:1;margin:0 auto;border-radius:50%}
  .remix.optimus .sound{padding-bottom:10px}
  .remix.terra .scene{height:min(74vw,370px)}
  .remix.terra .editorial{padding:32px 0}
  .remix.terra .editorial h1{font-size:clamp(48px,13vw,76px);line-height:.96}
 }
}
@keyframes irie-wave{from{transform:scaleY(.68)}to{transform:scaleY(1.15)}}
`;
