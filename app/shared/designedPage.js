import { orderedSections, menuLinks } from './pageOutline.js';
import {Showcase,SHOWCASE_CSS} from './projectShowcase.js';
import {opening,useOpening,OPENING_CSS} from './catalogOpenings.js';
import { artCss } from './layoutTree.js';
import { brandBoardCss } from './brandBoard.js';
import { componentCss, renderPiece } from './components.js';
import { directionCss } from './artDirection.js';
import { Plans, Collection, CatalogSteps, CATALOG_CSS } from './catalogBlocks.js';
import { templateById } from './templates.js';
import { heroPhoto, heroVideo, playHeroVideo } from './heroMedia.js';
import { createElement as h, Fragment } from 'react';
import { SiteRiseCalendar } from './riseCalendarView.js';
import { SitePresentation } from './sitePresentation.js';
import {approvedGuide,guideStyle,guideCSS} from './importedGuide.js';
import { scratchComposition, usesCatalogGuide } from './getDesignBuildPlan.js';
import { ScratchOpening, ScratchOfferings, ScratchGuide, ScratchNextStep, SCRATCH_COMPOSITION_CSS } from './scratchComposition.js';
import { visitorNextStep, nextStepId } from './visitorNextStep.js';
import { libraryPaths } from './photoLibrary.js';
import { hasRideJourney, ridePhotos } from './rideJourneyData.js';
import { RideMap, RideFleet, RideCruise, RideEstimator, RideStory, RideReviews, RideContact, RideJourneyControls } from './rideJourney.js';
import { RIDE_JOURNEY_CSS } from './rideJourneyStyle.js';

const palettes = {
  ink: ['#f2efe7', '#21251f', '#293d33', '#fff9e9', '#d6d2c7'],
  coast: ['#edf6f5', '#142d39', '#153f51', '#f3fbfb', '#c4d9dc'],
  grove: ['#f3efe1', '#283726', '#34482f', '#fffaee', '#d7d4c3'],
  clay: ['#fbefe3', '#38251d', '#713d2a', '#fef4e9', '#e5cdbb'],
  wine: ['#f8eff2', '#36232d', '#64354c', '#fff6f9', '#dfcad4'],
  slate: ['#f1f3f8', '#242936', '#303e62', '#f8faff', '#ccd1dd'],
  midnight: ['#161e29', '#edf3f7', '#233a52', '#fffaf0', '#4d5e70'],
  launch: ['#10151d', '#f6f2e8', '#27394c', '#e7ff99', '#3e4b58'],
};

