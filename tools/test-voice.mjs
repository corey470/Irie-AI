// Check the voice layer: the server providers are real, a bad key fails
// loudly, and the browser fallback is offered when nothing is connected.
const base = process.argv[2] || 'http://127.0.0.1:4310';

const email = `voice${Date.now()}@studio.com`;
await fetch(`${base}/api/auth/signup`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email, password: 'tender-voice-123' }),
});
const login = await fetch(`${base}/api/auth/login`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email, password: 'tender-voice-123' }),
});
const cookie = (login.headers.getSetCookie?.() || []).map((c) => c.split(';')[0]).join('; ');

const api = async (path, opts = {}) => {
  const res = await fetch(`${base}${path}`, {
    ...opts,
    headers: { 'content-type': 'application/json', cookie, ...(opts.headers || {}) },
    body: opts.body && typeof opts.body !== 'string' ? JSON.stringify(opts.body) : opts.body,
  });
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, data };
};

let pass = 0;
let fail = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `  ${detail}` : ''}`);
  ok ? pass++ : fail++;
};

// 1. With nothing connected, the browser is offered instead.
const none = await api('/api/tts/status');
check('no server voice is connected by default', none.data.connected === false);
check('the browser fallback is offered', /browser will speak/i.test(none.data.reason || ''));
check('the providers are offered', (none.data.providers || []).length >= 3);
check(
  'a local server is listed first',
  (none.data.providers || [])[0]?.id === 'local',
  (none.data.providers || []).map((p) => p.id).join(', ')
);

// 2. Speaking with nothing connected must fail honestly.
const noVoice = await api('/api/tts/speak', { method: 'POST', body: { text: 'hello' } });
check('speaking with no voice fails', noVoice.status === 409, noVoice.data.error || '');

// 3. Connecting ElevenLabs reaches the real API.
const connected = await api('/api/tts/settings', {
  method: 'PUT',
  body: { provider: 'elevenlabs', baseUrl: 'https://api.elevenlabs.io', apiKey: 'sk_not_a_real_key' },
});
check('a provider can be connected', connected.data.connected === true, connected.data.provider);

// 4. A bad key must produce the provider's own error, not a fake success.
const voices = await api('/api/tts/voices');
check('a bad key is reported by the provider', voices.status === 502 && /401|unauthor/i.test(voices.data.error || ''), voices.data.error || '');

const spoke = await api('/api/tts/speak', { method: 'POST', body: { text: 'hello' } });
check(
  'a bad key cannot produce fake audio',
  spoke.status === 502 && /401|unauthor/i.test(spoke.data.error || ''),
  spoke.data.error || ''
);

// 5. An unknown provider is refused.
const bogus = await api('/api/tts/settings', { method: 'PUT', body: { provider: 'nope' } });
check('an unknown provider is refused', bogus.status === 400, bogus.data.error || '');

// 6. A local open-source server is discovered automatically.
const found = await api('/api/tts/discover');
check('local servers are discovered', Array.isArray(found.data.servers));
const voiceStudio = (found.data.servers || []).find((s) => s.voices > 0);
if (voiceStudio) {
  check(
    'a local speech server was found',
    true,
    `${voiceStudio.baseUrl} with ${voiceStudio.voices} voices`
  );
  // It must actually speak.
  const local = await api('/api/tts/settings', {
    method: 'PUT',
    body: { provider: 'local', baseUrl: voiceStudio.baseUrl },
  });
  check('the local server can be connected', local.data.connected === true, local.data.baseUrl);
  const voices = await api('/api/tts/voices');
  check('its voices can be listed', (voices.data.voices || []).length > 0, `${(voices.data.voices || []).length} voices`);
  const audio = await fetch(`${base}/api/tts/speak`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie },
    body: JSON.stringify({ text: 'Thanks for calling. How can I help?', voice: 'alloy' }),
  });
  const buf = Buffer.from(await audio.arrayBuffer());
  const type = audio.headers.get('content-type') || '';
  check(
    'the local server really produces audio',
    audio.status === 200 && type.includes('audio') && buf.length > 5000,
    `${buf.length} bytes, ${type}`
  );
} else {
  console.log('     (no local speech server is running — skipping the live check)');
}

// 7. Disconnecting returns to the browser.
await api('/api/tts/settings', { method: 'DELETE' });
const cleared = await api('/api/tts/status');
check('disconnecting returns to the browser voice', cleared.data.connected === false);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
