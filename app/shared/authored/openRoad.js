import {showcaseSection,SHOWCASE_CSS} from './showcaseSection.js';
import { heroPhoto, heroVideo } from '../heroMedia.js';
import { fonts } from './open-road/fonts.js';

export const OPEN_ROAD_VERSION = 'open-road@1';
export const OPEN_ROAD_ASSET_DIR = '/templates/open-road/';

const scenes = [
  { file: 'open-road.webp', title: 'First light', alt: 'A camper follows a desert road in the first gold light of morning.', position: '72% 55%' },
  { file: 'north-cabin.webp', title: 'Cabin dusk', alt: 'A warm cabin window above a still lake and a dark pine forest.', position: '57% 50%' },
  { file: 'deep-field.webp', title: 'Dark skies', alt: 'The Milky Way lights the sky above a small observatory.', position: '54% 64%' },
];

export const roadPhotos = scenes.slice(1).map(({file,title})=>({src:OPEN_ROAD_ASSET_DIR+file,title}));

export function openRoadExample() {
  const name = 'Open Road';
  const intro = 'Small-group road trips through open country, from first light to the last stars.';
  const serviceDetails = [
    { name: 'High desert drives', detail: 'Leave before sunrise to see the mesas come into the light.' },
    { name: 'Cabin overnights', detail: 'Trade the highway for a timber cabin and an evening by the lake.' },
    { name: 'Dark-sky trips', detail: 'Stay out after dark under a view of the Milky Way.' },
  ];
  return {
    example: true,
    templateId: null,
    templateLabel: 'Open Road',
    animation: 3,
    brand: { name, city: '', phone: '' },
    meta: { title: name, description: intro },
    design: {
      sourceTemplate: OPEN_ROAD_VERSION,
      headline: 'Take the long way.',
      intro,
      action: 'Explore the trips',
      business: { name, city: '', phone: '', services: serviceDetails.map(({ name }) => name), photo: OPEN_ROAD_ASSET_DIR + scenes[0].file },
      serviceDetails,
    },
    sections: [
      { type: 'about', heading: 'Room to slow down', body: 'There’s time to pull over, take a walk, and watch the light change. The scenery sets the pace.' },
      { type: 'services', heading: 'Where you can go', body: 'Pick the part of the day you want to be outside.' },
    ],
  };
}

const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

function publicHttps(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
}

