import { Fragment, createElement as h, useEffect, useRef, useState } from 'react';
import { heroPhoto, heroScene, heroVideo, playHeroVideo } from './heroMedia.js';
import { SCENE_CSS, WebsiteScene } from './cinematicPage.js';
import { displayPhone, featuredReviews, personParts, serviceTitle } from './websiteCuration.js';
import { SiteRiseCalendar } from './riseCalendarView.js';
import { SitePresentation } from './sitePresentation.js';

const palettes = {
  coast: ['#f2f4ee', '#102b35', '#155266', '#e4ebe1'],
  grove: ['#f4f2e8', '#20382d', '#395842', '#e8ecdd'],
  clay: ['#fbf1e8', '#432920', '#963e27', '#f2dfce'],
  wine: ['#fbf2ea', '#3d1c2b', '#702e46', '#f6e5e5'],
  slate: ['#f4f3f9', '#24263e', '#3a4072', '#e8e8f2'],
  midnight: ['#171c27', '#f7f1e5', '#e4dfd4', '#282f3e'],
  ink: ['#fbf7ee', '#212322', '#43413a', '#ece5d7'],
};
const visitorLabels = {
  events: 'See upcoming events', visit: 'Get directions', portfolio: 'Explore the work', inquiry: 'Get in touch',
  menu: 'See the menu', order: 'Order online', tour: 'Take a tour',
};
const visitorTitles = {
  browse: 'Browse the collection', events: 'What’s on', visit: 'Plan a visit', portfolio: 'Selected work', inquiry: 'Tell us about your project',
  menu: 'Explore the menu', order: 'Place an order', tour: 'Look around',
};
const visitorLabel = ({ action, title }) => action === 'browse'
  ? /book|shelves/i.test(title) ? 'Browse books' : 'Browse the collection'
  : visitorLabels[action] || title;
const layoutPalettes = {
  proof: ['#f7f5ef', '#14272e', '#224e5b', '#e7eae2'],
  profile: ['#f8f2e5', '#1c2e29', '#315849', '#ece4d0'],
  venue: ['#fbf4e6', '#272a23', '#354b39', '#ede5d3'],
};

