export const RIDE_JOURNEY_CSS = `
.designed-site[data-ride-journey]{--ride-ink:#102b38;--ride-sea:#0c5663;--ride-paper:#f5f4ed;--ride-line:#becdca;background:var(--ride-paper);color:var(--ride-ink)}
[data-ride-journey] :is(.designed-nav,.scratch-index,.scratch-offerings,.scratch-guide){background:var(--ride-paper);color:var(--ride-ink)}
[data-ride-journey] .scratch-index .scratch-lead{container-type:inline-size}
[data-ride-journey] .scratch-index h1{font:500 clamp(2.7rem,13cqi,8.1rem)/.93 Georgia,serif;letter-spacing:-.06em}
[data-ride-journey] .scratch-index .scratch-media img{aspect-ratio:1.35;object-position:55% center}
[data-ride-journey] .scratch-index .designed-cta{background:var(--ride-sea);color:#fff!important}
[data-ride-journey] .scratch-index-nav a{border-color:var(--ride-line)}
[data-ride-journey] .scratch-offerings{padding-block:clamp(3.5rem,6vw,5.8rem)}
[data-ride-journey] .scratch-guide{background:#e8efeb;border-top:1px solid var(--ride-line)}
[data-ride-journey] .scratch-guide h2,[data-ride-journey] .scratch-section-title h2{font-family:Georgia,serif}
.ride-chapter{padding:clamp(3.25rem,7vw,7rem) var(--inset);border-top:1px solid var(--ride-line);scroll-margin-top:1rem}
.ride-intro{max-width:47rem;margin-bottom:clamp(1.5rem,4vw,3.25rem)}
.designed-site .ride-chapter h2{font:500 clamp(2.75rem,6vw,6.8rem)/.96 Georgia,serif;letter-spacing:-.055em;text-wrap:balance}
.ride-intro p{max-width:45ch;margin-top:.95rem;font-size:clamp(1rem,1.65vw,1.22rem)}
.designed-site .ride-chapter h3,.designed-site .ride-cruise h3{font:500 clamp(1.9rem,4vw,4rem)/1.03 Georgia,serif;letter-spacing:-.035em}
.ride-map-chapter{background:#143b48;color:#fff9e5}
.ride-map-grid{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,.85fr);align-items:stretch;min-width:0}
.ride-map{position:relative;isolation:isolate;min-height:18rem;aspect-ratio:1.4;background:#e4eee4;color:var(--ride-ink);overflow:hidden}
.ride-map svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.ride-map [data-map-line]{stroke:#587a79;stroke-width:1.6;stroke-dasharray:5 5}
.ride-map [data-map-line].is-active{stroke:#07566c;stroke-width:3.2;stroke-dasharray:none}
.ride-map button,.ride-map-base{position:absolute;transform:translate(-50%,-50%);font:700 .83rem/1.1 system-ui,sans-serif}
.ride-map button{color:#173b44;background:#fffaf1;border:1px solid #507781;border-radius:1.5rem;min-height:44px;min-width:48px;cursor:pointer}
.ride-map button[aria-pressed=true]{color:#fff;background:#0c5663;border-color:#0c5663}
.ride-map-base{left:67%;top:42%;padding:.55rem .7rem;background:#233d44;color:#fff;border-radius:.1rem;text-align:center;max-width:38%}
.ride-map-reading{background:#204d5c;padding:clamp(1.2rem,4vw,3.5rem);align-content:center}
.ride-map-reading p{margin-top:.7rem}
.ride-route-fare{font-size:1.55rem;font-weight:700}
.ride-actions{display:flex;align-items:center;gap:.75rem 1.3rem;flex-wrap:wrap;margin-top:1.35rem}
.ride-action{display:inline-flex;align-items:center;min-height:44px;padding:.65rem .95rem;background:#0c5663;color:#fff!important;font-weight:700}
.ride-map-chapter .ride-action,.ride-contact-chapter .ride-action{background:#e3f2eb;color:#153943!important}
.ride-cruise{margin:0 var(--inset);display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);background:#d9eae8}
.ride-cruise img,.ride-fleet img{display:block;width:100%;height:100%;object-fit:cover}
.ride-cruise img{aspect-ratio:1.75}
.ride-cruise div,.ride-fleet article div{padding:clamp(1.25rem,4vw,3.75rem);align-content:center}
.ride-cruise p,.ride-fleet p{margin-top:.8rem;max-width:43ch}
.ride-fleet-chapter{border-top:none}
.ride-choice{display:flex;flex-wrap:wrap;gap:.6rem;margin-bottom:1.35rem}
.ride-choice button{border:1px solid #547177;background:transparent;min-height:44px;padding:.45rem .8rem;color:inherit;cursor:pointer;font:650 .9rem system-ui}
.ride-choice button[aria-pressed=true]{background:var(--ride-sea);color:white}
.ride-fleet{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,22rem),1fr));gap:clamp(1rem,3vw,2rem)}
.ride-fleet article{border-bottom:1px solid var(--ride-line);min-width:0}
.ride-fleet img{height:auto;aspect-ratio:1.5}
.ride-fleet article div{padding-inline:0}
.ride-estimate-chapter{background:#dcece8}
.ride-estimator{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:1rem}
.ride-estimator fieldset{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,13rem),1fr));gap:.8rem;border:1px solid #799992;padding:1rem;min-inline-size:0}
.ride-estimator legend{padding-inline:.45rem;font-weight:700}
.ride-estimator label{display:grid;gap:.25rem;min-width:0;font-weight:650}
.ride-estimator select{width:100%;min-height:44px;background:#fffef9;border:1px solid #507781;color:inherit;padding:.55rem;font:inherit}
.ride-total{background:#edf4eb;padding:1.3rem;align-self:stretch;align-content:center;overflow-wrap:anywhere}
.ride-total strong{display:block;font:500 clamp(2rem,5vw,4.25rem)/1.05 Georgia,serif;margin:.4rem 0}
.ride-story{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,17rem),1fr));gap:1.4rem}
.ride-story li{border-top:1px solid var(--ride-line);padding-top:1rem}
.designed-site .ride-story h3{font-size:clamp(1.5rem,3vw,2.7rem);margin-bottom:.6rem}
.ride-faq{margin-top:clamp(2rem,5vw,5rem);max-width:50rem}
.ride-faq details{margin-top:.65rem;border-bottom:1px solid var(--ride-line);padding-bottom:.65rem}
.ride-faq summary{font-weight:700;min-height:44px;align-content:center;cursor:pointer}
.ride-faq details p{padding-bottom:.6rem}
.ride-fine{margin-top:1rem;font-size:.87rem}
.ride-reviews{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,15rem),1fr));gap:1.5rem}
.ride-reviews figure{margin:0;padding:1.2rem 0;border-top:2px solid #537579}
.ride-reviews blockquote{margin:0;font:500 clamp(1.22rem,2.1vw,1.72rem)/1.35 Georgia,serif}
.ride-reviews figcaption{margin-top:.75rem;font-weight:650}
.ride-contact-chapter{background:#143b48;color:#fff9e5}
.ride-contact-chapter a:not(.ride-action){text-decoration:underline;text-underline-offset:.2em}
[data-ride-journey] :is(button,a,select):focus-visible{outline:3px solid currentColor;outline-offset:3px}
[data-ride-journey] [hidden]{display:none!important}
@media(max-width:700px){
  .ride-map-grid,.ride-cruise,.ride-estimator{grid-template-columns:minmax(0,1fr)}
  .ride-map{min-height:17rem;aspect-ratio:1.17}
}
@media(prefers-reduced-motion:no-preference){
  [data-ride-journey]:is([data-level="2"],[data-level="3"]) [data-map-line]{transition:stroke .25s,stroke-width .25s}
  [data-ride-journey]:is([data-level="2"],[data-level="3"]) .scratch-index .scratch-media img{animation:ride-photo .85s ease both}
  @keyframes ride-photo{from{clip-path:inset(0 6% 0 0);opacity:.7}to{clip-path:inset(0);opacity:1}}
}
`;
