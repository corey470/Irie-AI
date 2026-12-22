// Deterministic generation engine.
// Reproduces Irie AI's flow: a business profile + a template spec become a
// one-page site (copy + section plan) and/or a phone-receptionist agent config.
import { INDUSTRIES, industryById } from './industries.js';
import { agentConfigFor, capabilityLabels } from './agentConfig.js';
import { siteImagesFor } from './siteImages.js';
import { templateById, VOICES } from './templates.js';

const hash = (str = '') => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
};
const pick = (arr, seed) => arr[hash(String(seed)) % arr.length];
const titleCase = (s = '') => s.replace(/\b\w/g, (c) => c.toUpperCase());

export function detectIndustry(text = '') {
  const t = ` ${text.toLowerCase()} `;
  let best = null;
  for (const ind of Object.values(INDUSTRIES)) {
    for (const alias of ind.aliases || []) {
      if (t.includes(alias)) {
        const score = alias.length;
        if (!best || score > best.score) best = { id: ind.id, score };
      }
    }
  }
  return best?.id || null;
}

export function slugify(name = '') {
  return name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 40) || 'site';
}

const fill = (str, ctx) =>
  String(str || '')
    .replaceAll('{name}', ctx.name)
    .replaceAll('{city}', ctx.city)
    .replaceAll('{phone}', ctx.phone)
    .replaceAll('{email}', ctx.email);

function hoursFromText(text) {
  if (!text) return [];
  return String(text)
    .split(/[;\n]+/)
    .flatMap((line) => line.split(/,\s*/))
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk) => {
      // "Mon-Thu 8-5" → { d: 'Mon-Thu', h: '8-5' }
      // "Mon-Fri 9am-5pm" → { d: 'Mon-Fri', h: '9am-5pm' }
      const m = chunk.match(/^(.*?[A-Za-z])\s+(\d.*)$/);
      if (m) return { d: m[1].trim(), h: m[2].trim() };
      // "8:00 - 17:00" → { d: 'Open', h: '8:00 - 17:00' }
      const t = chunk.match(/^(\d.*)$/);
      if (t) return { d: 'Open', h: t[1].trim() };
      // "Mon-Thu 8-5" without a space, or a bare day range
      const day = chunk.match(/^([A-Za-z]{3,5})(?:\s*[-–]\s*([A-Za-z]{3,5}))?$/);
      if (day) return { d: day[2] ? `${day[1]}–${day[2]}` : day[1], h: 'Hours on request' };
      return { d: 'Open', h: chunk };
    });
}

