// Check the template designer: design from a brief, preview, save, and use
// the saved template on a real project.
const base = process.argv[2] || 'http://127.0.0.1:4310';

const DEFAULT_THEME = {
  display: "'Geist', 'Inter', system-ui, sans-serif",
  bg: '#ffffff',
};

const email = `tpl${Date.now()}@studio.com`;
await fetch(`${base}/api/auth/signup`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email, password: 'tender-tpl-123' }),
});
const login = await fetch(`${base}/api/auth/login`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email, password: 'tender-tpl-123' }),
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

// 1. Designing from a brief.
const designed = await api('/api/templates/design', {
  method: 'POST',
  body: {
    description:
      'A dark, serious law firm site. Deep charcoal background, warm off-white text, one muted gold accent, square corners, high-contrast serif headings.',
    sample: 'a law firm in Denver',
  },
});
if (designed.status !== 200) {
  check('a brief becomes a template', false, designed.data?.error || 'failed');
} else {
  const d = designed.data.design;
  check('a brief becomes a template', true, d.label);
  check('the label is readable', !/[a-z][A-Z]/.test(d.label), d.label);
  check('it has a theme', Boolean(d.theme.accent && d.theme.bg && d.theme.ink), `${d.theme.accent} on ${d.theme.bg}`);
  check('the colours are real hex', /^#[0-9a-f]{6}$/i.test(d.theme.accent) && /^#[0-9a-f]{6}$/i.test(d.theme.bg));
  check('it has a section plan', Array.isArray(d.plan) && d.plan.length >= 5, `${d.plan.length} sections`);
  // A navigation may be a variant ("nav:bar"), so check by type.
  const hasType = (t) => d.plan.some((b) => b.split(':')[0] === t);
  check('it opens and closes properly', hasType('nav') && hasType('footer'), d.plan.join(' '));
  check('it has only one navigation', d.plan.filter((b) => b.split(':')[0] === 'nav').length === 1);
  check('it has only one footer', d.plan.filter((b) => b.split(':')[0] === 'footer').length === 1);
  check('every section is known', d.plan.every((b) => /^[a-z]+(:[a-z-]+)?$/.test(b)), d.plan.join(' '));
  check('the brief picks a motion profile', ['cinematic','crisp','calm','bold','editorial'].includes(d.theme.motion), d.theme.motion);
  check('the hero is not always the default split', !d.plan.find((b) => b.startsWith('hero'))?.endsWith(':split'), d.plan.find((b) => b.startsWith('hero')) || 'no hero');
  check('the font is not the default sans', d.theme.display !== DEFAULT_THEME.display, d.theme.display.slice(0, 30));
  check('the background is not pure white', d.theme.bg !== '#ffffff', d.theme.bg);
  check('the accent and second accent differ', d.theme.accent !== d.theme.accent2, `${d.theme.accent} vs ${d.theme.accent2}`);

  // 2. Previewing it.
  const preview = await api('/api/templates/preview', {
    method: 'POST',
    body: { theme: d.theme, plan: d.plan, name: 'Reyes & Co. Law', city: 'Denver', industry: 'law' },
  });
  check('the preview renders a real site', preview.status === 200 && preview.data.site.sections.length > 0, `${preview.data.site?.sections?.length} sections`);
  check('the preview uses the theme', preview.data.site.theme.accent === d.theme.accent);

  // 3. Saving it.
  const saved = await api('/api/templates', {
    method: 'POST',
    body: { label: d.label, tagline: d.tagline, look: d.look, theme: d.theme, plan: d.plan },
  });
  check('it saves', saved.status === 200 && Boolean(saved.data.template.id), saved.data.template?.id);

  const mine = await api('/api/templates/mine');
  check('it appears in your templates', (mine.data.templates || []).some((t) => t.id === saved.data.template.id));

  // 4. Using it on a project.
  const project = await api('/api/projects', {
    method: 'POST',
    body: { kind: 'website', templateId: saved.data.template.id, business: { name: 'Reyes & Co. Law', city: 'Denver', industry: 'law' } },
  });
  check('a project can use it', project.status === 200 && project.data.project.templateId === saved.data.template.id);

  const built = await api(`/api/projects/${project.data.project.id}/build`, { method: 'POST', body: '{}' });
  check('the built site uses the saved theme', built.data.project.site?.theme?.accent === d.theme.accent, built.data.project.site?.theme?.accent);
  check(
    'the built site uses the saved sections',
    built.data.project.site?.sections?.length === d.plan.length,
    `${built.data.project.site?.sections?.length} vs ${d.plan.length}`
  );

  // 5. Deleting it.
  const removed = await api(`/api/templates/${saved.data.template.id}`, { method: 'DELETE' });
  check('it deletes', removed.status === 200);
}

// 6. A bad theme cannot poison the renderer.
const bad = await api('/api/templates/preview', {
  method: 'POST',
  body: { theme: { accent: 'javascript:alert(1)', bg: '<script>', radius: '9999px' }, plan: ['nav', 'not-a-section', 'footer'] },
});
check('a bad theme is repaired', bad.status === 200 && /^#[0-9a-f]{6}$/i.test(bad.data.site.theme.accent), bad.data.site?.theme?.accent);
check('an unknown section is dropped', bad.data.site.sections.every((s) => s.type !== 'not-a-section'));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
