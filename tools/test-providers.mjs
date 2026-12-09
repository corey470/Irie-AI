// Check the provider registry and the model catalogue for each backend.
const base = process.argv[2] || 'http://127.0.0.1:4310';

const email = `pr${Date.now()}@studio.com`;
await fetch(`${base}/api/auth/signup`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email, password: 'tender-pr-123' }),
});
const login = await fetch(`${base}/api/auth/login`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email, password: 'tender-pr-123' }),
});
const cookie = (login.headers.getSetCookie?.() || []).map((c) => c.split(';')[0]).join('; ');

const api = async (path) => {
  const res = await fetch(`${base}${path}`, { headers: { cookie } });
  return res.json();
};

let pass = 0;
let fail = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `  ${detail}` : ''}`);
  ok ? pass++ : fail++;
};

// 1. Every provider is registered and described.
const { providers } = await api('/api/llm/providers');
check('providers are listed', Array.isArray(providers) && providers.length >= 4, `${providers.length} providers`);
for (const id of ['ollama', 'openrouter', 'openai', 'anthropic']) {
  const p = providers.find((x) => x.id === id);
  check(`${id} is registered`, Boolean(p), p ? `${p.label} · ${p.defaultBaseUrl}` : '');
  check(`${id} has a description`, Boolean(p?.blurb));
}

// 2. OpenRouter's catalogue is reachable and correctly labelled.
const or = await api('/api/llm/models?provider=openrouter');
if (or.error) {
  check('openrouter catalogue loads', false, or.error);
} else {
  check('openrouter catalogue loads', true, `${or.count} models`);
  const free = or.models.filter((m) => m.free);
  check('openrouter lists free models', free.length > 0, `${free.length} free`);
  check('every free model is genuinely free', free.every((m) => m.id.endsWith(':free') || m.id === 'openrouter/free'));
  const mislabelled = or.models.filter((m) => !m.free && m.price === 'Free');
  check('no paid model is labelled Free', mislabelled.length === 0, mislabelled.map((m) => m.id).slice(0, 3).join(', '));
  const freeFirst = or.models.indexOf(free[0]) === 0 || or.models.slice(0, 5).some((m) => m.free);
  check('free models sort first', freeFirst);
  check('models carry context length', or.models.some((m) => m.context > 0));
}

// 3. A broken key must not report as connected.
await fetch(`${base}/api/llm/settings`, {
  method: 'PUT',
  headers: { 'content-type': 'application/json', cookie },
  body: JSON.stringify({ provider: 'openrouter', baseUrl: 'https://openrouter.ai/api/v1', apiKey: 'sk-or-v1-not-a-real-key' }),
});
const status = await api('/api/llm/status');
check('a bad key is not reported as connected', status.connected === false, status.reason || '');

// 4. Clearing it returns to auto-detection.
await fetch(`${base}/api/llm/settings`, { method: 'DELETE', headers: { cookie } });
const after = await api('/api/llm/status');
check('clearing the key falls back to auto-detection', after.connected === true, after.providerLabel || after.reason);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
