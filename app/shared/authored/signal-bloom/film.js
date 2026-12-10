// Vendored from corey470/irie-sites-app at 3c28e3239e9a39907907725ee13af52bdafe4fb7.
export function filmStage(ctx) {
    const { brief, capabilities, esc, todo } = ctx;
    const clip = brief.video?.src ? brief.video : null;
    if (!clip) {
        return {
            hasFilm: false,
            html: "",
            placeholder: capabilities.includes("video") ? `<p class="film-todo">${todo("footage — search free film in the brief")}</p>` : ""
        };
    }
    const poster = clip.poster ? ` poster="${esc(clip.poster)}"` : "";
    return {
        hasFilm: true,
        html: `<div class="film" aria-hidden="true">
    <video class="film-v" src="${esc(clip.src)}"${poster} muted loop playsinline preload="metadata"></video>
    <div class="film-scrim"></div>
  </div>
  <button class="film-pause" type="button" hidden aria-pressed="false">Pause film</button>`,
        placeholder: ""
    };
}
export const filmCss = `
.film{position:absolute;inset:0;overflow:hidden}
.film-v{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.film-scrim{position:absolute;inset:0}
.film-pause{position:absolute;right:clamp(.9rem,2vw,1.6rem);bottom:clamp(.9rem,2vw,1.6rem);z-index:3;min-height:44px;padding:.55rem 1rem;background:transparent;border:1px solid currentColor;color:inherit;font:inherit;font-size:.72rem;letter-spacing:.16em;text-transform:uppercase;cursor:pointer;opacity:.7}
.film-pause:hover{opacity:1}
.film-todo{position:relative;z-index:2;margin:1rem 0 0}`.trim();
export const filmJs = `
(function(){
var v=document.querySelector('.film-v');if(!v)return;
var b=document.querySelector('.film-pause');
if(matchMedia('(prefers-reduced-motion: no-preference)').matches){
  var p=v.play();
  if(p&&p.then)p.then(function(){if(b)b.hidden=false}).catch(function(){});
  else if(b)b.hidden=false;
}
if(b)b.addEventListener('click',function(){
  if(v.paused){v.play();b.textContent='Pause film';b.setAttribute('aria-pressed','false')}
  else{v.pause();b.textContent='Play film';b.setAttribute('aria-pressed','true')}
});
})();`.trim();
export function filmCredit(ctx) {
    const clip = ctx.brief.video;
    if (!clip?.src || !clip.credit) return "";
    const text = ctx.esc(clip.credit);
    return clip.sourceUrl ? `<a href="${ctx.esc(clip.sourceUrl)}" rel="noopener">${text}</a>` : text;
}
