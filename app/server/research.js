// Research a business from its website.
//
// This produces a *facts packet* — a proposal, not a fact. The business has
// to review it before the agent can act on it, because extraction misses
// things and, in the source demonstration, the hours were wrong.

import { chatJson } from './llm.js';
import { industryById, INDUSTRIES } from '../shared/industries.js';

const ALLOWED_SCHEMES = new Set(['http:', 'https:']);

// Research is slow enough to be worth remembering. The cache is per URL and
// short-lived, so a business that has just changed is still picked up.
const cache = new Map();
const CACHE_MS = 15 * 60 * 1000;

function cacheKey(url) {
  try {
    const u = new URL(url);
    return `${u.origin}${u.pathname}`.replace(/\/+$/, '').toLowerCase();
  } catch {
    return String(url).trim().toLowerCase();
  }
}

/** Fetch a page and strip it down to readable text. */
export async function fetchPageText(url, { timeout = 15_000, maxBytes = 2_000_000 } = {}) {
  let target;
  try {
    target = new URL(url);
  } catch {
    throw new Error('That does not look like a web address.');
  }
  if (!ALLOWED_SCHEMES.has(target.protocol)) {
    throw new Error('Only http and https addresses can be read.');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  let html;
  try {
    const res = await fetch(target, {
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'user-agent': 'Irie AI/1.0 (business research)',
        accept: 'text/html,application/xhtml+xml',
      },
    });
    if (!res.ok) throw new Error(`The site returned ${res.status} ${res.statusText}.`);
    const type = res.headers.get('content-type') || '';
    if (!type.includes('text/html') && !type.includes('application/xhtml')) {
      throw new Error(`That address is not a web page (${type || 'unknown type'}).`);
    }
    html = (await res.text()).slice(0, maxBytes);
  } catch (err) {
    if (err.name === 'AbortError') throw new Error('The site took too long to respond.');
    throw err;
  } finally {
    clearTimeout(timer);
  }

  const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '')
    .replace(/\s+/g, ' ')
    .trim();

  // Drop scripts, styles and markup; keep the words.
  const text = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();

  return {
    url: target.href,
    title,
    text: text.slice(0, 12_000),
    bytes: html.length,
  };
}

const SYSTEM = [
  'You read a business website and extract facts for a website and a phone receptionist.',
  'Return only JSON. For anything the page does not state, use null or an empty array.',
  'Never guess. Never invent hours, prices, staff, reviews or phone numbers.',
  'Fields:',
  '  name        the business name as the page states it',
  '  city        the city or town',
  '  address     the street address',
  '  phone       the contact phone number',
  '  hoursText   opening hours exactly as written',
  '  description one sentence in the business own words',
  '  industry    one of: ' + Object.keys(INDUSTRIES).join(', '),
  '  services    array of services actually offered',
  '  staff       array of people named on the page with their role',
  '  reviews     array of { quote, author, rating } only for reviews visible on the page',
  '  factsPacket a short list of strings: the facts you could not confirm',
].join(' ');

/**
 * Turn a page into a facts packet.
 *
 * The model is asked to extract only what the page states. Anything it could
 * not confirm is listed in factsPacket so a human can chase it.
 */
export async function researchBusiness(userId, url, { refresh = false } = {}) {
  const key = cacheKey(url);
  if (!refresh) {
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < CACHE_MS) {
      return { ...hit.value, cached: true };
    }
  }
  const page = await fetchPageText(url);
  const prompt = [
    `Page title: ${page.title}`,
    `Page text:`,
    page.text,
  ].join('\n');

  const { data, model, provider } = await chatJson(userId, {
    system: SYSTEM,
    prompt,
    temperature: 0,
  });

  const packet = normaliseFacts(data, page);
  const value = { ...packet, source: page.url, fetchedAt: new Date().toISOString(), model, provider };
  cache.set(key, { at: Date.now(), value });
  return value;
}

