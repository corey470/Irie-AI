// Create + publish one project per template and write their slugs to a JSON file.
import { TEMPLATES } from '../app/shared/templates.js';
import fs from 'node:fs';

const base = process.argv[2] || 'http://127.0.0.1:4310';
const out = process.argv[3] || '/tmp/tender-slugs.json';

const email = `render${Date.now()}@studio.com`;
const password = 'tender-render-123';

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
  return res.json();
};

await api('/api/plan', { method: 'POST', body: JSON.stringify({ plan: 'pro' }) });

const industries = ['dental', 'restaurant', 'law', 'gym', 'nonprofit', 'photographer', 'vet', 'hvac', 'consultant', 'salon', 'medspa'];
const list = [];
for (const [i, tpl] of TEMPLATES.entries()) {
  const industry = industries[i % industries.length];
  const p = await api('/api/projects', {
    method: 'POST',
    body: JSON.stringify({
      kind: 'both',
      templateId: tpl.id,
      business: { name: `${tpl.label} Demo`, city: 'Austin', industry, phone: '(512) 555-0100', hoursText: 'Mon–Fri 9–5' },
    }),
  });
  const id = p.project.id;
  await api(`/api/projects/${id}/build`, { method: 'POST', body: '{}' });
  await api(`/api/projects/${id}/publish`, { method: 'POST', body: '{}' });
  const full = await api(`/api/projects/${id}`);
  list.push({ template: tpl.id, slug: full.project.slug });
}

fs.writeFileSync(out, JSON.stringify(list, null, 2));
console.log(`wrote ${list.length} slugs to ${out}`);
