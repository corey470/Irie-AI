import { createElement as h, useEffect, useRef } from 'react';
import { heroPhoto } from './heroMedia.js';
import { getDesignBuildPlan, scratchComposition, usesCatalogGuide } from './getDesignBuildPlan.js';

const sites = 'https://getdesign.md/website-templates/';
const films = 'https://getdesign.md/design-md-pro/video-templates/';

export const SITE_PRESENTATIONS = {
  studio: {
    label: 'Interior Studio',
    template: sites + 'interior-studio-website-template',
    film: films + 'ink-editorial-three-step-video-template',
    effect: 'Ink Halftone',
    colors: ['#f3eade', '#412529', '#9e6359'],
  },
  proof: {
    label: 'Design Agency',
    template: sites + 'design-agency-website-template',
    film: films + 'editorial-feature-cards-launch-video-template',
    effect: 'Signal Grid',
    colors: ['#e7ece8', '#202923', '#666e4f'],
  },
  brief: {
    label: 'Consulting Firm',
    template: sites + 'consulting-firm-website-template',
    film: films + 'crimson-band-brand-reveal-video-template',
    effect: 'Light Strands',
    colors: ['#e8eef0', '#1d2933', '#536e91'],
  },
};

export function presentationPlan(site, approvedBusiness) {
  const design = site?.design || {};
  const catalog = design.catalog || site?.templateId;
  const fallback = ['forma','katachi','mono','terra','stillness','essence','bistro','hously','cover','feature','stillpoint','open-road'].includes(catalog) ? 'studio'
    : ['tonys-dental','vero','type','optimus','auralink'].includes(catalog) ? 'brief' : 'proof';
  const business = design.business || {};
  return getDesignBuildPlan(approvedBusiness || {...business,description:design.intro || site?.meta?.description},fallback,
    approvedBusiness ? '' : design.presentation?.reference);
}

export function getPresentation(site) {
  const selection = site?.design?.presentation || site?.presentation;
  if (!selection || site.example || selection.kit === 'off') return null;
  const plan = presentationPlan(site);
  if (['studio','proof','brief'].includes(plan.id)) {
    const guide = site.sections?.find(section=>section.type==='showcase' && !section.hidden);
    if (guide?.heading && !['A closer look','Compare options','Before you inquire'].includes(guide.heading))
      plan.title = guide.heading;
  }
  const key = Object.hasOwn(SITE_PRESENTATIONS, selection.kit) ? selection.kit : plan.kit;
  const kit = SITE_PRESENTATIONS[key];
  return { key, ...kit, plan,
    ...(selection.kit === 'auto' ? {label:plan.label,template:plan.template,film:plan.film || kit.film} : {}),
    video:presentationVideo(selection.video) };
}

export function showsPresentation(site) {
  const kit = getPresentation(site);
  if (!kit) return false;
  const selection = site.design?.presentation || site.presentation;
  return selection?.kit!=='auto' || Boolean(kit.video) || !(scratchComposition(site) || usesCatalogGuide(site));
}

export function presentationVideo(value) {
  if (typeof value !== 'string' || value.length > 700) return '';
  const url = URL.parse(value.trim());
  return url?.protocol === 'https:' && !url.username && !url.password &&
    /\.(mp4|webm)$/i.test(url.pathname) ? url.href : '';
}

function clean(value, limit) {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').slice(0, limit) : '';
}

function presentationSlides(site) {
  const design = site.design || {};
  const sections = (site.sections || []).filter(section => !section.hidden);
  const business = design.business || {};
  const hero = sections.find(section => section.type === 'hero');
  const photo = heroPhoto(site.media?.image || business.photo || hero?.photo);
  const work = sections.find(section => section.type === 'showcase' && section.items?.length);
  const offerings = sections.find(section => ['services','pillars','specs'].includes(section.type));
  const services = offerings ? design.serviceDetails || offerings.items || (business.services || []).map(name => ({ name })) : [];
  const rows = services.length ? services : work?.items || [];
  const first = {
    title: clean(design.headline || hero?.title || site.brand?.name || business.name, 160),
    body: clean(design.intro || hero?.sub, 220),
    photo,
  };
  const compare = value => clean(value,160).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const openingOffer = rows.find(row => compare(row?.name) === compare(first.title));
  if (openingOffer) first.topic = clean(openingOffer.name,100);
  const slides = rows.filter(row => clean(row?.name,100) && row !== openingOffer)
    .slice(0, 3).map(row => ({title:clean(row.name,100), topic:clean(row.name,100), body:clean(row.detail || row.desc,200),
      photo:heroPhoto(row.image || (work?.items || []).find(item=>compare(item?.name)===compare(row.name))?.image) }));
  if (!slides.length) {
    const about = sections.find(section => section.type === 'about' && section.body && section.body !== design.intro);
    if (about) slides.push({ title: clean(about.heading || business.name, 100), body: clean(about.body, 200), photo: heroPhoto(business.chapter) });
  }
  return [first, ...slides].filter(slide => slide.title);
}