function normaliseFacts(data, page) {
  const asArray = (v) =>
    Array.isArray(v)
      ? v
          .map((x) => (typeof x === 'string' ? x.trim() : x))
          .filter((x) => (typeof x === 'string' ? x : x && (x.quote || x.name)))
          .slice(0, 12)
      : [];

  const industry = data?.industry && INDUSTRIES[data.industry] ? data.industry : null;

  return {
    name: str(data?.name) || page.title || null,
    city: str(data?.city),
    address: str(data?.address),
    phone: str(data?.phone),
    hoursText: str(data?.hoursText),
    description: str(data?.description),
    industry,
    industryLabel: industry ? industryById(industry).label : null,
    services: asArray(data?.services).map((s) => (typeof s === 'string' ? s : s.name)).filter(Boolean),
    staff: asArray(data?.staff).map((s) => (typeof s === 'string' ? s : `${s.name}${s.role ? ` — ${s.role}` : ''}`)).filter(Boolean),
    reviews: asArray(data?.reviews).map((r) =>
      typeof r === 'string' ? { quote: r, author: '', rating: null } : { quote: r.quote || '', author: r.author || '', rating: r.rating ?? null }
    ),
    unconfirmed: asArray(data?.factsPacket).map(String).filter(Boolean),
    conflicts: [],
    approved: false,
  };
}

const str = (v) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 200) : null);

/**
 * Find places where two authoritative sources disagree.
 *
 * The conflict is between the researched facts and what the project already
 * recorded — two things a person could have entered. The industry default is
 * only a default; it is reported as a note, not treated as a contradiction.
 */
export function detectConflicts(facts = {}, project = {}) {
  const conflicts = [];
  const notes = [];

  const compare = (field, a, b, labelA, labelB) => {
    if (!a || !b) return;
    const va = String(a).trim();
    const vb = String(b).trim();
    if (!va || !vb) return;
    if (field === 'hours') {
      if (!sameHours(va, vb)) {
        conflicts.push({
          field,
          values: [
            { value: va, from: labelA },
            { value: vb, from: labelB },
          ],
        });
      }
      return;
    }
    if (va.toLowerCase() !== vb.toLowerCase()) {
      conflicts.push({
        field,
        values: [
          { value: va, from: labelA },
          { value: vb, from: labelB },
        ],
      });
    }
  };

  const business = project.business || project;

  // The hours the agent would quote if nothing changed: the project's, or
  // the default for its kind of business. Both are things the agent has
  // already been built to say, so a mismatch is worth a conflict.
  const effectiveHours = business.hoursText || defaultHoursFor(business.industry);
  compare('hours', facts.hoursText, effectiveHours, 'the business website', 'the agent\'s current hours');
  compare('phone', facts.phone, business.phone, 'the business website', 'this project');
  compare('name', facts.name, business.name, 'the business website', 'this project');
  compare('industry', facts.industry, business.industry, 'the business website', 'this project');

  // Worth mentioning even when it is not a contradiction.
  if (facts.hoursText && business.industry && !business.hoursText) {
    const packText = defaultHoursFor(business.industry);
    if (!sameHours(facts.hoursText, packText)) {
      notes.push({
        field: 'hours',
        value: facts.hoursText,
        note: `Differs from the default for a ${industryById(business.industry).label.toLowerCase()}.`,
      });
    }
  }

  facts.notes = notes;
  return conflicts;
}

function defaultHoursFor(industry) {
  if (!industry) return null;
  const pack = industryById(industry).hours;
  if (!pack?.length) return null;
  return pack.map((h) => `${h.d} ${h.h}`).join(', ');
}

function sameHours(a, b) {
  const norm = (s) =>
    String(s)
      .toLowerCase()
      .replace(/\b(mon|tues?|wed(nes)?|thurs?|fri|sat(ur)?|sun(day)?)\b/g, (m) => m.slice(0, 3))
      .replace(/[^a-z0-9]/g, '');
  return norm(a) === norm(b) || norm(a).includes(norm(b)) || norm(b).includes(norm(a));
}
