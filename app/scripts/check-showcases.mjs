// Offline native-control tests for every standalone export. No accounts or API keys.
import assert from 'node:assert/strict';
import {SITE_STARTERS} from '../shared/websiteStudio.js';
import {curatedStarter} from '../server/curatedStarters.js';
import {reviewHtml} from '../server/pageCapture.js';
import {createReviewBrowser} from '../server/designReview.js';

import {exercise} from './exerciseShowcase.mjs';
const browser=await createReviewBrowser();
const failures=[];
try{
  const page=await browser.newPage({offline:true,javaScriptEnabled:false,reducedMotion:'reduce'});
  page.setDefaultTimeout(3500);
  await page.route('**/*',r=>r.abort());
  for(const {id} of SITE_STARTERS){
    if(process.argv.length>2 && !process.argv.slice(2).includes(id))continue;
    const html=reviewHtml(curatedStarter(id));
    for(const width of [320,390,768,1440]){
      try{
        await page.setViewportSize({width,height:width<700?844:900});
        await page.setContent(html);
        await page.evaluate(()=>document.fonts.ready);
        await exercise(page);
        console.log('PASS',id,width);
      }catch(err){
        failures.push([id,width]);
        console.error('FAIL',id,width,err.message.slice(0,220));
      }
    }
  }
}finally{await browser.close()}
assert.deepEqual(failures,[]);
