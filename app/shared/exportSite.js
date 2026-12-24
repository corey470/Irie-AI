import { RIDE_JOURNEY_SCRIPT } from './rideJourney.js';
import { hasRideJourney } from './rideJourneyData.js';
import {styledDocument} from './specialDesign.js';
import { authoredTemplateFor } from './authored/index.js';
// Renders a generated site into one self-contained HTML file.
//
// The site is described as data (see shared/generate.js), so the same site
// that is published can be exported as a single .html file with its styles
// inlined — no build step, no dependencies, no hosting required.
import { MOTION_CSS, MOTION_RUNTIME, splitCharsHtml } from './siteMotion.js';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SitePresentation, SITE_PRESENTATION_RUNTIME, showsPresentation } from './sitePresentation.js';
import { PlannedWebsite, PLANNED_WEBSITE_CSS, plannedFilmScript } from './plannedWebsite.js';
import { CinematicPage, WebsiteScene, CINEMATIC_CSS, SCENE_CSS, cinematicScript } from './cinematicPage.js';
import { heroPhoto, heroScene, heroVideoScript } from './heroMedia.js';
import { DesignedPage, DESIGNED_PAGE_CSS } from './designedPage.js';
import { insertRiseCalendar } from './riseCalendar.js';

const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const themeVars = (site) => {
  const t = site.theme || {};
  return [
    `--bg:${t.bg || '#ffffff'}`,
    `--surface:${t.surface || '#f5f5f5'}`,
    `--ink:${t.ink || '#202020'}`,
    `--muted:${t.muted || '#666666'}`,
    `--accent:${t.accent || '#156d95'}`,
    `--accent-ink:${t.accentInk || '#ffffff'}`,
    `--accent2:${t.accent2 || t.accent || '#167e6c'}`,
    `--line:${t.line || '#e5e5e5'}`,
    `--radius:${t.radius === '0px' ? '0px' : t.radius || '14px'}`,
    `--card-radius:${t.cardRadius === '0px' ? '0px' : t.cardRadius || '18px'}`,
    `--border:${t.border || `1px solid ${t.line || '#e5e5e5'}`}`,
    `--shadow:${t.shadow || 'none'}`,
    `--display:${t.display || "'Geist', system-ui, sans-serif"}`,
    `--body:${t.body || "'Geist', system-ui, sans-serif"}`,
    `--mono:${t.mono || 'ui-monospace, monospace'}`,
    `--display-weight:${t.displayWeight || 600}`,
    `--tracking:${t.tracking || '-0.02em'}`,
  ].join(';');
};

