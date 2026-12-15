import assert from 'node:assert/strict';
import {starterExample, SITE_STARTERS} from '../shared/websiteStudio.js';
import {allBindings} from '../shared/components.js';
import {improvePage} from '../server/pageDesign.js';
import {reviewPage} from '../server/pageCapture.js';
import {exportSiteHtml} from '../shared/exportSite.js';
import {createReviewBrowser,inspectHtml} from '../server/designReview.js';
import {verifySource} from '../server/verifySource.js';
import {designWebsite} from '../server/websiteDesign.js';

const browser=await createReviewBrowser();
const inspect=(site,signal)=>inspectHtml(exportSiteHtml(reviewPage(site)),signal,browser,'page');
const ids=process.argv.slice(2);
const facts={name:'Harbor Studio',city:'Portland',description:'Guided breathing and group classes.',
  services:['Small group classes','One-to-one sessions'],hoursText:'Weekdays',phone:'2075550124'};
try {
  if(!ids.length || ids.includes('--sections')) {
    const site=starterExample('stillness');
    site.sections.find(s=>s.type==='pricing').hidden=false;
    site.sections.push({type:'reviews',heading:'Reviews',items:[{quote:'A quiet hour.',author:'Example guest'},{quote:'A helpful class.',author:'Another guest'}]},
      {type:'visit',heading:'Visit us'});
    site.design.business.phone='2075550124';
    site.booking='https://example.test/classes';
    const keys=Object.keys(allBindings(site));
    assert.equal(keys.length,11);
    for(const target of keys) {
      const run={};
      try {
        const {candidate}=await improvePage(site,{target},{run,inspect});
        assert.deepEqual(Object.keys(candidate.design.components),[target]);
        const visible=reviewPage(candidate);
        const html=exportSiteHtml(visible);
        assert(html.includes('https://example.test/classes') && html.includes('tel:2075550124'));
        await verifySource(visible,html);
        console.log('PASS single',target);
      } catch(error) {
        console.log('FAIL single',target,error.message,run.iterations?.at(-1)?.problems);
        process.exitCode=1;
      }
    }
  }
  for(const {id,design} of SITE_STARTERS) {
    if((ids.length && !ids.includes(id)) || design.sourceTemplate) continue;
    const pages=[starterExample(id)];
    if(design.catalog) pages.push(await designWebsite('test',facts,{model:'irie-template',animation:2,start:id}));
    for(const [index,site] of pages.entries()) {
      const run={};
      try {
        const before=structuredClone(site);
        const {candidate,comparison}=await improvePage(site,{component:'page'},{run,inspect});
        assert.deepEqual(site,before);
        assert.deepEqual(candidate.design.business,before.design.business);
        assert.deepEqual(candidate.sections,before.sections);
        const visible=reviewPage(candidate);
        await verifySource(visible,exportSiteHtml(visible));
        console.log('PASS',id,index?'client':'example',comparison.passes,comparison.measurement);
      } catch(error) {
        console.log('FAIL',id,index?'client':'example',error.message,run.iterations?.at(-1)?.problems);
        process.exitCode=1;
      }
    }
  }
} finally {await browser.close();}