export const PLANNED_WEBSITE_CSS = `
.plan-site{--pad:clamp(1.25rem,5vw,5.5rem);--section:clamp(3.4rem,var(--design-spacing,7vw),7.6rem);--line:color-mix(in srgb,currentColor 20%,transparent);color:var(--ink);background:var(--paper);font:1rem/1.55 system-ui,sans-serif;min-height:100vh;overflow:hidden}
.plan-site *{box-sizing:border-box}
.plan-site :is(h1,h2,h3,p,figure,blockquote,ol,ul){margin:0}
.plan-site a{color:inherit;text-underline-offset:.22em}
.plan-site :is(button,a,summary):focus-visible{outline:3px solid currentColor;outline-offset:4px}
.plan-site :is(img,video){display:block;width:100%}
.plan-site :is(h1,h2,h3){line-height:1.02;letter-spacing:-.052em;overflow-wrap:break-word;text-wrap:pretty}
.plan-site h1{font-size:clamp(2.95rem,5.6vw,6.7rem);font-weight:670;max-width:14ch}
.plan-site[data-visual-direction] :is(h1,h2){font-family:var(--design-font);letter-spacing:var(--design-tracking);font-weight:var(--design-weight)}
.plan-site h2{font-size:clamp(2.35rem,4.65vw,5.4rem);font-weight:630;max-width:18ch}
.plan-site h3{font-size:clamp(1.31rem,2vw,2rem);font-weight:650;letter-spacing:-.035em}
.plan-site:not([data-visual-direction])[data-type=serif] :is(h1,h2),.plan-site:not([data-visual-direction])[data-edition=profile] :is(h1,h2){font-family:Georgia,serif;font-weight:400;letter-spacing:-.058em}
.plan-header,.plan-footer{display:flex;justify-content:space-between;gap:.9rem 2rem;align-items:center;padding:1rem var(--pad);flex-wrap:wrap}
.plan-header{border-bottom:1px solid var(--line);min-height:4.8rem}
.plan-header nav,.plan-actions,.plan-links{display:flex;gap:.7rem clamp(.85rem,2vw,1.65rem);align-items:center;flex-wrap:wrap}
.plan-header :is(a,button),.plan-button,.plan-text-link{font-weight:650;text-decoration:none}
.plan-header nav a:hover,.plan-text-link:hover{text-decoration:underline}
.plan-brand{display:flex;align-items:center;gap:.75rem;max-width:min(100%,23rem)}
.plan-brand img{width:auto;max-width:min(11rem,100%);height:2.75rem;object-fit:contain}
.plan-brand span{font-size:1.12rem;font-weight:740;letter-spacing:-.035em}
.plan-header-actions{display:flex;align-items:center;gap:clamp(1.25rem,3vw,3rem)}
.plan-header-phone{font-size:.9rem;white-space:nowrap}
.plan-hero{display:grid;position:relative;background:var(--surface)}
.plan-copy{display:grid;gap:1.15rem;align-content:center;padding:clamp(3rem,6.4vw,7rem) var(--pad)}
.plan-copy>p{font-size:clamp(1.04rem,1.6vw,1.3rem);max-width:39ch}
.plan-copy .plan-location{font-size:.79rem;font-weight:720;letter-spacing:.095em;text-transform:uppercase}
.plan-copy .plan-actions{margin-top:.55rem}
.plan-hero[data-layout=split][data-visual],.plan-hero[data-layout=profile][data-visual]{grid-template-columns:minmax(0,1.06fr) minmax(0,1fr)}
.plan-hero[data-layout=split] .plan-hero-art{min-height:30rem}
.plan-hero[data-layout=masthead] .plan-copy{text-align:center;justify-items:center}
.plan-hero[data-layout=masthead] .plan-actions{justify-content:center}
.plan-hero[data-layout=masthead] .plan-hero-art{aspect-ratio:2.32;margin:0 var(--pad) var(--pad)}
.plan-hero[data-layout=venue]{color:var(--paper);background:var(--ink)}
.plan-hero[data-layout=venue] .plan-copy{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,.75fr);gap:1.2rem 3rem;align-items:end;padding-block:clamp(2.7rem,5vw,5rem)}
.plan-hero[data-layout=venue] h1{font-family:Georgia,serif;font-size:clamp(2.6rem,5.6vw,6rem);font-weight:400;max-width:16ch}
.plan-hero[data-layout=venue] .plan-location{grid-column:1/-1;align-self:start;color:#e3d3a8}
.plan-venue-detail{display:grid;gap:1.15rem;align-self:end}
.plan-venue-detail>p{max-width:34ch;font-size:clamp(1rem,1.65vw,1.22rem)}
.plan-hero[data-layout=venue] a.plan-button{background:var(--paper);color:var(--ink)}
.plan-hero[data-layout=venue] .plan-hero-art{aspect-ratio:2.4;margin:0 var(--pad) var(--pad);border-radius:.25rem}
.plan-hero[data-layout=venue] .plan-hero-art img{object-position:center 53%}
.plan-visitor-guide{background:var(--surface);padding-block:clamp(2.1rem,4.6vw,4.6rem)}
.plan-visitor-guide h2{position:absolute;width:1px;height:1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.plan-visitor-grid{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,15rem),1fr));gap:1.35rem}
.plan-visitor-grid li{display:grid;gap:.6rem;border-top:1px solid var(--line);padding-top:1rem;align-content:start}
.plan-visitor-grid a{display:inline-flex;align-items:center;min-height:44px;font-weight:650;width:fit-content}
.plan-visitor-grid p{font-size:.92rem}
.plan-hero[data-layout=profile]{background:var(--paper)}
.plan-hero[data-layout=profile] .plan-copy{padding-right:clamp(1rem,4vw,4rem)}
.plan-hero[data-layout=profile] .plan-hero-art{align-self:stretch;min-height:31rem;margin:clamp(.85rem,2.5vw,2.5rem) clamp(.85rem,2.5vw,2.5rem) clamp(.85rem,2.5vw,2.5rem) 0;border-radius:1.1rem 1.1rem 1.1rem .1rem}
.plan-hero[data-layout=profile] .plan-hero-credit{position:absolute;z-index:1;bottom:.9rem;left:.9rem;background:var(--paper);color:var(--ink);padding:.55rem .82rem;border-radius:.3rem;font-size:.82rem;font-weight:650}
.plan-hero[data-layout=proof]{color:var(--paper);background:var(--ink);grid-template-columns:minmax(0,1.22fr) minmax(0,1fr);align-items:center}
.plan-hero[data-layout=proof] h1{max-width:12ch}
.plan-hero[data-layout=proof] .plan-copy{padding-right:1.75rem}
.plan-hero[data-layout=proof] .plan-button{background:#ffc3aa;color:#372219}
.plan-hero[data-layout=proof] .plan-location{color:#ffb397}
.plan-proof-media{padding:clamp(1.3rem,3.4vw,3.4rem) var(--pad) clamp(1.3rem,3.4vw,3.4rem) 0}
.plan-proof-film{position:relative;display:block;overflow:hidden;border-radius:.6rem;background:#1d3941;aspect-ratio:1.62;border:0;width:100%;text-align:left;cursor:pointer}
.plan-proof-film img{position:absolute;inset:0;height:100%;object-fit:cover}
.plan-film-player{overflow:hidden;border-radius:.55rem;background:#101b1e}
.plan-film-player iframe{display:block;width:100%;aspect-ratio:16/9;border:0;background:#101b1e}
.plan-film-options{display:flex;gap:.7rem 1rem;flex-wrap:wrap;justify-content:space-between;padding:.3rem .7rem;color:#f7f5ef}
.plan-film-options :is(a,button){display:inline-flex;align-items:center;min-height:44px;color:inherit;font:650 .85rem system-ui,sans-serif;background:transparent;border:0;padding:0;cursor:pointer;text-decoration:underline}
.plan-proof-film::after{content:'';position:absolute;inset:40% 0 0;background:linear-gradient(transparent,#102426e8);pointer-events:none}
.plan-film-control{position:absolute;z-index:1;left:clamp(.7rem,3vw,1.35rem);bottom:clamp(.7rem,3vw,1.35rem);display:flex;align-items:center;gap:.6rem;color:#fff;font-size:.91rem;font-weight:650}
.plan-play{display:grid;place-items:center;width:2.5rem;height:2.5rem;border:1px solid #fff9;border-radius:50%;background:#102426a8;font-size:.78rem}
.plan-hero:is([data-layout=cover],[data-layout=portfolio])[data-visual]{align-items:end;min-height:78svh;isolation:isolate;color:#fff}
.plan-hero:is([data-layout=cover],[data-layout=portfolio]) .plan-hero-art{position:absolute;inset:0;z-index:-1}
.plan-hero:is([data-layout=cover],[data-layout=portfolio]) .plan-hero-art::after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,#111c29ec,#111c2960 68%,#111c2920)}
.plan-hero:is([data-layout=cover],[data-layout=portfolio]) .plan-button{background:#fff;color:#192434}
.plan-hero[data-layout=portfolio] .plan-copy{gap:1rem;padding-block:clamp(3rem,5.8vw,6rem)}
.plan-hero[data-layout=portfolio] .plan-copy h1{max-width:13ch}
.plan-hero[data-layout=portfolio] .plan-copy p{max-width:36ch}
.plan-hero[data-layout=portfolio] .plan-hero-art::after{background:linear-gradient(78deg,#1c201bf5 1%,#1c201baf 42%,#1c201b19 76%)}
.plan-hero-art{position:relative;overflow:hidden;background:var(--surface)}
.plan-hero-art :is(img,video){position:absolute;inset:0;height:100%;object-fit:cover}
.plan-hero-art img{object-position:center 45%}
.plan-button,.plan-voice,.plan-direct-link{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:.65rem 1.05rem;cursor:pointer;font:680 .95rem/1.15 system-ui,sans-serif}
.plan-site a.plan-button{background:var(--ink);color:var(--paper);border:1px solid transparent;border-radius:var(--design-radius,.35rem)}
.plan-site .plan-hero:is([data-layout=cover],[data-layout=portfolio]) a.plan-button{background:var(--paper);color:var(--ink)}
.plan-button:hover{filter:brightness(1.12)}
.plan-voice,.plan-direct-link{gap:.58rem;border:1px solid var(--line);border-radius:.35rem;background:transparent;color:inherit}
.plan-voice:hover,.plan-direct-link:hover{background:color-mix(in srgb,currentColor 9%,transparent)}
.plan-wave{display:inline-flex;align-items:center;gap:2px;min-width:1rem;height:1rem}
.plan-wave i{width:2px;height:48%;background:currentColor;border-radius:2px}
.plan-wave i:nth-child(2){height:95%}
.plan-wave i:nth-child(3){height:68%}
.plan-band{padding:var(--section) var(--pad)}
.plan-band header{display:grid;gap:1rem;margin-bottom:clamp(1.7rem,4vw,3.7rem)}
.plan-band header p,.plan-band>p{max-width:47ch;font-size:clamp(1.02rem,1.5vw,1.14rem)}
.plan-services{background:var(--paper)}
.plan-service-content>ul{display:grid;padding:0;list-style:none;gap:1rem}
.plan-services li{padding:1.2rem 0;display:grid;align-content:start;gap:.55rem;border-top:1px solid var(--line)}
.plan-services[data-layout=cards] .plan-service-content>ul{grid-template-columns:repeat(2,minmax(0,1fr));gap:.8rem}
.plan-services[data-layout=cards] li{background:var(--surface);padding:clamp(1.15rem,3vw,2.8rem);border:0;border-radius:.55rem;min-height:9.5rem}
.plan-services[data-layout=cards] li:first-child{background:var(--accent);color:var(--paper)}
.plan-service-link{display:inline-flex;align-items:center;min-height:44px;width:fit-content;font-weight:700;text-underline-offset:.23em}
.plan-services[data-layout=feature] li:first-child{background:var(--accent);color:var(--paper);padding:clamp(1rem,3vw,3rem);min-height:9rem}
.plan-services[data-layout=list]{display:grid;grid-template-columns:minmax(0,.75fr) minmax(0,1.25fr);gap:clamp(1.45rem,6vw,6rem)}
.plan-services[data-layout=list] header{margin-bottom:0;align-self:start}
.plan-extra-services{margin-top:1.25rem}
.plan-extra-services summary,.plan-team summary{width:fit-content;min-height:44px;cursor:pointer;padding:.55rem 0;font-weight:650}
.plan-extra-services ul{list-style:none;padding:0}
.plan-gallery{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,19rem),1fr));gap:1rem}
.plan-gallery img,.plan-film img{aspect-ratio:1.6;object-fit:cover;border-radius:.55rem}
.plan-gallery figure:first-child:last-child{max-width:58rem}
.plan-gallery figcaption{font-size:.9rem;margin-top:.6rem}
.plan-media{background:var(--surface)}
.plan-media[data-work]{background:var(--paper)}
.plan-media[data-work] .plan-gallery{grid-template-columns:minmax(0,1.65fr) minmax(0,1fr);gap:1.25rem 1.6rem;align-items:start}
.plan-media[data-work] figure:first-child:not(:last-child){grid-row:span 2}
.plan-media[data-work] figure:first-child:not(:last-child) img{aspect-ratio:1.15}
.plan-media[data-work] img{border-radius:var(--design-radius,.125rem);aspect-ratio:1.9}
.plan-work-inquiry{display:inline-flex;min-height:48px;align-items:center;font-weight:700;text-underline-offset:.24em}
.plan-media[data-work] .plan-work-inquiry{margin-top:1.5rem}
.plan-film{display:grid;gap:.6rem;max-width:42rem;font-weight:650}
.plan-team{background:var(--surface)}
.plan-team .plan-profiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(.8rem,2.8vw,2.4rem);list-style:none;padding:0}
.plan-profile-card{display:grid;gap:.35rem;align-content:start}
.plan-profile-card img{aspect-ratio:1.24;object-fit:cover;object-position:center 37%;border-radius:.55rem;margin-bottom:.5rem;background:var(--paper)}
.plan-profile-card p{font-size:.9rem}
.plan-team .plan-roster{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.9rem;list-style:none;padding:0;margin-top:1.1rem}
.plan-roster li{border-top:1px solid var(--line);padding:.55rem 0}
.plan-roster strong,.plan-roster span{display:block}
.plan-team details{margin-top:1.4rem}
.plan-team-link{display:inline-flex;min-height:44px;align-items:center;font-weight:650;margin-top:1rem}
.plan-owner{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:center;gap:clamp(1.4rem,5vw,5rem);background:var(--ink);color:var(--paper)}
.plan-owner img{aspect-ratio:1.5;object-fit:cover;border-radius:.5rem}
.plan-owner p{margin-top:1rem;max-width:38ch}
.plan-reviews{display:grid;grid-template-columns:minmax(0,.7fr) minmax(0,1.3fr);gap:clamp(1.8rem,6vw,7rem)}
.plan-reviews header{margin:0}
.plan-reviews .plan-quote-feature{grid-column:1/-1;border:0;padding:0 0 1rem}
.plan-reviews blockquote{font-size:clamp(1.05rem,1.6vw,1.5rem);line-height:1.4;letter-spacing:-.015em}
.plan-reviews .plan-quote-feature blockquote{font:clamp(1.7rem,3.35vw,4rem)/1.13 Georgia,serif;letter-spacing:-.035em;max-width:32ch;text-wrap:pretty}
.plan-quotes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem 1.75rem}
.plan-quotes figure{display:grid;align-content:start;gap:.55rem;border-top:1px solid var(--line);padding-top:.85rem}
.plan-quotes figcaption{font-size:.86rem}
.plan-review-link{font-size:.86rem;font-weight:650;min-height:44px;display:inline-flex;align-items:center}
.plan-contact{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,.9fr);gap:1.5rem clamp(1rem,6vw,6rem);align-items:center;background:var(--surface);padding-block:clamp(2.5rem,5vw,5rem)}
.plan-contact h2{font-size:clamp(2.15rem,3.8vw,4.3rem)}
.plan-contact p{max-width:39ch;margin-top:.65rem}
.plan-contact address{font-style:normal}
.plan-contact-info{display:grid;gap:.8rem;justify-items:start}
.plan-contact-phone{font-size:clamp(1.25rem,2vw,1.8rem);font-weight:700}
.plan-footer{border-top:1px solid var(--line);font-size:.87rem}
.demo-page:has(.mia-share-label) .plan-footer{padding-right:max(var(--pad),10rem)}
@supports (animation-timeline:view()){
 .plan-site[data-motion="2"] .plan-band,.plan-site[data-motion="3"] .plan-band{animation:plan-reveal linear both;animation-timeline:view();animation-range:entry 4% entry 55%}
 .plan-site[data-motion="3"] .plan-hero-art img{animation:plan-pan linear both;animation-timeline:view();animation-range:contain 0% exit 100%}
}
@keyframes plan-pan{from{transform:scale(1)}to{transform:scale(1.13)}}
@keyframes plan-reveal{from{opacity:.6;translate:0 14px}to{opacity:1;translate:0}}
@media(max-width:52rem){
 .plan-hero:is([data-layout=split],[data-layout=profile])[data-visual],.plan-hero[data-layout=proof],.plan-services[data-layout=list],.plan-owner,.plan-reviews,.plan-contact{grid-template-columns:1fr}
 .plan-header{min-height:4.1rem}
 .plan-hero[data-layout=venue] .plan-copy{grid-template-columns:1fr}
 .plan-hero[data-layout=portfolio][data-visual]{min-height:0;color:var(--paper);background:var(--ink);isolation:auto}
 .plan-hero[data-layout=portfolio] .plan-hero-art{position:relative;inset:auto;z-index:auto;aspect-ratio:1.4}
 .plan-hero[data-layout=portfolio] .plan-hero-art::after{display:none}
 .plan-media[data-work] .plan-gallery{grid-template-columns:1fr}
 .plan-media[data-work] figure:first-child:not(:last-child) img{aspect-ratio:1.4}
 .plan-hero[data-layout=venue] .plan-hero-art{aspect-ratio:1.54}
 .plan-copy{padding-block:2.8rem}
 .plan-hero[data-layout=split] .plan-hero-art{min-height:0;aspect-ratio:1.24}
 .plan-hero[data-layout=profile] .plan-hero-art{min-height:0;aspect-ratio:1.23;margin:0 var(--pad) 1.3rem}
 .plan-hero[data-layout=proof] .plan-proof-media{padding:0 var(--pad) 1.5rem}
 .plan-proof-film{aspect-ratio:1.62}
 .plan-hero[data-layout=masthead] .plan-hero-art{aspect-ratio:1.55}
 .plan-header nav,.plan-header-phone{font-size:.82rem}
 .plan-header-actions{width:100%;justify-content:space-between;gap:.35rem .8rem;flex-wrap:wrap}
 .plan-header-actions nav a{display:inline-flex;align-items:center;min-height:32px}
 .plan-hero:is([data-layout=cover],[data-layout=portfolio]) .plan-hero-art::after{background:linear-gradient(0deg,#111c29f0,#111c2940 80%)}
 .plan-team .plan-profiles,.plan-team .plan-roster{grid-template-columns:repeat(2,minmax(0,1fr))}
 .demo-page:has(.mia-share-label) .plan-footer{padding-right:var(--pad);padding-bottom:5rem}
}
@media(max-width:30rem){
 .plan-services[data-layout=cards] .plan-service-content>ul,.plan-quotes{grid-template-columns:1fr}
 .plan-services[data-layout=cards] li{min-height:0}
 .plan-team .plan-profiles .plan-profile-card:first-child:nth-last-child(odd){grid-column:1/-1}
 .plan-profile-card:first-child:nth-last-child(odd) img{aspect-ratio:1.4}
 .plan-header nav{gap:.85rem}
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

function Wave() {
  return h('span', { className: 'plan-wave', 'aria-hidden': true }, h('i'), h('i'), h('i'));
}

function VideoLink({ video, name, feature, interactive = false }) {
  const [playing, setPlaying] = useState(false);
  const trigger = useRef(null);
  const close = useRef(null);
  useEffect(() => {
    if (playing) close.current?.focus();
  }, [playing]);
  const label = `Watch ${name}’s video`;
  const frame = feature && h('span', { className: 'plan-film-control' },
    h('span', { className: 'plan-play', 'aria-hidden': true }, '▶'), label);
  if (feature && interactive) {
    const id = new URL(video.url).searchParams.get('v');
    return h(Fragment, null,
      h('button', { type: 'button', ref: trigger, className: 'plan-proof-film', hidden: playing, style: playing ? { display: 'none' } : undefined,
        onClick: () => setPlaying(true) },
        h('img', { src: videoThumbnail(video), alt: '' }), frame),
      playing && h('div', { className: 'plan-film-player' },
        h('iframe', { title: label, src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1`,
          allow: 'autoplay; encrypted-media; picture-in-picture', allowFullScreen: true }),
        h('div', { className: 'plan-film-options' },
          h('button', { type: 'button', ref: close, onClick: () => { setPlaying(false); requestAnimationFrame(() => trigger.current?.focus()); } }, 'Close video'),
          h('a', { href: video.url, target: '_blank', rel: 'noreferrer' }, 'Open on YouTube ↗'))));
  }
  return h('a', { className: feature ? 'plan-proof-film' : 'plan-film', href: video.url, target: '_blank', rel: 'noreferrer' },
    h('img', { src: videoThumbnail(video), alt: '', loading: feature ? 'eager' : 'lazy' }),
    frame || label + ' ↗');
}