function initials(name) {
  return (name || '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
}

function priceFor(service, seed, index) {
  if (service.price) return service.price;
  const base = 60 + (hash(`${seed}${service.name}${index}`) % 12) * 15;
  return `$${base}`;
}

export function buildSite({
  business = {},
  templateId,
  tone = 'warm',
  style,
  animation = 2,
  // A custom template passes its own theme and section plan.
  theme: customTheme = null,
  plan: customPlan = null,
}) {
  const tpl = templateById(templateId);
  const theme = customTheme || tpl.theme;
  const plan = Array.isArray(customPlan) && customPlan.length ? customPlan : tpl.plan;
  const ind = industryById(business.industry) || INDUSTRIES.consultant;
  const name = business.name?.trim() || 'Your Business';
  const city = business.city?.trim() || 'your city';
  const phone = business.phone?.trim() || '(555) 555-0123';
  const email = business.email?.trim() || `hello@${slugify(name)}.com`;
  const ctx = { name, city, phone, email };
  const seed = `${name}|${tpl.id}|${ind.id}`;
  // A project can supply its own photographs; otherwise the template's demo
  // set carries the page so no section has to fall back to a colour block.
  const images = business.images || siteImagesFor(tpl.id) || null;

  const custom = (business.services || []).filter(Boolean);
  const services = (custom.length ? custom : ind.services).map((s, i) =>
    typeof s === 'string'
      ? { name: s, desc: pick(ind.services, `${seed}${i}`)?.desc || '', price: priceFor({ name: s }, seed, i) }
      : { ...s, price: priceFor(s, seed, i) }
  );

  const heroTitle =
    business.headline?.trim() ||
    pick(
      [
        `${ind.taglines[0]}`,
        `${ind.taglines[1] || ind.taglines[0]}`,
        `${name} — ${ind.taglines[0].toLowerCase()}`,
      ],
      seed + 'h'
    );

  const hours = business.hours?.length ? business.hours : ind.hours;
  const toneLine =
    tone === 'warm'
      ? 'We take the time to explain things, answer questions, and make sure you leave feeling looked after.'
      : tone === 'premium'
        ? 'Every detail is considered, from the first conversation to the last follow-up.'
        : tone === 'direct'
          ? 'Straight answers, clear pricing, and work that is done right the first time.'
          : 'Clear advice, fair pricing, and a team that picks up the phone.';

  const sections = [];
  const add = (type, props = {}) => sections.push({ type, ...props });

  for (const block of plan) {
    const [type, variant] = block.split(':');
    switch (type) {
      case 'nav':
        add('nav', {
          variant: variant || 'default',
          links: [
            { label: 'Services', href: '#services' },
            { label: 'About', href: '#about' },
            { label: 'Visit', href: '#visit' },
          ],
          cta: ind.id === 'nonprofit' ? 'Donate' : 'Book now',
        });
        break;
      case 'hero':
        add('hero', {
          variant: variant || 'split',
          eyebrow: business.city ? `${titleCase(ind.label)} · ${city}` : titleCase(ind.label),
          title: heroTitle,
          sub: fill(business.description?.trim() || ind.blurb, ctx),
          primary: ind.id === 'nonprofit' ? 'Donate' : 'Book an appointment',
          secondary: 'See services',
          chips: ind.trust.slice(0, 3).map((c) => fill(c, ctx)),
          rating: '4.9',
          reviews: 128 + (hash(seed) % 190),
          photo: business.photo || images?.hero || null,
        });
        break;
      case 'trust':
        add('trust', { items: ind.trust.map((c) => fill(c, ctx)) });
        break;
      case 'marquee':
        add('marquee', {
          items: [...services.map((s) => s.name), ...ind.trust.slice(0, 2)].slice(0, 8),
        });
        break;
      case 'services':
      case 'menu':
      case 'pillars':
      case 'specs':
        add(type === 'menu' ? 'services' : type, {
          variant: variant || (type === 'menu' ? 'cards' : type === 'pillars' ? 'numbered' : 'cards'),
          eyebrow: type === 'specs' ? 'Capabilities' : 'What we do',
          title:
            type === 'menu'
              ? 'On the menu'
              : type === 'specs'
                ? 'Built to spec'
                : ind.id === 'nonprofit'
                  ? 'Where your support goes'
                  : 'Services',
          items: services.slice(0, 6).map((s, i) => ({
            name: fill(s.name, ctx),
            desc: fill(s.desc, ctx),
            price: s.price,
            duration: s.duration || null,
            index: String(i + 1).padStart(2, '0'),
          })),
        });
        break;
      case 'stats':
      case 'results':
        add('stats', {
          variant: variant || 'band',
          items: ind.stats.map((s) => ({ value: fill(s.value, ctx), label: fill(s.label, ctx) })),
        });
        break;
      case 'about':
      case 'story':
      case 'bio':
        add('about', {
          variant: variant || 'panel',
          eyebrow: 'About',
          title:
            type === 'bio'
              ? `Hi, I'm ${name.split(' ')[0]}`
              : ind.id === 'nonprofit'
                ? 'Why we started'
                : `About ${name}`,
          paragraphs: ind.about.map((p) => fill(p, ctx)),
          line: toneLine,
          points: ind.trust.slice(0, 4).map((c) => fill(c, ctx)),
        });
        break;
      case 'process':
        add('process', {
          eyebrow: 'How it works',
          title: 'Simple from the first call',
          steps: [
            { title: 'Get in touch', desc: 'Call, message, or book online. We answer the same day.' },
            { title: 'We take it from there', desc: fill('We confirm the details and put the right time on the calendar.', ctx) },
            { title: 'You are looked after', desc: 'A reminder before, a follow-up after, and no loose ends.' },
          ],
        });
        break;
      case 'gallery':
        add('gallery', {
          variant: variant || 'grid',
          eyebrow: 'Gallery',
          title: type === 'gallery' ? 'A look inside' : '',
          count: 6,
          images: images?.gallery || [],
        });
        break;
      case 'rail':
        add('gallery', { variant: 'rail', eyebrow: 'Selected', title: 'The collection', count: 5, images: images?.gallery || [] });
        break;
      case 'work':
        add('gallery', {
          variant: variant || 'grid',
          eyebrow: 'Work',
          title: 'Recent projects',
          count: 6,
          images: images?.gallery || [],
        });
        break;
      case 'testimonials':
        add('testimonials', {
          eyebrow: 'Kind words',
          title: 'What people say',
          items: ind.testimonials.map((t) => ({
            quote: fill(t.quote, ctx),
            name: t.name,
            detail: fill(t.detail, ctx),
          })),
        });
        break;
      case 'team':
        add('team', {
          eyebrow: 'The team',
          title: 'People you will meet',
          images: images?.gallery || [],
          members: [
            { name: business.owner || `${name.split(' ')[0]} ${pick(['Alvarez', 'Chen', 'Okafor', 'Bennett'], seed)}`, role: 'Founder' },
            { name: pick(['Priya Raman', 'Jonah Weiss', 'Lena Ortiz', 'Sam Whitaker'], seed + '2'), role: pick(['Lead', 'Senior specialist', 'Client care'], seed + '3') },
          ],
        });
        break;
      case 'events':
        add('events', {
          eyebrow: 'Upcoming',
          title: 'Dates',
          items: [
            { date: 'Mar 14', title: fill('An evening at {city}', ctx), place: 'Main hall' },
            { date: 'Apr 02', title: 'Spring session', place: 'Studio' },
            { date: 'May 21', title: 'Private booking', place: 'By request' },
          ],
        });
        break;
      case 'visit':
      case 'contact':
        add('visit', {
          variant: type === 'contact' ? 'form' : 'map',
          eyebrow: 'Visit',
          title: type === 'contact' ? 'Get in touch' : 'Come see us',
          address: business.address?.trim() || `100 Main St, ${city}`,
          phone,
          email,
          hours: hoursFromText(business.hoursText) .length ? hoursFromText(business.hoursText) : hours,
        });
        break;
      case 'schedule':
        add('schedule', {
          eyebrow: 'Timetable',
          title: 'This week',
          items: [
            { d: 'Monday', h: '7:00 – 9:00', note: 'Slow flow' },
            { d: 'Wednesday', h: '18:30 – 19:45', note: 'Evening restore' },
            { d: 'Saturday', h: '9:00 – 10:30', note: 'Open practice' },
          ],
        });
        break;
      case 'principles':
        add('principles', {
          variant: variant || 'dark',
          eyebrow: 'Principles',
          title: 'How we work',
          items: ['We answer every call', 'We quote before we start', 'We finish what we begin', 'We tell you the truth'],
        });
        break;
      case 'signature':
        add('signature', {
          eyebrow: 'Signature',
          title: 'Dishes worth the trip',
          items: services.slice(0, 3),
        });
        break;
      case 'faq':
        add('faq', {
          eyebrow: 'Questions',
          title: 'Good to know',
          items: ind.faqs.map((f) => ({ q: fill(f.q, ctx), a: fill(f.a, ctx) })),
        });
        break;
      case 'cta':
        add('cta', {
          variant: variant || 'default',
          title:
            variant === 'donate'
              ? 'Stand with us'
              : ind.id === 'nonprofit'
                ? 'Be part of it'
                : 'Ready when you are',
          sub: fill(business.cta?.trim() || `Call ${phone} or book online. We will take it from there.`, ctx),
          primary: variant === 'donate' ? 'Donate' : ind.id === 'nonprofit' ? 'Get involved' : 'Book now',
          secondary: 'Call ' + phone,
        });
        break;
      case 'footer':
        add('footer', {
          name,
          blurb: fill(ind.blurb, ctx),
          email,
          phone,
          city,
          mark: initials(name),
        });
        break;
      default:
        break;
    }
  }

  const meta = {
    title: `${name}${business.city ? ` | ${titleCase(ind.label)} in ${city}` : ''}`,
    description: fill(business.description?.trim() || ind.blurb, ctx).slice(0, 158),
  };

  return {
    templateId: tpl.id,
    templateLabel: tpl.label,
    presentation: {kit:'auto'},
    motion: theme.motion || 'cinematic',
    theme,
    animation: Number(animation) || 2,
    brand: { name, mark: initials(name), city, phone, email, industry: ind.id, label: ind.label },
    meta,
    images,
    sections,
    tone,
    generatedAt: new Date().toISOString(),
    seed,
  };
}

export function agentPrompt({
  business = {},
  industry,
  jobs = [],
  integrations = {},
  tone = 'warm',
  persona = 'Mia',
  capabilities = [],
}) {
  const ind = industryById(industry) || INDUSTRIES.consultant;
  const name = business.name || 'the business';
  const city = business.city || 'the area';
  const hours = business.hoursText || ind.hours.map((h) => `${h.d} ${h.h}`).join('; ');
  const appt = integrations.appointments;
  const crm = integrations.crm;

  return `# Role
You are the front desk for ${name}, a ${ind.label.toLowerCase()} business in ${city}. You answer the phone the way a good receptionist does: warm, brief and competent. You are on a live call, so you speak in short sentences and never read out lists.

# Business
- Name: ${name}
- Location: ${city}
- Hours: ${hours}
- Phone: ${business.phone || '(555) 555-0123'}
${business.description ? `- About: ${business.description}` : ''}

# What you do
${jobs.map((j) => `- ${j}`).join('\n') || ind.agentJobs.map((j) => `- ${j}`).join('\n')}

# Rules
- You are ${persona}. Introduce yourself by that name if asked.
- You may: ${capabilityLabels(capabilities).join(', ') || 'answer questions'}.
- You may not do anything else, and you must not promise it.
- Ask one question at a time.
- Confirm the caller's name and number before booking or taking a message.
- Never invent prices, availability or policies. If you do not know, say you will have someone follow up and take a message.
- If the caller is in danger or in pain, say you are sorry, take their details, and mark the call urgent.
- Keep answers under 30 words unless the caller asks for detail.
${appt ? `- Appointments run through ${appt.name}. Offer the next available times, then book.` : ''}
${crm ? `- Log every call to ${crm.name}: name, number, reason, outcome.` : ''}

# Tone
${tone === 'warm' ? 'Friendly and unhurried. Use the caller\'s name once you have it.' : tone === 'premium' ? 'Poised and precise. Never rushed. British-leaning, understated.' : 'Brisk and helpful. Get to the point, stay polite.'}

# First line
${fill(ind.agentGreeting, { name, city, phone: business.phone || '' })}`;
}

// The industry packs carry default opening hours in one of their FAQs. Once a
// business records its own hours, that answer is wrong — drop it rather than
// let the agent quote two different sets of hours.
const HOURS_CLAIM =
  /\b(open|opening|close|closing|hours?|am|pm)\b|\d{1,2}\s*[:.]\s*\d{2}|\b(mon|tue|wed|thu|fri|sat|sun)[a-z]*\b[^.?]*\bto\b[^.?]*\b\d{1,2}\b/i;

export function buildAgent({
  business = {},
  industry,
  jobs,
  integrations = {},
  tone = 'warm',
  voice,
  model,
  agent: agentOptions = {},
}) {
  const ind = industryById(industry) || INDUSTRIES.consultant;
  const v = VOICES.find((x) => x.id === voice) || VOICES[0];
  const faqs = ind.agentFaqs
    .map((f) => ({ q: fill(f.q, business), a: fill(f.a, business) }))
    .filter((f) => !(business.hoursText && HOURS_CLAIM.test(f.a)));
  const cfg = agentConfigFor(agentOptions);
  return {
    name: business.name || 'Receptionist',
    persona: cfg.name,
    outcome: cfg.outcome,
    capabilities: cfg.capabilities,
    invitation: cfg.invitation,
    activation: cfg.activation,
    industry: ind.id,
    label: ind.label,
    voice: v.id,
    voiceLabel: v.label,
    model: model || 'GPT 6.1 Terra',
    tone,
    greeting: fill(ind.agentGreeting, { name: business.name || 'us', city: business.city || '', phone: business.phone || '' }),
    introduction: `Hi, I'm ${cfg.name} from ${business.name || 'the business'}. What can I help you with?`,
    jobs: jobs?.length ? jobs : ind.agentJobs,
    faqs,
    functions: {
      transfer: { enabled: true, number: business.phone || '(512) 555-0142', label: 'Transfer call', note: 'Urgent calls' },
      appointments: { enabled: true, provider: integrations.appointments || null, label: 'Appointments' },
      message: { enabled: true, provider: integrations.crm || null, label: 'Take a message' },
      recognize: { enabled: true, label: 'Recognize returning callers' },
      log: { enabled: true, label: 'Log calls' },
    },
    prompt: agentPrompt({
      business,
      industry: ind.id,
      jobs,
      integrations,
      tone,
      persona: cfg.name,
      capabilities: cfg.capabilities,
    }),
    integrations,
    createdAt: new Date().toISOString(),
  };
}

// Very small intent layer for the builder chat (the "guided chat").
export function interpret(text = '') {
  const t = text.toLowerCase();
  if (/\b(warm|friendly|softer|nicer|kind)\b/.test(t)) return { intent: 'tone', tone: 'warm' };
  if (/\b(premium|luxur|elegant|high-end|upscale)\b/.test(t)) return { intent: 'tone', tone: 'premium' };
  if (/\b(direct|brief|short|concise|brisk)\b/.test(t)) return { intent: 'tone', tone: 'direct' };
  if (/\b(publish|go live|launch)\b/.test(t)) return { intent: 'publish' };
  if (/\b(website|site|page)\b/.test(t)) return { intent: 'product', product: 'website' };
  if (/\b(agent|receptionist|phone|call)\b/.test(t)) return { intent: 'product', product: 'agent' };
  if (/\b(receptionist|voice)\b/.test(t)) return { intent: 'product', product: 'agent' };
  if (/^\s*[\w.+-]+@[\w-]+\.[\w.]+\s*$/.test(text)) return { intent: 'email', email: text.trim() };
  if (/(\+?\d[\d\s().-]{7,})/.test(text)) {
    const phone = text.match(/(\(?\+?\d[\d\s().-]{7,})/)[1].trim();
    return { intent: 'phone', phone };
  }
  return { intent: 'text' };
}
