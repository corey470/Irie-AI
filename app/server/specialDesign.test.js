import test from 'node:test';
import assert from 'node:assert/strict';
import {starterExample} from '../shared/websiteStudio.js';
import {improvePage} from './pageDesign.js';
import {reviewHtml} from './pageCapture.js';
import {verifySource} from './verifySource.js';
import {specialCss} from '../shared/specialDesign.js';

test('native templates keep authored source, restrict the reviewer and rebuild before and after',async()=>{
  const site=starterExample('open-road');
  const original=structuredClone(site);
  const inspect=async s=>[1440,390].map((width,i)=>({
    width,height:i?844:900,issues:[],visual:{verified:['Native layout']},
    capture:{height:2450,pieces:['hero','about','footer'],measured:4,images:4,anchors:3,motion:{visible:true},
      jpeg:s.design.special?'/9j/Aw==':'/9j/AQ==',sheet:'/9j/AQ=='}
  }));
  const vision=async({images,schema})=>{
    assert(!schema.properties.code);
    return images.length===2?{observation:'Shorten the title.',font:'modern',gap:20,space:24,radius:4,focus:50,horizon:40,title:64}
      :{decision:'accept',observation:'The title fits.'};
  };
  await assert.rejects(improvePage(site,{program:'return base()'},{inspect}),{code:'review_failed'});
  const {candidate}=await improvePage(site,{target:'hero'},{inspect,vision});
  assert.deepEqual(site,original);
  assert.deepEqual(Object.keys(candidate.design.special),['hero']);
  assert(specialCss(candidate.design.special).includes('64px'));
  for(const page of [site,candidate]){
    const html=reviewHtml(page);
    assert(html.includes('https://html5up.net/paradigm-shift'));
    await verifySource(page,html);
  }
});
