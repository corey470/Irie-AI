// Vendored from corey470/irie-sites-app at 3c28e3239e9a39907907725ee13af52bdafe4fb7.
import { pageLinksHtml } from "./nav.js";
import { filmStage, filmCss, filmJs, filmCredit } from "./film.js";
const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Instrument+Sans:wght@400;500;600&display=swap" rel="stylesheet">`;
const LEDGERS = new WeakMap();
function resetLedger(brief) {
    LEDGERS.set(brief, new Set());
}
function claim(brief, key) {
    let used = LEDGERS.get(brief);
    if (!used) {
        used = new Set();
        LEDGERS.set(brief, used);
    }
    if (used.has(key)) return false;
    used.add(key);
    return true;
}
function taken(brief, key) {
    return LEDGERS.get(brief)?.has(key) ?? false;
}
function pickLogistic(logistics, test) {
    const key = Object.keys(logistics).find((k)=>test.test(k) && logistics[k]?.trim());
    return key ? {
        key,
        value: logistics[key].trim()
    } : null;
}
function contactOf(logistics) {
    return {
        phone: pickLogistic(logistics, /phone|call|tel|mobile|number/i),
        link: pickLogistic(logistics, /site|link|url|book/i)
    };
}
function telHref(value) {
    return `tel:${value.replace(/[^\d+]/g, "")}`;
}
function action(ctx) {
    const label = ctx.brief.primaryAction?.label?.trim();
    const href = ctx.esc(ctx.brief.primaryAction?.href?.trim() || "#release");
    return {
        text: label ?? "",
        label: label ? ctx.esc(label) : ctx.todo("the one release action"),
        href,
        real: Boolean(label)
    };
}
function clausesOf(text) {
    return text.split(/\s*[—–·|;]\s*|\s*\.\s+/).map((part)=>part.replace(/^[\s,.;:—–-]+|[\s,.;:—–-]+$/g, "").trim()).filter(Boolean);
}
function heroClaim(brief) {
    const headline = brief.headline?.trim();
    if (headline) return {
        clauses: clausesOf(headline).slice(0, 2),
        source: "headline"
    };
    const terms = brief.offer?.terms?.trim();
    if (terms) {
        const clauses = clausesOf(terms).slice(0, 2);
        if (clauses.length) return {
            clauses,
            source: "offer.terms"
        };
    }
    const audience = brief.audience?.trim();
    if (audience) return {
        clauses: [
            `For ${audience}`
        ],
        source: "audience"
    };
    const name = brief.offer?.name?.trim();
    if (name) return {
        clauses: [
            name
        ],
        source: "offer.name"
    };
    const brand = brief.brand?.trim();
    if (brand) return {
        clauses: [
            brand
        ],
        source: "brand"
    };
    return null;
}
const css = (ctx)=>{
    const { canvas, ink, signal } = ctx.plan.palette;
    return `
:root{--canvas:${canvas};--ink:${ink};--signal:${signal}}
*{box-sizing:border-box}
html{scroll-behavior:smooth;overflow-x:clip}
body{margin:0;background:var(--canvas);color:var(--ink);font:400 1.0625rem/1.55 "Instrument Sans",system-ui,sans-serif;-webkit-font-smoothing:antialiased;overflow-x:clip}
img{max-width:100%}
.wrap{width:min(100%,1200px);margin-inline:auto;padding:0 clamp(1.1rem,4vw,3rem)}
.micro{font:600 .68rem/1.4 "Instrument Sans",system-ui,sans-serif;letter-spacing:.24em;text-transform:uppercase}
.mid{font:400 clamp(1.02rem,1.4vw,1.3rem)/1.55 "Instrument Sans",system-ui,sans-serif}
a{color:inherit}

/* ---- Chrome: a launch page has no menu, and no bar. One small mark,
   centred at the top like a maker's stamp — everything else is the film.
   The one action lives inside the page, where the sequence earns it. ---- */
.nav{position:fixed;inset:0 0 auto;z-index:40;display:flex;justify-content:center;padding:clamp(.9rem,2.2vw,1.5rem) clamp(1.1rem,4vw,3rem);pointer-events:none}
.nav .mark{pointer-events:auto;font-family:"Bebas Neue",Impact,sans-serif;font-size:1.15rem;line-height:1;letter-spacing:.34em;text-transform:uppercase;text-decoration:none;opacity:.85}
.nav .mark:hover{opacity:1;color:var(--signal)}

/* ---- Hero: the film is the stage; the type is edge-weighted. ---- */
.hero{position:relative;min-height:100svh;display:flex;align-items:flex-end;overflow:hidden;color:var(--ink)}
.hero .wrap{position:relative;z-index:2;width:100%;padding-top:clamp(5rem,14vh,9rem);padding-bottom:clamp(2.2rem,7vh,4.5rem)}
/* The frame: a brass hairline inset — the controlled edge of the stage. */
.hero::after{content:"";position:absolute;z-index:2;inset:clamp(.7rem,1.6vw,1.4rem);border:1px solid color-mix(in srgb,var(--signal) 42%,transparent);pointer-events:none}
.film-scrim{background:
  linear-gradient(180deg,color-mix(in srgb,var(--canvas) 55%,transparent),transparent 34%,color-mix(in srgb,var(--canvas) 24%,transparent) 62%,color-mix(in srgb,var(--canvas) 88%,transparent)),
  linear-gradient(78deg,color-mix(in srgb,var(--canvas) 82%,transparent) 0 22%,transparent 58%)}
/* The filmless stage: ONE slow light drift. Never rendered over a film. */
.stage{position:absolute;inset:0;background:
  radial-gradient(120% 90% at 82% 8%,color-mix(in srgb,var(--signal) 16%,transparent),transparent 55%),
  radial-gradient(90% 70% at 12% 96%,color-mix(in srgb,var(--signal) 9%,transparent),transparent 60%)}
.hero .kick{margin:0 0 clamp(1rem,2.4vh,1.6rem);color:var(--signal)}
.hero h1{margin:0;font-family:"Bebas Neue",Impact,sans-serif;font-weight:400;line-height:.9;letter-spacing:.012em;text-transform:uppercase;max-width:12ch;text-wrap:balance}
.hero h1 .ln{display:block;font-size:clamp(3rem,10.5vw,8.5rem)}
.hero h1 .lit{color:var(--signal)}
.hero .lede{max-width:52ch;margin:clamp(1.1rem,2.6vh,1.7rem) 0 0;opacity:.85}
.hero .cta{display:flex;flex-wrap:wrap;align-items:center;gap:1rem 1.6rem;margin-top:clamp(1.4rem,3.4vh,2.2rem)}
.btn{display:inline-flex;align-items:center;min-height:52px;padding:1rem 2.4rem;background:var(--signal);color:var(--canvas);font-family:"Bebas Neue",Impact,sans-serif;font-size:1.4rem;line-height:1;letter-spacing:.09em;text-transform:uppercase;text-decoration:none;border:1px solid var(--signal)}
.btn:hover{background:transparent;color:var(--signal)}
.tel{text-decoration:none;border-bottom:1px solid var(--signal);padding-bottom:.15rem}
.tel:hover{color:var(--signal)}

/* ---- The sequence: every band is a numbered step, and the light varies. ---- */
.step{position:relative;padding:clamp(2.4rem,calc(1.4rem + var(--rows,2)*1.1rem),6rem) 0;border-top:1px solid color-mix(in srgb,var(--ink) 14%,transparent);scroll-margin-top:72px}
.step--lift{background:linear-gradient(180deg,color-mix(in srgb,var(--ink) 5%,var(--canvas)),var(--canvas))}
.step .head{display:flex;align-items:baseline;gap:1rem;margin:0 0 clamp(1.2rem,2.6vw,2rem)}
.step .ix{font-family:"Bebas Neue",Impact,sans-serif;font-size:1.05rem;letter-spacing:.14em;color:var(--signal)}
.step .name{margin:0;font:600 .72rem/1.4 "Instrument Sans",system-ui,sans-serif;letter-spacing:.24em;text-transform:uppercase;opacity:.6}

/* ---- The reveal: the one full-scale moment. Never obscured again.
   The film's own frame glows dimly behind it — the luminous reveal,
   literal: the product stands in its own light. ---- */
.reveal{background-color:var(--canvas);background-size:cover;background-position:center}
.reveal::after{content:"";position:absolute;inset:0;background:
  linear-gradient(180deg,color-mix(in srgb,var(--canvas) 97%,transparent),color-mix(in srgb,var(--canvas) 72%,transparent) 50%,color-mix(in srgb,var(--canvas) 95%,transparent)),
  radial-gradient(70% 90% at 50% 55%,color-mix(in srgb,var(--signal) 10%,transparent),transparent 62%)}
.reveal .wrap{position:relative;z-index:1}
.reveal .thing{margin:0;font-family:"Bebas Neue",Impact,sans-serif;font-weight:400;font-size:clamp(3.4rem,13vw,11rem);line-height:.9;letter-spacing:.01em;text-transform:uppercase;text-wrap:balance;text-shadow:0 0 90px color-mix(in srgb,var(--signal) 38%,transparent)}
.reveal .price{display:flex;flex-wrap:wrap;align-items:baseline;gap:.9rem 1.4rem;margin:clamp(1rem,2.4vw,1.8rem) 0 0}
.reveal .amt{font-family:"Bebas Neue",Impact,sans-serif;font-size:clamp(2rem,4.6vw,3.6rem);line-height:1;color:var(--signal)}
.reveal .terms{margin:0;opacity:.75;max-width:56ch}

/* ---- Evidence: a ledger, not cards. ---- */
.led{list-style:none;margin:0;padding:0;counter-reset:n;border-top:1px solid color-mix(in srgb,var(--ink) 30%,transparent)}
.led li{counter-increment:n;display:grid;grid-template-columns:3rem minmax(0,1fr);gap:clamp(.8rem,2vw,1.5rem);align-items:baseline;padding:clamp(.85rem,1.6vw,1.2rem) 0;border-bottom:1px solid color-mix(in srgb,var(--ink) 13%,transparent)}
.led li::before{content:counter(n,decimal-leading-zero);font-family:"Bebas Neue",Impact,sans-serif;font-size:1.05rem;color:var(--signal);opacity:.9}
.led p{margin:0}
.led.solo li{grid-template-columns:1fr}
.led.solo li::before{display:none}
.loud{margin:0 0 clamp(1rem,2.2vw,1.6rem);font-family:"Bebas Neue",Impact,sans-serif;font-weight:400;font-size:clamp(2rem,5.4vw,4.2rem);line-height:.95;letter-spacing:.012em;text-transform:uppercase;text-wrap:balance;max-width:22ch}
.loud .dial{color:inherit;text-decoration:none}
.loud .dial:hover{color:var(--signal)}

/* ---- Release: the close is a decision point. ---- */
.release{border-top:1px solid color-mix(in srgb,var(--signal) 45%,transparent)}
.release .loud{max-width:16ch;font-size:clamp(2.6rem,8vw,6.5rem)}
.release .cta{display:flex;flex-wrap:wrap;align-items:center;gap:1rem 1.6rem}
.release .btn{padding:1.15rem 2.9rem;font-size:1.55rem}
.release .terms{margin:1.2rem 0 0;opacity:.7;max-width:56ch}

/* ---- Footer ---- */
.foot{padding:clamp(2rem,4vw,3rem) 0 clamp(2.4rem,5vw,3.4rem);border-top:1px solid color-mix(in srgb,var(--ink) 14%,transparent)}
.foot .brand{margin:0;font-family:"Bebas Neue",Impact,sans-serif;font-size:1.6rem;letter-spacing:.1em;text-transform:uppercase}
.foot p{margin:.6rem 0 0;font-size:.88rem;opacity:.6;overflow-wrap:anywhere}
.foot a:hover{color:var(--signal)}

.ir-todo,.todo{display:inline-block;padding:.15em .55em;border:1px dashed var(--signal);color:var(--signal);font:500 .95rem/1.4 "Instrument Sans",system-ui,sans-serif;letter-spacing:0;text-transform:none}
.btn .ir-todo{border-color:currentColor;color:inherit;font-size:.9rem}

${filmCss}
.film-pause{font-family:"Instrument Sans",system-ui,sans-serif}

@media(max-width:640px){
  .hero h1{max-width:100%}
  .led li{grid-template-columns:2.2rem 1fr}
}`.trim();
};
const motionCss = `
@media (scripting: enabled) and (prefers-reduced-motion: no-preference){
  .rv{opacity:0;transform:translateY(16px)}
  .rv.on{opacity:1;transform:none;transition:opacity 680ms cubic-bezier(.22,.8,.3,1),transform 680ms cubic-bezier(.22,.8,.3,1)}
  .rv[data-d="1"].on{transition-delay:150ms}.rv[data-d="2"].on{transition-delay:300ms}
  .rv[data-d="3"].on{transition-delay:450ms}.rv[data-d="4"].on{transition-delay:600ms}
}
@media (prefers-reduced-motion: no-preference){
  .film-v{animation:sb-settle 1.2s cubic-bezier(.22,.8,.3,1) both}
  .hero h1 .ln{animation:sb-rise 760ms cubic-bezier(.22,.8,.3,1) both;animation-delay:calc(var(--i,0)*160ms + 120ms)}
  .hero .kick,.hero .lede,.hero .cta{animation:sb-rise 720ms cubic-bezier(.22,.8,.3,1) both;animation-delay:460ms}
  .hero .kick{animation-delay:60ms}
  .stage{animation:sb-drift 14s ease-in-out infinite alternate}
}
@keyframes sb-settle{from{transform:scale(1.06)}to{transform:scale(1)}}
@keyframes sb-rise{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
@keyframes sb-drift{from{background-position:0 0,0 0}to{background-position:3% -2%,-2% 2%}}
`.trim();
const motionJs = `
(function(){
var q=[].slice.call(document.querySelectorAll('.rv'));
function show(e){e.classList.add('on')}
if(!('IntersectionObserver' in window)){q.forEach(show)}
else{
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){show(e.target);io.unobserve(e.target)}})},{threshold:0,rootMargin:'0px 0px -8% 0px'});
q.forEach(function(e){io.observe(e)});
setTimeout(function(){q.forEach(function(e){if(e.getBoundingClientRect().top<innerHeight)show(e)})},60);
setTimeout(function(){q.forEach(show);io.disconnect()},4000);
}
${filmJs}
})();`.trim();
function stepHead(index, total, name, esc) {
    return `<div class="head rv"><span class="ix">${String(index).padStart(2, "0")} / ${String(total).padStart(2, "0")}</span><p class="name">${esc(name)}</p></div>`;
}
const sections = (ctx)=>{
    const { plan, brief, esc, todo } = ctx;
    resetLedger(brief);
    const act = action(ctx);
    const contact = contactOf(brief.logistics ?? {});
    const film = filmStage(ctx);
    const claimed = heroClaim(brief);
    if (claimed) claim(brief, claimed.source);
    const lines = claimed ? claimed.clauses.map((clause, i, arr)=>`<span class="ln${i === arr.length - 1 ? " lit" : ""}" style="--i:${i}">${esc(clause)}</span>`).join("") : `<span class="ln">${todo("the claim this launch leads with")}</span>`;
    const what = brief.business?.trim() && claim(brief, "business") ? brief.business.trim().replace(/^./, (c)=>c.toUpperCase()) : "";
    const who = brief.audience?.trim() && claim(brief, "audience") ? brief.audience.trim() : "";
    const lede = what || who ? `<p class="lede mid">${esc(what)}${what && who ? " — " : ""}${who ? `for ${esc(who)}` : ""}.</p>` : "";
    const heroPhone = contact.phone ? `<a class="tel mid" href="${esc(telHref(contact.phone.value))}">${esc(contact.phone.value)}</a>` : "";
    const kick = brief.brand?.trim() && claimed?.source !== "brand" ? `<p class="kick micro">${esc(brief.brand.trim())}</p>` : `<p class="kick micro">Now arriving</p>`;
    const heroId = plan.sections[0]?.id ?? "hero";
    const hero = {
        id: heroId,
        kind: "hero",
        template: "hero",
        html: `<section id="${heroId}" data-irie-section-id="${heroId}" class="hero">
  ${film.hasFilm ? film.html : `<div class="stage" aria-hidden="true"></div>`}
  <div class="wrap">
    ${kick}
    <h1>${lines}</h1>
    ${lede}${film.placeholder}
    <div class="cta"><a class="btn" href="${act.href}">${act.label}</a>${heroPhone}</div>
  </div>
</section>`
    };
    const rest = plan.sections.slice(1);
    const total = plan.sections.length;
    const out = [
        hero
    ];
    const pool = [];
    (brief.mustInclude ?? []).forEach((line)=>{
        if (claim(brief, `must:${line}`)) pool.push(line);
    });
    (brief.proof ?? []).forEach((line)=>{
        if (claim(brief, `proof:${line}`)) pool.push(line);
    });
    const proofSteps = rest.filter((s)=>s.kind === "proof").length;
    let proofStepIndex = 0;
    rest.forEach((section)=>{
        const stepIndex = plan.sections.findIndex((s)=>s.id === section.id) + 1;
        if (section.kind === "value" || section.kind === "offer" || section.kind === "benefits") {
            const name = brief.offer?.name?.trim() && claim(brief, "offer.name") ? esc(brief.offer.name.trim()) : todo("the thing being revealed");
            const price = brief.offer?.price?.trim() && claim(brief, "offer.price") ? `<span class="amt">${esc(brief.offer.price.trim())}</span>` : "";
            const terms = brief.offer?.terms?.trim() && claim(brief, "offer.terms") ? `<p class="terms mid">${esc(brief.offer.terms.trim())}</p>` : "";
            const glow = brief.video?.poster ? ` style="--rows:3;background-image:url('${esc(brief.video.poster)}')"` : ` style="--rows:3"`;
            out.push({
                id: section.id,
                kind: section.kind,
                template: "text-media",
                html: `<section id="${section.id}" data-irie-section-id="${section.id}" class="step reveal"${glow}>
  <div class="wrap">
    ${stepHead(stepIndex, total, "The reveal", esc)}
    <h2 class="thing rv" data-d="1">${name}</h2>
    <div class="price rv" data-d="2">${price}${terms}</div>
  </div>
</section>`
            });
            return;
        }
        if (section.kind === "final-cta" || section.kind === "calendar-cta") {
            const loud = contact.phone ? `<h2 class="loud rv"><a class="dial" href="${esc(telHref(contact.phone.value))}">${esc(contact.phone.value)}</a></h2>` : act.text ? "" : `<h2 class="loud rv">${todo("the one release action")}</h2>`;
            const terms = brief.offer?.terms?.trim() && claim(brief, "offer.terms") ? `<p class="terms mid rv" data-d="2">${esc(brief.offer.terms.trim())}</p>` : "";
            out.push({
                id: section.id,
                kind: section.kind,
                template: "cta",
                html: `<section id="${section.id}" data-irie-section-id="${section.id}" class="step release" style="--rows:3">
  <div class="wrap">
    ${stepHead(stepIndex, total, "Release", esc)}
    ${loud}
    <div class="cta rv" data-d="1"><a class="btn" href="${act.href}">${act.label}</a></div>
    ${terms}
  </div>
</section>`
            });
            return;
        }
        proofStepIndex += 1;
        const remainingSteps = Math.max(proofSteps - proofStepIndex + 1, 1);
        const share = Math.ceil(pool.length / remainingSteps);
        const items = share >= 1 && pool.length - share < 2 ? pool.splice(0, pool.length) : pool.splice(0, share);
        if (!items.length) {
            if (proofStepIndex === 1) {
                out.push({
                    id: section.id,
                    kind: section.kind,
                    template: "text-media",
                    html: `<section id="${section.id}" data-irie-section-id="${section.id}" class="step" style="--rows:1">
  <div class="wrap">
    ${stepHead(stepIndex, total, section.job, esc)}
    <ul class="led solo"><li class="rv"><p class="mid">${todo("one verifiable fact — real numbers or named sources only")}</p></li></ul>
  </div>
</section>`
                });
            }
            return;
        }
        const promoted = proofStepIndex === 1 ? items.shift() : null;
        const loud = promoted ? `<h2 class="loud rv">${esc(promoted)}</h2>` : "";
        const rows = items.length ? `<ul class="led${items.length === 1 ? " solo" : ""}">${items.map((line, i)=>`<li class="rv" data-d="${Math.min(i + 1, 4)}"><p class="mid">${esc(line)}</p></li>`).join("")}</ul>` : "";
        out.push({
            id: section.id,
            kind: section.kind,
            template: "text-media",
            html: `<section id="${section.id}" data-irie-section-id="${section.id}" class="step${proofStepIndex % 2 === 1 ? " step--lift" : ""}" style="--rows:${Math.max(items.length, 1)}">
  <div class="wrap">
    ${stepHead(stepIndex, total, section.job, esc)}
    ${loud}${rows}
  </div>
</section>`
        });
    });
    return out;
};
export const signalBloom = {
    id: "signal-bloom",
    fonts: FONTS,
    css,
    motionCss,
    motionJs,
    nav: (ctx)=>{
        return `<nav class="nav" data-irie-section-id="nav">
  <a class="mark" href="#top">${ctx.esc(ctx.brief.brand || "Untitled")}</a>
  ${pageLinksHtml(ctx.pages ?? [], ctx.esc)}
</nav>`;
    },
    footer: (ctx)=>{
        const rest = Object.entries(ctx.brief.logistics ?? {}).filter(([k, v])=>v?.trim() && !taken(ctx.brief, `log:${k}`)).map(([k, v])=>`${k}: ${v}`);
        const credit = filmCredit(ctx);
        return `<footer class="foot"><div class="wrap">
  <p class="brand">${ctx.esc(ctx.brief.brand || "Untitled")}</p>
  ${rest.length ? `<p>${rest.map((r)=>ctx.esc(r)).join(" · ")}</p>` : ""}
  ${credit ? `<p>${credit}</p>` : ""}
</div></footer>`;
    },
    sections
};
