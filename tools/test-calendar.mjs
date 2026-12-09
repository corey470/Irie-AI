// Check the calendar layer: the sandbox, the allowlist, and that the agent
// can actually take an action — and that a failed action is never reported
// as a success.
const base = process.argv[2] || 'http://127.0.0.1:4310';

const email = `cal${Date.now()}@studio.com`;
await fetch(`${base}/api/auth/signup`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email, password: 'tender-cal-123' }),
});
const login = await fetch(`${base}/api/auth/login`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email, password: 'tender-cal-123' }),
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

// --- 1. the sandbox calendar ---
const connected = await api('/api/calendar/settings', { method: 'PUT', body: { provider: 'sandbox' } });
check('the sandbox calendar connects', connected.data.connected === true);
check('the sandbox may write', connected.data.canWrite === true);
check('the sandbox is not live', connected.data.live === false);

const date = '2026-12-16';
const avail = await api('/api/calendar/test-booking', { method: 'POST', body: { date } });
check('a test booking is confirmed', avail.data.confirmed === true, avail.data.booking?.start);
check('a test booking is marked as a test', avail.data.booking?.test === true);
check('the booking is on the calendar', (avail.data.availability?.slots || []).length > 0);

// --- 2. booking the same slot twice must fail ---
const again = await api('/api/calendar/test-booking', { method: 'POST', body: { date, time: avail.data.booking.start } });
check('booking a taken slot fails', again.status === 409 || again.data.confirmed !== true, again.data.error || '');

// --- 3. the calendar tools are gated by the capability list ---
const created = await api('/api/projects', {
  method: 'POST',
  body: JSON.stringify({
    kind: 'agent',
    templateId: 'hugo',
    business: { name: 'Bright Smile Dental', city: 'Denver', industry: 'dental', hoursText: 'Mon-Fri 8-5' },
  }),
});
const id = created.data.project.id;
await api(`/api/projects/${id}/build`, { method: 'POST', body: '{}' });

// Narrow the agent to lookups only — no booking.
await api(`/api/projects/${id}/agent`, {
  method: 'PATCH',
  body: { capabilities: ['availability', 'lookup'] },
});
const narrowed = await api(`/api/projects/${id}`);
check(
  'the capability list can be narrowed',
  narrowed.data.project.agent.capabilities.length === 2,
  narrowed.data.project.agent.capabilities.join(', ')
);

// --- 4. a live provider needs an approval before it may write ---
await api('/api/calendar/settings', {
  method: 'PUT',
  body: { provider: 'calcom', apiKey: 'cal_test_key', eventTypeId: '123' },
});
const live = await api('/api/calendar/status');
check('a live calendar is connected', live.data.connected === true);
check('a live calendar cannot write until approved', live.data.canWrite === false, live.data.reason || '');

await api('/api/calendar/settings', { method: 'PUT', body: { approved: true } });
const approved = await api('/api/calendar/status');
check('an approved live calendar may write', approved.data.canWrite === true);

// A live calendar with a bad key must fail loudly, not pretend.
const liveBooking = await api('/api/calendar/test-booking', { method: 'POST', body: { date } });
check(
  'a live calendar with a bad key fails instead of faking a booking',
  liveBooking.data.confirmed !== true && Boolean(liveBooking.data.error),
  liveBooking.data.error || ''
);

// Back to the sandbox for the agent test.
await api('/api/calendar/settings', { method: 'PUT', body: { provider: 'sandbox' } });

// --- 5. the agent can actually use the tools ---
await api('/api/projects/${id}/publish', { method: 'POST', body: '{}' }).catch(() => {});
await api('/api/plan', { method: 'POST', body: { plan: 'pro' } });
const published = await api(`/api/projects/${id}/publish`, { method: 'POST', body: '{}' });
const slug = published.data.project?.slug;

if (!slug) {
  check('the agent can use the calendar tools', false, 'could not publish the project');
} else {
  const talk = await fetch(`${base}/api/sites/${slug}/talk`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      message: `Can I book a cleaning on ${date}? I am Mara Ellison, mara@example.com, 303-555-0144.`,
    }),
  });
  const raw = await talk.text();
  const events = raw
    .split('\n')
    .filter((l) => l.startsWith('data:'))
    .map((l) => {
      try {
        return JSON.parse(l.slice(5).trim());
      } catch {
        return null;
      }
    })
    .filter(Boolean);

  const toolEvents = events.filter((e) => e.type === 'tool');
  const done = events.find((e) => e.type === 'done');
  check('the agent called a calendar tool', toolEvents.length > 0, toolEvents.map((t) => t.name).join(', '));
  check(
    'the tool call was handled, not failed',
    toolEvents.every((t) => t.ok !== false),
    toolEvents.map((t) => `${t.name}:${t.ok}`).join(' ')
  );
  check('the agent answered after using the tool', Boolean(done?.reply), (done?.reply || '').slice(0, 90));
  check('the answer names a real provider', done?.provider === 'ollama' || Boolean(done?.provider), done?.provider);
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
