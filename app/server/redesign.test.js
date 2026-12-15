import test from 'node:test';
import assert from 'node:assert/strict';
import { starterExample } from '../shared/websiteStudio.js';
import { directionOptions,readBrief } from '../shared/artDirection.js';
import { visibleSite } from '../shared/siteEdits.js';
import { exportSiteHtml } from '../shared/exportSite.js';
import { compose, currentProposal, fingerprint, planDirection } from './redesign.js';
import { hashHtml, verifySource } from './verifySource.js';
import { reviewDesign } from './designReview.js';
import { withCover } from './visualReview.js';

test('local brief changes only the selected visual properties', async()=>{
  const site = starterExample('stillness');
  site.design.headline = 'Keep our edited headline';
  site.booking = 'https://example.test/book';
  const original = structuredClone(site);
  const {direction,changes} = await planDirection(site,{brief:'Photo on the left with navy and sans-serif headings. Service cards.'},()=>assert.fail());
  assert.deepEqual(direction,{hero:'left',palette:'navy',type:'sans',services:'cards'});
  assert.equal(changes.length,4);
  const edited = compose(site,{direction});
  const second = await planDirection(edited,{brief:'Terracotta'});
  assert.deepEqual(second.direction,{...direction,palette:'clay'});
  assert.deepEqual(site,original);
  const {direction:ignored,...design} = edited.design;
  assert.deepEqual({...edited,design},original);
  assert.throws(()=>readBrief('navy and clay'),/one option/);
  assert.throws(()=>readBrief('do not use serif'),/positive/);
  await assert.rejects(planDirection(edited,{brief:'navy'}),/different/);
});

test('only available components and values can be selected, including model responses', async()=>{
  const site = starterExample('crosshaven');
  assert.equal(directionOptions(site).services.accordion,'Accordion');
  delete site.design.serviceDetails;
  assert.equal(directionOptions(site).services.accordion,undefined);
  await assert.rejects(planDirection(site,{brief:'Accordion'}),/unavailable/);
  site.design.business.photo = '';
  await assert.rejects(planDirection(site,{brief:'Photo right'}),/unavailable/);
  const request = {brief:'Make the design warmer',model:'test'};
  for (const data of [{css:'body{}'},{type:'<script>'},{palette:['navy']},{hero:'left'},null,[]]) {
    await assert.rejects(planDirection(site,request,async()=>({data})),{code:'design_input'});
  }
  const result = await planDirection(site,request,async({prompt})=>{
    assert(!prompt.includes(site.design.headline));
    return {data:{palette:'clay'}};
  });
  assert.deepEqual(result.direction,{palette:'clay'});
  site.sections.find(s=>s.type==='services').hidden=true;
  await assert.rejects(planDirection(site,{brief:'Cards'}),/unavailable/);
});

test('stale or changed base drafts cannot display a proposal',()=>{
  const site = starterExample('stillness');
  const p = {site,updatedAt:'a',proposal:{revision:'a',base:fingerprint(site)}};
  assert.equal(currentProposal(p),p.proposal);
  assert.equal(currentProposal({...p,updatedAt:'b'}),null);
  p.site.design.intro = 'A new description';
  assert.equal(currentProposal(p),null);
});

test('a weak cover receives a bounded correction and both viewports must pass again',async()=>{
  const site = starterExample('stillness');
  const checked = await reviewDesign(site,{inspect:async s=>[[1440,900],[390,844]].map(([width,height])=>({
    width,height,issues:!s.design.direction?.shade && width===390 ? ['Headline contrast'] : [],
  }))});
  assert(checked.passed);
  assert.equal(checked.passes.length,2);
  assert.equal(checked.candidate.design.direction.shade,true);
  assert.equal(site.design.direction,undefined);
  const external = starterExample('stillness');
  external.design.business.photo = 'https://example.test/hero.jpg';
  assert.equal(withCover(external),external);
});

test('freshly generated ZIP must rebuild the exact candidate, independent of the supplied HTML',async()=>{
  const site = withCover(visibleSite(starterExample('stillness')));
  site.design.direction = {hero:'left',palette:'navy',services:'list'};
  const html = exportSiteHtml(site);
  const result = await verifySource(site,html);
  assert.equal(result.sha256,hashHtml(html));
  await assert.rejects(verifySource(site,html+' '),{code:'review_failed'});
  await assert.rejects(verifySource(site,html,AbortSignal.abort()),{name:'AbortError'});
});

test('reject a missing visual result even if the browser returned no issues',async()=>{
  const input = starterExample('stillness');
  input.design.direction={palette:'navy'};
  const checked = await reviewDesign(input,{inspect:async()=>[
    {width:1440,height:900,issues:[],visual:{verified:['Palette']}},
    {width:390,height:844,issues:[],visual:{verified:[]}},
  ]});
  assert.equal(checked.passed,false);
  assert.deepEqual(checked.passes[0][1].issues,['Palette mismatch']);
});
