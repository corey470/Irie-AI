// Offline regression check. Optionally check HTML already exported by staging.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {briefs} from './customerBriefs.mjs';
import {exercise} from './exerciseShowcase.mjs';
import {SITE_STARTERS} from '../shared/websiteStudio.js';
import {businessBrief} from '../shared/businessBrief.js';
import {designWebsite} from '../server/websiteDesign.js';
import {reviewHtml} from '../server/pageCapture.js';
import {curatedStarter} from '../server/curatedStarters.js';
import {createReviewBrowser,inspectHtml} from '../server/designReview.js';

const root=process.argv[2], outputs=process.env.IRIE_PROOF_DIR;
const browser=await createReviewBrowser();
const failures=[];
try {
  const page=await browser.newPage({offline:true,javaScriptEnabled:false,reducedMotion:'reduce'});
  await page.route('**/*',req=>req.abort());
  page.setDefaultTimeout(2600);
  for(const {id} of SITE_STARTERS){
    try {
      const [name,brief]=briefs[id];
      const parsed=businessBrief(brief);
      assert.equal(parsed.services.length,3,id+' '+parsed.services.join(', '));
      const sample=curatedStarter(id);
      const sampleWork=sample.sections.find(s=>s.type==='showcase');
      const html=root ? fs.readFileSync(root+'/'+id+'.html','utf8') : reviewHtml(await designWebsite('qa',{...parsed,name,city:'St. Petersburg, FL'},
        {model:'irie-template',start:id,animation:1,useTemplatePhoto:true,templateArt:true}));
      assert(html.includes(name) && !html.includes(sampleWork.items[0].story),'sample text or missing name');
      const screens=await inspectHtml(html,undefined,browser);
      for(const r of screens)assert.equal(r.issues.length,0,r.width+' '+r.issues.join(', '));
      for(const width of [390,1440]){
        await page.setViewportSize({width,height:width===390?844:900});
        for(const [kind,content] of [['gallery',reviewHtml(sample)],['customer',html]]){
          await page.setContent(content);
          await page.evaluate(async()=>{
            for(const i of document.images)i.loading='eager';
            await Promise.all([...document.images].map(i=>i.decode()));
            await document.fonts.ready;
            scrollTo({top:0,behavior:'instant'});
          });
          if(outputs)await page.screenshot({path:outputs+'/'+id+'-'+kind+'-'+width+'.jpg',quality:75,fullPage:true});
          if(id==='launch' && width===390){
            const framed=await page.locator('.designed-hero-media img').first().evaluate(img=>{
              const box=img.getBoundingClientRect();
              const title=document.querySelector('.designed-hero h1').getBoundingClientRect();
              return img.naturalWidth>0 && box.width>0 && box.height>0 &&
                getComputedStyle(img).objectFit==='contain' && box.left>=0 &&
                box.right<=innerWidth && box.bottom<=title.top;
            });
            assert(framed,kind+' Launch phone crop');
          }
          if(kind==='gallery')continue;
          assert.equal(await page.locator('.work').getAttribute('data-mode'),sampleWork.mode);
          const text=(await page.locator('body').innerText()).toLowerCase().replace(/\s+/g,' ');
          for(const s of parsed.services)assert(text.includes(s.toLowerCase()),'missing '+s);
          await exercise(page);
        }
      }
      console.log('PASS',id,sampleWork.mode);
    }catch(err){failures.push(id);console.error('FAIL',id,err.message.slice(0,150))}
  }
}finally{await browser.close()}
assert.deepEqual(failures,[]);