const CSS = `
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
html{-webkit-text-size-adjust:100%;scroll-behavior:smooth}
body{background:var(--bg);color:var(--ink);font-family:var(--body);font-size:16px;line-height:1.6}
img,svg{display:block;max-width:100%}
a{color:inherit}
.wrap{max-width:1080px;margin:0 auto;padding:0 32px}
section{padding:56px 0}
.sec-tint{background:var(--surface)}
.sec-dark{background:var(--ink);color:var(--bg)}
.sec-accent{background:var(--accent);color:var(--accent-ink)}
.eyebrow{font-family:var(--mono);font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--accent);margin:0}
.sec-dark .eyebrow{color:var(--accent2)}
h1,h2,h3{font-family:var(--display);font-weight:var(--display-weight);letter-spacing:var(--tracking);line-height:1.1}
h1{font-size:clamp(2rem,5vw,3.25rem)}
h2{font-size:clamp(1.5rem,3.2vw,2.25rem);margin-top:10px}
h3{font-size:18px;margin-top:8px}
p{color:var(--muted)}
.sec-dark p{color:color-mix(in srgb,var(--bg) 78%,transparent)}
.lead{max-width:34rem;margin-top:18px;font-size:16px}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:20px}
.chips span{border:1px solid var(--line);border-radius:999px;padding:6px 12px;font-size:13px;color:var(--muted)}
.btn{display:inline-block;border-radius:var(--radius);padding:12px 20px;font-size:15px;font-weight:500;text-decoration:none}
.btn-primary{background:var(--accent);color:var(--accent-ink)}
.btn-ghost{border:var(--border);color:var(--ink)}
.actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:28px}
.card{border:var(--border);border-radius:var(--card-radius);padding:20px;background:var(--surface);box-shadow:var(--shadow)}
.grid{display:grid;gap:16px}
.g2{grid-template-columns:repeat(auto-fit,minmax(240px,1fr))}
.g3{grid-template-columns:repeat(auto-fit,minmax(180px,1fr))}
.g4{grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}
.photo{height:240px;border-radius:var(--radius);background:linear-gradient(135deg,var(--accent),var(--accent2));display:flex;align-items:flex-end;padding:16px;color:var(--accent-ink);font-family:var(--mono);font-size:12px;letter-spacing:.08em;text-transform:uppercase}
nav{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:20px 32px;border-bottom:1px solid var(--line);position:sticky;top:0;z-index:10;background:var(--bg)}
nav .links{display:flex;align-items:center;gap:20px}
nav .links a{color:var(--muted);font-size:14px;text-decoration:none}
nav .links a:hover{color:var(--ink)}
.marquee{overflow:hidden;border-block:1px solid var(--line);background:var(--accent);color:var(--accent-ink);padding:14px 0}
.marquee div{display:flex;gap:36px;white-space:nowrap;font-family:var(--mono);font-size:13px;letter-spacing:.1em;text-transform:uppercase}
.stat b{display:block;font-family:var(--display);font-weight:var(--display-weight);font-size:clamp(1.75rem,3.5vw,2.75rem);letter-spacing:var(--tracking)}
.stat span{color:var(--muted);font-size:14px}
figure{margin:0}
blockquote{font-family:var(--display);font-size:17px;line-height:1.5;letter-spacing:var(--tracking)}
figcaption{margin-top:14px;font-size:13px;color:var(--muted)}
ul.plain{list-style:none;padding:0;margin:20px 0 0;display:grid;gap:10px}
ul.plain li{display:flex;gap:10px;color:var(--ink);font-size:14px}
ul.plain li::before{content:"✓";color:var(--accent)}
.rows{margin-top:24px;border-top:1px solid var(--line)}
.rows div{display:flex;justify-content:space-between;gap:16px;padding:10px 0;border-bottom:1px solid var(--line);font-size:14px}
.faq-item{padding:18px 0;border-bottom:1px solid var(--line)}
.faq-item b{display:block;font-family:var(--display);font-weight:var(--display-weight);letter-spacing:var(--tracking);font-size:17px;margin-bottom:8px}
footer{padding:40px 32px;border-top:1px solid var(--line)}
footer .cols{display:flex;flex-wrap:wrap;gap:24px;justify-content:space-between;max-width:1080px;margin:0 auto}
footer p{font-size:14px;max-width:30rem}
@media (max-width:640px){.wrap{padding:0 20px}nav{padding:16px 20px}nav .links a:not(.btn){display:none}}
@media print{nav{position:static}}
`;




