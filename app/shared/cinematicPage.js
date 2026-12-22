import { Fragment, createElement as h, useEffect, useRef } from 'react';
import { CinematicStory, CINEMATIC_STORY_CSS } from './cinematicStory.js';
import { heroPhoto, heroScene, heroVideo } from './heroMedia.js';
import { SiteRiseCalendar } from './riseCalendarView.js';
import { SitePresentation } from './sitePresentation.js';

const palettes = {
  tidal: ['#101b20', '#eff5ed', '#c2e38f', '#304448'],
  harbor: ['#101c2b', '#eff5fa', '#ffa866', '#22405d'],
  nocturne: ['#141723', '#f1effa', '#d8d0fb', '#393954'],
  terracotta: ['#241815', '#fff1df', '#f7b298', '#523a31'],
};

export const SCENE_CSS = `
.irie-scene{display:block;background:#141f24;color:#f1f5ea;padding:clamp(1.5rem,5vw,4rem);font:1rem/1.5 system-ui,sans-serif}
.irie-scene summary{display:list-item;cursor:pointer;font-size:1rem;font-weight:650;width:fit-content;min-height:44px;align-content:center}
.irie-scene summary:focus-visible{outline:2px solid currentColor;outline-offset:5px}
.irie-scene model-viewer{display:block;width:100%;height:clamp(20rem,58svh,38rem);background:radial-gradient(ellipse at 50% 65%,#657377,#1e2b30 70%);touch-action:pan-y}
.irie-scene p{margin:.65rem 0;color:#c6d0cb}
`;

export function WebsiteScene({ scene, poster }) {
  return h('details', { className: 'irie-scene' },
    h('summary', null, 'Explore in 3D'),
    h('model-viewer', { src: scene, poster: poster || undefined, alt: 'Interactive 3D study',
      'camera-controls': '', 'touch-action': 'pan-y', 'interaction-prompt': 'none', loading: 'lazy' }),
    h('p', null, 'Drag to rotate. Use the arrow keys when the viewer is focused.'));
}