function PlannedHero({ plan, site, onTalk, action, callLabel, name, interactive, inquiry }) {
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
  const city = business.city.split(',')[0];
  const headline = plan.hero === 'profile' && city && design.headline.toLowerCase().endsWith(` from ${city.toLowerCase()}`)
    ? design.headline.slice(0, -city.length - 6) : design.headline;
  const actions = h('div', { className: 'plan-actions' },
    action('plan-button'),
    plan.hero === 'portfolio' && inquiry && h('a', { className: 'plan-work-inquiry', href: inquiry.url }, 'Discuss a project'),
    onTalk && h('button', { className: 'plan-voice', type: 'button', onClick: onTalk }, h(Wave), callLabel));
  const intro = h('p', null, design.intro);
  return h('section', { className: 'plan-hero', 'data-layout': plan.hero, 'data-visual': photo || video ? '' : undefined },
    h('div', { className: 'plan-copy' },
      business.city && !headline.toLowerCase().includes(city.toLowerCase()) ? h('p', { className: 'plan-location' }, business.city) : null,
      h('h1', null, headline),
      plan.hero === 'venue' ? h('div', { className: 'plan-venue-detail' }, intro, actions) : [h('p', { key: 'intro' }, design.intro), h(Fragment, { key: 'actions' }, actions)]),
    plan.hero === 'proof' ? h('div', { className: 'plan-proof-media' }, h(VideoLink, { video: plan.video, name, feature: true, interactive }))
      : (photo || video) && h('div', { className: 'plan-hero-art' },
        photo && h('img', { src: photo, alt: plan.heroImage?.title || '', fetchPriority: 'high' }),
        video && h('video', { ref: player, 'data-plan-film': '', 'data-src': video, poster: photo || undefined, loop: true, muted: true, preload: 'none', playsInline: true }),
        plan.hero === 'profile' && plan.owner?.portrait?.url === photo && h('span', { className: 'plan-hero-credit' }, personParts(plan.owner.label).name)));
}

