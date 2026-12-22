import {showcaseSection,SHOWCASE_CSS} from './showcaseSection.js';
import { heroPhoto, heroVideo, heroVideoScript } from '../heroMedia.js';
import { signalBloom } from './signal-bloom/signal-bloom.js';
import { fonts } from './signal-bloom/fonts.js';

export const SIGNAL_BLOOM_VERSION = 'signal-bloom@3c28e32';
export const SIGNAL_BLOOM_ASSET_DIR = '/templates/signal-bloom/';
const samplePhoto = 'helioform.webp';

const palette = { canvas: '#050505', ink: '#F5F1E8', signal: '#C9A84C' };
const defaultAssetUrl = (file) => SIGNAL_BLOOM_ASSET_DIR + file;
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const httpsUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
};

export function signalBloomExample() {
  const name = 'Helioform';
  const intro = 'A light-field camera built by a two-person Berlin optics lab';
  return {
    example: true,
    templateId: null,
    templateLabel: 'Signal Bloom',
    animation: 3,
    brand: { name, city: 'Berlin', phone: '' },
    meta: { title: name, description: intro },
    design: {
      sourceTemplate: SIGNAL_BLOOM_VERSION,
      headline: 'Arrival, not announcement.',
      intro,
      action: 'Explore the release',
      business: { name, city: 'Berlin', phone: '', services: [], photo: defaultAssetUrl(samplePhoto) },
      sample: {
        offer: 'Helioform light-field camera',
        proof: ['Reveal · June 21', 'Serials 001–250', 'Ships worldwide · Q1'],
      },
    },
    sections: [],
  };
}

const stageStyles = `
.stage-photo{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover;object-position:67% 55%}
.stage:has(.stage-photo)::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,#050505f0,transparent 73%),linear-gradient(90deg,#050505c7,#05050559 49%,transparent 77%)}
.hero h1{font-size:clamp(3rem,10.5vw,8.5rem);max-width:min(100%,14ch)}
.hero h1 .ln{overflow-wrap:anywhere}
a:focus-visible,button:focus-visible{outline:2px solid var(--signal);outline-offset:4px}
@media(max-width:640px){.stage-photo{object-position:62% center}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
`;
const editorialStyles = '.stage,.film-v{animation:none}';