export const DESIGNED_PAGE_CSS = `
@media(max-width:480px){
 .designed-site[data-long-word] :is(.designed-hero,[data-piece=hero]) h1{font-size:clamp(2rem,8.8vw,3.25rem)!important}
}

.designed-site{--page-wrap:min(calc(100% - 3rem),75rem);--face:system-ui,sans-serif;min-height:100vh;background:var(--paper);color:var(--ink);font:16px/1.55 system-ui,sans-serif;overflow:clip}
.designed-site[data-type="serif"]{--face:Georgia,'Times New Roman',serif}
.designed-site *{box-sizing:border-box}
.designed-site a{color:inherit;text-decoration:none}
.designed-site a:focus-visible{outline:2px solid currentColor;outline-offset:4px}
.designed-site :is(h1,h2,h3,p,figure,ul,dl,dd){margin:0}
.designed-wrap{width:var(--page-wrap);margin-inline:auto}
.designed-nav{min-height:5rem;display:flex;align-items:center;justify-content:space-between;gap:1rem;border-bottom:1px solid var(--line);padding-block:.8rem}
.designed-brand{font-family:var(--face);font-size:clamp(1.2rem,2.2vw,1.65rem);line-height:1.2;font-weight:600;overflow-wrap:anywhere}
.designed-nav nav{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:.55rem clamp(.6rem,3vw,2rem);font-size:.86rem}
.designed-nav nav a:hover,.designed-contact a:hover{text-decoration:underline;text-underline-offset:.22em}
.designed-hero{margin-block:clamp(1rem,4vw,3.75rem) 0;display:grid;grid-template-columns:1.05fr .95fr;background:var(--accent);color:var(--accent-ink);isolation:isolate;position:relative;overflow:hidden}
.designed-hero .paint-sample{position:absolute;right:.65rem;bottom:.65rem;z-index:2;margin:0;padding:.32rem .5rem;border-radius:.2rem;background:#fff9f0;color:#291b16;font:500 .7rem/1.25 system-ui,sans-serif}
.designed-hero[data-layout="type"]{grid-template-columns:1fr;min-height:min(35rem,75svh)}
.designed-hero[data-layout="poster"]{grid-template-columns:1fr}
.designed-hero[data-layout="poster"] .designed-hero-media{order:-1;min-height:0;aspect-ratio:2.15/1}
.designed-hero-copy{padding:clamp(2rem,6vw,6.5rem) clamp(1.5rem,5vw,5rem);align-self:end;position:relative;z-index:1}
.designed-hero h1{font:500 clamp(3rem,7.1vw,6.5rem)/.98 var(--face);max-width:16ch;letter-spacing:-.04em;text-wrap:balance;overflow-wrap:anywhere}
.designed-hero[data-layout="split"] h1{font-size:clamp(2.65rem,5.35vw,5.3rem)}
.designed-hero p{font-size:clamp(1rem,1.6vw,1.17rem);max-width:42ch;margin-top:1.4rem}
.designed-hero-media{min-height:32rem;position:relative;overflow:hidden}
.designed-hero-media :is(img,video){position:absolute;inset:0;height:100%;width:100%;display:block;object-fit:cover;object-position:center}
.designed-cta{display:inline-flex;align-items:center;min-height:2.85rem;font-size:.88rem;font-weight:600;padding:.65rem 1rem;background:var(--accent-ink);color:var(--accent)!important;margin-top:1.65rem;border-radius:.25rem}
.designed-cta:hover{text-decoration:underline;text-underline-offset:.2em}
.designed-section{padding-block:clamp(3.5rem,9vw,8rem);border-bottom:1px solid var(--line);display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:clamp(1.5rem,7vw,7rem);scroll-margin-top:1rem}
.designed-section h2{font:500 clamp(2.25rem,5vw,4.5rem)/1 var(--face);letter-spacing:-.035em;overflow-wrap:anywhere}
.designed-section h2+p{margin-top:1rem;max-width:40ch}
.designed-copy{max-width:60ch;overflow-wrap:anywhere}
.designed-services{list-style:none;padding:0}
.designed-services li{padding:1.1rem 0;border-top:1px solid var(--line);font:500 clamp(1.25rem,2.3vw,1.85rem)/1.25 var(--face);overflow-wrap:anywhere}
.designed-contact{display:grid;grid-template-columns:auto 1fr;gap:.7rem 1.3rem;align-content:start;overflow-wrap:anywhere}
.designed-contact dt{font-weight:650}
.designed-foot{padding-block:2rem 3rem;display:flex;justify-content:space-between;gap:1rem;flex-wrap:wrap;font-size:.88rem}
.designed-site[data-level="2"] .designed-hero-copy,.designed-site[data-level="3"] .designed-hero-copy{animation:designed-enter .65s cubic-bezier(.16,1,.3,1) both}
@keyframes designed-enter{from{transform:translateY(18px);opacity:.4}to{transform:translateY(0);opacity:1}}
@keyframes designed-camera{from{transform:scale(1.15) translate3d(1%,3%,0)}to{transform:scale(1.03) translate3d(0,0,0)}}
@keyframes designed-reveal{from{clip-path:inset(0 0 17% 0);transform:translateY(34px);opacity:.68}to{clip-path:inset(0);transform:translateY(0);opacity:1}}
.designed-site[data-level="3"] .designed-hero-media img{animation:designed-camera 2.2s cubic-bezier(.16,1,.3,1) both}
@supports(animation-timeline:view()){
  .designed-site:is([data-level="2"],[data-level="3"]) .designed-section{animation:designed-enter linear both;animation-timeline:view();animation-range:entry 5% entry 60%}
  .designed-site[data-level="3"] .designed-section{animation-name:designed-reveal;animation-range:entry 5% entry 83%}
  .designed-site[data-level="3"] .designed-hero-media img{animation:designed-camera linear both;animation-timeline:view();animation-range:cover 0% exit 100%}
}
@media(max-width:45rem){
  .designed-site{--page-wrap:calc(100% - 2rem)}
  .designed-nav{min-height:4rem;align-items:flex-start}
  .designed-nav nav{font-size:.79rem}
  .designed-hero,.designed-section{grid-template-columns:1fr}
  .designed-hero[data-layout="type"]{min-height:27rem}
  .designed-hero h1,.designed-hero[data-layout="split"] h1{font-size:clamp(2.75rem,11vw,4.3rem)}
  .designed-hero-media{min-height:0;aspect-ratio:1.18/1}
  .designed-hero[data-layout="poster"] .designed-hero-media{aspect-ratio:1.38/1}
  .designed-contact{gap:.55rem .9rem}
}
@media(prefers-reduced-motion:reduce){.designed-site *{animation:none!important;transition:none!important}}

.designed-site[data-edition="studio"]{--page-wrap:min(calc(100% - 4rem),85rem)}
.designed-site[data-edition="studio"] .designed-nav{min-height:5.6rem;border:0}
.designed-site[data-edition="studio"] .designed-hero{margin-top:0}
.designed-site[data-edition="studio"] .designed-hero-copy{padding:clamp(2rem,5vw,5.5rem)}
.designed-site[data-edition="studio"] .designed-hero[data-layout="type"]{width:100%;min-height:clamp(26rem,62svh,44rem);align-items:center}
.designed-site[data-edition="studio"] .designed-hero[data-layout="type"] .designed-hero-copy{width:var(--page-wrap);margin:auto;padding-inline:0}
.designed-hero[data-layout="cover"]{width:100%;min-height:clamp(31rem,78svh,55rem);grid-template-columns:1fr;color:#fff}
.designed-hero[data-layout="cover"] .designed-hero-media{position:absolute;inset:0}
.designed-hero[data-layout="cover"] .designed-hero-media::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(7,17,23,.86),rgba(7,17,23,.4) 55%,rgba(7,17,23,0) 85%),linear-gradient(0deg,rgba(7,17,23,.56),transparent 50%)}
.designed-site[data-edition="studio"] .designed-hero[data-layout="cover"] .designed-hero-copy{width:var(--page-wrap);margin-inline:auto;padding-inline:0}
.designed-hero[data-layout="cover"] .designed-hero-media :is(img,video){object-position:center 40%}
.designed-hero[data-layout="cover"] h1{max-width:17ch}
.designed-site[data-edition="studio"] .designed-cta{border-radius:0;padding-inline:1.25rem;min-height:3.15rem}
.designed-book-nav{font-weight:700;text-decoration:underline!important;text-underline-offset:.25em}
.designed-site[data-edition="studio"] .designed-section{padding-block:clamp(3.2rem,7vw,7.1rem)}
.designed-site[data-edition="studio"] .designed-section[data-variant="tiles"],
.designed-site[data-edition="studio"] .designed-section[data-variant="feature"]{grid-template-columns:1fr;gap:clamp(1.6rem,5vw,3.7rem)}
.designed-section[data-variant="tiles"] .designed-services,.designed-section[data-variant="feature"] .designed-services{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1px;background:var(--line);border:1px solid var(--line)}
.designed-section[data-variant="tiles"] .designed-services li,.designed-section[data-variant="feature"] .designed-services li{padding:clamp(1.2rem,3vw,2.25rem);border:0;background:var(--paper)}
.designed-section[data-variant="feature"] .designed-services li:first-child{grid-column:span 2;background:var(--accent);color:var(--accent-ink)}
.designed-services p{font:normal .91rem/1.5 system-ui,sans-serif;margin-top:.65rem;max-width:31ch}
.designed-site[data-edition="studio"] .designed-section#about{display:block;max-width:61rem;margin-inline:auto}
.designed-site[data-edition="studio"] .designed-section#about > .designed-copy{font:450 clamp(1.55rem,3vw,2.8rem)/1.3 var(--face);max-width:32ch;margin-top:1.2rem}
.designed-site[data-edition="studio"] .designed-section#visit{background:var(--accent);color:var(--accent-ink);padding:clamp(2rem,5vw,5rem);margin-block:clamp(2rem,5vw,4rem);border:0}
@supports(animation-timeline:view()){
 .designed-site[data-edition="studio"]:is([data-level="2"],[data-level="3"]) .designed-section{animation:none}
 .designed-site[data-edition="studio"]:is([data-level="2"],[data-level="3"]) .designed-services li{animation:designed-enter linear both;animation-timeline:view();animation-range:entry 2% entry 80%}
 .designed-site[data-edition="studio"][data-level="3"] .designed-services li{animation-name:designed-reveal}
}
@media(max-width:45rem){
 .designed-site[data-edition="studio"]{--page-wrap:calc(100% - 2rem)}
 .designed-site[data-edition="studio"] .designed-nav{min-height:4.5rem;display:grid;gap:.55rem;justify-content:stretch}
 .designed-site[data-edition="studio"] .designed-nav nav{justify-content:flex-start}
 .designed-site[data-edition="studio"] .designed-hero-copy{padding:2rem 1.25rem}
 .designed-site[data-edition="studio"] .designed-hero[data-layout="cover"]{min-height:35rem}
 .designed-hero[data-layout="cover"] .designed-hero-media{aspect-ratio:auto;height:100%}
 .designed-hero[data-layout="cover"] .designed-hero-media::after{background:linear-gradient(0deg,rgba(7,17,23,.94),rgba(7,17,23,.68) 45%,rgba(7,17,23,.05) 85%)}
 .designed-section[data-variant="tiles"] .designed-services,.designed-section[data-variant="feature"] .designed-services{grid-template-columns:1fr}
 .designed-section[data-variant="feature"] .designed-services li:first-child{grid-column:auto}
}

.designed-site[data-template="launch"]{--page-wrap:min(calc(100% - 4.5rem),82rem);background:var(--paper)}
.designed-site[data-template="launch"] .designed-nav{min-height:4.7rem;border:0}
.designed-site[data-template="launch"] .designed-brand{display:inline-flex;align-items:center;gap:.7rem;font-weight:730;letter-spacing:-.035em}
.designed-site[data-template="launch"] .designed-brand::before{content:"";width:.6rem;height:.6rem;background:var(--accent-ink);border-radius:50%;flex:none}
.designed-site[data-template="launch"] .designed-nav nav{gap:clamp(.75rem,2.8vw,2rem)}
.designed-site[data-template="launch"] .designed-nav nav a{color:#dce4ed;font-size:.82rem}
.designed-hero[data-layout="launch"]{display:grid;grid-template-columns:1fr;width:100%;min-height:clamp(35rem,75vh,57rem);margin:0;background:#151f30;color:var(--ink);isolation:isolate}
.designed-hero[data-layout="launch"] .designed-hero-media{position:absolute;inset:0;min-height:0;height:100%;aspect-ratio:auto;z-index:-1}
.designed-hero[data-layout="launch"] .designed-hero-media :is(img,video){object-position:70% 50%}
.designed-hero[data-layout="launch"] .designed-hero-media::after{position:absolute;inset:0;content:"";background:linear-gradient(90deg,rgba(12,17,29,.94),rgba(12,17,29,.77) 30%,rgba(12,17,29,.2) 59%,transparent 82%),linear-gradient(0deg,rgba(12,17,29,.65),transparent 50%)}
.designed-hero[data-layout="launch"] .designed-hero-copy{width:var(--page-wrap);margin:auto auto clamp(2.75rem,7vw,6rem);padding:clamp(3rem,8vw,8rem) 0 0;align-self:end}
.designed-hero[data-layout="launch"] h1{max-width:11ch;font-size:clamp(4rem,8.1vw,8rem);font-weight:720;line-height:.91;letter-spacing:-.039em;text-wrap:balance}
.designed-hero[data-layout="launch"] p{max-width:34ch;color:#e3e7eb}
.designed-site[data-template="launch"] .designed-cta{border-radius:0;min-height:3rem;align-items:center;gap:.65rem;background:var(--accent-ink);color:#182012!important}
.designed-site[data-template="launch"] .designed-cta::after{content:"↗";font-size:1.05rem}
.designed-site[data-template="launch"] .designed-section{gap:clamp(1.75rem,5vw,5rem)}
.designed-site[data-template="launch"] .designed-section h2{font-weight:665;letter-spacing:-.034em}
.designed-site[data-template="launch"] .designed-copy{color:#d0dae4}
.designed-site[data-template="launch"] .designed-chapter#about{display:grid;max-width:none;grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);align-items:center}
.designed-chapter-media{margin:0;min-width:0}
.designed-chapter-media img{width:100%;aspect-ratio:16/11;display:block;object-fit:cover;object-position:60% 55%}
.designed-chapter-copy h2{max-width:13ch}
.designed-section[data-variant="numbered"]{grid-template-columns:minmax(0,.7fr) minmax(0,1.3fr)}
.designed-section[data-variant="numbered"] .designed-services{counter-reset:capability}
.designed-section[data-variant="numbered"] .designed-services li{display:grid;grid-template-columns:2.55rem minmax(0,1fr);gap:.35rem .8rem;padding:1.55rem .2rem;counter-increment:capability;font-weight:650;font-size:clamp(1.2rem,3vw,1.75rem)}
.designed-section[data-variant="numbered"] .designed-services li::before{grid-row:1/3;content:counter(capability,decimal-leading-zero);color:inherit;font:500 .78rem/2.25 ui-monospace,monospace;letter-spacing:.08em}
.designed-section[data-variant="numbered"] .designed-services p{grid-column:2;margin:0;color:inherit}
.designed-site[data-template="launch"]:not([data-direction]) .designed-section[data-variant="numbered"] .designed-services li::before{color:var(--accent-ink)}
.designed-site[data-template="launch"]:not([data-direction]) .designed-section[data-variant="numbered"] .designed-services p{color:#c3d1de}
.designed-site[data-template="launch"] .designed-foot{color:#d0dae4}
@media(max-width:45rem){
  .designed-site[data-template="launch"]{--page-wrap:calc(100% - 2rem)}
  .designed-site[data-template="launch"] .designed-nav{min-height:4rem;display:flex;align-items:center;justify-content:space-between}
  .designed-site[data-template="launch"] .designed-nav nav{gap:.55rem;justify-content:flex-end}
  .designed-site[data-template="launch"] .designed-nav nav a{font-size:.74rem}
  /* Keep the full product in frame, even with long copy or camera motion. */
  .designed-hero[data-layout="launch"]{min-height:0;grid-template-columns:minmax(0,1fr);background:#10151d}
  .designed-hero[data-layout="launch"] .designed-hero-media{position:relative;order:-1;height:auto;z-index:auto}
  .designed-site .designed-hero[data-layout="launch"] .designed-hero-media :is(img,video){position:static;height:auto;max-height:60svh;object-fit:contain;object-position:center;animation:none}
  .designed-hero[data-layout="launch"] .designed-hero-media::after{background:linear-gradient(transparent 88%,#10151d)}
  .designed-hero[data-layout="launch"] .designed-hero-copy{margin:0 auto 2rem;padding:1.5rem 0 0}
  .designed-hero[data-layout="launch"] h1{font-size:clamp(2.75rem,12.5vw,5.2rem)}
  .designed-site[data-template="launch"] .designed-chapter#about,.designed-section[data-variant="numbered"]{grid-template-columns:1fr}
  .designed-chapter-media img{aspect-ratio:16/10}
  .designed-section[data-variant="numbered"] .designed-services li{grid-template-columns:1.85rem minmax(0,1fr)}
}

.designed-site[data-template]:not([data-template="launch"]) h1 {font-weight:var(--weight);letter-spacing:-.045em}
.designed-site[data-template]:not([data-template="launch"]) .designed-cta {border-radius:var(--radius)}
.designed-site:is([data-template="bistro"],[data-template="fizz"]) .designed-hero {border:3px solid var(--ink);box-shadow:7px 7px var(--ink);border-radius:var(--radius)}
.designed-site:is([data-template="bistro"],[data-template="fizz"],[data-template="spacex"]) h1 {text-transform:uppercase;font-weight:900;line-height:.93}
.designed-site[data-template="mono"] .designed-hero {margin-top:0;background:var(--paper);color:var(--ink)}
.designed-site[data-template="mono"] .designed-hero:before {content:attr(data-brand);font:900 clamp(4rem,19vw,17rem)/.9 system-ui;letter-spacing:-.09em;text-transform:uppercase;overflow-wrap:anywhere;text-align:center;order:-2}
.designed-site[data-template="mono"] .designed-hero-media {margin-top:-3vw}
.designed-site[data-template="mono"] .designed-cta {background:var(--ink);color:var(--paper)!important}
.designed-site:is([data-template="stillness"],[data-template="essence"],[data-template="terra"],[data-template="hugo"],[data-template="nexus"]) .designed-hero-copy {text-align:center;justify-self:center;align-self:center}
.designed-site:is([data-template="stillness"],[data-template="essence"],[data-template="terra"],[data-template="hugo"],[data-template="nexus"]) .designed-hero-copy :is(h1,p) {margin-inline:auto}
.designed-site[data-template="stillness"] .designed-hero h1 {font-family:Georgia,serif;letter-spacing:-.06em;font-weight:400}
.designed-site:is([data-template="optimus"],[data-template="folio"],[data-template="stillpoint"],[data-template="encore"]) .designed-hero {background:var(--paper);color:var(--ink);border-bottom:1px solid var(--line)}
.designed-site:is([data-template="optimus"],[data-template="folio"],[data-template="stillpoint"],[data-template="encore"]) .designed-cta {color:var(--accent-ink)!important;background:var(--accent)}
.designed-site[data-template="nexus"] .designed-hero {background:radial-gradient(ellipse at top,#12453c,transparent 80%),#090b0d;color:white}
.designed-site[data-template="nexus"] .designed-cta {color:var(--ink)!important}
.designed-site:is([data-template="crosshaven"],[data-template="hously"]) .designed-hero h1 {font-family:Georgia,serif;max-width:13ch}
.designed-site[data-template="katachi"] .designed-hero h1 {font-style:italic}
.designed-site[data-template="auralink"] .designed-hero {border-radius:1.5rem}

.designed-reviews { min-width:0; display:flex; gap:1rem; overflow:auto; scroll-snap-type:x mandatory; padding-bottom:1.5rem }
.designed-reviews figure { flex:0 0 85%; scroll-snap-align:start; padding:1.6rem; border:1px solid var(--line); border-radius:var(--radius) }
.designed-reviews blockquote { margin:0 0 1.5rem; font:500 clamp(1.2rem,2.5vw,2rem)/1.3 var(--face); overflow-wrap:anywhere }
.designed-section#gallery { grid-template-columns:1fr; gap:1.7rem }
.designed-gallery { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:clamp(.4rem,1vw,1rem) }
.designed-gallery img { width:100%; height:100%; aspect-ratio:1; object-fit:cover; border-radius:var(--radius); min-height:0 }
.designed-site[data-template=nexus][data-template-art] .designed-gallery:has(> img:nth-child(3):last-child) { grid-template-columns:2fr 1fr; grid-template-rows:repeat(2,min(21vw,18rem)) }
.designed-site[data-template=nexus][data-template-art] .designed-gallery img:first-child:nth-last-child(3) { grid-column:1; grid-row:1 / span 2; aspect-ratio:auto }
.designed-gallery img:first-child:nth-last-child(odd) { grid-row:span 2; grid-column:span 2 }
.designed-faq details { padding:1.2rem 0; border-top:1px solid var(--line); overflow-wrap:anywhere }
.designed-faq summary { cursor:pointer; font-size:1.25rem }
.designed-faq p { margin-top:1rem }
@media(max-width:670px){.designed-gallery {grid-template-columns:repeat(2,minmax(0,1fr))}}
${CATALOG_CSS}
${SHOWCASE_CSS}
.designed-site .designed-section#showcase{grid-template-columns:1fr}
.designed-site .designed-section#showcase .ir-title p{max-width:43ch;margin-top:1em}
.designed-site .designed-section#showcase .work{color:var(--ink);background:var(--paper)}
.designed-site[data-template=optimus] .work-open .work-frame img{object-fit:contain}
.designed-site[data-template=optimus] .work-open .work-frame{aspect-ratio:1.6;background:#e7e6e0}
.designed-site[data-template=terra] #work-view-2 img{object-fit:contain}
.designed-site[data-template=folio] #showcase .work-frame{background:#efefec}
.designed-site[data-template=stillpoint] #showcase .work-projects article:nth-child(even){margin-top:clamp(20px,6vw,100px)}
.designed-site[data-template=stillpoint] #showcase .work-open .work-frame{aspect-ratio:1.1;border-radius:0}
.designed-site[data-template=stillness] #showcase .work-view .work-frame{border-radius:9rem 9rem 0 0}
.designed-site[data-template=hugo] #showcase .work-list img{aspect-ratio:1.6;border-radius:100px 0}
.designed-site[data-template=auralink] #showcase .work-screen{background:#eaf2f8;color:#152b38}
.designed-site[data-template=nexus] #showcase .work-screen{background:#142321;color:#deffec;border:1px solid #45675a}
.designed-site[data-template=nexus] #showcase .work-source{color:#97f9ba}
.designed-site[data-template=nexus] #showcase .work-screen h3{font:550 clamp(24px,2.6vw,42px)/1.2 ui-monospace,monospace}


.designed-site[data-template="nexus"] .release-track{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);overflow-wrap:anywhere;list-style:none;padding:0;margin:clamp(36px,4vw,68px) auto 0;width:min(100%,60rem);font:500 clamp(12px,1.3vw,18px)/1.3 ui-monospace,monospace}
.release-track li{text-align:center;position:relative}
.release-track li::before{display:block;content:"";height:26px;margin-bottom:14px;background:radial-gradient(circle,var(--accent) 5px,#0a1716 6px 10px,var(--accent) 11px 12px,transparent 13px),linear-gradient(var(--accent),var(--accent)) center/100% 2px no-repeat}
.release-track li:first-child::before{background-size:auto,50% 2px;background-position:center,right}
.release-track li:last-child::before{background-size:auto,50% 2px;background-position:center,left;filter:drop-shadow(0 0 8px var(--accent))}
.designed-site[data-template="nexus"] .ic-plans article:nth-child(2){border-color:var(--accent);background:color-mix(in srgb,var(--accent) 9%,var(--paper))}
.designed-site[data-template="nexus"] .ic-plans article :is(.monthly,.yearly){font-weight:600;font-size:1.22rem}
.designed-site[data-template="launch"] #services li p{font-size:clamp(16px,1.32vw,20px);line-height:1.5;max-width:54ch}
.designed-site[data-template="launch"][data-art] #about .designed-chapter-media img{width:100%;height:auto}
.designed-site[data-template="launch"][data-art] #about .designed-chapter-media p{margin-top:1rem}
.designed-site[data-art][data-template] .designed-nav{align-items:center}
.designed-site[data-template] .designed-gallery img:only-child{height:auto;aspect-ratio:auto;grid-column:1/-1;grid-row:auto}
.designed-site[data-template][data-art] #services .ir-items li p{font-size:clamp(16px,1.22vw,19px);line-height:1.45}
@media(min-width:761px){.designed-site[data-template][data-art] #services .ir-items li p{max-width:48ch}}
@media(max-width:760px){.designed-site[data-template][data-art] .ir-actions .ic-actions{justify-content:flex-start}}

`;

