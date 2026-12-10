import { createElement as h } from 'react';
import { TripWalkthrough, TRIP_WALKTHROUGH_CSS } from './tripWalkthrough.js';
import { heroPhoto } from './heroMedia.js';

const plain = (value, max) => typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').slice(0, max) : '';

export function normalizeStory(value, photoFor = heroPhoto, copy = plain) {
  const article = (input) => {
    const heading = copy(input?.heading, 90);
    const body = copy(input?.body, 420);
    return heading && body ? { heading, body } : null;
  };
  const photo = (input) => {
    const src = photoFor(input?.src);
    const alt = plain(input?.alt, 150);
    return src && alt ? { src, alt, caption: plain(input.caption, 110) } : null;
  };
  const proofUrl = typeof value?.review?.url === 'string' ? URL.parse(value.review.url) : null;
  const quote = plain(value?.review?.quote, 240);
  const attribution = plain(value?.review?.attribution, 100);
  const review = quote && attribution && proofUrl?.protocol === 'https:' && !proofUrl.username && !proofUrl.password
    ? { quote, attribution, url: proofUrl.href } : null;
  const walkthrough = article(value?.walkthrough);
  const examples = Array.isArray(value?.walkthrough?.examples) ? value.walkthrough.examples.slice(0, 3).map(input => {
    const label = copy(input?.label, 24);
    const from = copy(input?.from, 12);
    const to = copy(input?.to, 12);
    const route = copy(input?.route, 120);
    const steps = Array.isArray(input?.steps) ? input.steps.slice(0, 3).map(article).filter(Boolean) : [];
    return label && from && to && route && steps.length ? { label, from, to, route, steps } : null;
  }).filter(Boolean) : [];
  const opening = article(value?.opening);
  const directory = article(value?.directory);
  const closing = article(value?.closing);
  const fleet = article(value?.fleet);
  const details = Array.isArray(value?.opening?.details) ? value.opening.details.slice(0, 3).map(article).filter(Boolean) : [];
  const destinations = Array.isArray(value?.directory?.destinations) ? value.directory.destinations.slice(0, 5)
    .map(item => ({ code: copy(item?.code, 12), name: copy(item?.name, 65) })).filter(item => item.name) : [];
  const continues = Array.isArray(value?.continues) ? value.continues.slice(0, 3).map(article).filter(Boolean) : [];
  if (!opening || !directory || !closing || !(destinations.length || continues.length)) return null;
  return {
    ...(value.palette === 'harbor' ? { palette: 'harbor' } : {}),
    heroIntro: copy(value.heroIntro, 260),
    opening: { ...opening, photo: photo(value.opening.photo), details },
    directory: { ...directory, destinations },
    continues,
    walkthrough: walkthrough && examples.length > 1 ? { ...walkthrough, examples } : null,
    review,
    fleet: fleet ? { ...fleet, photo: photo(value.fleet.photo) } : null,
    closing,
  };
}