// The same authored renderer supplies the preview, published site, and download.
export function renderSignalBloom(site, { assetUrl = defaultAssetUrl, frame = false, mia } = {}) {
  const work=showcaseSection(site,assetUrl,mia);
  const { design, animation } = site;
  const { business } = design;
  const sample = site.example ? design.sample : null;
  const photo = site.media?.image ? heroPhoto(site.media.image) : heroPhoto(business.photo) || (sample || design.templateArt ? assetUrl(samplePhoto) : '');
  const video = heroVideo(site.media?.video);
  const booking = httpsUrl(site.booking);
  const number = (business.phone || '').replace(/[^+\d]/g, '');
  const phone = /^\+?\d{5,}$/.test(number) ? business.phone : '';
  const contact = booking || phone;
  const service = site.sections.find(({ type }) => type === 'services');
  const about = site.sections.find(({ type }) => type === 'about');
  const details = (design.serviceDetails || []).map(({ name, detail }) => detail ? `${name}. ${detail}` : name);
  const proof = sample?.proof || [about?.body, ...details].filter(Boolean);
  const offer = sample?.offer || service?.heading || about?.heading || '';
  const sections = [
    { id: 'top', kind: 'hero' },
    ...(offer ? [{ id: 'reveal', kind: 'value' }] : []),
    ...(proof.length ? [{ id: 'details', kind: 'proof', job: 'Details' }] : []),
    ...(contact ? [{ id: 'release', kind: 'final-cta' }] : []),
  ];
  const sectionLink = offer ? '#reveal' : proof.length ? '#details' : '';
  let actionHref = sectionLink;
  let actionLabel = sample ? design.action : sectionLink ? 'Explore the details' : '';
  if (contact) {
    actionHref = booking || `tel:${number}`;
    actionLabel = design.action || (booking ? 'Book now' : 'Call us');
  }
  const brief = {
    brand: business.name,
    headline: design.headline,
    business: design.intro.replace(/[.!?]\s*$/, ''),
    offer: offer ? { name: offer } : undefined,
    proof,
    logistics: {
      ...(phone ? { Phone: phone } : {}),
      ...((business.address || business.city) ? { Location: business.address || business.city } : {}),
      ...(business.hours ? { Hours: business.hours } : {}),
    },
    primaryAction: { label: actionLabel, href: actionHref },
  };
  const context = { plan: { palette, sections }, brief, capabilities: [], esc: escapeHtml, todo: () => '' };
  const brandContext=brand=>brand ? {...context,brief:{...brief,brand}} : context;
  const menu=design.frame?.hideMenu ? '' : signalBloom.nav(brandContext(design.frame?.brand));
  const footer=design.frame?.hideFooter ? '' : signalBloom.footer(brandContext(design.frame?.footer));
  const markup = signalBloom.sections(context).map(({ html }) => html).join('\n');
  const heroStage = video
    ? markup.replace('<div class="stage" aria-hidden="true"></div>', () =>
      `<div class="stage" aria-hidden="true"><video class="stage-photo" src="${escapeHtml(video)}"${photo ? ` poster="${escapeHtml(photo)}"` : ''} data-hero-background muted loop playsinline preload="metadata"></video></div>`)
    : photo
    ? markup.replace('<div class="stage" aria-hidden="true"></div>', () =>
      `<div class="stage" aria-hidden="true"><img class="stage-photo" src="${escapeHtml(photo)}" alt="" fetchpriority="high"></div>`)
    : markup;
  const actionMarkup = actionHref ? heroStage : heroStage.replace('<a class="btn" href="#release"></a>', '');
  const frameMarkup = frame
    ? actionMarkup.replaceAll('class="btn" href="https://', 'class="btn" target="_blank" rel="noopener" href="https://')
    : actionMarkup;
  const inFrameLinks = frame
    ? `<script>document.addEventListener('click',function(event){var link=event.target.closest('a[href^="#"]');if(!link)return;var destination=document.getElementById(link.getAttribute('href').slice(1));if(!destination)return;event.preventDefault();destination.scrollIntoView();});</script>`
    : '';
  const playback = video ? `<script>${heroVideoScript}</script>` : '';
  const motion = animation > 1
    ? `<script>${signalBloom.motionJs}</script>`
    : '';
  const localFonts = fonts.replace(/\{\{([^{}]+)\}\}/g, (_, file) => assetUrl(file));
  const label = sample ? '<p class="wrap">Fictional template example</p>' : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(site.meta?.title || business.name)}</title>
<meta name="description" content="${escapeHtml(site.meta?.description || design.intro)}">
<style>${localFonts}\n${signalBloom.css(context)}\n${stageStyles}
${work?SHOWCASE_CSS:''}
#showcase{--ink:#fff;--paper:#090909;--rule:#656158;padding-block:clamp(48px,7vw,108px)}
#showcase>p{margin:1rem 0 2rem}
#showcase .work{--font:'Bebas Neue',Impact,sans-serif}
#showcase .work h3{font-size:clamp(42px,6vw,92px);letter-spacing:0}
\n${animation > 1 ? signalBloom.motionCss : ''}\n${animation === 2 ? editorialStyles : ''}</style>
</head><body data-template="signal-bloom">${menu}<main>${frameMarkup}${work?'<section id="showcase" class="wrap"><h2>'+escapeHtml(work.heading)+'</h2><p>'+escapeHtml(work.body)+'</p>'+work.html+'</section>':''}</main>${footer}${label}${motion}${playback}${inFrameLinks}</body></html>`;
}
