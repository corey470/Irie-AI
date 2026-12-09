// Verify the "Download" export: the endpoint returns a self-contained HTML
// file with the right theme, and it renders standalone in a browser.
import fs from 'node:fs';

const base = process.argv[2] || 'http://127.0.0.1:4310';

const email = `exp${Date.now()}@studio.com`;
await fetch(`${base}/api/auth/signup`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email, password: 'tender-exp-123' }),
});
const login = await fetch(`${base}/api/auth/login`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email, password: 'tender-exp-123' }),
});
const cookie = (login.headers.getSetCookie?.() || []).map((c) => c.split(';')[0]).join('; ');

const api = async (path, opts = {}) => {
  const res = await fetch(`${base}${path}`, {
    ...opts,
    headers: { 'content-type': 'application/json', cookie, ...(opts.headers || {}) },
  });
  return res;
};

const themes = [
  { template: 'bistro', name: 'Cafe Noir', accent: '#ff4d00', radius: '0px' },
  { template: 'spacex', name: 'Orbit Labs', accent: '#f0f0fa', radius: '0px' },
  { template: 'auralink', name: 'Northside Vet', accent: '#156d95', radius: '14px' },
];

let pass = 0;
let fail = 0;

for (const t of themes) {
  const create = await (
    await api('/api/projects', {
      method: 'POST',
      body: JSON.stringify({
        kind: 'website',
        templateId: t.template,
        business: { name: t.name, city: 'Austin', industry: 'restaurant' },
      }),
    })
  ).json();
  const id = create.project.id;
  await api(`/api/projects/${id}/build`, { method: 'POST', body: '{}' });

  const res = await api(`/api/projects/${id}/export`);
  const html = await res.text();
  const disposition = res.headers.get('content-disposition') || '';

  const checks = [
    ['status 200', res.status === 200],
    ['content-type html', (res.headers.get('content-type') || '').includes('text/html')],
    ['attachment filename', /attachment; filename="/.test(disposition)],
    ['single file', html.startsWith('<!doctype html>') && html.trimEnd().endsWith('</html>')],
    ['styles inlined', html.includes('<style>') && !html.includes('<link rel="stylesheet"')],
    ['no external scripts', !/<script[^>]+src=/i.test(html)],
    ['no remote resources', !/(src|href)=["']https?:/i.test(html)],
    ['brand present', html.includes(t.name)],
    ['accent applied', html.includes(t.accent)],
    ['radius applied', html.includes(`--radius:${t.radius}`)],
    ['has content', (html.match(/<section/g) || []).length >= 4],
  ];
  const bad = checks.filter(([, ok]) => !ok).map(([n]) => n);

  if (bad.length) {
    console.log(`FAIL ${t.template}: ${bad.join(', ')}`);
    fail++;
  } else {
    console.log(
      `ok   ${t.template.padEnd(11)} ${String(html.length).padStart(6)} bytes  ` +
        `accent=${t.accent} radius=${t.radius} sections=${(html.match(/<section/g) || []).length}`
    );
    pass++;
  }
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