const styles = `
html{scrollbar-width:thin}
html,body{overflow-x:clip}
#wrapper>.intro:not(:first-child){margin-top:0}
#wrapper>section.intro>header h1{overflow-wrap:anywhere;max-width:10ch}
@media(min-width:1153px){body[data-template=open-road] #wrapper>section.intro:has(.road-overview)>header h1{max-width:none;font-size:clamp(2.85rem,4.85vw,5.6rem)!important}}
#wrapper>section.intro>header .brand{font:800 .82rem/1.5 'Raleway',sans-serif;letter-spacing:.18em;text-transform:uppercase;margin:0 0 2rem}
#wrapper>section.intro>header h1+p{font:600 1.12rem/1.55 'Source Sans Pro',sans-serif;letter-spacing:0;max-width:31ch;margin-top:2rem}
#wrapper>section.intro>header .hero-action{display:inline-flex;align-items:center;gap:.85rem;width:fit-content;min-height:44px;font-weight:700;text-decoration:none;border-bottom:1px solid #252621}
#wrapper>section.intro>header .hero-action span{font-size:1.4rem;line-height:1}
#wrapper>section.intro>.content{background:#1e3329;overflow:hidden}
#wrapper>section.intro>.content .road-photo{position:absolute;inset:0;margin:0;overflow:hidden}
.road-photo :is(img,video){position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.road-photo img:not([data-active]){opacity:0}
#wrapper>section.intro>.content:has(.road-overview){display:grid;align-items:center;padding:clamp(1.5rem,6vw,7rem);background:#102b23;color:#e5fae9}
#wrapper .road-overview{list-style:none;padding:0 0 0 1.7rem;margin:0 0 0 .6rem;border-left:1px solid #76c8a3}
#wrapper .road-overview li{position:relative;padding:1rem 0;margin:0}
#wrapper .road-overview li::before{content:'';position:absolute;width:.65rem;height:.65rem;border-radius:50%;left:-2.06rem;top:1.75rem;background:#49fcd4}
#wrapper .road-overview a{display:inline-flex;align-items:center;min-height:44px;color:inherit;font:620 clamp(1.3rem,3vw,3.4rem)/1.1 Georgia,serif;letter-spacing:-.03em;text-decoration:none;border-bottom:1px solid #469677}
#wrapper .road-overview a:hover,#wrapper .road-overview a:focus-visible{color:#49fcd4}
@media(max-width:1152px){#wrapper>section.intro>.content:has(.road-overview){height:auto;min-height:0}}
.road-scenes[hidden]{display:none}
.road-scenes{position:absolute;z-index:1;inset:auto 0 0;padding:clamp(.65rem,2.2vw,1.6rem);display:flex;flex-wrap:wrap;gap:.45rem;background:linear-gradient(transparent,rgba(11,20,17,.8))}
.road-scenes button{font:600 .88rem/1.25 'Source Sans Pro',sans-serif;letter-spacing:0;text-transform:none;color:#fff!important;background:#15221d;box-shadow:inset 0 0 0 1px #a0b0a7;border-radius:0;min-height:44px;height:auto;padding:.55rem .82rem;margin:0}
.road-scenes button:hover{background:#263d31}
.road-scenes button[aria-pressed=true]{background:#49fcd4;color:#13211b!important;box-shadow:none}
.road-spread{aspect-ratio:16/10;overflow:hidden;margin:2.2rem 0 0;background:#182420}
.road-spread img{display:block;height:100%;width:100%;object-fit:cover}
.road-services{list-style:none;padding:0;margin:0}
.road-services li{border-top:1px solid #acbab4;padding:1.1rem 0;display:grid;gap:.3rem}
.road-services li strong{font-size:1.23rem}
#wrapper .copyright{color:#454e48;padding-top:2.4rem}
#wrapper a:focus-visible,#wrapper button:focus-visible{outline:2px solid currentColor;outline-offset:4px}
@media(max-width:1152px){
 #wrapper>section.intro>header h1{max-width:none;margin-top:0}
 #wrapper>section.intro>header .brand{margin-bottom:1rem}
 #wrapper>section.intro>header h1+p{margin-top:0}
 #wrapper>section.intro>.content{height:clamp(24rem,58svh,40rem)}
}
@media(max-width:736px){
 #wrapper>section.intro>header{padding-top:2.45rem;padding-bottom:1.9rem}
 #wrapper>section.intro>header .brand{margin:0 0 1rem}
 #wrapper>section.intro>header h1{font-size:clamp(2.7rem,12.4vw,4.35rem);line-height:.98;margin-bottom:1.25rem}
 #wrapper>section.intro>header h1+p{margin-bottom:1rem}
 #wrapper>section.intro>.content{height:clamp(20rem,47svh,27rem);min-height:0}
 .road-scenes{gap:.35rem}
 .road-scenes button{padding-inline:.6rem}
}
@media(prefers-reduced-motion:no-preference){
 body[data-motion='2'] .road-photo img,body[data-motion='3'] .road-photo img{transition:opacity 370ms ease-out}
 @supports(animation-timeline:view()){
  body[data-motion='2'] #wrapper>section:not(.intro)>.content,body[data-motion='3'] #wrapper>section:not(.intro)>.content{animation:open-road-enter linear both;animation-timeline:view();animation-range:entry 0% entry 72%}
  body[data-motion='3'] .intro{view-timeline-name:--road-intro}
  body[data-motion='3'] .road-photo img{animation:open-road-lens linear both;animation-timeline:--road-intro;animation-range:entry 0% exit 100%}
  body[data-motion='3'] .road-spread{view-timeline-name:--road-spread}
  body[data-motion='3'] .road-spread img{animation:open-road-lens linear both;animation-timeline:--road-spread;animation-range:entry 0% cover 72%}
 }
}
@keyframes open-road-enter{from{opacity:.58;transform:translateY(1.6rem)}to{opacity:1;transform:none}}
@keyframes open-road-lens{from{transform:scale(1.13)}to{transform:scale(1)}}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
`;

