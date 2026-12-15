// Run with --vision to use the installed local Gemma model. No external providers.
import assert from 'node:assert/strict';
import { starterExample } from '../shared/websiteStudio.js';
import { visibleSite } from '../shared/siteEdits.js';
import { exportSiteHtml } from '../shared/exportSite.js';
import { createReviewBrowser, inspectHtml } from '../server/designReview.js';
import { improveComponent } from '../server/creative.js';
import { withCover } from '../server/visualReview.js';
import { verifySource } from '../server/verifySource.js';
import { localVision,hasLocalVision } from '../server/vision.js';

const useVision=process.argv.includes('--vision');
if(useVision && !(await hasLocalVision())) throw Error('Local Gemma 3 vision is unavailable.');
const original=starterExample('stillness');
let site=structuredClone(original);
const browser=useVision?null:await createReviewBrowser();
const prepare=input=>withCover(visibleSite(input));
try {
  for(const component of ['hero','services','about','footer']) {
    const run={};
    const options={run,record:console.log};
    if(browser) options.inspect=(input,signal,key)=>inspectHtml(exportSiteHtml(prepare(input)),signal,browser,key);
    if(useVision && component==='hero') options.vision=localVision;
    const result=await improveComponent(site,{component},options);
    site=result.candidate;
    assert.equal(result.comparison.screens.length,2);
    assert(!JSON.stringify(run).includes('/9j/'));
    assert.deepEqual(site.sections,original.sections);
    assert.deepEqual(site.design.business,original.design.business);
    const page=prepare(site);
    await verifySource(page,exportSiteHtml(page));
    console.log(component,'PASS',result.comparison.measurement);
  }
} finally {await browser?.close();}