export const CINEMATIC_STORY_CSS = `
.story-section{padding:clamp(3rem,6.8vw,7.5rem) var(--gutter)}
.story-section h2{font-size:clamp(2.55rem,5.5vw,6.35rem);line-height:.98;letter-spacing:-.054em;max-width:14ch;text-wrap:balance}
.story-section h3{font-size:clamp(1.4rem,2.6vw,2.65rem);line-height:1.07;letter-spacing:-.039em;text-wrap:balance}
.story-section p{font-size:clamp(1rem,1.35vw,1.2rem);max-width:44ch}
.story-copy{display:grid;gap:1.16rem;align-content:start}
.story-opening{background:var(--cine-paper);color:var(--cine-night);display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);grid-template-areas:'intro portrait' 'details portrait';align-items:start;gap:1.5rem clamp(2rem,7vw,8rem)}
.story-opening .story-copy{grid-area:intro;align-self:end}
.story-opening:not(:has(.story-portrait)){grid-template-columns:1fr;grid-template-areas:'intro' 'details'}
.story-fleet .story-copy:only-child{grid-column:1/-1}
.story-portrait{grid-area:portrait;align-self:center;position:relative;isolation:isolate;max-width:38rem;justify-self:end;width:100%;overflow:hidden;background:var(--cine-line)}
.story-portrait img{display:block;width:100%;aspect-ratio:1.04;object-fit:cover;transform:scale(calc(1.02 + var(--story-progress,0)*.055))}
.story-portrait figcaption{position:absolute;inset:auto 0 0;padding:2rem 1.1rem .85rem;color:#fff;background:linear-gradient(transparent,rgba(0,0,0,.82));font-size:.88rem}
.story-opening .story-details{grid-area:details;list-style:none;padding:0;margin:0;max-width:34rem}
.story-details li{padding-block:1.1rem;border-top:1px solid color-mix(in srgb,var(--cine-night) 26%,transparent)}
.story-details h3{font-size:1.12rem;letter-spacing:-.014em;margin-bottom:.34rem}
.story-details p{font-size:1rem}
.story-routes{background:var(--cine-accent);color:var(--cine-night)}
.story-route-top{display:flex;justify-content:space-between;align-items:end;gap:1.3rem 4rem;flex-wrap:wrap}
.story-route-top h2{max-width:16ch}
.story-route-top p{padding-bottom:.18rem}
.story-routes .story-stops{padding:0;list-style:none;margin:clamp(1.55rem,3.9vw,3.8rem) 0 0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1px;background:color-mix(in srgb,var(--cine-night) 30%,var(--cine-accent))}
.story-stops li{background:var(--cine-accent);padding:clamp(.9rem,2.7vw,2.45rem);border-block:1px solid color-mix(in srgb,var(--cine-night) 28%,transparent);display:grid;gap:.75rem}
.story-code{font-size:clamp(2.2rem,8vw,8.35rem);font-weight:700;line-height:.9;letter-spacing:-.095em;white-space:nowrap}
.story-stops[data-cities]{grid-template-columns:repeat(4,minmax(0,1fr))}
.story-stops[data-cities] li{height:100%;align-content:center}
.story-stops[data-cities] span{font-size:clamp(1.05rem,2.1vw,2.3rem);font-weight:670;line-height:1.08;letter-spacing:-.026em}
.story-stops li:only-child{grid-column:1/-1}
.story-stops span:last-child{font-size:clamp(.78rem,1.4vw,1.12rem);align-self:end}
.story-routes .story-rule{height:3px;background:var(--cine-night);transform:scaleX(var(--story-progress,1));transform-origin:left}
.story-continues{padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));color:var(--cine-paper);background:var(--cine-night)}
.story-continues article{padding:clamp(2.6rem,6vw,6.75rem) var(--gutter);display:grid;gap:1.1rem;align-content:start}
.story-continues article:nth-child(2n){background:var(--cine-line)}
.story-continues article:last-child:nth-child(odd){grid-column:1/-1}
.story-continues h2{font-size:clamp(2.15rem,4vw,4.9rem);max-width:13ch}
.story-fleet{display:grid;grid-template-columns:minmax(0,1.18fr) minmax(0,.82fr);align-items:center;gap:1.8rem 4vw;background:var(--cine-paper);color:var(--cine-night)}
.story-fleet figure{background:#fff;padding:clamp(.85rem,2vw,1.9rem)}
.story-fleet figure img{display:block;width:100%;max-height:31rem;object-fit:contain}
.story-fleet figcaption{margin-top:.8rem;font-size:.87rem;color:var(--cine-line)}
.story-fleet h2{font-size:clamp(2rem,3.9vw,4.85rem)}
.story-fleet .irie-scene{padding:0;background:transparent;color:inherit}
.story-fleet .irie-scene summary{padding-inline:.8rem;border:1px solid currentColor}
.story-fleet .irie-scene model-viewer{margin-top:1rem}
.story-fleet .irie-scene p{color:var(--cine-line)}
.story-proof{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,.8fr);gap:1.35rem 4vw;align-items:end;background:var(--cine-accent);color:var(--cine-night)}
.story-proof blockquote{margin:0;font-size:clamp(1.6rem,3.6vw,3.9rem);font-weight:560;line-height:1.09;letter-spacing:-.044em;max-width:21ch}
.story-proof a{text-decoration:underline;text-underline-offset:.25em;min-height:44px;align-content:center;justify-self:start}
.story-closing{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);align-items:center;gap:1.6rem 4vw;background:var(--cine-line);color:var(--cine-paper)}
.story-closing .cine-button{justify-self:start;margin-top:.15rem}
@media(max-width:48rem){
 .story-opening,.story-fleet,.story-closing,.story-continues,.story-proof{grid-template-columns:1fr}
 .story-opening{grid-template-areas:'intro' 'portrait' 'details'}
 .story-portrait{justify-self:start;max-width:none}
 .story-stops li{padding-inline:clamp(.65rem,3vw,1.9rem)}
 .story-stops[data-cities]{grid-template-columns:repeat(2,minmax(0,1fr))}
 .story-code{font-size:clamp(1.9rem,10.5vw,4.5rem)}
}
@media(prefers-reduced-motion:reduce){
 .story-portrait img,.story-routes .story-rule{transform:none}
}
${TRIP_WALKTHROUGH_CSS}`;

