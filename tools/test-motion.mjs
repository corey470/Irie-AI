// Check that the motion system and the section variants actually change the
// page — a template that renders the same as every other one is the thing
// this is here to prevent.
import fs from 'node:fs';

const base = process.argv[2] || 'http://127.0.0.1:4310';
const app = process.argv[3] || 'app';

let pass = 0;
let fail = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `  ${detail}` : ''}`);
  ok ? pass++ : fail++;
};

const gen = await import(`${process.cwd()}/${app}/shared/generate.js`);
const { TEMPLATES } = await import(`${process.cwd()}/${app}/shared/templates.js`);
const { SECTION_CATALOGUE } = await import(`${process.cwd()}/${app}/shared/templateSchema.js`);

// 1. Every template has its own motion profile, and not all of them share one.
const profiles = TEMPLATES.map((t) => t.theme.motion);
check('every template has a motion profile', profiles.every(Boolean));
check(
  'the templates do not all move the same way',
  new Set(profiles).size >= 4,
  [...new Set(profiles)].join(', ')
);

// 2. Every block a template uses is in the catalogue.
const known = new Set(SECTION_CATALOGUE.map((s) => s.block));
const used = new Set();
for (const t of TEMPLATES) for (const b of t.plan) used.add(b);
const unknown = [...used].filter((b) => !known.has(b));
check('every section a template uses is known', unknown.length === 0, unknown.join(', '));

// 3. The hero variants are actually varied.
const heroes = TEMPLATES.map((t) => (t.plan.find((b) => b.startsWith('hero')) || '').split(':')[1]);
check('the hero layouts vary', new Set(heroes).size >= 8, `${new Set(heroes).size} distinct heroes`);
check('no hero is a dead variant', heroes.every(Boolean));

// 4. The same template rendered with two different variants gives two
//    different pages.
const business = { name: 'Reyes & Co. Law', city: 'Denver', industry: 'law' };
const variants = ['split', 'cinematic', 'centered', 'bold', 'oversized', 'dreamy', 'personal', 'portrait'];
const marks = new Set();
for (const v of variants) {
  const site = gen.buildSite({
    business,
    templateId: 'hugo',
    theme: { ...gen.templateById?.('hugo')?.theme },
    plan: ['nav', `hero:${v}`, 'services:cards', 'footer'],
  });
  marks.add(JSON.stringify(site.sections[1]));
}
check('each hero variant renders differently', marks.size === variants.length, `${marks.size}/${variants.length}`);

// 5. The same for the services variants.
const serviceMarks = new Set();
for (const v of ['cards', 'price', 'tiles', 'numbered', 'list', 'soft', 'feature']) {
  const site = gen.buildSite({
    business,
    templateId: 'hugo',
    plan: ['nav', `services:${v}`, 'footer'],
  });
  serviceMarks.add(JSON.stringify(site.sections[1]));
}
check('each services variant renders differently', serviceMarks.size === 7, `${serviceMarks.size}/7`);

// 6. The motion runtime and stylesheet ship with the export.
const { exportSiteHtml } = await import(`${process.cwd()}/${app}/shared/exportSite.js`);
const site = gen.buildSite({ business, templateId: 'hugo' });
const html = exportSiteHtml(site, { brand: { name: 'Reyes & Co. Law' } });
check('the export carries the motion runtime', html.includes('__irieMotion'));
check('the export carries the motion stylesheet', html.includes('[data-motion='));
check('the export names its motion profile', /<body[^>]*data-motion="[a-z]+"/.test(html));
check('the export respects reduced motion', html.includes('prefers-reduced-motion'));
check('the export splits the hero headline', html.includes('r-char'));

// 7. The static export is still self-contained.
check('the export has no external scripts', !/<script[^>]+src=/i.test(html));
check('the export has no remote resources', !/(src|href)=["']https?:/i.test(html));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