function renderSection(s) {
  switch (s.type) {
    case 'nav':
      return `<nav><strong>${esc(s.mark || '')}</strong><div class="links">${(s.links || [])
        .map((l) => `<a href="${esc(l.href)}">${esc(l.label)}</a>`)
        .join('')}<a class="btn btn-primary" href="#contact">${esc(s.cta || '')}</a></div></nav>`;

    case 'hero': {
      const photo = `<div class="photo">${esc(s.eyebrow || '')}</div>`;
      const text = `<div><p class="eyebrow">${esc(s.eyebrow || '')}</p><h1 class="r-hero-title">${splitCharsHtml(s.title || '')}</h1><p class="lead">${esc(s.sub || '')}</p>${
        (s.chips || []).length
          ? `<div class="chips">${s.chips.map((c) => `<span>${esc(c)}</span>`).join('')}</div>`
          : ''
      }<div class="actions"><a class="btn btn-primary" href="#contact">${esc(s.primary || '')}</a><a class="btn btn-ghost" href="#services">${esc(s.secondary || '')}</a></div></div>`;
      return `<section><div class="wrap grid g2" style="align-items:center">${text}${photo}</div></section>`;
    }

    case 'trust':
      return `<section class="sec-tint"><div class="wrap"><ul class="plain" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">${(s.items || [])
        .map((i) => `<li>${esc(i)}</li>`)
        .join('')}</ul></div></section>`;

    case 'marquee':
      return `<div class="marquee"><div>${(s.items || []).map((i) => `<span>${esc(i)}</span>`).join('')}</div></div>`;

    case 'services':
    case 'pillars':
    case 'specs':
      return `<section id="services"><div class="wrap"><p class="eyebrow">${esc(s.eyebrow || '')}</p><h2>${esc(s.title || '')}</h2><div class="grid g2" style="margin-top:32px">${(s.items || [])
        .map(
          (it) => `<article class="card">${it.index ? `<p class="eyebrow">${esc(it.index)}</p>` : ''}<h3>${esc(it.name)}</h3><p style="margin-top:8px;font-size:14px">${esc(it.desc)}</p>${
            it.price || it.duration ? `<p style="font-family:var(--mono);font-size:13px;margin-top:14px;color:var(--ink)">${esc([it.price, it.duration].filter(Boolean).join(' · '))}</p>` : ''
          }</article>`
        )
        .join('')}</div></div></section>`;

    case 'stats':
    case 'results':
      return `<section class="sec-tint"><div class="wrap"><div class="grid g3">${(s.items || [])
        .map((it) => `<div class="stat"><b>${esc(it.value)}</b><span>${esc(it.label)}</span></div>`)
        .join('')}</div></div></section>`;

    case 'about':
    case 'story':
    case 'bio':
      return `<section><div class="wrap grid g2" style="align-items:start"><div><p class="eyebrow">${esc(s.eyebrow || 'About')}</p><h2>${esc(s.title || '')}</h2>${
        s.line ? `<p style="font-family:var(--display);font-size:18px;color:var(--accent);margin-top:16px">${esc(s.line)}</p>` : ''
      }</div><div>${(s.paragraphs || []).map((p) => `<p style="margin-bottom:14px">${esc(p)}</p>`).join('')}<ul class="plain">${(s.points || [])
        .map((p) => `<li>${esc(p)}</li>`)
        .join('')}</ul></div></div></section>`;

    case 'process':
      return `<section class="sec-tint"><div class="wrap"><p class="eyebrow">${esc(s.eyebrow || '')}</p><h2>${esc(s.title || '')}</h2><div class="grid g3" style="margin-top:32px">${(s.steps || [])
        .map((st, i) => `<div><p class="eyebrow">${String(i + 1).padStart(2, '0')}</p><h3>${esc(st.title)}</h3><p style="margin-top:6px;font-size:14px">${esc(st.desc)}</p></div>`)
        .join('')}</div></div></section>`;

    case 'gallery':
    case 'rail':
      return `<section><div class="wrap"><p class="eyebrow">${esc(s.eyebrow || '')}</p>${
        s.title ? `<h2>${esc(s.title)}</h2>` : ''
      }<div class="grid g3" style="margin-top:28px">${Array.from({ length: s.count || 6 })
        .map((_, i) => `<div class="photo">${esc(s.eyebrow || '')} ${i + 1}</div>`)
        .join('')}</div></div></section>`;

    case 'testimonials':
      return `<section class="sec-tint"><div class="wrap"><p class="eyebrow">${esc(s.eyebrow || '')}</p><h2>${esc(s.title || '')}</h2><div class="grid g2" style="margin-top:32px">${(s.items || [])
        .map(
          (t) => `<figure class="card" style="background:var(--bg)"><blockquote>“${esc(t.quote)}”</blockquote><figcaption><strong style="color:var(--ink)">${esc(t.name)}</strong> · ${esc(t.detail)}</figcaption></figure>`
        )
        .join('')}</div></div></section>`;

    case 'team':
      return `<section><div class="wrap"><p class="eyebrow">${esc(s.eyebrow || '')}</p><h2>${esc(s.title || '')}</h2><div class="grid g2" style="margin-top:32px">${(s.members || [])
        .map((m) => `<div><div class="photo">${esc(m.name)}</div><h3>${esc(m.name)}</h3><p style="font-size:14px">${esc(m.role)}</p></div>`)
        .join('')}</div></div></section>`;

    case 'events':
      return `<section class="sec-tint"><div class="wrap"><p class="eyebrow">${esc(s.eyebrow || '')}</p><h2>${esc(s.title || '')}</h2><div style="margin-top:28px;display:grid;gap:12px">${(s.items || [])
        .map(
          (it) => `<div style="display:flex;gap:18px;align-items:center;border:var(--border);border-radius:var(--radius);padding:16px;background:var(--bg)"><span style="font-family:var(--mono);font-size:13px;color:var(--accent)">${esc(it.date)}</span><strong style="font-family:var(--display)">${esc(it.title)}</strong><span style="margin-left:auto;color:var(--muted);font-size:14px">${esc(it.place)}</span></div>`
        )
        .join('')}</div></div></section>`;

    case 'visit':
    case 'contact':
      return `<section id="contact"><div class="wrap grid g2" style="align-items:start"><div><p class="eyebrow">${esc(s.eyebrow || 'Visit')}</p><h2>${esc(s.title || '')}</h2><p style="margin-top:16px">${esc(s.address || '')}</p><p style="margin-top:8px;color:var(--ink)">${esc(s.phone || '')} · ${esc(s.email || '')}</p></div><div class="card">${(s.hours || [])
        .map((h) => `<div class="rows" style="margin:0"><div><span style="color:var(--ink)">${esc(h.d)}</span><span style="color:var(--muted)">${esc(h.h)}</span></div></div>`)
        .join('')}</div></div></section>`;

    case 'schedule':
      return `<section class="sec-tint"><div class="wrap"><p class="eyebrow">${esc(s.eyebrow || '')}</p><h2>${esc(s.title || '')}</h2><div style="margin-top:28px">${(s.items || [])
        .map(
          (it) => `<div class="rows" style="display:flex;gap:18px;align-items:baseline;padding:10px 0;border-bottom:1px solid var(--line)"><strong style="font-family:var(--display);min-width:120px">${esc(it.d)}</strong><span style="font-family:var(--mono);font-size:14px;color:var(--muted)">${esc(it.h)}</span><span style="margin-left:auto;color:var(--muted);font-size:13px">${esc(it.note || '')}</span></div>`
        )
        .join('')}</div></div></section>`;

    case 'principles':
      return `<section class="sec-dark"><div class="wrap"><p class="eyebrow">${esc(s.eyebrow || '')}</p><h2>${esc(s.title || '')}</h2><div class="grid g3" style="margin-top:28px">${(s.items || [])
        .map((i) => `<p style="font-family:var(--display);font-size:18px;letter-spacing:var(--tracking);color:var(--bg)">${esc(i)}</p>`)
        .join('')}</div></div></section>`;

    case 'signature':
      return `<section><div class="wrap"><p class="eyebrow">${esc(s.eyebrow || '')}</p><h2>${esc(s.title || '')}</h2><div class="grid g2" style="margin-top:28px">${(s.items || [])
        .map(
          (it) => `<div class="card"><h3>${esc(it.name)}</h3><p style="margin-top:6px;font-size:14px">${esc(it.desc)}</p><p style="font-family:var(--mono);font-size:13px;margin-top:12px;color:var(--ink)">${esc(it.price || '')}</p></div>`
        )
        .join('')}</div></div></section>`;

    case 'faq':
      return `<section class="sec-tint"><div class="wrap"><p class="eyebrow">${esc(s.eyebrow || '')}</p><h2>${esc(s.title || '')}</h2><div style="margin-top:24px;border-top:1px solid var(--line)">${(s.items || [])
        .map((f) => `<div class="faq-item"><b>${esc(f.q)}</b><p>${esc(f.a)}</p></div>`)
        .join('')}</div></div></section>`;

    case 'cta':
      return `<section class="sec-accent"><div class="wrap" style="display:flex;flex-wrap:wrap;gap:24px;align-items:center;justify-content:space-between"><div><h2>${esc(s.title || '')}</h2><p style="margin-top:10px;color:inherit;opacity:.9">${esc(s.sub || '')}</p></div><div class="actions" style="margin:0"><a class="btn" style="background:var(--accent-ink);color:var(--accent)" href="#contact">${esc(s.primary || '')}</a><a class="btn" style="border:1px solid var(--accent-ink)" href="tel:${esc(String(s.secondary || '').replace(/[^\d+]/g, ''))}">${esc(s.secondary || '')}</a></div></div></section>`;

    case 'footer':
      return `<footer><div class="cols"><div><h3 style="margin:0">${esc(s.name || '')}</h3><p style="margin-top:8px">${esc(s.blurb || '')}</p></div><div style="text-align:right;font-size:14px;color:var(--muted)"><p>${esc(s.phone || '')}</p><p>${esc(s.email || '')}</p><p>${esc(s.city || '')}</p></div></div></footer>`;

    default:
      return '';
  }
}

