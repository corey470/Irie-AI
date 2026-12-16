import {SITE_STARTERS,templateCover} from '../shared/websiteStudio.js';
import {designWebsite} from '../server/websiteDesign.js';
import {reviewDesign,inspectHtml,createReviewBrowser} from '../server/designReview.js';
import {reviewHtml} from '../server/pageCapture.js';
import {editableSite,editSite} from '../shared/siteEdits.js';
import assert from 'node:assert/strict';

const facts={name:'Juniper Junction',description:'A neighborhood café serving breakfast, lunch and fresh pastries.',city:'Austin',
  hoursText:'Tuesday to Saturday, 8 am to 3 pm',services:['Lemon ricotta pancakes','Mushroom melt','Orange cardamom bun']};
const browser=await createReviewBrowser();
try {
  for(const starter of SITE_STARTERS){
    const start=starter.id;
    const options={model:'irie-template',animation:1,start,useTemplatePhoto:true};
    const page=await designWebsite('test',facts,options);
    assert(page.sections.some(s=>s.type==='showcase'),start);
    if(templateCover(start)) assert.equal(page.design.business.photo,templateCover(start));
    const assets=[1,2,3].map(index=>({kind:'image',content:'project',title:'Work '+index,url:'https://example.invalid/'+index+'.jpg'}));
    const withMedia=await designWebsite('test',{...facts,sourceMaterialApproved:true,sourceMaterial:{assets,links:[],staff:[],reviews:[]}},options);
    const updated=editSite(withMedia,editableSite(withMedia));
    const projects=updated.sections.find(s=>s.type==='showcase');
    assert.deepEqual(projects.items.map(item=>item.image),assets.map(asset=>asset.url),start);
    assert(reviewHtml(updated).includes('Work 1'),start);
    const edited=editSite(page,editableSite(page));
    const result=await reviewDesign(edited,{inspect:site=>inspectHtml(reviewHtml(site),undefined,browser)});
    const passed=result.passed && result.passes.at(-1).every(screen=>screen.interactions.includes('Interactive showcase'));
    console.log(start,passed?'pass':'FAIL',result.passes.at(-1).map(r=>r.issues.join(',')).join(' / '));
    if (!passed) process.exitCode=1;
  }
} finally {await browser.close();}
