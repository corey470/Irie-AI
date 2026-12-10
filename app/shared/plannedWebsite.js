import { Fragment, createElement as h, useEffect, useRef } from 'react';
import { heroPhoto, heroScene, heroVideo, playHeroVideo } from './heroMedia.js';
import { SCENE_CSS, WebsiteScene } from './cinematicPage.js';

const palettes = {
  coast: ['#f0f6f8', '#142f41', '#145574', '#dceaf0'],
  grove: ['#f5f5ea', '#213931', '#33584a', '#e1e9d8'],
  clay: ['#faf1e9', '#402622', '#9c472e', '#f0ded1'],
  wine: ['#fcf4ee', '#421d2f', '#732345', '#eedee5'],
  slate: ['#f4f4fa', '#24263e', '#343f79', '#e2e5f2'],
  midnight: ['#151c28', '#f0f2f8', '#ccdafa', '#263245'],
  ink: ['#faf7f2', '#252524', '#343231', '#eae6df'],
};

export const PLANNED_WEBSITE_CSS = `
.plan-site{--pad:clamp(1.1rem,5vw,6.25rem);color:var(--ink);background:var(--paper);font:1rem/1.55 system-ui,sans-serif;min-height:100vh;overflow:hidden}
.plan-site *{box-sizing:border-box}
.plan-site :is(h1,h2,h3,p,figure,blockquote,ol,ul){margin:0}
.plan-site a{color:inherit}
.plan-site :is(button,a):focus-visible{outline:3px solid currentColor;outline-offset:4px}
.plan-site :is(img,video){display:block;width:100%}
.plan-site :is(h1,h2,h3){line-height:1.01;letter-spacing:-.045em;overflow-wrap:anywhere;text-wrap:balance}
.plan-site[data-type=serif] :is(h1,h2){font-family:Georgia,serif;font-weight:500;letter-spacing:-.05em}
.plan-site h1{font-size:clamp(2.8rem,5vw,6.2rem);max-width:14ch}
.plan-site h2{font-size:clamp(2.15rem,4.3vw,5.1rem);max-width:17ch}
.plan-site h3{font-size:clamp(1.25rem,2vw,2rem)}
.plan-header,.plan-footer{display:flex;justify-content:space-between;gap:1rem 2rem;align-items:center;padding:1rem var(--pad);flex-wrap:wrap}
.plan-header{border-bottom:1px solid color-mix(in srgb,currentColor 20%,transparent)}
.plan-header nav,.plan-actions,.plan-links{display:flex;gap:.65rem 1.3rem;align-items:center;flex-wrap:wrap}
.plan-header a,.plan-button,.plan-text-link{font-weight:650}
.plan-header a,.plan-button{text-decoration:none}
.plan-header nav a:hover,.plan-text-link:hover{opacity:.8}
.plan-brand{display:flex;align-items:center;gap:.75rem;max-width:min(100%,23rem)}
.plan-brand img{width:auto;max-width:min(11rem,100%);height:2.55rem;object-fit:contain}
.plan-brand span{font-size:1.06rem}
.plan-hero{display:grid;position:relative;background:var(--surface)}
.plan-copy{display:grid;gap:1.3rem;align-content:center;padding:clamp(2.75rem,5.6vw,5.5rem) var(--pad)}
.plan-copy p{font-size:clamp(1.05rem,1.6vw,1.34rem);max-width:39ch}
.plan-copy .plan-location{font-size:.82rem;font-weight:680;letter-spacing:.075em;text-transform:uppercase}
.plan-hero[data-layout=split][data-visual]{grid-template-columns:minmax(0,.94fr) minmax(0,1.06fr)}
.plan-hero[data-layout=split] .plan-hero-art{min-height:30rem}
.plan-hero[data-layout=masthead] .plan-copy{text-align:center;justify-items:center}
.plan-hero[data-layout=masthead] .plan-actions{justify-content:center}
.plan-hero[data-layout=masthead] .plan-hero-art{aspect-ratio:2.32;margin:0 var(--pad) var(--pad)}
.plan-hero[data-layout=proof]{color:var(--paper);background:var(--ink);grid-template-columns:minmax(0,1.38fr) minmax(0,.9fr);align-items:center}
.plan-hero[data-layout=proof] h1{max-width:20ch}
.plan-hero[data-layout=proof] .plan-copy{padding-right:1.8rem}
.plan-hero[data-layout=proof] .plan-button{background:var(--paper);color:var(--ink)!important}
.plan-proof{display:grid;gap:1.5rem;padding:1.6rem var(--pad) 1.6rem 0}
.plan-proof figure{display:grid;gap:.7rem;max-width:40ch;border-left:2px solid currentColor;padding-left:1rem}
.plan-proof blockquote{font-size:clamp(1.15rem,2.2vw,1.8rem);line-height:1.32}
.plan-proof-film{display:grid;gap:.7rem;max-width:32rem;text-decoration:none;font-size:.94rem;font-weight:650}
.plan-proof-film img{aspect-ratio:1.78;object-fit:cover;border-radius:.2rem}
.plan-hero[data-layout=cover][data-visual]{align-items:end;min-height:82svh;isolation:isolate;color:#fff}
.plan-hero[data-layout=cover] .plan-hero-art{position:absolute;inset:0;z-index:-1}
.plan-hero[data-layout=cover] .plan-hero-art::after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,#111c29e8,#111c2960 68%,#111c2920)}
.plan-hero[data-layout=cover] .plan-button{background:#fff;color:#192434}
.plan-hero-art{position:relative;overflow:hidden;background:var(--surface)}
.plan-hero-art :is(img,video){position:absolute;inset:0;height:100%;object-fit:cover}
.plan-button{display:inline-flex;align-items:center;min-height:46px;border:0;border-radius:.2rem;background:var(--accent);color:var(--paper)!important;padding:.65rem 1.05rem;font:650 .95rem/1.15 system-ui,sans-serif;cursor:pointer;text-decoration:none}
.plan-hero[data-layout=cover] .plan-button{color:#192434!important}
.plan-text-link{text-underline-offset:.24em}
.plan-band{padding:clamp(3.3rem,7vw,8rem) var(--pad)}
.plan-band:nth-child(even){background:var(--surface)}
.plan-band header{display:grid;gap:1rem;margin-bottom:clamp(1.4rem,3.3vw,3rem)}
.plan-band header p,.plan-band>p{max-width:47ch;font-size:clamp(1.04rem,1.5vw,1.22rem)}
.plan-services>ul{display:grid;padding:0;list-style:none;gap:1rem}
.plan-services li{padding:1.4rem 0;display:grid;gap:.55rem;border-top:1px solid color-mix(in srgb,currentColor 24%,transparent)}
.plan-services[data-layout=cards]>ul{grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr))}
.plan-services[data-layout=cards] li{padding:1.5rem;background:var(--paper);border:1px solid color-mix(in srgb,currentColor 22%,transparent)}
.plan-services[data-layout=feature] li:first-child{background:var(--accent);color:var(--paper);padding:clamp(1rem,3vw,3rem);min-height:9rem}
.plan-services[data-layout=list]{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr);gap:clamp(1.25rem,6vw,6rem)}
.plan-gallery{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr));gap:1.1rem}
.plan-gallery img,.plan-film img{aspect-ratio:1.55;object-fit:cover}
.plan-gallery figure:first-child:last-child{max-width:58rem}
.plan-gallery figcaption{font-size:.86rem;margin-top:.45rem}
.plan-film{display:grid;gap:.6rem;max-width:42rem;font-weight:650}
.plan-band .plan-film+.plan-gallery{margin-top:1.2rem}
.plan-team{background:var(--accent)!important;color:var(--paper)}
.plan-team ul{padding:0;list-style:none;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,12rem),1fr));gap:1.2rem}
.plan-team li,.plan-reviews figure{display:grid;align-content:start;gap:.55rem;border-top:1px solid color-mix(in srgb,currentColor 36%,transparent);padding-top:.85rem}
.plan-team li a,.plan-reviews a{font-size:.86rem;text-underline-offset:.2em}
.plan-quotes{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,17rem),1fr));gap:1.7rem}
.plan-reviews blockquote{font-size:clamp(1.16rem,2.15vw,2.15rem);line-height:1.29}
.plan-contact{display:grid;gap:1rem}
.plan-contact p{max-width:46ch}.plan-contact .plan-actions{margin-top:.5rem}
.plan-contact address{font-style:normal}
.plan-footer{border-top:1px solid color-mix(in srgb,currentColor 25%,transparent);font-size:.85rem}
@supports (animation-timeline:view()){
 .plan-site[data-motion="2"] .plan-band,.plan-site[data-motion="3"] .plan-band{animation:plan-reveal linear both;animation-timeline:view();animation-range:entry 4% entry 60%}
 .plan-site[data-motion="3"] .plan-hero-art img{animation:plan-pan linear both;animation-timeline:view();animation-range:contain 0% exit 100%}
}
@keyframes plan-pan{from{transform:scale(1)}to{transform:scale(1.13)}}
@keyframes plan-reveal{from{opacity:.6;translate:0 14px}to{opacity:1;translate:0}}
@media(max-width:46rem){
 .plan-hero[data-layout=split][data-visual],.plan-services[data-layout=list],.plan-hero[data-layout=proof]{grid-template-columns:1fr}
 .plan-proof{padding:1.6rem var(--pad);border-top:1px solid color-mix(in srgb,var(--paper) 26%,transparent)}
 .plan-proof-film{grid-template-columns:minmax(5rem,10rem) minmax(0,1fr);align-items:center}
 .plan-hero[data-layout=split] .plan-hero-art{min-height:0;aspect-ratio:1.21}
 .plan-hero[data-layout=masthead] .plan-hero-art{aspect-ratio:1.55}
 .plan-header nav{font-size:.88rem}
 .plan-hero[data-layout=cover] .plan-hero-art::after{background:linear-gradient(0deg,#111c29f0,#111c2940 80%)}
}
@media(prefers-reduced-motion:reduce){.plan-site .plan-band,.plan-site .plan-hero-art img{animation:none}.plan-hero-art video{display:none}}
${SCENE_CSS}`;

