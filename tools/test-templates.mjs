// Build one project per template and verify the rendered site.
import { TEMPLATES } from '../app/shared/templates.js';

const base = process.argv[2] || 'http://127.0.0.1:4310';
const cookie = 'tpl-cookies.txt';

async function req(path, opts = {}) {
  const res = await fetch(`${base}${path}`, {
    ...opts,
    headers: { 'content-type': 'application/json', ...(opts.headers || {}) },
  });
  return res.json();
}

// Sign up
const email = `tpl${Date.now()}@studio.com`;
await req('/api/auth/signup', {
  method: 'POST',
  body: JSON.stringify({ email, password: 'tender-tpl-123' }),
});

const jar = [];
async function capture() {
  const res = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: 'tender-tpl-123' }),
  });
  const setCookie = res.headers.getSetCookie?.() || [];
  return setCookie.map((c) => c.split(';')[0]).join('; ');
}
const cookieHeader = await capture();

function api(path, opts = {}) {
  return req(path, { ...opts, headers: { ...(opts.headers || {}), cookie: cookieHeader } });
}

// The generator normalises some plan block names to their section type.
const NORMALISED = {
  story: 'about',
  bio: 'about',
  results: 'stats',
  contact: 'visit',
  pillars: 'services',
  specs: 'services',
  menu: 'services',
  work: 'gallery',
  rail: 'gallery',
};

const industries = ['dental', 'restaurant', 'law', 'gym', 'nonprofit', 'photographer', 'vet', 'hvac', 'consultant', 'salon', 'medspa'];
let pass = 0;
let fail = 0;

// Give the test account enough credits for one build per template.
await api('/api/plan', { method: 'POST', body: JSON.stringify({ plan: 'pro' }) });

for (const [i, tpl] of TEMPLATES.entries()) {
  const kind = 'website';
  const industry = industries[i % industries.length];
  const project = await api('/api/projects', {
    method: 'POST',
    body: JSON.stringify({
      kind,
      templateId: tpl.id,
      business: { name: `Test ${tpl.label} Co`, city: 'Austin', industry, phone: '(512) 555-0100' },
    }),
  });
  if (!project.project) {
    console.log(`FAIL ${tpl.id}: create`, project);
    fail++;
    continue;
  }
  const id = project.project.id;
  await api(`/api/projects/${id}/build`, { method: 'POST', body: '{}' });
  const full = await api(`/api/projects/${id}`);
  const p = full.project;
  if (!p.site) {
    console.log(`FAIL ${tpl.id}: no site built`);
    fail++;
    continue;
  }
  const sections = p.site.sections.map((s) => s.type);
  const expected = tpl.plan.map((b) => NORMALISED[b.split(':')[0]] || b.split(':')[0]);
  const missing = expected.filter((x) => !sections.includes(x) && x !== 'services');
  const theme = p.site.theme;
  const checks = [
    ['sections>=6', sections.length >= 6],
    ['has nav', sections.includes('nav')],
    ['has hero', sections.includes('hero')],
    ['has footer', sections.includes('footer')],
    ['theme accent', /^#|rgb/.test(theme.accent || '')],
    ['theme radius', theme.radius !== undefined],
    ['no empty title', !!(p.site.meta && p.site.meta.title)],
    ['brand name', p.site.brand.name === 'Test ' + tpl.label + ' Co'],
    ['no missing sections', missing.length === 0],
    ['no undefined copy', !JSON.stringify(p.site).includes('undefined')],
  ];
  const bad = checks.filter(([, ok]) => !ok);
  if (bad.length) {
    console.log(`FAIL ${tpl.id}: ${bad.map(([n]) => n).join(', ')}${missing.length ? ' missing=' + missing.join(',') : ''}`);
    fail++;
  } else {
    console.log(`ok   ${tpl.id.padEnd(12)} sections=${String(sections.length).padStart(2)} accent=${theme.accent} radius=${theme.radius} font=${String(theme.display).split(',')[0]}`);
    pass++;
  }
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