export const SITE_PRESENTATION_CSS = `
.ir-presentation{--film-paper:#f3eade;--film-ink:#412529;--film-color:#9e6359;display:block;position:relative;isolation:isolate;overflow:hidden;background:var(--film-paper);color:var(--film-ink);font:16px/1.5 system-ui,sans-serif;padding:clamp(2.5rem,7vw,6rem) clamp(1.1rem,5vw,5rem)}
.ir-presentation *{box-sizing:border-box}
.ir-presentation [hidden]{display:none!important}
.ir-presentation canvas{position:absolute;inset:0;width:100%;height:100%;z-index:-1;opacity:.34;pointer-events:none;mask-image:linear-gradient(104deg,#000,transparent 72%)}
.ir-present-layout{max-width:76rem;margin:auto;display:grid;grid-template-columns:minmax(0,.62fr) minmax(0,1.38fr);gap:clamp(1.4rem,5vw,5rem);align-items:center}
.ir-presentation .ir-present-heading{color:var(--film-ink);text-transform:none;margin:0 0 .65rem;font:500 clamp(2.3rem,4.7vw,5rem)/1.02 Georgia,serif;letter-spacing:-.05em;text-wrap:balance;overflow-wrap:anywhere}
.ir-present-label{margin:0;font-size:.8rem;letter-spacing:.11em;text-transform:uppercase;font-weight:650}
.ir-present-slide{min-height:clamp(17rem,34vw,30rem);margin:0;padding:clamp(1.1rem,3vw,2.9rem);background:var(--film-ink);color:var(--film-paper);display:grid;align-items:center;gap:1rem;grid-template-columns:1fr;overflow:hidden}
.ir-present-slide:has(img){grid-template-columns:minmax(0,.85fr) minmax(0,1.15fr)}
.ir-present-slide:has(img)>div{container-type:inline-size}
.ir-presentation .ir-present-slide:has(img) h3{font-size:clamp(1.4rem,12cqi,2.9rem)}
.ir-present-slide img{width:100%;height:100%;max-height:22rem;min-height:10rem;object-fit:cover;display:block;border-radius:.18rem}
.ir-presentation .ir-present-slide h3{color:inherit;text-transform:none;margin:0;font:520 clamp(1.6rem,3.15vw,3.25rem)/1.04 Georgia,serif;overflow-wrap:anywhere;text-wrap:balance}
.ir-presentation .ir-present-slide p{color:inherit;max-width:36ch;margin:.75rem 0 0;font-size:clamp(.91rem,1.25vw,1.04rem);overflow-wrap:anywhere}
.ir-presentation[data-kit=studio] .ir-present-slide{background:var(--film-paper);color:var(--film-ink);border:1px solid var(--film-color);box-shadow:inset 0 0 0 6px var(--film-paper)}
.ir-presentation[data-kit=proof] .ir-present-slide{border-radius:1.4rem}
.ir-presentation[data-kit=proof] .ir-present-slide h3{font-family:system-ui,sans-serif;font-weight:680;letter-spacing:-.055em}
.ir-presentation[data-kit=brief] .ir-present-layout{grid-template-columns:minmax(0,1.38fr) minmax(0,.62fr)}
.ir-presentation[data-kit=brief] .ir-present-main{grid-column:1;grid-row:1}
.ir-presentation[data-kit=brief] .ir-present-slide{border-left:.65rem solid var(--film-color)}
.ir-presentation[data-plan=ceramics] .ir-present-slide:has(img){grid-template-columns:minmax(0,1.12fr) minmax(0,.88fr)}
.ir-presentation[data-plan=ceramics] .ir-present-slide img{order:-1}
.ir-presentation[data-plan=pierogi] .ir-present-slide:has(img){grid-template-columns:minmax(0,1fr) minmax(0,1.1fr)}
.ir-presentation[data-plan=pierogi] .ir-present-slide img{order:-1}
.ir-presentation[data-plan=bat-watch] canvas{mask-image:linear-gradient(0deg,#000,transparent 84%)}
.ir-presentation[data-plan=mediation] .ir-present-slide{border-left-width:1px;border-radius:.2rem}
@media(max-width:720px){.ir-presentation[data-plan=pierogi] .ir-present-slide:has(img){grid-template-columns:1fr}}
.ir-presentation[data-plan=dispatch] .ir-present-slide h3{font-weight:750;text-transform:uppercase;letter-spacing:-.04em}
.ir-presentation[data-plan=estate] .ir-present-slide:has(img){grid-template-columns:minmax(0,1.25fr) minmax(0,.75fr)}
.ir-present-controls{display:flex;flex-wrap:wrap;gap:.35rem;align-items:center;margin-top:.7rem}
.ir-presentation .ir-present-controls button{min-height:44px;height:auto;padding:.45rem .8rem;border:1px solid currentColor;border-radius:.3rem;background:var(--film-paper);color:var(--film-ink)!important;font:inherit;letter-spacing:normal;text-transform:none;box-shadow:none;cursor:pointer}
.ir-presentation .ir-present-controls button[data-start]{background:var(--film-ink);color:var(--film-paper)!important}
.ir-present-controls button:focus-visible{outline:2px solid currentColor;outline-offset:3px}
.ir-present-controls span{margin-inline-start:auto;font-variant-numeric:tabular-nums;font-size:.84rem}
.ir-presentation .ir-film-ask{display:block;min-height:44px;width:fit-content;margin-top:1.2rem;padding:.45rem .7rem;color:inherit!important;background:transparent;border:1px solid currentColor;border-radius:.26rem;cursor:pointer;font:inherit;text-align:left;white-space:normal;box-shadow:none}
.ir-present-main>video{display:block;width:100%;aspect-ratio:16/9;background:#181411}
@media(max-width:720px){
 .ir-present-layout,.ir-presentation[data-kit=brief] .ir-present-layout{grid-template-columns:1fr}
 .ir-presentation[data-kit=brief] .ir-present-main{grid-row:auto}
 .ir-present-slide:has(img),.ir-presentation[data-plan] .ir-present-slide:has(img){grid-template-columns:1fr;align-content:center}
 .ir-present-slide img{height:auto;aspect-ratio:16/9;max-height:15rem}
}
@media(prefers-reduced-motion:no-preference){
 .ir-presentation[data-kit=studio]:not([data-still=true]) .ir-present-slide:not([hidden]){animation:ir-film-ink .48s ease-out both}
 .ir-presentation[data-kit=proof]:not([data-still=true]) .ir-present-slide:not([hidden]){animation:ir-film-card .4s ease-out both}
 .ir-presentation[data-kit=brief]:not([data-still=true]) .ir-present-slide:not([hidden]){animation:ir-film-band .44s ease-out both}
 @keyframes ir-film-ink{from{opacity:.72;transform:translateX(-6px)}to{opacity:1;transform:none}}
 @keyframes ir-film-card{from{opacity:.35;transform:translateY(9px)}to{opacity:1;transform:none}}
 @keyframes ir-film-band{from{opacity:.35;clip-path:inset(0 0 0 80%)}to{opacity:1;clip-path:inset(0)}}
}
`;

