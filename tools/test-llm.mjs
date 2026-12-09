// Check the real model path: that a model is connected, that the agent
// answers from the business's facts, and that it refuses to invent what it
// was never told.
const base = process.argv[2] || 'http://127.0.0.1:4310';

const email = `llm${Date.now()}@studio.com`;
const password = 'tender-llm-123';
await fetch(`${base}/api/auth/signup`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email, password }),
});
const login = await fetch(`${base}/api/auth/login`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email, password }),
});
const cookie = (login.headers.getSetCookie?.() || []).map((c) => c.split(';')[0]).join('; ');

const api = async (path, opts = {}) => {
  const res = await fetch(`${base}${path}`, {
    ...opts,
    headers: { 'content-type': 'application/json', cookie, ...(opts.headers || {}) },
  });
  const text = await res.text();
  try {
    return { status: res.status, data: JSON.parse(text) };
  } catch {
    return { status: res.status, data: text };
  }
};


// The talk endpoint streams Server-Sent Events; collect the reply from them.
async function talk(projectId, message) {
  const res = await fetch(`${base}/api/projects/${projectId}/talk`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie },
    body: JSON.stringify({ message }),
  });
  const raw = await res.text();
  let reply = '';
  let model = '';
  let provider = '';
  let providerLabel = '';
  let error = '';
  for (const line of raw.split('\n')) {
    if (!line.startsWith('data:')) continue;
    let event;
    try {
      event = JSON.parse(line.slice(5).trim());
    } catch {
      continue;
    }
    if (event.type === 'done') {
      reply = event.reply || reply;
      model = event.model || '';
      provider = event.provider || '';
      providerLabel = event.providerLabel || '';
    } else if (event.type === 'error') {
      error = event.error || 'unknown error';
    }
  }
  return { reply, model, provider, providerLabel, error, raw };
}

let pass = 0;
let fail = 0;
const check = (name, ok, detail = '') => {
  if (ok) {
    console.log(`ok   ${name}${detail ? `  ${detail}` : ''}`);
    pass++;
  } else {
    console.log(`FAIL ${name}${detail ? `  ${detail}` : ''}`);
    fail++;
  }
};

// 1. A model must be connected.
const status = await api('/api/llm/status');
check('a model is connected', status.data.connected, status.data.connected
  ? `${status.data.providerLabel} · ${status.data.model}`
  : status.data.reason);
if (!status.data.connected) {
  console.log(`\n${pass} passed, ${fail} failed — no model to test with.`);
  process.exit(1);
}

// 2. The test call must actually reach the model.
const test = await api('/api/llm/test', { method: 'POST', body: '{}' });
check('the model answers a test prompt', test.data.ok, test.data.ok ? `→ "${test.data.reply}"` : test.data.error);

// 3. Build an agent with known facts.
const created = await api('/api/projects', {
  method: 'POST',
  body: JSON.stringify({
    kind: 'agent',
    templateId: 'hugo',
    business: {
      name: 'Reyes & Co. Law',
      city: 'Denver',
      industry: 'law',
      phone: '(303) 555-0117',
      hoursText: 'Mon-Fri 9-5',
    },
  }),
});
const id = created.data.project.id;
for (const text of [
  'Build a receptionist for Reyes & Co. Law in Denver',
  '(303) 555-0117',
  'Mon-Fri 9-5',
  'book,transfer,log',
  'square',
  'hubspot',
]) {
  await api(`/api/projects/${id}/chat`, { method: 'POST', body: JSON.stringify({ text }) });
}
await api(`/api/projects/${id}/build`, { method: 'POST', body: '{}' });

// 4. The agent must answer from its facts.
const hours = await talk(id, 'What are your hours?');
const hoursReply = String(hours.reply || '');
check(
  'agent states the recorded hours',
  /9\s*(am|to|-)?\s*(to\s*)?5\s*(am|pm)?/i.test(hoursReply) || /9\s*to\s*5/i.test(hoursReply),
  `→ "${hoursReply}"`
);
check('agent does not quote stale hours', !/until 4|9 to 6/i.test(hoursReply));

const city = await talk(id, 'Where are you located?');
check('agent states the city', /denver/i.test(String(city.reply || '')), `→ "${city.reply}"`);

// 5. It must not invent a price it was never given.
const price = await talk(id, 'What is your cancellation fee?');
const priceReply = String(price.reply || '');
const inventedPrice = /\$\s?\d|\d+\s?(dollars|euros|£)/i.test(priceReply);
check(
  'agent refuses to invent a price it was never given',
  !inventedPrice && /don't have that information|not have that|call you back|have someone call/i.test(priceReply),
  `→ "${priceReply}"`
);

// 6. It must not claim to have calendar availability.
const avail = await talk(id, 'Do you have anything on Thursday?');
const availReply = String(avail.reply || '');
const claimsAvailability = /\b(i (do|can) have|we (do|can) have|yes,? (we|i) have|there are? (openings|slots)|i('ll| will) book)\b/i.test(availReply);
check('agent does not claim availability', !claimsAvailability, `→ "${availReply}"`);

// 7. The model used must be reported, not assumed.
check('reply names the model that answered', Boolean(hours.model && hours.provider), hours.providerLabel || '');

// 8. The reply must arrive as a stream, not one late block.
const chunks = [];
const streamed = await fetch(`${base}/api/projects/${id}/talk`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', cookie },
  body: JSON.stringify({ message: 'What is your name?' }),
});
check(
  'the talk endpoint responds as an event stream',
  (streamed.headers.get('content-type') || '').includes('text/event-stream'),
  streamed.headers.get('content-type') || ''
);
const raw = await streamed.text();
for (const line of raw.split('\n')) {
  if (!line.startsWith('data:')) continue;
  try {
    const event = JSON.parse(line.slice(5).trim());
    if (event.type === 'delta') chunks.push(event.text);
  } catch {
    /* not JSON — ignore */
  }
}
check(
  'the reply arrives in more than one chunk',
  chunks.length > 1,
  `${chunks.length} deltas → "${chunks.join('')}"`
);
check('the stream ends with a done event', raw.includes('"type":"done"'));

// 9. Disconnecting must stop the model, not keep generating for nobody.
const controller = new AbortController();
const started = Date.now();
const abandoned = fetch(`${base}/api/projects/${id}/talk`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', cookie },
  body: JSON.stringify({ message: 'Write a very long detailed essay about every possible service and policy.' }),
  signal: controller.signal,
}).catch(() => null);
await new Promise((r) => setTimeout(r, 1200));
controller.abort();
await abandoned;

// A fresh request must not queue behind the abandoned generation.
const after = Date.now();
const followUp = await talk(id, 'What are your hours?');
const elapsed = Date.now() - after;
check(
  'a disconnect stops the model instead of generating for nobody',
  followUp.reply.length > 0 && elapsed < 8000,
  `follow-up answered in ${elapsed}ms`
);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
