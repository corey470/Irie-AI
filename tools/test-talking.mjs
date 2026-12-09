// Check the talking-site layer: research, the facts review gate, conflicts,
// the agent's bounded scope, and the invitation's controls.
const base = process.argv[2] || 'http://127.0.0.1:4310';

const email = `talk${Date.now()}@studio.com`;
await fetch(`${base}/api/auth/signup`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email, password: 'tender-talk-123' }),
});
const login = await fetch(`${base}/api/auth/login`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email, password: 'tender-talk-123' }),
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

// --- a project with an agent ---
const created = await api('/api/projects', {
  method: 'POST',
  body: JSON.stringify({
    kind: 'both',
    templateId: 'hugo',
    business: { name: 'Bright Smile Dental', city: 'Denver', industry: 'dental' },
  }),
});
const id = created.data.project.id;

// --- 1. the agent is built with a persona, an outcome and a bounded scope ---
const built = await api(`/api/projects/${id}/build`, { method: 'POST', body: '{}' });
const agent = built.data.project.agent;
check('the agent has a persona', agent.persona === 'Mia', agent.persona);
check('the agent has one outcome', agent.outcome === 'book', agent.outcome);
check('the agent has a bounded capability list', Array.isArray(agent.capabilities) && agent.capabilities.length > 0, agent.capabilities.join(', '));
check('the agent introduces itself by name', /I'm Mia/.test(agent.introduction || ''), agent.introduction);
check('the prompt names what it may do', /You may:/.test(agent.prompt || ''));
check('the prompt forbids everything else', /may not do anything else/.test(agent.prompt || ''));

// --- 2. the invitation is off by default ---
const offByDefault = await api(`/api/projects/${id}/invitation`);
check('the invitation is off by default', offByDefault.data.enabled === false);
check('the invitation is blocked before review', offByDefault.data.blocked === true, offByDefault.data.reasons?.join(' '));
check('a non-voice route is always offered', Boolean(offByDefault.data.alternatives?.phone || offByDefault.data.alternatives?.book));

// --- 3. enabling it before review is refused ---
const blocked = await api(`/api/projects/${id}/agent`, {
  method: 'PATCH',
  body: JSON.stringify({ invitation: { enabled: true } }),
});
check('enabling before review is refused', blocked.status === 409, blocked.data.error || '');
check('the refusal explains why', (blocked.data.reasons || []).length > 0, (blocked.data.reasons || []).join(' '));

// --- 4. a conflict blocks approval ---
await api(`/api/projects/${id}/facts`, {
  method: 'PATCH',
  body: { hoursText: 'Mon-Sun 9-9' },
});
const conflict = await api(`/api/projects/${id}/facts`, {
  method: 'PATCH',
  body: { hoursText: 'Mon-Sun 9-9' },
});
const conflictCount = (conflict.data.facts?.conflicts || []).length;
const approveRefused = await api(`/api/projects/${id}/facts`, {
  method: 'PATCH',
  body: { approve: true },
});
check('a conflict is detected', conflictCount > 0, `${conflictCount} conflict(s)`);
check('approval is refused while conflicted', approveRefused.status === 409, approveRefused.data.error || '');

// --- 5. resolving the conflict lets approval through ---
// Fix the conflict first — this is the "Fix Mia's hours" action.
await api(`/api/projects/${id}/facts`, {
  method: 'PATCH',
  body: { resolvedConflict: 'hours' },
});
const approved = await api(`/api/projects/${id}/facts`, {
  method: 'PATCH',
  body: { approve: true },
});
check('approval succeeds once resolved', approved.data.facts?.approved === true);
check('the agent is told the facts are approved', approved.data.project?.agent?.activation?.factsApproved === true);

// --- 6. now the invitation can be enabled ---
const enabled = await api(`/api/projects/${id}/agent`, {
  method: 'PATCH',
  body: JSON.stringify({ invitation: { enabled: true, frequency: 'gentle' } }),
});
check('the invitation can now be enabled', enabled.data.project?.agent?.invitation?.enabled === true);
check('the frequency is stored', enabled.data.project?.agent?.invitation?.frequency === 'gentle');

// --- 7. the schedule is restrained, not a five-second loop ---
const invite = await api(`/api/projects/${id}/invitation`);
check('the invitation waits before appearing', invite.data.schedule.firstDelayMs >= 8000, `${invite.data.schedule.firstDelayMs}ms`);
check('the invitation is capped', invite.data.schedule.maxPrompts <= 5, `${invite.data.schedule.maxPrompts} prompts`);
check('the invitation is on', invite.data.enabled === true);

// --- 8. a dismissal is remembered ---
await api(`/api/projects/${id}/agent/dismiss`, { method: 'POST', body: '{}' });
const dismissed = await api(`/api/projects/${id}/invitation`);
check('a dismissal stops the invitation', dismissed.data.enabled === false);
check('the dismissal is remembered', dismissed.data.dismissed === true);

// --- 9. the outcome scopes the capabilities ---
await api(`/api/projects/${id}/agent`, {
  method: 'PATCH',
  body: JSON.stringify({ outcome: 'message' }),
});
const scoped = await api(`/api/projects/${id}`);
check('changing the outcome changes the scope', scoped.data.project.agent.capabilities.includes('message'), scoped.data.project.agent.capabilities.join(', '));
check('the write-capability is off for message taking', !scoped.data.project.agent.capabilities.includes('book'));

// --- 10. a write capability can be removed ---
await api(`/api/projects/${id}/agent`, {
  method: 'PATCH',
  body: JSON.stringify({ capabilities: ['availability', 'lookup'] }),
});
const narrowed = await api(`/api/projects/${id}`);
check('capabilities can be narrowed', narrowed.data.project.agent.capabilities.length === 2, narrowed.data.project.agent.capabilities.join(', '));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