function beginPlanFilm(video) {
  if (!video || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!video.src && video.dataset.src) video.src = video.dataset.src;
  return video;
}

export const plannedFilmScript = `document.querySelectorAll('[data-plan-film]').forEach(video => {const ready = (${beginPlanFilm.toString()})(video);(${playHeroVideo.toString()})(ready);});`;

function videoThumbnail(video) {
  return `https://i.ytimg.com/vi/${new URL(video.url).searchParams.get('v')}/hqdefault.jpg`;
}

function quoteExcerpt(quote) {
  return quote.split(/\s+/).length === 22 && !/[.!?…]$/.test(quote) ? `${quote}…` : quote;
}

function ProofStrip({ video, review }) {
  return h('div', { className: 'plan-proof' },
    h('a', { className: 'plan-proof-film', href: video.url, target: '_blank', rel: 'noreferrer' },
      h('img', { src: videoThumbnail(video), alt: '' }), 'Watch the business’s video ↗'),
    h('figure', null,
      h('blockquote', { cite: review.source }, '“', quoteExcerpt(review.quote), '”'),
      h('figcaption', null, h('a', { href: review.source }, review.author || 'Read the customer review'))));
}

function PlannedHero({ plan, site, onTalk, action }) {
  const { design, media } = site;
  const { business } = design;
  const video = site.animation === 3 && heroVideo(media?.video);
  const photo = heroPhoto(media?.image || plan.heroImage?.url || business.photo);
  const player = useRef(null);
  useEffect(() => {
    const video = beginPlanFilm(player.current);
    if (video) playHeroVideo(video);
    return () => video?.pause();
  }, [video]);
  return h('section', { className: 'plan-hero', 'data-layout': plan.hero, 'data-visual': photo || video ? '' : undefined },
    h('div', { className: 'plan-copy' },
      business.city && !design.headline.toLowerCase().includes(business.city.split(',')[0].toLowerCase())
        ? h('p', { className: 'plan-location' }, business.city) : null,
      h('h1', null, design.headline),
      h('p', null, design.intro),
      h('div', { className: 'plan-actions' },
        onTalk && h('button', { className: 'plan-button', type: 'button', onClick: onTalk }, 'Talk to Mia'),
        action(onTalk ? 'plan-text-link' : 'plan-button'))),
    plan.hero === 'proof' ? h(ProofStrip, { video: plan.video, review: plan.reviews[0] })
      : (photo || video) && h('div', { className: 'plan-hero-art', 'aria-hidden': true },
      photo && h('img', { src: photo, alt: '', fetchPriority: 'high' }),
      video && h('video', { ref: player, 'data-plan-film': '', 'data-src': video, poster: photo || undefined, loop: true, muted: true, preload: 'none', playsInline: true })));
}

