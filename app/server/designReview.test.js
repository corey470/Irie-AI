import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { unzipSync } from 'fflate';
import { starterExample } from '../shared/websiteStudio.js';
import { editableSite, editSite, visibleSite } from '../shared/siteEdits.js';
import { exportSiteHtml } from '../shared/exportSite.js';
import { designWebsite } from './websiteDesign.js';
import { sourceArchive } from './sourceArchive.js';
import { reviewDesign } from './designReview.js';

const screens = (issues = []) => [{width:1440,height:900,issues},{width:390,height:844,issues}];

test('a correction is checked twice and never mutates the input page', async () => {
  const input = starterExample('stillness');
  const review = await reviewDesign(input,{inspect: async site =>
    screens(site.design.highContrast && site.design.compact ? [] : ['Tall headline','Button contrast'])});
  assert.equal(review.passed,true);
  assert.equal(review.passes.length,2);
  assert.equal(review.repairs.length,2);
  assert.equal(input.design.compact,undefined);
  assert.equal(review.candidate.design.compact,true);
  assert.equal(review.candidate.design.headline,input.design.headline);
});

test('review repairs scratch field-guide contrast without switching its composition', async () => {
  const page = await designWebsite('test', {
    name:'Juniper Dark Sky', description:'A night-sky observatory for public stargazing.',
    services:['Guided telescope sessions'], city:'Flagstaff',
  }, {start:'original',model:'irie-template',animation:2});
  const result = await reviewDesign(page,{inspect:async site => {
    const html=exportSiteHtml(site);
    assert.match(html,/data-composition="field-guide"/);
    if (!site.design.direction?.shade) return screens(['Headline contrast']);
    assert.match(html,/class="designed-hero scratch-hero scratch-field"/);
    assert.match(html,/data-cover-shade="true"/);
    return screens();
  }});
  assert.equal(result.passed,true);
  assert.deepEqual(result.repairs,['Darkened the cover behind the headline']);
});

test('do not accept partial results, uncorrected failures or cancellations',async () => {
  const input = starterExample('bistro');
  const result = await reviewDesign(input,{inspect:async()=>screens(['Horizontal overflow'])});
  assert.equal(result.passed,false);
  assert.equal(result.passes.length,2);
  const checkOnly = await reviewDesign(input,{inspect:async()=>screens(['Tall headline']),repair:false});
  assert.equal(checkOnly.passes.length,1);
  assert.equal(checkOnly.repairs.length,0);
  await assert.rejects(reviewDesign(input,{inspect:async()=>screens().slice(1)}),/Both viewport/);
  const controller = new AbortController();
  await assert.rejects(reviewDesign(input,{signal:controller.signal,inspect:async()=>{
    controller.abort();
    return screens();
  }}), {name:'AbortError'});
});

test('template build uses only reviewed facts for FAQ, services, steps and images',async () => {
  const page = await designWebsite('test',{name:'Harbor',city:'Portland',hoursText:'Monday',services:['Yoga'],
    photo:'https://example.test/unreviewed.jpg', photoApproved:false},{
    start:'stillness',animation:2,model:'irie-template',
  });
  assert.equal(page.design.business.photo,null);
  assert.equal(page.design.secondary.destination,'faq');
  assert.deepEqual(page.sections.find(s=>s.type==='faq').items.map(i=>i.detail),['Portland','Monday']);
  assert.equal(page.sections.find(s=>s.type==='steps').items.length,2);
  assert(!page.sections.some(s=>s.type==='pricing' || s.type==='reviews'));
  assert(!exportSiteHtml(page).includes('Group meditation'));
  const fields=editableSite(page);
  fields.sections.find(s=>s.type==='faq').hidden=true;
  assert.throws(()=>editSite(page,fields),/visible section/);
  fields.secondary.destination='hide';
  assert.doesNotMatch(exportSiteHtml(visibleSite(editSite(page,fields))),/href="#faq"/);
});

test('source package rebuilds with bundled React, without hidden sections or job state', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'irie-source-test-'));
  try {
    const site = visibleSite(starterExample('stillness'));
    site.generation = {direction:'Internal test brief'};
    site.design.business.photo = 'data:image/webp;base64,QUJD';
    const html=exportSiteHtml(site);
    const files=unzipSync(sourceArchive(site,html));
    assert(files['node_modules/react/LICENSE']);
    assert(files['assets/1.webp']);
    for (const [name,bytes] of Object.entries(files)) {
      const file=path.join(dir,name);
      assert(file.startsWith(dir+path.sep));
      fs.mkdirSync(path.dirname(file),{recursive:true});
      fs.writeFileSync(file,bytes);
    }
    const content=fs.readFileSync(path.join(dir,'site.json'),'utf8');
    assert.doesNotMatch(content,/Internal test brief|Practice plans/);
    const rebuild=()=>execFileSync(process.execPath,['build.mjs'],{cwd:dir,env:{}});
    rebuild();
    assert.equal(fs.readFileSync(path.join(dir,'index.html'),'utf8')===html,true);
    const page=JSON.parse(content);
    page.design.headline='Quiet <morning>';
    fs.writeFileSync(path.join(dir,'site.json'),JSON.stringify(page));
    rebuild();
    assert.match(fs.readFileSync(path.join(dir,'index.html'),'utf8'),/Quiet &lt;morning&gt;/);
  } finally { fs.rmSync(dir,{recursive:true}); }
});