export const CINEMATIC_CSS = `
.cine-site{--gutter:clamp(1.2rem,5.5vw,6rem);background:var(--cine-night);color:var(--cine-paper);font:1rem/1.58 system-ui,sans-serif;min-height:100vh}
.cine-site *, .cine-site *::before, .cine-site *::after{box-sizing:border-box}
.cine-site :is(h1,h2,h3,p,ul,figure,dl,dd){margin:0}
.cine-site a{color:inherit;text-decoration:none}
.cine-site a:focus-visible{outline:2px solid currentColor;outline-offset:5px}
.cine-header{position:relative;display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:1rem var(--gutter);min-height:4.75rem;z-index:1}
.cine-brand{font-size:clamp(1.03rem,1.5vw,1.33rem);font-weight:720;letter-spacing:-.035em}
.cine-nav,.cine-actions{display:flex;align-items:center;flex-wrap:wrap;gap:clamp(.6rem,2vw,1.65rem)}
.cine-nav{font-size:.86rem;justify-content:flex-end}
.cine-button{display:inline-flex;min-height:44px;align-items:center;gap:.8rem;padding:.65rem 1.18rem;background:var(--cine-accent);color:var(--cine-night)!important;font-size:.9rem;font-weight:650;border-radius:3px;line-height:1.25}
.cine-button{border:0;cursor:pointer}
.cine-button:hover{filter:brightness(1.11)}
.cine-hero{background:var(--cine-night);position:relative;--cine-progress:0}
.cine-hero[data-film]{min-height:146svh}
.cine-shot{position:relative;display:grid;align-items:end;min-height:82svh;isolation:isolate;overflow:hidden}
.cine-hero[data-film] .cine-shot{position:sticky;top:0;min-height:91svh}
.cine-shot-media{position:absolute;inset:0;z-index:-1;background:radial-gradient(ellipse at 80% 33%,var(--cine-line),var(--cine-night) 72%);overflow:hidden}
.cine-shot-media::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(8,16,20,.88),rgba(8,16,20,.31) 57%,transparent 87%),linear-gradient(0deg,rgba(8,16,20,.81),transparent 69%);pointer-events:none}
.cine-shot-media :is(img,video){display:block;width:100%;height:100%;position:absolute;inset:0;object-fit:cover;object-position:center;transform:scale(calc(1 + var(--cine-progress)*.07))}
.cine-shot-media video{visibility:hidden}
.cine-hero[data-playing] video{visibility:visible}
.cine-hero[data-shot="framed"] .cine-shot-media{inset:0 0 0 36%}
.cine-hero[data-shot="framed"] .cine-shot-media::after{background:linear-gradient(90deg,var(--cine-night),transparent 39%),linear-gradient(0deg,rgba(8,16,20,.8),transparent 65%)}
.cine-hero-copy{padding:clamp(3rem,7vw,7rem) var(--gutter);max-width:68rem;transform:translateY(calc(var(--cine-progress)*-.75rem))}
.cine-location{color:var(--cine-accent);font-size:.8rem;text-transform:uppercase;letter-spacing:.15em;font-weight:620;padding-bottom:1rem}
.cine-hero h1{font-size:clamp(3.1rem,8.1vw,8.8rem);letter-spacing:-.06em;word-spacing:.025em;line-height:.95;font-weight:650;max-width:12ch;text-wrap:balance;overflow-wrap:anywhere}
.cine-hero-copy .cine-intro{max-width:37ch;font-size:clamp(1rem,1.55vw,1.25rem);margin-top:1.4rem}
.cine-actions{margin-top:1.65rem}
.cine-visit-link{font-size:.88rem;font-weight:600;text-decoration:underline!important;text-underline-offset:.28em}
.cine-chapter{background:var(--cine-paper);color:var(--cine-night);padding:clamp(3.3rem,7vw,7rem) var(--gutter)}
.cine-chapter h2,.cine-body h2,.cine-close h2{font-size:clamp(2.4rem,6.3vw,5.7rem);letter-spacing:-.066em;line-height:.99;font-weight:610;max-width:16ch;text-wrap:balance;overflow-wrap:anywhere}
.cine-chapter>p{max-width:44ch;margin-top:1rem}
.cine-chapter-grid{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);gap:clamp(1.5rem,6vw,7rem);margin-top:clamp(2.25rem,5vw,5rem);align-items:start}
.cine-chapter-grid[data-no-photo]{grid-template-columns:1fr}
.cine-chapter-image{--cine-progress:0;position:sticky;top:9svh;aspect-ratio:1.22;min-height:20rem;max-height:77svh;background:var(--cine-night);overflow:hidden;color:var(--cine-paper)}
.cine-chapter-image img{width:100%;height:100%;object-fit:cover;object-position:calc(45% + var(--cine-progress)*12%) 50%;transform:scale(calc(1.02 + var(--cine-progress)*.12))}
.cine-chapter-image figcaption{position:absolute;left:0;right:0;bottom:0;padding:2rem 1rem 1rem;background:linear-gradient(0deg,rgba(8,16,20,.85),transparent);font-size:.84rem}
.cine-section-progress{position:absolute;bottom:0;left:0;height:3px;width:100%;transform:scaleX(var(--cine-progress));transform-origin:left;background:var(--cine-accent)}
.cine-services{padding:0;list-style:none}
.cine-services li{min-height:clamp(9rem,37svh,21rem);border-top:1px solid color-mix(in srgb,var(--cine-night),transparent 77%);display:grid;align-content:center;gap:.8rem;padding:1.2rem 0}
.cine-chapter-grid[data-no-photo] li{min-height:9rem}
.cine-services h3{font-size:clamp(1.8rem,3.7vw,3.55rem);font-weight:610;letter-spacing:-.055em;line-height:1.02;overflow-wrap:anywhere}
.cine-services p{max-width:34ch}
.cine-body{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,.7fr);gap:2rem 5vw;padding:clamp(3.5rem,9vw,9rem) var(--gutter);background:var(--cine-line)}
.cine-body p,.cine-close p{max-width:43ch}
.cine-body p{font-size:clamp(1.05rem,2.2vw,1.8rem);line-height:1.4}
.cine-close{padding:clamp(3.5rem,9vw,9rem) var(--gutter);display:grid;gap:1.3rem}
.cine-close .cine-button{width:fit-content}
.cine-footer{padding:1.3rem var(--gutter);border-top:1px solid var(--cine-line);font-size:.86rem}
@media(max-width:48rem){
 .cine-header{min-height:4.3rem;padding-block:.75rem}
 .cine-nav>a:not(.cine-button){display:none}
 .cine-nav .cine-button{white-space:nowrap;padding-inline:.68rem;gap:.45rem;font-size:.84rem}
 .cine-hero[data-film]{min-height:132svh}
 .cine-shot,.cine-hero[data-film] .cine-shot{min-height:86svh}
 .cine-hero[data-shot="framed"] .cine-shot-media{inset:0}
 .cine-shot-media::after,.cine-hero[data-shot="framed"] .cine-shot-media::after{background:linear-gradient(0deg,rgba(8,16,20,.96),rgba(8,16,20,.3) 68%,rgba(8,16,20,.13))}
 .cine-shot-media :is(img,video){object-position:57% center}
 .cine-hero-copy{padding-bottom:2.9rem}
 .cine-hero h1{font-size:clamp(2.8rem,12vw,4.4rem);letter-spacing:-.062em}
 .cine-chapter-grid,.cine-body{grid-template-columns:1fr}
 .cine-chapter-image{top:0;aspect-ratio:1.95;min-height:0;max-height:31svh;z-index:1}
 .cine-services li{min-height:clamp(9rem,27svh,13rem)}
}
@media(prefers-reduced-motion:reduce){
 .cine-hero[data-film]{min-height:0}
 .cine-hero[data-film] .cine-shot,.cine-chapter-image{position:relative;top:0}
 .cine-hero-copy,.cine-shot-media :is(img,video),.cine-chapter-image img{transform:none}
 .cine-shot-media video,.cine-section-progress{display:none}
 .cine-services li{min-height:0;padding-block:1.35rem}
}
${SCENE_CSS}
${CINEMATIC_STORY_CSS}`;