function SourceMedia({ video, gallery }) {
  return h('section', { className: 'plan-band', id: 'gallery' },
    h('header', null, h('h2', null, video ? video.title : 'From the business')),
    video && h('a', { className: 'plan-film', href: video.url, target: '_blank', rel: 'noreferrer' },
      h('img', { src: videoThumbnail(video), loading: 'lazy', alt: '' }),
      'Watch the original video ↗'),
    gallery.length > 0 && h('div', { className: 'plan-gallery' }, gallery.map(item =>
      h('figure', { key: item.id }, h('img', { src: heroPhoto(item.url), alt: item.title, loading: 'lazy' }),
        item.title && h('figcaption', null, item.title)))));
}

export function PlannedWebsite({ site, onTalk, includeStyles = true }) {
  const { design } = site;
  const { business, pagePlan, serviceDetails } = design;
  // A real film and multiple independent testimonials can lead the page;
  // a portrait works better when the source has only a name and photo.
  const showProof = pagePlan.hero === 'split' && pagePlan.video && pagePlan.reviews.length > 1 &&
    pagePlan.team.length > 1 && (site.animation !== 3 || !site.media?.video);
  const plan = showProof ? { ...pagePlan, hero: 'proof', serviceLayout: 'cards' } : pagePlan;
  const [paper, ink, accent, surface] = palettes[design.palette] || palettes.ink;
  const booking = /^https?:\/\//i.test(site.booking || '') ? site.booking : null;
  const phone = String(business.phone || '').replace(/[^+\d]/g, '');
  const primaryHref = booking || (phone ? 'tel:' + phone : '#contact');
  const actionText = booking ? (design.action || 'Request an appointment') : phone ? 'Call us' : 'Contact';
  const action = (className) => (booking || phone) && h('a', { className, href: primaryHref }, actionText);
  const section = kind => site.sections.find(item => item.type === kind);
  const scene = heroScene(site.media?.scene);

  const blocks = {
    about: () => h('section', { className: 'plan-band', id: 'about' },
      h('header', null, h('h2', null, section('about')?.heading)), h('p', null, section('about')?.body)),
    services: () => h('section', { className: 'plan-band plan-services', id: 'services', 'data-layout': plan.serviceLayout },
      h('header', null, h('h2', null, section('services')?.heading || 'Services'),
        section('services')?.body && h('p', null, section('services').body)),
      h('ul', null, serviceDetails.map(({ name, detail }) =>
        h('li', { key: name }, h('h3', null, name), detail && h('p', null, detail))))),
    media: () => h(SourceMedia, { video: plan.video, gallery: plan.gallery }),
    team: () => h('section', { className: 'plan-band plan-team', id: 'team' },
      h('header', null, h('h2', null, plan.team.length === 1 ? 'Who you’ll speak with' : 'Meet the team')),
      h('ul', null, plan.team.map(({ label, source }) => h('li', { key: label }, h('h3', null, label),
        h('a', { href: source }, 'View original profile ↗'))))),
    reviews: () => h('section', { className: 'plan-band plan-reviews', id: 'reviews' },
      h('header', null, h('h2', null, 'What customers say')),
      h('div', { className: 'plan-quotes' }, plan.reviews.map(({ quote, author, source }) =>
        h('figure', { key: quote }, h('blockquote', { cite: source }, '“', quoteExcerpt(quote), '”'),
          h('figcaption', null, author && h('p', null, author), h('a', { href: source }, 'Read the original review ↗')))))),
    contact: () => h('section', { className: 'plan-band plan-contact', id: 'contact' },
      h('h2', null, section('visit')?.heading || 'Get in touch'),
      section('visit')?.body && h('p', null, section('visit').body),
      business.address && h('address', null, business.address),
      business.hours && h('p', null, business.hours),
      phone && h('a', { href: 'tel:' + phone }, business.phone),
      h('div', { className: 'plan-actions' }, action('plan-button'))),
  };

  return h('div', { className: 'plan-site', 'data-type': design.type, 'data-motion': site.animation, style: {
    '--paper': paper, '--ink': ink, '--accent': accent, '--surface': surface,
  } },
  includeStyles && h('style', null, PLANNED_WEBSITE_CSS),
  h('header', { className: 'plan-header' },
    h('a', { href: '#top', className: 'plan-brand' },
      plan.logo ? h('img', { src: heroPhoto(plan.logo.url), alt: business.name }) : h('span', null, business.name)),
    h('nav', { 'aria-label': 'Website' },
      plan.order.includes('services') && h('a', { href: '#services' }, 'Services'),
      plan.order.includes('team') && h('a', { href: '#team' }, 'Team'),
      h('a', { href: '#contact' }, 'Contact'))),
  h('main', { id: 'top' },
    h(PlannedHero, { plan, site, onTalk, action }),
    ...plan.order.map(key => h(Fragment, { key }, blocks[key]?.())),
    scene && h(WebsiteScene, { scene })),
  h('footer', { className: 'plan-footer' },
    h('span', null, business.name),
    h('div', { className: 'plan-links' }, plan.links.map(({ title, url, action: linkKind }) =>
      h('a', { key: url, href: url }, ({ offers: 'Special offers', financing: 'Financing', calculator: 'Savings calculator' })[linkKind] || title)))));
}
