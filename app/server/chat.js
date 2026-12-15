// The guided builder chat: a small state machine that mirrors Irie AI's flow.
import { INDUSTRIES } from '../shared/industries.js';
import { INTEGRATIONS } from '../shared/templates.js';
import { detectIndustry, interpret, slugify } from '../shared/generate.js';

const msg = (content, extra = {}) => ({
  id: Math.random().toString(36).slice(2, 10),
  role: 'assistant',
  content,
  at: new Date().toISOString(),
  ...extra,
});

const chips = (options, multiple = false) => ({ kind: 'chips', options, multiple });

// A phone answer should mostly be digits. Prose means the user answered a
// different question, so we keep what was learned and ask again.
function looksLikePhone(text = '') {
  const digits = text.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15 && text.length <= 30;
}

// Hours answers contain a day, a time, or a weekday range.
function looksLikeHours(text = '') {
  if (/\b\d{1,2}\s*[:.]\s*\d{2}\b/.test(text)) return true;
  if (/\b\d{1,2}\s*(am|pm)?\s*[-–to]+\s*\d{1,2}\s*(am|pm)?\b/i.test(text)) return true;
  if (/\b(mon|tue|wed|thu|fri|sat|sun)(day|nesday|rsday|urday)?\b/i.test(text)) return true;
  if (/\b24\/7\b/.test(text)) return true;
  if (/\b(open|closed|hours?)\b/i.test(text)) return true;
  return false;
}

const INDUSTRY_CHIPS = [
  'dental', 'salon', 'law', 'medspa', 'restaurant', 'vet', 'hvac', 'gym', 'photographer', 'nonprofit',
].map((id) => ({ value: id, label: INDUSTRIES[id].label }));

const STYLE_CHIPS = [
  { value: 'clean', label: 'Clean and modern', tone: 'direct' },
  { value: 'warm', label: 'Warm and friendly', tone: 'warm' },
  { value: 'premium', label: 'Premium and quiet', tone: 'premium' },
  { value: 'bold', label: 'Bold and playful', tone: 'warm' },
];

export const JOB_CHIPS = [
  { value: 'book', label: 'Book appointments' },
  { value: 'transfer', label: 'Transfer call' },
  { value: 'message', label: 'Take a message' },
  { value: 'recognize', label: 'Recognize returning callers' },
  { value: 'log', label: 'Log calls' },
];

// Pull a business name and city out of a plain sentence like
// "Build a receptionist for Tony's Dental in Austin" or "Bloom Salon, Portland".
function parseBusiness(text, project) {
  const t = text.trim();
  const existing = project.business || {};

  // The name is the part before the first clause break, minus a trailing city.
  let name = t;
  const called = t.match(/\bcalled\s+(.{2,60}?)(?:\s+in\s+[A-Z]|[.,;]|$)/i);
  const forMatch = t.match(/\bfor\s+(.{2,60}?)(?:\s+in\s+[A-Z]|[.,;]|$)/i);
  if (called) name = called[1];
  else if (forMatch) name = forMatch[1];

  name = name
    .replace(/^(a|an|the)\s+/i, '')
    .replace(/\s+(website|site|agent|receptionist)\b.*$/i, '')
    .trim();

  // The city is a capitalised word (or two) right after "in".
  const cityMatch = t.match(/\bin\s+([A-Z][a-zA-Z'’-]+(?:\s+[A-Z][a-zA-Z'’-]+)?)/);
  let city = cityMatch ? cityMatch[1].trim() : existing.city || '';

  // If the name still carries the city, split it back out.
  if (city && name.toLowerCase().endsWith(` in ${city.toLowerCase()}`)) {
    name = name.slice(0, name.toLowerCase().lastIndexOf(` in ${city.toLowerCase()}`)).trim();
  }
  if (!city && name.includes(', ')) {
    const [head, tail] = name.split(', ', 2);
    name = head.trim();
    city = tail.trim();
  }

  if (!name || /^(a|an|the|one|my|our)$/i.test(name)) name = existing.name || '';
  return { name: name.slice(0, 60), city: city.slice(0, 40) };
}