function SourceMedia({ video, gallery, name, work }) {
  return h('section', { className: 'plan-band plan-media', id: 'gallery', 'data-work': work ? '' : undefined },
    h('header', null, h('h2', null, work ? 'Selected work' : video ? 'See the business at work' : 'A closer look')),
    video && h(VideoLink, { video, name }),
    gallery.length > 0 && h('div', { className: 'plan-gallery' }, gallery.map(item =>
      h('figure', { key: item.id }, h('img', { src: heroPhoto(item.url), alt: '', loading: 'lazy' }),
        item.title && h('figcaption', null, item.title)))),
    work && h('a', { className: 'plan-work-inquiry', href: work.url }, 'Explore all projects ↗'));
}

function Team({ people }) {
  const portraits = people.filter(person => person.portrait).slice(0, 3);
  const others = people.filter(person => !portraits.includes(person));
  const commonSource = new Set(people.map(person => person.source)).size === 1 ? people[0].source : null;
  return h('section', { className: 'plan-band plan-team', id: 'team' },
    h('header', null, h('h2', null, 'Meet the team')),
    portraits.length > 0 && h('ul', { className: 'plan-profiles' }, portraits.map(person => {
      const { name, role } = personParts(person.label);
      return h('li', { className: 'plan-profile-card', key: person.label },
        h('img', { src: heroPhoto(person.portrait.url), alt: '', loading: 'lazy' }), h('h3', null, name), role && h('p', null, role));
    })),
    others.length > 0 && h('details', { open: portraits.length ? undefined : true },
      h('summary', null, portraits.length ? 'See the full team' : 'Team directory'),
      h('ul', { className: 'plan-roster' }, others.map(person => {
        const { name, role } = personParts(person.label);
        return h('li', { key: person.label }, h('strong', null, commonSource ? name : h('a', { href: person.source }, name)), role && h('span', null, role));
      }))),
    commonSource && h('a', { className: 'plan-team-link', href: commonSource }, 'Visit the original team page ↗'));
}