export function exportSiteHtml(site, options) {
  return site ? insertRiseCalendar(styledDocument(exportSiteDocument(site, options),site.design || {}), site) : null;
}

function exportSiteDocument(site, { assetUrl, modelViewerSource } = {}) {
  const presentation = showsPresentation(site) ? `<script>${SITE_PRESENTATION_RUNTIME}</script>` : '';
  const scene = heroScene(site.media?.scene);
  const viewerScript = scene && modelViewerSource
    ? `<script type="module">${modelViewerSource.replace(/<\/script/gi, '<\\/script')}</script>`
    : '';
  const sceneMarkup = scene
    ? `<style>${SCENE_CSS}</style>${renderToStaticMarkup(createElement(WebsiteScene, { scene, poster: heroPhoto(site.media.image) }))}${viewerScript}`
    : '';
  if (site.design?.pagePlan || site.design?.cinematic) {
    const planned = Boolean(site.design.pagePlan);
    const markup = renderToStaticMarkup(createElement(planned ? PlannedWebsite : CinematicPage, { site, includeStyles: false }));
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(site.meta?.title || '')}</title><meta name="description" content="${esc(site.meta?.description || '')}"><style>body{margin:0}${planned ? PLANNED_WEBSITE_CSS : CINEMATIC_CSS}</style></head><body>${markup}<script>${planned ? plannedFilmScript : cinematicScript}</script>${viewerScript}${presentation}</body></html>`;
  }
  const authored = authoredTemplateFor(site.design);
  if (authored) {
    const intro = presentation ? renderToStaticMarkup(createElement(SitePresentation, {site})) : '';
    return authored.render(site, { assetUrl }).replace('</body>', () => `${intro}${presentation}${sceneMarkup}</body>`);
  }
  if (site.design) {
    const markup = renderToStaticMarkup(createElement(DesignedPage, { site, includeStyles: false }));
    const ride = hasRideJourney(site) ? `<script>${RIDE_JOURNEY_SCRIPT}</script>` : '';
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(site.meta?.title || '')}</title><meta name="description" content="${esc(site.meta?.description || '')}"><style>body{margin:0}${DESIGNED_PAGE_CSS}</style></head><body>${markup}${site.media?.video ? `<script>${heroVideoScript}</script>` : ''}${sceneMarkup}${presentation}${ride}</body></html>`;
  }
  const meta = site.meta || {};
  const title = meta.title || site.brand?.name || 'Website';
  const description = meta.description || '';
  const level = Number(site.animation) || 2;
  const intro = presentation ? renderToStaticMarkup(createElement(SitePresentation,{site})) : '';
  const blocks = site.sections || [];
  const footerIndex = blocks.findIndex(block=>block.type==='footer');
  const sections = blocks
    .map((s,i) => `${i === footerIndex ? intro : ''}<div class="r-sec r-reveal">${renderSection(s)}</div>`)
    .join('\n') + (footerIndex < 0 ? intro : '');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('r-js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${description ? `<meta name="description" content="${esc(description)}">` : ''}
<meta property="og:title" content="${esc(title)}">
${description ? `<meta property="og:description" content="${esc(description)}">` : ''}
<style>
:root{${themeVars(site)}}
${CSS}
${MOTION_CSS}
</style>
</head>
<body data-animation="${level}" data-motion="${site.motion || 'cinematic'}">
${sections}
<script>
${MOTION_RUNTIME}
</script>
${sceneMarkup}
${presentation}
</body>
</html>
`;
}
