import { load } from 'cheerio/slim';
import { businessWebsiteUrl } from './publicSite.js';

const categories = {
  services: /\b(services?|treatments?|repairs?|maintenance|products?|programs?|menu|solutions?|offerings?)\b/i,
  people: /\b(about|staff|team|doctors?|dentists?|our people|providers?|crew|company)\b/i,
  proof: /\b(reviews?|testimonials?|portfolio|gallery|case studies|our work|community)\b/i,
  contact: /\b(contact|locations?|hours|service areas?|visit us)\b/i,
};
const actions = {
  booking: /\b(book( an?)? (appointment|visit|ride|service|time)|request (an? )?(service|appointment|ride)|service request|schedule (an? )?(service|visit|appointment)|appointments?|reservations?|booking|book now)\b/i,
  offers: /\b(offers?|rebates?|specials?)\b/i,
  financing: /\b(financing|payment plans?)\b/i,
  calculator: /\bcalculator\b/i,
};
const pageLimit = 6;
const priority = {
  services: /\b(services|treatments|menu|programs)\b/i,
  people: /\b(team|staff|doctors|providers|crew)\b/i,
  proof: /\b(reviews|testimonials|case studies)\b/i,
  contact: /\b(contact|locations|hours)\b/i,
};
const trim = (s, length = 180) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, length);
const searchable = (s) => trim(s, Infinity).toLowerCase().replace(/[’']/g, '');

function publicLink(value, base) {
  if (!value || value.startsWith('#')) return null;
  try { return businessWebsiteUrl(new URL(value, base).href); } catch { return null; }
}

function watchLink(value, base) {
  const url = publicLink(value, base);
  if (url?.protocol !== 'https:') return null;
  const host = url.hostname.replace(/^www\./, '');
  if (!['youtube.com', 'youtube-nocookie.com', 'youtu.be'].includes(host)) return null;
  const id = host === 'youtu.be' ? url.pathname.slice(1)
    : url.pathname.startsWith('/embed/') ? url.pathname.slice(7) : url.searchParams.get('v');
  if (!/^[a-zA-Z0-9_-]{11}$/.test(id || '')) return null;
  return `https://www.youtube.com/watch?v=${id}`;
}

export function describeWebsitePage(html, pageUrl) {
  const $ = load(html);
  const url = new URL(pageUrl);
  const title = trim($('h1').first().text() || $('title').text(), 120);
  $('script, style, noscript, template, [hidden]').remove();

  const links = $('a[href]').toArray().flatMap(element => {
    const link = $(element);
    const href = publicLink(link.attr('href'), url);
    if (!href || href.origin !== url.origin || (href.pathname === '/' && !href.search)) return [];
    const title = trim(link.text() || link.attr('aria-label') || link.attr('title') || link.find('img').first().attr('alt'), 80);
    const label = `${title} ${href.pathname.replace(/[-_]/g, ' ')}`;
    if (/\b(account|login|sign in|checkout|cart|password|download|privacy|terms|wp admin|unsubscribe|apply to|careers|employment|drive with)\b/i.test(label) ||
        /\.(?:png|webp|jpe?g|pdf|zip|mp4|svg)$/i.test(href.pathname)) return [];
    const role = /\b(service areas?|areas served)\b/i.test(label) ? 'contact'
      : Object.keys(categories).find(kind => categories[kind].test(label));
    const action = Object.keys(actions).find(kind => actions[kind].test(label));
    return title && (role || action) ? [{ url: href.href, title, ...(role ? { role } : {}), ...(action ? { action } : {}) }] : [];
  });
  const photos = $('img').toArray().flatMap(element => {
    const img = $(element);
    const href = publicLink(img.attr('data-src') || img.attr('src'), url);
    if (!href || href.origin !== url.origin || href.protocol !== 'https:' ||
        !/\.(?:png|webp|avif|jpe?g|svg)$/i.test(href.pathname)) return [];
    const alt = trim(img.attr('alt'), 110);
    const signal = `${alt} ${img.attr('class') || ''} ${href.pathname}`;
    const logo = /logo/i.test(signal);
    if (/avatar|placeholder|dummy|sprite|tracking|icon|payment|loading|[-_]small|\d{2}x\d{2}\./i.test(signal) ||
        (!logo && img.attr('width') && Number(img.attr('width')) < 180)) return [];
    const group = img.closest('.item-grid, .exp-lightbox-info, figure, article, li');
    const subject = trim(group.find('h2,h3,h4,h5,h6').first().text(), 85);
    const width = Number(img.attr('width'));
    const height = Number(img.attr('height'));
    return [{ kind: logo ? 'logo' : 'image', url: href.href, title: alt,
      ...(subject && !logo ? { subject } : {}),
      ...(width > 0 && height > 0 ? { width, height } : {}),
    }];
  });
  const videos = $('iframe[src], iframe[data-src], a[href*="youtube.com/watch"], a[href*="youtu.be/"], [data-settings*="youtube"]').toArray()
    .flatMap(element => {
      const tag = $(element);
      let embedded;
      try { embedded = JSON.parse(tag.attr('data-settings') || '{}').youtube_url; } catch { /* Ignore malformed settings. */ }
      const link = watchLink(tag.attr('src') || tag.attr('data-src') || tag.attr('href') || embedded, url);
      return link ? [{ kind: 'video', url: link, title: trim(tag.attr('title') || tag.text(), 100) || 'Video from the business website' }] : [];
    });

  const body = $('body');
  const candidate = body.clone();
  candidate.find('nav, footer, [role=navigation]').remove();
  candidate.find('p, li, h1, h2, h3, h4, address, blockquote, figcaption').each((_, element) => $(element).append(' '));
  return { url: url.href, title, links, assets: [...photos, ...videos], text: trim(candidate.text(), 13_000) };
}

export async function collectWebsiteSources(home, fetchPage) {
  const links = home.links.filter(link => link.url !== home.url);
  const queue = new Set();
  for (const kind of Object.keys(categories)) {
    const matching = links.filter(link => link.role === kind);
    const candidate = matching.find(link => priority[kind].test(link.title)) || matching[0];
    if (candidate) queue.add(candidate.url);
  }
  const booking = links.find(link => link.action === 'booking');
  if (booking) queue.add(booking.url);
  const pack = await Promise.allSettled([...queue].slice(0, pageLimit - 1).map(fetchPage));
  const pages = [home, ...pack.flatMap(result => result.status === 'fulfilled' ? [result.value] : [])];
  const assets = [];
  const usefulLinks = [];
  for (const page of pages) {
    for (const item of page.assets) {
      const existing = assets.find(candidate => candidate.url === item.url);
      if (!existing) assets.push({ ...item, source: page.url });
      else if (!existing.title && item.title) existing.title = item.title;
      if (existing && item.subject && !existing.subject) {
        existing.subject = item.subject;
        existing.source = page.url;
      }
    }
    for (const link of page.links) {
      if (link.action && !usefulLinks.some(item => item.action === link.action)) usefulLinks.push({ ...link, source: page.url });
    }
  }
  const picked = [
    ...assets.filter(item => item.kind === 'logo').slice(0, 1),
    ...assets.filter(item => item.kind === 'video').slice(0, 2),
    ...assets.filter(item => item.kind === 'image').slice(0, 24),
  ].map((item, index) => ({ ...item, id: `media-${index + 1}` }));
  return {
    pages: pages.map(({ url, title, text }) => ({ url, title, text })),
    assets: picked,
    links: usefulLinks,
  };
}

export function sourceAttribution(value, pages) {
  const needle = searchable(value);
  return needle ? pages.find(page => searchable(page.text).includes(needle))?.url || null : null;
}