export function DesignedPage({ site, includeStyles = true, stylesheet, components, mia, acceptsRequests = false, rideDemo = false }) {
  const { design, animation } = site;
  const sections = orderedSections(design, site.sections.filter(s => !s.hidden));
  const frame = design.frame || {};
  const theme = design.catalog && templateById(design.catalog)?.theme;
  const { business, headline, intro, palette, type, edition, serviceDetails, action } = design;
  const direction = design.direction || {};
  const pieces = design.components || {};
  const branding = brandBoardCss(design.brandBoard);
  const sample = !site.media?.image && !site.media?.video ? design.heroSample : '';
  const still = () => h(Fragment,null,h('img',{src:photo,alt:sample?'A painter applying color with a roller to an interior wall':'',fetchPriority:'high'}),
    sample && h('figcaption',{className:'paint-sample'},sample));
  const css = stylesheet ?? [directionCss(direction),artCss(design.art),...Object.entries(pieces).map(([key,spec])=>componentCss(key,spec))].filter(Boolean).join('\n');
  const layout = ({left:'split',right:'split',center:'type',cover:'cover'})[direction.hero] || design.layout;
  const servicesLayout = ({cards:'tiles',list:'rows',accordion:'accordion'})[direction.services] || design.servicesLayout;
  const [paper, ink, accent, accentInk, line] = theme ? [theme.bg,theme.ink,theme.accent,theme.accentInk,theme.line] : palettes[palette] || palettes.ink;
  const ride = rideDemo || hasRideJourney(site);
  const imported = !site.example && approvedGuide(design.importedGuide);
  const chosenLayout = imported && imported.layout !== 'auto' ? imported.layout : null;
  const composition = ride ? 'service-index' : chosenLayout || scratchComposition(site) || (imported ? 'service-index' : null);
  const transportPhotos = ride ? design.rideJourneyPhotos || ridePhotos : null;
  const selectedPhoto = site.media?.image ? heroPhoto(site.media.image) : business.photo;
  const photo = ride && (!selectedPhoto || libraryPaths.has(selectedPhoto)) ? transportPhotos.buzz : selectedPhoto;
  const customOpening=!composition && useOpening(site,photo);
  const video = heroVideo(site.media?.video);
  const backdrop = ['cover', 'launch'].includes(layout);
  const number = business.phone.replace(/[^+\d]/g, '');
  const call = !rideDemo && /^\+?\d{5,}$/.test(number) ? `tel:${number}` : null;
  const launch = layout === 'launch';
  const visit = sections.some((section) => section.type === 'visit');
  const serviceSection = sections.find(section => section.type === 'services');
  const services = Boolean(serviceSection);
  const guide = sections.find(section => section.type === 'showcase');
  const nextStep = !ride && visitorNextStep(site);
  const booking = !rideDemo && /^https:\/\//i.test(site.booking || '') ? site.booking : null;
  const bookingAction = action || 'Book an appointment';
  const offerings = serviceDetails || business.services.map((name) => ({ name }));
  const actions = ride
    ? [['#routes','Routes'],['#fleet','Fleet'],['#estimate','Estimate'],['#how-it-works','How it works'],['#reviews','Reviews'],
      ...(visit ? [['#visit',rideDemo?'Sample request':'Contact']] : [])]
    : menuLinks(site, sections).map(([type,label]) => ['#'+type,label]);
  if (nextStep) actions.push(['#'+nextStepId,nextStep.label]);
  const contact = [
    ['Phone', business.phone, call], ['Location', business.address || business.city], ['Hours', business.hours],
  ].filter(([, value]) => value);
  const target = design.destination;
  const heroLink = rideDemo ? ['#estimate','Estimate a sample ride'] : target === 'hide' ? null
    : nextStep && (!target || ['auto','services','about','link','call'].includes(target)) ? ['#'+nextStepId,nextStep.label]
    : target === 'services' && services ? ['#services', action || 'See services']
    : target === 'about' && sections.some(s => s.type === 'about') ? ['#about', action || 'About us']
    : ['gallery','faq','visit','steps','pricing','reviews','showcase'].includes(target) && sections.some(s => s.type === target) ? ['#' + target, action || 'Learn more']
    : target === 'link' && design.link ? [design.link, action || 'Learn more']
    : target === 'call' && call ? [call, action || 'Call us']
    : booking ? [booking, bookingAction] : call ? [call, action || 'Call us'] : visit ? ['#visit', action || 'Get in touch'] : services ? ['#services', action || 'Explore services'] : null;

  const second = design.secondary;
  const extra = second && sections.find(s => s.type === second.destination);
  const nav = (actions.length > 0 || booking) && h('nav', { 'aria-label': 'Website' },
    actions.map(([href, label]) => h('a', { key: href, href }, label)),
    booking && h('a', { href: booking, className: 'designed-book-nav' }, bookingAction));
  const piece = (key,slots) => renderPiece(key,pieces[key],slots,components);
  const links = (heroLink || extra) && h('div',{className:'ic-actions',key:'actions'},
    heroLink && (mia && nextStep?.offerings && heroLink[0]==='#'+nextStepId
      ? h('button',{type:'button',className:'designed-cta','data-mia-topic':nextStep.label},heroLink[1])
      : h('a', { className:'designed-cta', href:heroLink[0] }, heroLink[1])),
    extra && heroLink?.[0]!=='#'+extra.type && h('a',{className:'designed-cta ic-second',href:'#'+extra.type},second.label || extra.heading));
  const offeringId=i=>design.catalogVersion===3 && ['mono','spacex'].includes(design.catalog)?'offering-'+(i+1):undefined;
  // Where the first block already lists each offering, keep the shortcut
  // links available for readers returning from the bottom of the page.
  const indexLinks=pieces.services?.editorial && sections[0]?.type==='services';
  const shortcutsAtEnd = pieces.hero?.directed && sections[0]?.type==='services' && sections.length>1;
  const shortcuts = !composition && !customOpening && design.catalogVersion===3 && services && offeringId(0) &&
      h('nav',{className:'designed-wrap','aria-label':'Service shortcuts',style:{display:'flex',gap:'1.5rem',flexWrap:'wrap',paddingBlock:'1rem'}},
        indexLinks && h('strong',null,sections[0].heading),
        offerings.slice(0,3).map(({name},i)=>h('a',{key:i,href:'#'+offeringId(i),'aria-label':indexLinks?name:undefined},indexLinks?'0'+(i+1)+' ↑':name+' ↘')));
  function sectionPiece(section) {
    const key = section.type;
    const title = h('div',{key:'title'},h('h2',null,section.heading),
      key==='services' && section.body && h('p',{className:'designed-copy'},section.body));
    const slots = key==='about' ? {title,story:launch && business.chapter ?
        h('div',{className:'designed-chapter-media',key:'story'},
          h('img',{src:business.chapter,alt:site.example?'A payload component inside an aerospace hangar':'',loading:'lazy'}),
          h('p',null,section.body)) : h('p',{key:'story'},section.body)} : {
      title,items:h('ol',{className:'ir-items',key:'items'},offerings.map(({name,detail},i)=>
        h('li',{key:i,id:offeringId(i)},detail && servicesLayout==='accordion'
          ? h('details',{name:'service',open:i===0},h('summary',null,name),h('p',null,detail))
          : h('div',null,name,detail && h('p',null,detail)))))};
    return h('section',{id:key,key,className:'designed-section designed-wrap','data-piece':key},piece(key,slots));
  }
  function standardSection(section,heading,...children) {
    const key=section.type;
    if (pieces[key]?.tree) return h('section',{id:key,key,className:'designed-section designed-wrap','data-piece':key},
      piece(key,{title:heading,content:h(Fragment,null,...children)}));
    return h('section',{key,id:key,className:'designed-section designed-wrap','data-variant':key==='services'?servicesLayout:undefined},heading,...children);
  }
  return h('div', {
    'data-ride-journey':ride || undefined, 'data-composition':composition || undefined, 'data-sample':site.example || undefined, 'data-template-art':design.templateArt || undefined, 'data-art':design.art && !composition ? 'yes' : undefined, 'data-direction':css ? 'custom' : undefined,
    'data-long-word':headline?.split(/\s+/).some(word=>word.length>=12) ? '' : undefined,
    'data-hero':pieces.hero ? undefined : direction.hero,'data-headings':direction.type,'data-colors':direction.palette,
    'data-services':services && !pieces.services ? direction.services : undefined,
    'data-contrast':design.highContrast, 'data-compact':design.compact,
    'data-brand-board': branding ? 'custom' : undefined,
    'data-opening':customOpening || undefined, 'data-long':customOpening && headline.length>32 || undefined,
    className: 'designed-site', 'data-level': animation, 'data-type': type, 'data-edition': edition, 'data-template': composition ? undefined : launch && !pieces.hero ? 'launch' : design.catalog || (css ? 'studio' : undefined),
    'data-guide':imported?.layout,
    style: { ...(theme ? { '--face':theme.display, '--weight':theme.displayWeight, '--radius':theme.radius } : {}), '--paper': paper, '--ink': ink, '--accent': accent, '--accent-ink': accentInk, '--line': line, ...(imported ? guideStyle(imported) : {}) },
  },
  includeStyles && h('style', null, DESIGNED_PAGE_CSS),
  branding && h('style', null, branding),
  customOpening && h('style', null, OPENING_CSS),
  css && h('style', null, css),
  (composition || nextStep) && h('style',null,SCRATCH_COMPOSITION_CSS),
  ride && h('style',null,RIDE_JOURNEY_CSS),
  imported && h('style',null,guideCSS),
  ride && h(RideJourneyControls),
  !frame.hideMenu && h('header', { className: 'designed-nav designed-wrap' },
    h('a', { className: 'designed-brand', href: '#top' }, frame.brand || business.name),
    nav, (theme || css || launch) && nav && h('details',{className:'ic-nav'},h('summary',null,'Menu'),nav),
  ),
  h('main', { id: 'top' },
    composition ? h(ScratchOpening,{composition,design,photo,video,links,offerings,services,sectionHeading:serviceSection?.heading,serviceAction:heroLink?.[0]==='#services'}) :
    customOpening ? opening({design,photo,links,sections,example:site.example,offerings,sample}) :
    pieces.hero ? h('section',{className:'designed-hero designed-wrap','data-piece':'hero','data-layout':'custom'},
      piece('hero',{
        title:h('div',{className:'designed-hero-copy',key:'title'},
          design.kicker && h('span',{className:'ic-kicker'},design.kicker),h('h1',null,headline)),
        intro:h('p',{key:'intro'},intro),
        actions:site.example && design.catalog==='nexus' && pieces.hero.editorial && links
          ? h('div',{key:'actions'},links,
            h('ol',{className:'release-track','aria-label':'Example release stages'},
              ['Build','Test','Preview','Deploy'].map((stage,i)=>h('li',{key:i},stage))))
          : links,
        photo:photo && h('figure',{key:'photo',className:'designed-hero-media'},still())
      })) :
    h('section', { className: 'designed-hero designed-wrap', 'data-brand': business.name, 'data-layout': layout },
      h('div', { className: 'designed-hero-copy' },
        design.kicker && h('span',{className:'ic-kicker'},design.kicker),
        h('h1', null, headline), h('p', null, intro),
        theme ? links
          : heroLink && h('a', { className:'designed-cta', href:heroLink[0] }, heroLink[1]),
      ),
      direction.hero !== 'center' && (layout !== 'type' || site.media) && (video || photo) && h('figure', { className: 'designed-hero-media' },
        video ? h('video', { src: video, poster: photo || undefined, controls: !backdrop, muted: true, playsInline: true, preload: 'metadata',
          'aria-label': 'Hero video', ...(backdrop ? { 'data-hero-background': '', loop: true, ref: playHeroVideo } : {}) })
          : still()),
    ),
    !shortcutsAtEnd && shortcuts,
    !composition && !customOpening && design.catalogVersion===3 && design.catalog==='optimus' && sections.some(s=>s.type==='gallery') &&
      h('div',{className:'designed-wrap'},h('a',{href:'#gallery'},site.example?'Selected work ↘':'Gallery ↘')),
    ride && h(RideMap,{mia}),
    sections.map((section) => composition && section.type==='services'
      ? h(Fragment,{key:section.type},h(ScratchOfferings,{composition,section,offerings,guide,photo,mia}),
        ride && h(RideCruise,{photos:transportPhotos,mia}),ride && h(RideFleet,{photos:transportPhotos,mia}),ride && h(RideEstimator,{mia,sample:rideDemo}),
        ride && h(RideStory,{questions:!sections.some(s=>s.type==='faq')}))
      : ride && section.type==='visit' ? h(Fragment,{key:section.type},h(RideReviews),h(RideContact,{sample:rideDemo,mia}))
      : composition && section.type==='showcase' && section.nav!=='Projects' ? h(ScratchGuide,{key:section.type,composition,section,mia,offerings})
      : ['services','about'].includes(section.type) && pieces[section.type]
      ? sectionPiece(section) : !composition && launch && section.type === 'about' && business.chapter
      ? h('section', { key: section.type, id: section.type, className: 'designed-section designed-wrap designed-chapter' },
        h('figure', { className: 'designed-chapter-media' },
          h('img', { src: business.chapter, alt: site.example?'A payload component inside an aerospace hangar':'', loading: 'lazy' })),
        h('div', { className: 'designed-chapter-copy' }, h('h2', null, section.heading), h('p', { className: 'designed-copy' }, section.body)))
      : standardSection(section,
      h('div', null, h('h2', null, section.heading), section.type !== 'about' && section.body && h('p', { className: 'designed-copy' }, section.body),
        section.type === 'visit' && (composition && (booking || target==='link' && design.link)
          ? h('a',{className:'designed-cta',href:booking || design.link},target==='link' ? action : bookingAction)
          : booking && h('a',{className:'designed-cta',href:booking},bookingAction))),
      section.type === 'about' && h('p', { className: 'designed-copy' }, section.body),
      section.type === 'services' && servicesLayout === 'accordion' && h('div', { className:'designed-faq' },
        offerings.map(({name,detail},i) => detail
          ? h('details',{ key:i,id:offeringId(i), name:'service', open:i === 0 }, h('summary',null,name),h('p',{className:'designed-copy'},detail))
          : h('p',{key:i,id:offeringId(i),className:'designed-copy'},name))),
      section.type === 'showcase' && h(Showcase,{section,mia,editorial:usesCatalogGuide(site),still:Number(site.animation)===1}),
      section.type === 'steps' && h(CatalogSteps,{items:section.items}),
      section.type === 'pricing' && h(Plans,{items:section.items}),
      section.type === 'reviews' && h(Collection,{items:section.items,label:section.heading}),
      section.type === 'services' && servicesLayout !== 'accordion' && h('ul', { className: 'designed-services' }, offerings.map(({ name, detail }, i) => h('li', { key: i,id:offeringId(i) }, name, detail && h('p', null, detail)))),
      section.type === 'gallery' && ['katachi','fizz','folio','mono','optimus'].includes(design.catalog)
        ? h(Collection,{previews:pieces.gallery?.editorial,items:section.photos.map(src => ({src})),label:section.heading})
        : section.type === 'gallery' && h('div', { className:'designed-gallery' }, section.photos.map((src,i) =>
        h('img',{key:i, src, alt:'', loading:'lazy'}))),
      section.type === 'faq' && h('div', { className:'designed-faq' }, section.items.map(({name,detail},i) =>
        h('details', {key:i,name:'faq'}, h('summary',null,name), h('p', { className:'designed-copy' }, detail)))),
      section.type === 'visit' && contact.length > 0 && h('dl', { className: 'designed-contact' }, contact.flatMap(([label, value, href]) => [
        h('dt', { key: label }, label), h('dd', { key: `${label}-value` }, href ? h('a', { href }, value) : value),
      ])),
    )),
    nextStep && h(ScratchNextStep,{action:nextStep,mia,acceptsRequests}),
    ride && !services && h(Fragment,null,h(RideFleet,{photos:transportPhotos,mia}),h(RideEstimator,{mia,sample:rideDemo}),h(RideStory,{questions:!sections.some(s=>s.type==='faq')})),
    ride && !visit && h(RideReviews),
  ),
  shortcutsAtEnd && shortcuts,
  h(SitePresentation, {site, mia, colors:[paper, ink, accent]}),
  includeStyles && h(SiteRiseCalendar, { site }),
  !frame.hideFooter && (pieces.footer ? h('footer',{className:'designed-foot designed-wrap','data-piece':'footer'},
    piece('footer',{
      identity:h('strong',{className:'ir-identity',key:'identity'},frame.footer || business.name),
      note:h('span',{key:'note'},site.example ? 'Fictional template example' : business.city),
      action:heroLink && h('a',{key:'action',className:'designed-cta',href:heroLink[0]},heroLink[1]),
      top:h('a',{className:'ir-top',key:'top',href:'#top'},'Back to top ↑')
    })) :
  h('footer', { className: 'designed-foot designed-wrap' }, h('span', null, frame.footer || business.name),
    h('span', null, site.example ? 'Fictional template example' : business.city))),
  );
}