// Also runs in authored iframes and exported pages, with no application or provider dependency.
export function initPresentation(root) {
  if (root.dataset.ready) return () => {};
  root.dataset.ready = 'true';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const slides = [...root.querySelectorAll('.ir-present-slide')];
  const controls = root.querySelector('.ir-present-controls');
  const play = root.querySelector('[data-start]');
  const count = root.querySelector('[data-count]');
  const canvas = root.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const rgb = getComputedStyle(root).getPropertyValue('--film-color').trim();
  let index = 0, timer = 0, frame = 0;
  function stop() {
    clearInterval(timer);
    timer = 0;
    if (play) play.textContent = 'Play intro';
  }
  function show(next) {
    index = (next + slides.length) % slides.length;
    slides.forEach((slide, i) => { slide.hidden = i !== index; });
    count.textContent = String(index + 1) + ' / ' + slides.length;
  }
  function command(event) {
    const button = event.target.closest('button');
    if (!button) return;
    if (!button.hasAttribute('data-start')) {
      stop();
      show(index + Number(button.dataset.step));
    } else if (timer) stop();
    else {
      if (motion.matches) { show(index + 1); return; }
      show(0);
      play.textContent = 'Pause intro';
      timer = setInterval(() => {
        if (index + 1 === slides.length) stop();
        else show(index + 1);
      }, 3700);
    }
  }
  controls?.addEventListener('click', command);
  const pauseForMia = event => { if (event.target.closest('.ir-film-ask')) stop(); };
  root.addEventListener('click', pauseForMia);
  if (controls) controls.hidden = false;
  function paint(time) {
    if (!ctx) return;
    const width = Math.min(canvas.clientWidth, 1500), height = Math.min(canvas.clientHeight, 650);
    if (!width || !height) return;
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = rgb;
    if (root.dataset.plan === 'bat-watch') {
      ctx.strokeStyle = rgb;
      for (let line = 0; line < 7; line++) {
        const y = height * (.5 + line * .072);
        ctx.globalAlpha = .2 + line * .065;
        ctx.beginPath();
        ctx.moveTo(0,y);
        ctx.bezierCurveTo(width*.27,y-35,width*.62,y+50*Math.sin(time+line*.17),width,y-14);
        ctx.stroke();
      }
    } else if (root.dataset.kit === 'brief') {
      ctx.strokeStyle = rgb;
      for (let row = 0; row < 11; row++) {
        const y = height * (row + 1) / 13;
        ctx.globalAlpha = .24 + .21 * Math.sin(row * .4 + time);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(width * .24, y - 65, width * .5, y + 96 * Math.cos(time + row * .12), width, y - 45);
        ctx.stroke();
      }
    } else {
      const ink = root.dataset.kit === 'studio';
      for (let y = 6; y < height; y += 17) {
        for (let x = 6; x < width; x += 17) {
          // Ink Halftone and Signal Grid fields adapted to the active site palette.
          const wave = .5 + .5 * Math.sin((x + y * 1.4) * .018 - time * 1.1);
          const second = .5 + .5 * Math.sin(x * .03 - time * .55 + Math.sin(y * .02 + time * .4) * 1.5);
          const strength = wave * .55 + second * .45;
          const radius = 5 * Math.pow(strength, 1.35);
          ctx.globalAlpha = .15 + .85 * strength;
          if (ink && radius > .4) {
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fill();
          } else if (!ink) ctx.fillRect(x, y, 3, 3);
        }
      }
    }
    ctx.globalAlpha = 1;
  }
  let start;
  function animate(now) {
    start ??= now;
    paint((now - start) / 2200);
    if (now - start < 3900) frame = requestAnimationFrame(animate);
  }
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) {
      stop();
      cancelAnimationFrame(frame);
      return;
    }
    if (start === undefined && !motion.matches && root.dataset.still !== 'true') frame = requestAnimationFrame(animate);
  }, {threshold:.15});
  const resize = new ResizeObserver(() => paint(0));
  observer.observe(root);
  resize.observe(canvas);
  function motionChanged() {
    if (play) play.hidden = motion.matches;
    if (motion.matches) { stop(); cancelAnimationFrame(frame); paint(0); }
  }
  function visibility() {
    if (document.hidden) { stop(); cancelAnimationFrame(frame); }
  }
  motionChanged();
  motion.addEventListener('change', motionChanged);
  document.addEventListener('visibilitychange', visibility);
  return () => {
    stop();
    cancelAnimationFrame(frame);
    observer.disconnect();
    resize.disconnect();
    controls?.removeEventListener('click', command);
    root.removeEventListener('click', pauseForMia);
    motion.removeEventListener('change', motionChanged);
    document.removeEventListener('visibilitychange', visibility);
    delete root.dataset.ready;
  };
}