export function startCinematicMotion(root) {
  if (!root || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const hero = root.querySelector('.cine-hero');
  const video = hero.querySelector('video');
  const chapter = root.querySelector('.cine-chapter-grid');
  const plate = chapter?.querySelector('.cine-chapter-image');
  const caption = plate?.querySelector('figcaption span');
  const storyShots = root.querySelectorAll('[data-story-motion]');
  const services = plate ? [...chapter.querySelectorAll('.cine-services li')] : [];
  let queued = 0;
  const clamp = (value) => Math.min(1, Math.max(0, value));
  function update() {
    queued = 0;
    const height = window.innerHeight;
    const rect = hero.getBoundingClientRect();
    if (rect.bottom >= 0 && rect.top <= height) {
      const progress = clamp(-rect.top / Math.max(rect.height - height * .9, height * .25));
      hero.style.setProperty('--cine-progress', progress.toFixed(3));
      if (video?.readyState >= 2 && Number.isFinite(video.duration)) {
        hero.dataset.playing = '';
        const time = progress * Math.max(0, video.duration - .06);
        if (Math.abs(video.currentTime - time) > .045 && !video.seeking) video.currentTime = time;
      }
    }
    for (const shot of storyShots) {
      const bounds = shot.getBoundingClientRect();
      const progress = clamp((height - bounds.top) / Math.max(height, bounds.height));
      shot.style.setProperty('--story-progress', Math.max(.08, progress).toFixed(3));
    }
    if (plate) {
      const bounds = chapter.getBoundingClientRect();
      const progress = clamp((height * .28 - bounds.top) / Math.max(bounds.height - plate.clientHeight, 1));
      plate.style.setProperty('--cine-progress', progress.toFixed(3));
      let active = services[0];
      for (const item of services) {
        if (item.getBoundingClientRect().top <= height * .57) active = item;
      }
      if (active && caption.textContent !== active.dataset.service) caption.textContent = active.dataset.service;
    }
  }
  function queue() { if (!queued) queued = requestAnimationFrame(update); }
  function filmFailed() {
    delete hero.dataset.playing;
    delete hero.dataset.film;
    queue();
  }
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  video?.addEventListener('loadeddata', queue);
  video?.addEventListener('seeked', queue);
  video?.addEventListener('error', filmFailed);
  if (video && video.getAttribute('src') !== video.dataset.src) {
    delete hero.dataset.playing;
    hero.dataset.film = '';
    video.src = video.dataset.src;
  }
  queue();
  return () => {
    cancelAnimationFrame(queued);
    removeEventListener('scroll', queue);
    removeEventListener('resize', queue);
    video?.removeEventListener('loadeddata', queue);
    video?.removeEventListener('seeked', queue);
    video?.removeEventListener('error', filmFailed);
  };
}

export const cinematicScript = `(${startCinematicMotion.toString()})(document.querySelector('.cine-site'));`;

export function CinematicPage({ site, includeStyles = true, onTalk }) {
  const design = site.design;
  const business = design.business;
  const root = useRef(null);
  const photo = heroPhoto(site.media?.image || business.photo);
  const chapterPhoto = heroPhoto(business.photo) || photo;
  const video = heroVideo(site.media?.video);
  const scene = heroScene(site.media?.scene);
  const services = design.serviceDetails || (business.services || []).map(name => ({ name }));
  const story = design.story;
  const serviceSection = site.sections.find(section => section.type === 'services');
  const otherSections = site.sections.filter(section => section.type !== 'services');
  const [night, paper, accent, line] = palettes[story?.palette || design.cinematic.palette] || palettes.tidal;
  const phone = String(business.phone || '').replace(/[^+\d]/g, '');
  const booking = /^https:\/\//i.test(site.booking || '') ? site.booking : null;
  const showCity = business.city && !design.headline.toLowerCase().includes(business.city.split(',')[0].trim().toLowerCase());
  const action = booking ? (design.action || 'Book a visit') : phone ? 'Call us' : 'Explore services';
  const actionHref = booking || (phone ? `tel:${phone}` : (story || serviceSection) ? '#services' : '#contact');
  const cta = () => h('a', { className: 'cine-button', href: actionHref }, action, h('span', { 'aria-hidden': true }, '↗'));
  useEffect(() => startCinematicMotion(root.current), [photo, chapterPhoto, video, story]);
  return h('div', { className: 'cine-site', ref: root, style: {
    '--cine-night': night, '--cine-paper': paper, '--cine-accent': accent, '--cine-line': line,
  } },
  includeStyles && h('style', null, CINEMATIC_CSS),
  h('header', { className: 'cine-header' },
    h('a', { className: 'cine-brand', href: '#top' }, business.name),
    h('nav', { className: 'cine-nav', 'aria-label': 'Website' },
      (story || serviceSection) && h('a', { href: '#services' }, 'Services'),
      (booking || phone) && cta())),
  h('main', { id: 'top' },
    h('section', { className: 'cine-hero', 'data-film': video ? '' : undefined, 'data-shot': design.cinematic.shot },
      h('div', { className: 'cine-shot' },
        h('div', { className: 'cine-shot-media', 'aria-hidden': true },
          photo && h('img', { src: photo, alt: '', fetchPriority: 'high' }),
          video && h('video', { 'data-src': video, poster: photo || undefined, muted: true, playsInline: true, preload: 'auto' })),
        h('div', { className: 'cine-hero-copy' },
          showCity && h('p', { className: 'cine-location' }, business.city),
          h('h1', null, design.headline),
          h('p', { className: 'cine-intro' }, story?.heroIntro || design.intro),
          h('div', { className: 'cine-actions' },
            onTalk ? h('button', { type: 'button', className: 'cine-button', 'data-mia-hero': '', onClick: onTalk }, 'Talk to Mia') : cta(),
            onTalk && booking
              ? h('a', { className: 'cine-visit-link', href: booking }, action)
              : (story || serviceSection) && (booking || phone) && h('a', { className: 'cine-visit-link', href: '#services' }, 'Explore services ↓'))))),
    story ? h(CinematicStory, { story, renderScene: () => scene && h(WebsiteScene, { scene }), renderAction: cta })
      : h(Fragment, null,
    serviceSection && h('section', { className: 'cine-chapter', id: 'services' },
      h('h2', null, serviceSection.heading),
      serviceSection.body && h('p', null, serviceSection.body),
      h('div', { className: 'cine-chapter-grid', 'data-no-photo': chapterPhoto ? undefined : '' },
        chapterPhoto && h('figure', { className: 'cine-chapter-image', 'aria-hidden': true },
          h('img', { src: chapterPhoto, alt: '', loading: 'lazy' }),
          h('figcaption', null, h('span', null, services[0]?.name), h('i', { className: 'cine-section-progress' }))),
        h('ul', { className: 'cine-services' }, services.map(({ name, detail }) =>
          h('li', { key: name, 'data-service': name }, h('h3', null, name), detail && h('p', null, detail)))))),
    scene && h(WebsiteScene, { scene }),
    ...otherSections.map(section => h('section', { key: section.type, id: section.type === 'visit' ? 'contact' : section.type,
      className: section.type === 'visit' ? 'cine-close' : 'cine-body' },
    h('h2', null, section.heading), section.body && h('p', null, section.body),
    section.type === 'visit' && (booking || phone) && cta())))),
  h(SitePresentation, {site}),
  includeStyles && h(SiteRiseCalendar, { site }),
  h('footer', { className: 'cine-footer' }, business.name));
}