function VisitorGuide({ links, address }) {
  return h('section', { className: 'plan-band plan-visitor-guide', id: 'visit' },
    h('h2', null, 'Ways to explore'),
    h('ul', { className: 'plan-visitor-grid' }, links.map(link => h('li', { key: link.action },
      h('h3', null, visitorTitles[link.action]),
      link.action === 'visit' && address && h('p', null, address),
      h('a', { href: link.url }, visitorLabel(link), ' ↗')))));
}

function Reviews({ reviews }) {
  const commonSource = new Set(reviews.map(review => review.source)).size === 1 ? reviews[0].source : null;
  return h('section', { className: 'plan-band plan-reviews', id: 'reviews' },
    h('header', null, h('h2', null, 'From our customers'), commonSource && h('a', { className: 'plan-review-link', href: commonSource }, 'Read the original reviews ↗')),
    h('div', { className: 'plan-quotes' }, reviews.map(({ quote, author, source }, index) =>
      h('figure', { key: quote, className: index === 0 ? 'plan-quote-feature' : undefined },
        h('blockquote', { cite: source }, '“', quote, '”'),
        h('figcaption', null, commonSource ? author : h('a', { href: source }, author || 'Read the original review ↗'))))));
}

export function PlannedWebsite({ site, onTalk, includeStyles = true }) {
  const { design } = site;
  const { business, pagePlan, serviceDetails } = design;
  const reviews = featuredReviews(pagePlan.reviews);
  const owner = pagePlan.team.length === 1 && pagePlan.team[0];
  const visual = pagePlan.visualDirection;
  const showPortfolio = visual?.id === 'portfolio';
  const showProof = pagePlan.hero === 'split' && pagePlan.video && reviews.length && (site.animation !== 3 || !site.media?.video);
  const showVenue = !showProof && pagePlan.venue === true;
  const showProfile = !showProof && !showVenue && !showPortfolio && owner && owner.portrait?.url &&
    owner.portrait.url === pagePlan.heroImage?.url && /\bowner\b/i.test(personParts(owner.label).role) && !site.media?.video;
  const plan = showProof ? { ...pagePlan, hero: 'proof', serviceLayout: 'cards' }
    : showPortfolio ? { ...pagePlan, hero: 'portfolio' } : showVenue ? { ...pagePlan, hero: 'venue' } : showProfile ? { ...pagePlan, hero: 'profile', owner } : pagePlan;
  const tokens = visual?.tokens;
  const [paper, ink, accent, surface] = tokens ? [tokens.paper, tokens.ink, tokens.accent, tokens.surface]
    : layoutPalettes[plan.hero] || palettes[design.palette] || palettes.ink;
  const booking = /^https?:\/\//i.test(site.booking || '') ? site.booking : null;
  const phone = String(business.phone || '').replace(/[^+\d]/g, '');
  const call = phone ? 'tel:' + phone : null;
  const visitors = plan.visitorActions || [];
  const mainAction = visitors.find(link => link.action === plan.leadAction)
    || ['portfolio', 'order', 'browse', 'menu', 'visit', 'inquiry', 'events'].map(kind => visitors.find(link => link.action === kind)).find(Boolean);
  const primaryHref = booking || mainAction?.url || call;
  const work = showPortfolio ? visitors.find(link => link.action === 'portfolio') : null;
  const inquiry = visitors.find(link => link.action === 'inquiry');
  const name = business.name.replace(/\s+(?:Heating\b.*|Inc\.?|LLC)$/i, '').trim() || business.name;
  const actionText = booking ? (design.action || 'Request an appointment') : mainAction ? visitorLabel(mainAction) : phone ? 'Call ' + name : 'Contact';
  const action = (className) => primaryHref && h('a', { className, href: primaryHref }, actionText);
  const callLabel = /\bride\b/i.test(actionText) ? 'Ask Mia about a ride' : 'Ask Mia a question';
  const section = kind => site.sections.find(item => item.type === kind);
  const scene = heroScene(site.media?.scene);
  const primaryServices = plan.serviceLayout === 'cards' ? serviceDetails.slice(0,4) : serviceDetails.slice(0,5);
  const serviceRow = ({ name, detail }, index) => {
    const title = serviceTitle(name);
    const context = title === name ? detail : name.slice(title.length).trim();
    return h('li', { key: name }, h('h3', null, title),
      context && h('p', null, name === title ? context : context[0].toUpperCase() + context.slice(1)),
      showProof && index === 0 && name === primaryServices[0]?.name && booking &&
        h('a', { className: 'plan-service-link', href: booking }, actionText, ' ↗'));
  };
  const ownerPhoto = showProfile ? plan.gallery[0] : null;
  const mediaGallery = plan.gallery.filter(item => item !== ownerPhoto && !plan.team.some(person => person.portrait?.url === item.url));
  const mediaVideo = showProof ? null : plan.video;
  const hide = [
    ...(showProfile ? ['about'] : []),
    ...(!reviews.length ? ['reviews'] : []),
    ...(!mediaGallery.length && !mediaVideo ? ['media'] : []),
  ];
  const available = plan.order.filter(key => !hide.includes(key));
  const sequence = showProof ? ['services', 'about', 'reviews', 'team', 'media', 'contact'] : available;
  const order = sequence.filter(key => available.includes(key));
  if (visitors.length && !showPortfolio) order.unshift('visit');
  const visitLink = visitors.find(link => link.action === 'visit');
  const blocks = {
    visit: () => h(VisitorGuide, { links: visitors, address: business.address }),
    about: () => h('section', { className: 'plan-band', id: 'about' },
      h('header', null, h('h2', null, section('about')?.heading)), h('p', null, section('about')?.body)),
    services: () => h('section', { className: 'plan-band plan-services', id: 'services', 'data-layout': plan.serviceLayout },
      h('header', null, h('h2', null, section('services')?.heading || 'Services'),
        section('services')?.body && h('p', null, section('services').body)),
      h('div', { className: 'plan-service-content' },
        h('ul', null, primaryServices.map(serviceRow)),
        serviceDetails.length > primaryServices.length && h('details', { className: 'plan-extra-services' },
          h('summary', null, 'See all services'), h('ul', null, serviceDetails.slice(primaryServices.length).map(serviceRow))))),
    media: () => h(SourceMedia, { video: mediaVideo, gallery: mediaGallery, name, work }),
    team: () => showProfile ? h('section', { className: 'plan-band plan-owner', id: 'team' },
      h('div', null, h('h2', null, section('about')?.heading || `Meet ${personParts(owner.label).name}`),
        h('p', null, section('about')?.body || personParts(owner.label).role)),
      ownerPhoto && h('img', { src: heroPhoto(ownerPhoto.url), alt: ownerPhoto.title || '', loading: 'lazy' }))
      : h(Team, { people: plan.team }),
    reviews: () => h(Reviews, { reviews }),
    contact: () => h('section', { className: 'plan-band plan-contact', id: 'contact' },
      h('div', null, h('h2', null, section('visit')?.heading || 'Get in touch'),
        section('visit')?.body && h('p', null, section('visit').body),
        h('div', { className: 'plan-actions', style: { marginTop: '1rem' } }, visitLink
          ? h('a', { className: 'plan-button', href: visitLink.url }, visitorLabel(visitLink)) : showPortfolio && inquiry
          ? h('a', { className: 'plan-button', href: inquiry.url }, 'Discuss a project') : action('plan-button'))),
      h('div', { className: 'plan-contact-info' },
        call && h('a', { href: call, className: 'plan-contact-phone' }, displayPhone(business.phone)),
        business.address && h('address', null, business.address),
        business.hours && h('p', null, business.hours))),
  };

  return h('div', { className: 'plan-site', 'data-type': design.type, 'data-motion': site.animation, 'data-edition': plan.hero,
    'data-visual-direction': visual?.id, style: {
      '--paper': paper, '--ink': ink, '--accent': accent, '--surface': surface,
      ...(tokens ? { '--design-font': tokens.fontFamily === 'Georgia' ? 'Georgia,serif' : 'system-ui,sans-serif',
        '--design-weight': tokens.fontWeight, '--design-tracking': tokens.letterSpacing,
        '--design-radius': tokens.radius, '--design-spacing': tokens.sectionSpacing } : {}),
    } },
  includeStyles && h('style', null, PLANNED_WEBSITE_CSS),
  h('header', { className: 'plan-header' },
    h('a', { href: '#top', className: 'plan-brand' },
      plan.logo ? h('img', { src: heroPhoto(plan.logo.url), alt: business.name }) : h('span', null, business.name)),
    h('div', { className: 'plan-header-actions' },
      h('nav', { 'aria-label': 'Website' },
        (work ? h('a', { href: '#gallery' }, 'Work') : showVenue ? visitors.filter(link => ['browse', 'events', 'menu'].includes(link.action)).slice(0, 2).map(link =>
          h('a', { key: link.action, href: link.url }, ({ browse: 'Browse', events: 'Events', menu: 'Menu' })[link.action]))
          : order.includes('services') && h('a', { href: '#services' }, 'Services')),
        order.includes('team') && h('a', { href: '#team' }, showProfile ? 'Meet ' + personParts(owner.label).name.split(' ')[0] : 'Team'),
        order.includes('reviews') && h('a', { href: '#reviews' }, 'Reviews'),
        h('a', { href: '#contact' }, visitLink ? 'Visit' : 'Contact')),
      call && h('a', { className: 'plan-header-phone', href: call }, displayPhone(business.phone)))),
  h('main', { id: 'top' },
    h(PlannedHero, { plan, site, onTalk, action, callLabel, name, interactive: includeStyles, inquiry }),
    ...order.map(key => h(Fragment, { key }, blocks[key]?.())),
    scene && h(WebsiteScene, { scene })),
  h(SitePresentation, {site}),
  includeStyles && h(SiteRiseCalendar, { site }),
  h('footer', { className: 'plan-footer' },
    h('span', null, business.name),
    h('div', { className: 'plan-links' }, plan.links.filter(link => !visitors.some(visitor => visitor.action === link.action)).map(({ title, url, action: linkKind }) =>
      h('a', { key: url, href: url }, ({ offers: 'Special offers', financing: 'Financing', calculator: 'Savings calculator' })[linkKind] || title)))));
}