function storyPhoto(photo, className) {
  if (!photo) return null;
  return h('figure', { className, 'data-story-motion': className ? '' : undefined },
    h('img', { src: photo.src, alt: photo.alt, loading: 'lazy', decoding: 'async' }),
    photo.caption && h('figcaption', null, photo.caption));
}

export function CinematicStory({ story, renderScene, renderAction }) {
  const { opening, directory, continues, fleet, closing, walkthrough, review } = story;
  return h('div', { className: 'cine-story' },
    h('section', { className: 'story-section story-opening' },
      h('div', { className: 'story-copy' },
        h('h2', null, opening.heading),
        h('p', null, opening.body)),
      storyPhoto(opening.photo, 'story-portrait'),
      opening.details.length > 0 && h('ul', { className: 'story-details' }, opening.details.map(({ heading, body }) =>
        h('li', { key: heading }, h('h3', null, heading), h('p', null, body))))),
    walkthrough && h(TripWalkthrough, { walkthrough }),
    h('section', { className: 'story-section story-routes', id: 'services', 'data-story-motion': '' },
      h('div', { className: 'story-route-top' }, h('h2', null, directory.heading), h('p', null, directory.body)),
      directory.destinations.length > 0 && h('ul', { className: 'story-stops', 'data-cities': directory.destinations.every(item => !item.code) ? '' : undefined },
        directory.destinations.map(({ code, name }) =>
          h('li', { key: name }, code && h('span', { className: 'story-code' }, code), h('span', null, name)))),
      h('div', { className: 'story-rule', 'aria-hidden': true })),
    continues.length > 0 && h('div', { className: 'story-section story-continues' }, continues.map(({ heading, body }) =>
      h('article', { key: heading }, h('h2', null, heading), h('p', null, body)))),
    fleet?.heading ? h('section', { className: 'story-section story-fleet' },
      storyPhoto(fleet.photo),
      h('div', { className: 'story-copy' }, h('h2', null, fleet.heading), h('p', null, fleet.body), renderScene())) : renderScene(),
    review && h('figure', { className: 'story-section story-proof' },
      h('blockquote', { cite: review.url }, '“', review.quote, '”'),
      h('figcaption', { className: 'story-copy' },
        h('p', null, review.attribution),
        h('a', { href: review.url }, 'Read rider reviews ↗'))),
    h('section', { className: 'story-section story-closing', id: 'contact' },
      h('h2', null, closing.heading),
      h('div', { className: 'story-copy' }, h('p', null, closing.body), renderAction())));
}
