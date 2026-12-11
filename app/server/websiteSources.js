import { load } from 'cheerio/slim';
import { businessWebsiteUrl } from './publicSite.js';

const categories = {
  services: /\b(services?|treatments?|repairs?|maintenance|products?|programs?|menu|solutions?|offerings?)\b/i,
  people: /\b(about|staff|team|doctors?|dentists?|our people|providers?|crew|company|our story|our history)\b/i,
  proof: /\b(reviews?|testimonials?|portfolio|gallery|case studies|our work|community)\b/i,
  contact: /\b(contact|locations?|hours|service areas?|visit us|directions|find us)\b/i,
};
const actions = {
  booking: /\b(book( an?)? (appointment|visit|ride|service|time)|request (an? )?(service|appointment|ride)|service request|schedule (an? )?(service|visit|appointment)|appointments?|reservations?|booking|book now)\b/i,
  portfolio: /^(?:work|our work|selected work|projects|our projects|portfolio|case studies)$/i,
  inquiry: /^(?:contact(?: us)?|get in touch|work with us|start a project|make an inquiry)$/i,
  events: /\b(?:events?|event calendar|what[’']s on|upcoming readings)\b/i,
  browse: /^(?:bookstore|shop|shop online|catalog(?:ue)?|browse(?: our)? (?:books|shelves|collection|products)|books)$/i,
  menu: /^(?:our |food |dinner |lunch )?menus?$/i,
  order: /^(?:order online|order for pickup|start an order)$/i,
  visit: /\b(map(?: and| &)? directions|directions|plan (?:your|a) visit|visit us|find us)\b/i,
  tour: /\b(?:bookstore|shop|studio|campus|facility|gallery|store) tour\b|\btake a tour\b/i,
  offers: /\b(offers?|rebates?|specials?)\b/i,
  financing: /\b(financing|payment plans?)\b/i,
  calculator: /\bcalculator\b/i,
};
const pageLimit = 8;
const visitorActions = ['booking', 'portfolio', 'visit', 'browse', 'menu', 'order', 'inquiry', 'events', 'tour'];
const contextPhoto = /\b(storefront|facade|façade|exterior|interior|showroom|inside the|bookshelves|poetry room|main floor|on the job|in the workshop)\b/i;
const historicalPhoto = /\b(original (?:cover|storefront)|historic(?:al)?|archive|circa|obscenity trial|[12]\d{3}s|in [12]\d{3}|first edition|early[ _-]?[89]0s|late[ _-]?[89]0s)\b/i;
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
  const title = trim($('h1').first().text() || $('head title').first().text() || $('title').first().text(), 120);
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
    const action = Object.keys(actions).find(kind => {
      if (['browse', 'order', 'menu', 'portfolio', 'inquiry'].includes(kind)) return actions[kind].test(title);
      if (kind === 'events') return /^(?:upcoming |readings (?:and|&) )?(?:events|event calendar|what[’']s on)$/i.test(title)
        || (/^\/events\/?$/i.test(href.pathname) && /^view all$/i.test(title));
      return actions[kind].test(label);
    });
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
    const catalog = img.closest('.product, [class*="product-card"], [itemtype$="/Product"]').length ||
      /imageloader|bookstore.new.releases|book.cover|cover of the|t.shirt|merchandise/i.test(signal) ||
      (width && height && height / width > 1.2 && width < 640);
    const graphic = /(?:text overlaid|\btext:|with (?:the )?text|design philosophy|firm of the year)/i.test(alt);
    const content = catalog ? 'catalog' : graphic ? 'graphic' : historicalPhoto.test(signal) ? 'archive'
      : contextPhoto.test(signal.replace(/[_-]/g, ' ')) ? 'place' : 'photo';
    return [{ kind: logo ? 'logo' : 'image', url: href.href, title: alt,
      ...(!logo ? { content } : {}),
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
  const contact = body.find('footer, address').clone();
  contact.find('script,style').remove();
  contact.find('h1,h2,h3,h4,h5,h6,p,li,a,div,address,br').each((_, element) => $(element).before(' ').after(' '));
  candidate.find('nav, footer, [role=navigation], .pojo-a11y-toolbar, [id*=a11y-toolbar]').remove();
  candidate.find('p, li, h1, h2, h3, h4, address, blockquote, figcaption').each((_, element) => $(element).append(' '));
  return {
    url: url.href, title, links, assets: [...photos, ...videos],
    contact: trim(contact.text(), 2600), text: trim(candidate.text(), 13_000),
  };
}

export async function collectWebsiteSources(home, fetchPage) {
  const key = (href) => {
    const url = new URL(href);
    return url.origin + url.pathname.replace(/\/$/, '') + url.search;
  };
  const links = home.links.filter(link => key(link.url) !== key(home.url));
  const queue = new Map([[key(home.url), home.url]]);
  function add(link) {
    if (link && queue.size < pageLimit && !queue.has(key(link.url))) queue.set(key(link.url), link.url);
  }
  for (const action of visitorActions) add(links.find(link => link.action === action));
  for (const kind of Object.keys(categories)) {
    const matching = links.filter(link => link.role === kind && !/staff picks|faq/i.test(link.title));
    add(matching.find(link => priority[kind].test(link.title)) || matching[0]);
  }
  async function read(urls) {
    const results = await Promise.allSettled(urls.map(fetchPage));
    return results.flatMap(result => result.status === 'fulfilled' ? [result.value] : []);
  }
  const pages = [home, ...await read([...queue.values()].slice(1))];
  const previous = queue.size;
  for (const action of ['tour', 'visit', 'events', 'browse']) {
    if ([...queue.values()].some(url => pages.some(page => page.links.some(link => link.url === url && link.action === action)))) continue;
    add(pages.flatMap(page => page.links).find(link => link.action === action));
  }
  pages.push(...await read([...queue.values()].slice(previous)));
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
      if (!link.action) continue;
      const existing = usefulLinks.find(item => item.action === link.action);
      const checked = pages.find(source => key(source.url) === key(link.url));
      const item = { ...link, ...(checked ? { url: checked.url, verified: true } : {}), source: page.url };
      if (!existing) usefulLinks.push(item);
      else if (item.verified && !existing.verified) Object.assign(existing, item);
    }
  }
  const picked = [
    ...assets.filter(item => item.kind === 'logo').slice(0, 1),
    ...assets.filter(item => item.kind === 'video').slice(0, 2),
    ...assets.filter(item => item.kind === 'image').sort((a, b) => Number(b.content === 'place') - Number(a.content === 'place')
      || Number(a.content === 'catalog') - Number(b.content === 'catalog')).slice(0, 24),
  ].map((item, index) => ({ ...item, id: `media-${index + 1}` }));
  return {
    pages: pages.map(({ url, title, text, contact }) => ({ url, title, text, contact })),
    assets: picked,
    links: usefulLinks,
  };
}

export function sourceAttribution(value, pages) {
  const needle = searchable(value);
  return needle ? pages.find(page => searchable(page.text + ' ' + (page.contact || '')).includes(needle))?.url || null : null;
}