const interactions = `
const controls = document.querySelector('.road-scenes');
if (controls) {
  controls.hidden = false;
  const photos = [...document.querySelectorAll('.road-photo img')];
  const buttons = [...controls.querySelectorAll('button')];
  controls.addEventListener('click', (event) => {
    const index = buttons.indexOf(event.target.closest('button'));
    if (index < 0) return;
    buttons.forEach((button, position) => button.setAttribute('aria-pressed', position === index));
    photos.forEach((photo, position) => {
      photo.toggleAttribute('data-active', position === index);
      photo.setAttribute('aria-hidden', position !== index);
    });
  });
}
document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (!link) return;
  const destination = document.getElementById(link.getAttribute('href').slice(1));
  if (!destination) return;
  event.preventDefault();
  destination.focus({preventScroll:true});
  destination.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
});
`;

const chapter = (id, heading, content) => `<section id="${id}" tabindex="-1"><header><h2>${escapeHtml(heading)}</h2></header><div class="content">${content}</div></section>`;

export function renderOpenRoad(site, { assetUrl = file => OPEN_ROAD_ASSET_DIR + file, frame = false, mia } = {}) {
  const work=showcaseSection(site,assetUrl,mia);
  const { design, animation } = site;
  const { business } = design;
  const sample = site.example === true;
  const matched=Array.isArray(design.roadPhotos) && !sample;
  const overview = !sample && design.roadOverview && !site.media?.image && !site.media?.video;
  const landscapes=!overview && (sample || design.templateArt && (!matched || design.roadPhotos.length>0));
  const booking = publicHttps(site.booking);
  const phone = String(business.phone ?? '').replace(/[^+\d]/g, '');
  const phoneUrl = /^\+?\d{5,}$/.test(phone) ? `tel:${phone}` : '';
  const about = site.sections.find(({ type }) => type === 'about');
  const services = site.sections.find(({ type }) => type === 'services');
  const visit = site.sections.find(({ type }) => type === 'visit');
  const serviceDetails = design.serviceDetails || (business.services || []).map(name => ({ name }));
  const photo = heroPhoto(site.media?.image || business.photo);
  const video = heroVideo(site.media?.video);
  const book = booking ? design.action || 'Book now' : 'Contact us';
  const photoSources = landscapes && !site.media
    ? scenes.slice(0,matched?1+design.roadPhotos.length:3).map(({file,...scene},i)=>{
      const custom=i===0 ? photo : design.roadPhotos?.[i-1];
      return custom ? {...scene,alt:'',src:custom} : {...scene,src:assetUrl(file)};
    })
    : [{ alt: '', position: 'center', src: photo }].filter(({ src }) => src);
  const hasServices = Boolean(serviceDetails.length);
  const hasContact = Boolean(booking || phoneUrl || business.city || business.address || business.hours);
  const primary = sample || hasServices ? ['#trips', design.action || 'Explore services']
    : hasContact ? ['#contact', booking ? 'Plan your visit' : 'Get in touch'] : ['#about', 'Learn more'];
  const topAction = about || hasServices || hasContact
    ? `<a class="hero-action" href="${primary[0]}">${escapeHtml(primary[1])} <span aria-hidden="true">↓</span></a>`
    : '';
  const images = photoSources.map(({ src, alt, position }, i) =>
    `<img ${i ? 'aria-hidden="true"' : 'data-active fetchpriority="high"'} src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" style="object-position:${position}">`).join('');
  const routeIndex = overview && serviceDetails.length > 0 && '<ol class="road-overview" aria-label="Available routes">'+
    serviceDetails.slice(0,3).map(({name},i)=>`<li><a href="#road-option-${i+1}">${escapeHtml(name)}</a></li>`).join('')+'</ol>';
  const stage = video
    ? `<video aria-label="Hero video" src="${escapeHtml(video)}"${photo ? ` poster="${escapeHtml(photo)}"` : ''} controls muted playsinline preload="metadata"></video>`
    : images;
  const controls = landscapes && !site.media
    ? `<div class="road-scenes" role="group" aria-label="Switch the landscape" hidden>${photoSources.map(({ title }, i) =>
      `<button type="button" aria-pressed="${i === 0}">${matched ? 'View '+(i+1) : title}</button>`).join('')}</div>`
    : '';
  const linkTarget = frame ? ' target="_blank" rel="noopener"' : '';
  const contact = [
    [booking || phoneUrl, booking ? book : business.phone],
  ].filter(([href]) => href).map(([href, label]) =>
    `<p><a href="${escapeHtml(href)}"${linkTarget} class="button primary">${escapeHtml(label)}</a></p>`).join('');
  const address = [business.address || business.city, business.hours].filter(Boolean).map(value => `<p>${escapeHtml(value)}</p>`).join('');
  const localFonts = fonts.replace(/\{\{([^{}]+)\}\}/g, (_, file) => assetUrl(file));
  const photoSpread = landscapes
    ? `<figure class="road-spread"><img src="${escapeHtml(design.roadPhotos?.[0] || assetUrl(scenes[1].file))}" alt="${escapeHtml(design.roadPhotos?.[0] ? '' : scenes[1].alt)}" loading="lazy"></figure>`
    : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(site.meta?.title || business.name)}</title><meta name="description" content="${escapeHtml(site.meta?.description || design.intro)}">