export const SITE_PRESENTATION_RUNTIME = `document.querySelectorAll('.ir-presentation').forEach(${initPresentation.toString()});`;

export function SitePresentation({ site, colors, mia }) {
  const root = useRef(null);
  const kit = getPresentation(site);
  const visible = showsPresentation(site);
  useEffect(() => root.current ? initPresentation(root.current) : undefined, [site, kit?.key, visible]);
  if (!visible) return null;
  const slides = presentationSlides(site);
  if (!slides.length && !kit.video) return null;
  const [paper, ink, accent] = colors || kit.colors;
  return h('section', {ref:root, className:'ir-presentation', 'data-kit':kit.key, 'data-plan':kit.plan.id, 'data-still':Number(site.animation) === 1,
    'aria-label':'A closer look', style:{'--film-paper':paper, '--film-ink':ink, '--film-color':accent}},
  h('style', null, SITE_PRESENTATION_CSS),
  h('canvas', {'aria-hidden':true}),
  h('div', {className:'ir-present-layout'},
    h('div', null, h('h2', {className:'ir-present-heading'}, kit.plan.title),
      h('p', {className:'ir-present-label'}, site.design?.business?.name || site.brand?.name)),
    h('div', {className:'ir-present-main'},
      kit.video ? h('video', {src:kit.video, poster:slides[0]?.photo || undefined, preload:'none', playsInline:true, controls:true, 'aria-label':'Business introduction video'})
        : h('div', null,
          slides.map((slide, index) => h('article', {key:index, className:'ir-present-slide', hidden:index !== 0},
            h('div', null, h('h3', null, slide.title), slide.body && h('p', null, slide.body),
              mia && slide.topic && h('button',{type:'button',className:'ir-film-ask','data-mia-topic':slide.topic},'Ask '+mia+' about '+slide.topic)),
            slide.photo && h('img', {src:slide.photo, alt:'', loading:'lazy', decoding:'async'}))),
          slides.length > 1 && h('div', {className:'ir-present-controls', hidden:true},
            h('button', {type:'button','data-start':''}, 'Play intro'),
            h('button', {type:'button','data-step':-1}, 'Previous'),
            h('button', {type:'button','data-step':1}, 'Next'),
            h('span', {'data-count':''}, '1 / ' + slides.length))))));
}