export function advance(project, userText) {
  const out = [];
  const b = project.business;
  const text = String(userText || '').trim();
  const intent = interpret(text);

  const askProduct = () =>
    msg('What would you like to build?', {
      form: chips([
        { value: 'agent', label: 'An AI receptionist' },
        { value: 'website', label: 'A website' },
        { value: 'both', label: 'Both' },
      ]),
    });

  switch (project.step) {
    case 'start': {
      // Try to read a whole request at once: "build a receptionist for Tony's Dental"
      const industry = detectIndustry(text);
      if (industry && /\b(for|called|build)\b/i.test(text)) {
        const parsed = parseBusiness(text, project);
        b.name = parsed.name;
        b.city = parsed.city;
        b.industry = industry;
        // Keep a kind the user already picked; only infer when the sentence says otherwise.
        const wantsWebsite = /\bwebsite|site\b/i.test(text) && !/receptionist|agent/i.test(text);
        const wantsAgent = /\breceptionist|agent|phone|call\b/i.test(text) && !/\bwebsite|site\b/i.test(text);
        if (project.kind !== 'both') {
          if (wantsWebsite) project.kind = 'website';
          else if (wantsAgent) project.kind = 'agent';
        }
        project.name = b.name;
        project.step = 'contact';
        out.push(msg(`Got it — ${b.name}${b.city ? ` in ${b.city}` : ''}. A few facts so the ${project.kind === 'website' ? 'copy' : 'greeting'} is right.`));
        out.push(
          msg(`What is the best phone number for ${b.name}?`, {
            form: { kind: 'text', placeholder: '(512) 555-0142', optional: true },
          })
        );
        break;
      }
      if (intent.intent === 'product') {
        project.kind = intent.product;
        project.step = 'business';
        out.push(msg(project.kind === 'agent' ? 'A receptionist it is. Who is it for?' : 'A website it is. Who is it for?'));
        out.push(
          msg('Give me the business name and city.', {
            form: { kind: 'text', placeholder: "Tony's Dental, Austin" },
          })
        );
        break;
      }
      out.push(askProduct());
      break;
    }

    case 'product': {
      project.kind = intent.product || (/website/i.test(text) ? 'website' : 'agent');
      project.step = 'business';
      out.push(msg(project.kind === 'agent' ? 'A receptionist it is. Who is it for?' : 'A website it is. Who is it for?'));
      out.push(msg('Give me the business name and city.', { form: { kind: 'text', placeholder: "Tony's Dental, Austin" } }));
      break;
    }

    case 'business': {
      const parsed = parseBusiness(text, project);
      b.name = parsed.name || b.name;
      b.city = parsed.city;
      project.name = b.name || 'Untitled project';
      const guess = detectIndustry(text) || detectIndustry(b.name) || (project.agentPreset && project.agent?.industry);
      if (guess) {
        b.industry = guess;
        project.step = 'contact';
        out.push(msg(`${b.name}${b.city ? ` in ${b.city}` : ''} — a ${INDUSTRIES[guess].label.toLowerCase()} business. Nice.`));
        out.push(
          msg('What number should it answer?', {
            form: { kind: 'text', placeholder: '(512) 555-0142', optional: true },
          })
        );
      } else {
        project.step = 'industry';
        out.push(msg(`${b.name}${b.city ? ` in ${b.city}` : ''}. Which of these is closest?`));
        out.push(msg('Pick the closest.', { form: chips([...INDUSTRY_CHIPS, { value: 'other', label: 'Something else' }]) }));
      }
      break;
    }

    case 'industry': {
      const found = INDUSTRIES[text.toLowerCase()];
      const byLabel = Object.values(INDUSTRIES).find((i) => i.label.toLowerCase() === text.toLowerCase());
      b.industry = (found || byLabel || INDUSTRIES.consultant).id;
      project.step = 'contact';
      out.push(msg(`Got it — ${INDUSTRIES[b.industry].label.toLowerCase()}.`));
      out.push(
        msg(project.kind === 'website' ? 'Best number to show on the site?' : 'What number should it answer?', {
          form: { kind: 'text', placeholder: '(512) 555-0142', optional: true },
        })
      );
      break;
    }

    case 'contact': {
      if (intent.intent === 'phone') b.phone = intent.phone;
      else if (text && /skip|none|no\b/i.test(text)) b.phone = '';
      else if (text && looksLikePhone(text)) b.phone = text.slice(0, 40);
      project.step = 'hours';
      out.push(
        msg('What are the hours?', {
          form: chips([
            { value: 'Mon–Thu 8–5, Fri 8–2', label: 'Mon–Thu 8–5, Fri 8–2' },
            { value: 'Mon–Fri 9–5', label: 'Mon–Fri 9–5' },
            { value: 'Mon–Sat 8–6', label: 'Mon–Sat 8–6' },
            { value: '24/7', label: '24/7' },
            { value: '', label: 'Skip' },
          ]),
        })
      );
      break;
    }

    case 'hours': {
      if (!text || /skip|none|no\b/i.test(text)) b.hoursText = 'Mon–Fri 9–5';
      else if (looksLikeHours(text)) b.hoursText = text.slice(0, 80);
      else {
        // Not an answer to the hours question — keep what we had and ask again.
        out.push(msg('What are the hours? Something like “Mon–Fri 9–5”.', {
          form: chips([
            { value: 'Mon–Thu 8–5, Fri 8–2', label: 'Mon–Thu 8–5, Fri 8–2' },
            { value: 'Mon–Fri 9–5', label: 'Mon–Fri 9–5' },
            { value: 'Mon–Sat 8–6', label: 'Mon–Sat 8–6' },
            { value: '24/7', label: '24/7' },
            { value: '', label: 'Skip' },
          ]),
        }));
        break;
      }
      if (project.kind === 'website') {
        project.step = 'style';
        out.push(msg('How should it feel?', { form: chips(STYLE_CHIPS) }));
      } else {
        project.step = 'jobs';
        out.push(
          msg('Which jobs should it do?', {
            form: { ...chips(JOB_CHIPS, true), preselect: ['book', 'message', 'log'] },
          })
        );
      }
      break;
    }

    case 'style': {
      const chip = STYLE_CHIPS.find((c) => c.value === text || c.label === text);
      project.tone = chip?.tone || intent.tone || 'warm';
      project.step = 'ready';
      out.push(msg('Good. I have everything I need for the first draft.'));
      out.push(msg('Ready when you are.', { form: { kind: 'ready' } }));
      break;
    }

    case 'jobs': {
      const values = text.split(',').map((s) => s.trim()).filter(Boolean);
      b.jobs = values.length ? values : ['book', 'message', 'log'];
      project.step = 'integrations';
      out.push(
        msg('Where should appointments go?', {
          form: chips([...INTEGRATIONS.appointments.filter((i) => i.id !== 'other'), { value: 'none', label: 'Not yet' }]),
        })
      );
      break;
    }

    case 'integrations': {
      b.appointments = text === 'none' ? null : text;
      project.step = 'crm';
      out.push(
        msg('And where should call notes land?', {
          form: chips([...INTEGRATIONS.crm.filter((i) => i.id !== 'other'), { value: 'none', label: 'Not yet' }]),
        })
      );
      break;
    }

    case 'crm': {
      b.crm = text === 'none' ? null : text;
      project.step = 'ready';
      out.push(msg('That is everything. I will write it now.'));
      out.push(msg('Ready when you are.', { form: { kind: 'ready' } }));
      break;
    }

    case 'ready': {
      if (intent.intent === 'tone') {
        project.tone = intent.tone;
        out.push(msg('Adjusted — the tone is ' + intent.tone + ' now.'));
        out.push(msg('Ready when you are.', { form: { kind: 'ready' } }));
        break;
      }
      out.push(msg('Press Build when you want me to make the first version.'));
      out.push(msg('Ready when you are.', { form: { kind: 'ready' } }));
      break;
    }

    default:
      out.push(msg('Tell me what you would like to change, or press Build.'));
      out.push(msg('Ready when you are.', { form: { kind: 'ready' } }));
  }

  return out;
}

export function greeting(project) {
  if (project.agentPreset && project.agent?.example) {
    const setup = {
      salon:'Review the appointment and returning caller settings. Connect your calendar before taking bookings.',
      hvac:'Review urgent transfers, scheduling and call logging before taking calls.',
      law:'Review the intake questions and where to send each new inquiry.',
      business:'Review the greeting and decide how the agent should handle sales inquiries.',
    };
    return [
      msg(project.name + ' is a sample agent. ' + (setup[project.agentPreset] || 'Review the prompt and functions.')),
      msg('Enter the business name and city to personalize it.', { form:{kind:'text', placeholder:'Business name, city'} }),
    ];
  }
  if (project.kind === 'website') {
    return [
      msg('A website it is. Who is it for?'),
      msg('Give me the business name and city.', { form: { kind: 'text', placeholder: "Tony's Dental, Austin" } }),
    ];
  }
  return [
    msg('A receptionist it is. Who is it for?'),
    msg('Give me the business name and city.', { form: { kind: 'text', placeholder: "Tony's Dental, Austin" } }),
  ];
}

export { slugify };
