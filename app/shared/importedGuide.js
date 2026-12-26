// The renderer also reads saved drafts. Only bounded values reach CSS.
export const arrangements = {
  auto:'Match the business',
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
.designed-site[data-guide][data-composition],
.designed-site[data-guide][data-composition] :is(.scratch-counter,.scratch-dispatch,.scratch-exhibit,.scratch-conversation,.designed-nav,.scratch-index,.scratch-offerings,.scratch-guide,.designed-foot){
 background:var(--paper);color:var(--ink);border-color:var(--line)}
.designed-site[data-guide][data-composition] .scratch-hero h1,
.designed-site[data-guide][data-composition] :is(h2,h3){
 font-family:var(--face)!important;font-weight:var(--weight)!important;letter-spacing:var(--guide-track);line-height:1.01}
.designed-site[data-guide][data-composition] .scratch-hero:not(.scratch-exhibit) h1{font-size:clamp(2.65rem,7.6vw,8rem);hyphens:auto}
.designed-site[data-guide][data-composition] :is(.designed-cta:not(.ic-second),.ride-action){
 color:var(--accent-ink)!important;background:var(--accent);border-radius:var(--radius)}
.designed-site[data-guide][data-composition] .designed-section{padding-block:min(var(--guide-space),14vw)}
.designed-site[data-guide] .scratch-media{border-radius:var(--radius)}
.designed-site[data-guide] .scratch-field .scratch-media{border-radius:0}
.designed-site[data-guide] .scratch-field[data-visual=false]{background:var(--paper);color:var(--ink)}
.designed-site[data-guide] .scratch-field[data-visual=true]::before{background:linear-gradient(0deg,#091411f5,transparent 115%)}
.designed-site[data-guide] .scratch-field[data-visual=true]{color:white}
.designed-site[data-guide] .scratch-counter h1{text-transform:uppercase}
.designed-site[data-guide] .scratch-counter{border-color:var(--accent)}
.designed-site[data-guide] .designed-nav{justify-content:space-between;gap:1rem}
.designed-site[data-guide] .designed-nav .ic-nav{margin-inline-start:auto;flex:none}
.designed-site[data-guide] .designed-brand{min-width:0;overflow-wrap:anywhere}
.designed-site[data-guide] .ic-nav>nav{right:0;max-width:calc(100vw - 2*var(--inset));overflow-wrap:anywhere}
.designed-site[data-guide] .scratch-dispatch-lead:not(:has(.scratch-media))::before{
 content:'';grid-area:1/2;justify-self:center;width:min(29vw,27rem);aspect-ratio:1;border-radius:50%;
 background:repeating-radial-gradient(circle,transparent 0 7%,var(--ink) 7.2% 8%),
 radial-gradient(circle at 51% 51%,var(--ink) 0 4%,transparent 4.3%),var(--accent);
 box-shadow:1vw 1vw var(--ink);transform:skew(-12deg);margin:2rem}
.designed-site[data-guide] .scratch-dispatch-lead .scratch-lead{grid-area:1/1}
.designed-site[data-guide] .scratch-counter[data-visual=false] .scratch-lead{display:grid;justify-items:start;gap:1.4rem}
.designed-site[data-guide] .scratch-counter[data-visual=false] .scratch-location{color:var(--accent);margin:0!important}
.designed-site[data-guide] .scratch-counter[data-visual=false] h1{max-width:100%;font-size:clamp(3rem,11vw,12rem);line-height:.94}
.designed-site[data-guide] .scratch-counter[data-visual=false] .scratch-intro{margin:0!important}
.designed-site[data-guide] .scratch-counter[data-visual=false] .ic-actions{margin-top:0}
.designed-site[data-guide] .scratch-menu{background:var(--paper);color:var(--ink);border-color:var(--line)}
@media(max-width:46rem){
 .designed-site[data-guide] .scratch-dispatch-lead:not(:has(.scratch-media))::before{grid-area:2/1;width:40vw;margin:1rem 0 2rem;justify-self:end}
 .designed-site[data-guide] .designed-nav>.ic-nav{position:static}
 .designed-site[data-guide] .designed-nav{position:relative;z-index:5}
 .designed-site[data-guide] .designed-nav .ic-nav>nav{position:absolute;inset:100% 0 auto auto;max-width:100%}
}
.designed-site[data-guide] :is(.scratch-counter,.scratch-exhibit):not(:has(.scratch-media)){grid-template-columns:1fr}
.designed-site[data-guide] .scratch-dispatch-index{background:var(--accent);color:var(--accent-ink)}
.designed-site[data-guide] .scratch-dispatch-index a:hover{filter:brightness(.89)}
.designed-site[data-guide] .scratch-dispatch-index a{background:var(--accent);color:var(--accent-ink)!important}
.designed-site[data-guide] .scratch-jobs li:target summary{background:var(--accent);color:var(--accent-ink)}
.designed-site[data-guide] :is(.scratch-offerings,.scratch-guide){padding-block:min(var(--guide-space),14vw)}
.designed-site[data-guide][data-ride-journey]{
 --ride-paper:var(--paper);--ride-ink:var(--ink);--ride-sea:var(--accent);--ride-line:var(--line)}
.designed-site[data-guide][data-ride-journey] :is(.ride-cruise,.ride-estimate-chapter,.ride-total){
 background:color-mix(in srgb,var(--paper) 92%,var(--ink));color:var(--ink)}
.designed-site[data-guide][data-ride-journey] :is(.ride-map-chapter,.ride-map-reading,.ride-contact-chapter){
 background:var(--ink);color:var(--paper)}
`;
