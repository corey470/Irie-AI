// The renderer also reads saved drafts. Only bounded values reach CSS.
export const arrangements = {
  'job-board':'Poster and service index',
  'field-guide':'Full-width photograph',
  exhibit:'Editorial gallery',
  'counter-menu':'Split introduction',
};

function luminance(color) {
  const values = color.slice(1).match(/../g).map(pair=>{
    const x=parseInt(pair,16)/255;
    return x<=0.04045 ? x/12.92 : ((x+.055)/1.055)**2.4;
  });
  return .2126*values[0]+.7152*values[1]+.0722*values[2];
}

export function approvedGuide(input) {
  if (!input || !Object.hasOwn(arrangements,input.layout) ||
      !['paper','ink','accent'].every(key=>typeof input[key]==='string' && /^#[a-f0-9]{6}$/i.test(input[key])) ||
      !['serif','sans','condensed'].includes(input.face) ||
      typeof input.family!=='string' || !/^[a-z0-9][a-z0-9 .-]{0,56}$/i.test(input.family) ||
      !Number.isInteger(input.weight) || input.weight<100 || input.weight>950 ||
      !Number.isFinite(input.tracking) || Math.abs(input.tracking)>.15 ||
      !Number.isInteger(input.radius) || input.radius<0 || input.radius>64 ||
      !Number.isInteger(input.gap) || input.gap<24 || input.gap>220) return null;
  const {layout,paper,ink,accent,face,family,weight,tracking,radius,gap}=input;
  const a=luminance(paper)+.05, b=luminance(ink)+.05;
  if (Math.max(a,b)/Math.min(a,b)<4.5) return null;
  return {layout,paper,ink,accent,face,family,weight,tracking,radius,gap,
    accentInk:luminance(accent)>.179?'#000000':'#ffffff'};
}

export function guideStyle(g) {
  const fallback={serif:'Georgia,serif',sans:'Arial,sans-serif',condensed:'Impact,Arial Narrow,sans-serif'};
  return {'--paper':g.paper,'--ink':g.ink,'--accent':g.accent,'--accent-ink':g.accentInk,
    '--face':'"'+g.family+'",'+fallback[g.face],'--weight':g.weight,'--radius':g.radius+'px',
    '--guide-space':g.gap+'px','--guide-track':g.tracking+'em','--line':'color-mix(in srgb,var(--ink) 25%,var(--paper))'};
}

export const guideCSS = `
.designed-site[data-guide][data-composition] :is(.scratch-counter,.scratch-dispatch,.scratch-exhibit,.designed-nav,.scratch-index){
 background:var(--paper);color:var(--ink)}
.designed-site[data-guide][data-composition] .scratch-hero h1,
.designed-site[data-guide][data-composition] h2{
 font-family:var(--face);font-weight:var(--weight);letter-spacing:var(--guide-track);line-height:1.01}
.designed-site[data-guide][data-composition] .scratch-hero h1{font-size:clamp(2.65rem,7.6vw,8rem);hyphens:auto}
.designed-site[data-guide][data-composition] .designed-cta:not(.ic-second){
 color:var(--accent-ink)!important;background:var(--accent);border-radius:var(--radius)}
.designed-site[data-guide][data-composition] .designed-section{padding-block:min(var(--guide-space),14vw)}
.designed-site[data-guide] .scratch-media{border-radius:var(--radius)}
.designed-site[data-guide] .scratch-field .scratch-media{border-radius:0}
.designed-site[data-guide] .scratch-field::before{background:linear-gradient(0deg,#091411ed,transparent 110%)}
.designed-site[data-guide] .scratch-field .scratch-lead{color:white}
.designed-site[data-guide] .scratch-counter h1{text-transform:uppercase}
.designed-site[data-guide] .scratch-counter{border-color:var(--accent)}
.designed-site[data-guide] :is(.scratch-counter,.scratch-exhibit):not(:has(.scratch-media)){grid-template-columns:1fr}
.designed-site[data-guide] .scratch-dispatch-index{background:var(--accent);color:var(--accent-ink)}
.designed-site[data-guide] .scratch-dispatch-index a{background:var(--accent);color:var(--accent-ink)!important}
.designed-site[data-guide] .scratch-field-notes{background:var(--paper);color:var(--ink)}
.designed-site[data-guide] :is(.scratch-offerings,.scratch-guide){padding-block:min(var(--guide-space),14vw)}
`;
