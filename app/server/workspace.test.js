import test from 'node:test';
import assert from 'node:assert/strict';
import { starterExample, normaliseStudio, SITE_STARTERS } from '../shared/websiteStudio.js';
import { WORKSPACE_TEMPLATES } from '../shared/workspaceTemplates.js';
import { editableSite, editSite, visibleSite } from '../shared/siteEdits.js';
import { exportSiteHtml } from '../shared/exportSite.js';
import { monthActivity, usageMonth } from '../shared/usage.js';

test('every catalog choice round-trips through studio, content and export', () => {
  assert.equal(WORKSPACE_TEMPLATES.length, 17);
  assert.equal(new Set(SITE_STARTERS.map(t => t.id)).size, 23);
  for (const { id } of WORKSPACE_TEMPLATES) {
    const start = normaliseStudio({start:id}).start;
    assert.equal(start, id);
    const site = starterExample(start);
    assert.equal(site.design.catalog, id);
    const result = editSite(site, {...editableSite(site), headline:'Hello <world>', example:false});
    assert.equal(result.example,true);
    assert.match(exportSiteHtml(result),/Hello &lt;world&gt;/);
    assert.notEqual(site.design.headline, result.design.headline);
  }
  assert.equal(normaliseStudio({start:'missing'}).start, 'original');
});

test('sample galleries omit unrelated media and editors can restore it', () => {
  for (const [id, order] of [['terra', [0]], ['bistro', [1,2,3,4]]]) {
    const site = starterExample(id);
    const gallery = input => input.sections.find(s => s.type === 'gallery');
    const form = editableSite(site);
    assert.deepEqual(gallery(form).order, order);
    const photos = gallery(site).photos;
    assert.deepEqual(gallery(visibleSite(site)).photos, order.map(i => photos[i]));
    gallery(form).order = photos.map((_, i) => i);
    assert.deepEqual(gallery(visibleSite(editSite(site, form))).photos, photos);
  }
});

test('a hidden destination is unavailable and its data stays out of preview and export', () => {
  const site = starterExample('stillness');
  const input = editableSite(site);
  input.sections.find(s => s.type === 'services').hidden = true;
  input.sections.find(s => s.type === 'faq').items.push({name:'Where?',detail:'At the studio.'});
  assert.throws(() => editSite(site,{...input,destination:'services'}), /destination/);
  const saved = editSite(site,{...input,destination:'faq'});
  const visible = visibleSite(saved);
  assert.deepEqual(visible.design.serviceDetails, []);
  assert.deepEqual(visible.design.business.services, []);
  assert.deepEqual(saved.design.business.services,site.design.business.services);
  const html = exportSiteHtml(visible);
  assert.doesNotMatch(html, /href="#services"|Group meditation/);
  assert.match(html, /href="#faq"/);
  assert.match(html, /At the studio/);
});

test('restrict edits to supported fields, valid actions and existing sections', () => {
  const site = starterExample('bistro');
  const input = {...editableSite(site),destination:'link'};
  for (const link of ['javascript:alert(1)','http://example.test','data:text/html,a']) {
    assert.throws(() => editSite(site,{...input, link}));
  }
  const link = 'https://example.test/menu';
  const edited = editSite(site,{...input, link, status:'published', business:{phone:'123'}});
  assert.equal(edited.design.link,link);
  assert.equal(edited.design.business.phone,'');
  assert.equal(edited.status,undefined);
  assert.throws(() => editSite(site,{...input,link,sections:[]}));
  assert.throws(() => editSite(site,{...input,link,headline:' '}));
  input.sections[0].items = [];
  assert.throws(() => editSite(site,{...input,link}));
});

test('monthly activity includes older records, local days and partial amounts', () => {
  const at = new Date(2024,1,29,23).toISOString();
  const result = monthActivity([
    {at, amount:2.5, category:'Writing agents'},
    ...Array.from({length:50}, () => ({at, amount:1, category:'Website builds'})),
    {at:new Date(2024,2,1,0).toISOString(), amount:3, category:'Writing agents'},
  ],usageMonth(at));
  assert.equal(result.days.length,29);
  assert.equal(result.active,1);
  assert.equal(result.busiest.total,52.5);
  assert.deepEqual(result.categories,[['Website builds',50],['Writing agents',2.5]]);
  assert.equal(monthActivity([], '2026-12').busiest,null);
});

test('template profiles use approved photos and real reviews only when supplied', async () => {
  const { catalogSections } = await import('../shared/workspaceTemplates.js');
  const input = [{type:'about'}, {type:'services'}, {type:'visit'}];
  assert.deepEqual(catalogSections('stillness',input).map(s=>s.type),['services','about','visit']);
  const sections = catalogSections('stillness',input,{
    assets:[
      {kind:'image',content:'place',url:'https://example.test/hero.jpg'},
      {kind:'image',content:'place',url:'https://example.test/studio.jpg'},
      {kind:'image',content:'graphic',url:'https://example.test/logo.jpg'},
    ],
    reviews:[{author:'Example',quote:'Relaxing.'}],
  },'https://example.test/hero.jpg');
  assert.deepEqual(sections.map(s=>s.type),['services','gallery','about','reviews','visit']);
  assert.deepEqual(sections[1].photos,['https://example.test/studio.jpg']);
  assert.equal(sections[3].items[0].quote,'Relaxing.');
});

test('gallery edits use existing slot indexes, preserve originals and strip omitted photos', () => {
  const site = starterExample('terra');
  const input = editableSite(site);
  const gallery = input.sections.find(s => s.type === 'gallery');
  const photos = site.sections.find(s => s.type === 'gallery').photos;
  gallery.order = [2,0];
  const draft = editSite(site,input);
  assert.deepEqual(visibleSite(draft).sections.find(s => s.type === 'gallery').photos, [photos[2],photos[0]]);
  assert(!JSON.stringify(visibleSite(draft)).includes(photos[1]));
  assert.equal(draft.sections.find(s => s.type === 'gallery').photos.length,3);
  for (const order of [[],[0,0],[-1],[30],['unknown']]) {
    gallery.order = order;
    assert.throws(() => editSite(site,input));
  }
});

test('new sample artwork stays separate from the original catalog assets', () => {
  for (const [id, name] of [['fizz', 'pulse'], ['auralink', 'relay']]) {
    const site = starterExample(id);
    assert.equal(site.design.business.photo, '/site-images/' + id + '/' + name + '.webp');
    assert(!visibleSite(site).sections.some(s => s.type === 'gallery'));
  }
});

test('the launch sample has a mobile menu for its mission and capabilities', () => {
  const html = exportSiteHtml(starterExample('launch'));
  assert.match(html, /<details class="ic-nav">[\s\S]*?#about[\s\S]*?#services/);
});