<link rel="stylesheet" href="${escapeHtml(assetUrl('paradigm-shift.css'))}">
<style>${localFonts}\n${styles}
${work?SHOWCASE_CSS:''}
#wrapper #showcase .work{--paper:white;--ink:#102b23;--rule:#a3b5ac;--font:Georgia,serif}
#wrapper #showcase .work-option input{float:none;z-index:1}
#wrapper #showcase .work label:before{display:none}
#wrapper #showcase .work .work-option{padding:12px}
#wrapper #showcase .work h3{letter-spacing:-.04em;text-transform:none;font:400 clamp(23px,3vw,46px)/1.12 Georgia,serif}
</style></head>
<body data-template="open-road" data-motion="${Number(animation) || 1}"><main id="wrapper">
<section class="intro"><header>
<p class="brand">${escapeHtml(business.name)}</p>
<h1>${escapeHtml(design.headline)}</h1>
<p>${escapeHtml(routeIndex && business.description && business.description.length <= 180 ? business.description : design.intro)}</p>
${topAction}</header>
<div class="content">${routeIndex || `<figure class="road-photo">${stage}</figure>${controls}`}</div></section>
${about ? chapter('about', about.heading, `<p>${escapeHtml(about.body)}</p>${photoSpread}`) : ''}
${hasServices ? chapter('trips', services?.heading || 'Services', `${services?.body ? `<p>${escapeHtml(services.body)}</p>` : ''}
<ul class="road-services">${serviceDetails.map(({ name, detail }, i) =>
  `<li${routeIndex ? ` id="road-option-${i+1}" tabindex="-1"` : ''}><strong>${escapeHtml(name)}</strong>${detail ? `<span>${escapeHtml(detail)}</span>` : ''}</li>`).join('')}</ul>`) : ''}
${work ? chapter('showcase',work.heading,'<p>'+escapeHtml(work.body)+'</p>'+work.html) : ''}
${hasContact ? chapter('contact', visit?.heading || 'Contact', `${visit?.body ? `<p>${escapeHtml(visit.body)}</p>` : ''}${contact}${address}`) : ''}
<footer class="copyright">${design.footerNote ? escapeHtml(design.footerNote)+' · ' : ''}${sample ? 'Fictional template example. ' : ''}Adapted from <a href="https://html5up.net/paradigm-shift"${linkTarget}>Paradigm Shift by HTML5 UP</a> · <a href="https://creativecommons.org/licenses/by/3.0/"${linkTarget}>CC BY 3.0</a></footer>
</main><script>${interactions}</script></body></html>`;
}
