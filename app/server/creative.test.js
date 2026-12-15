import test from 'node:test';
import assert from 'node:assert/strict';
import { unzipSync } from 'fflate';
import { starterExample } from '../shared/websiteStudio.js';
import { visibleSite } from '../shared/siteEdits.js';
import { componentSlots } from '../shared/components.js';
import { exportSiteHtml } from '../shared/exportSite.js';
import { sourceArchive } from './sourceArchive.js';
import { improveComponent } from './creative.js';
import { verifySource } from './verifySource.js';
import { visionMessage } from './vision.js';

const spec = {observation:'The photo competes with the title.',layout:'title intro actions|photo',
  surface:'paper',align:'left',split:54,size:62,inset:52,gap:24,radius:12,rule:false,columns:2};
const inspect = async(site,signal,key)=>[1440,390].map((width,i)=>{
  const changed=Boolean(site.design.components?.[key]);
  return {width,height:i ? 844:900,issues:[],visual:{verified:[],contrast:10},
    capture:{jpeg:'/9j/'+(changed?'Aw':'AQ')+'==',edgePercent:5,quietTop:10,quietBottom:10,
      height:400,titleSize:42,contrast:10,clipped:false,top:70,actionBottom:300,actionSize:54,
      rewritten:changed?key:null}};
});
test('vision sees original and candidate pairs, can request one revision and never mutates the draft',async()=>{
  const site=starterExample('stillness');
  const initial=structuredClone(site);
  const calls=[],run={};
  const result=await improveComponent(site,{component:'hero'},{inspect,run,vision:async ({images})=>{
    calls.push(images.length);
    return [spec,{...spec,decision:'revise',split:46},{decision:'accept',observation:'Better spacing.'}][calls.length-1];
  }});
  assert.deepEqual(calls,[2,4,4]);
  assert.equal(result.candidate.design.components.hero.split,46);
  assert.equal(result.comparison.passes,2);
  assert.deepEqual(site,initial);
  assert(!JSON.stringify(run).includes('/9j/'));
  assert.equal(run.iterations.length,2);
});
test('a model cannot override clipping, omit an action or supply executable content',async()=>{
  for (const data of [{...spec,script:'x'},{...spec,layout:'title'},{...spec,gap:-50},{...spec,surface:'url(test)'}]) {
    await assert.rejects(improveComponent(starterExample('stillness'),{component:'hero'},{inspect,vision:async()=>data}),{code:'review_failed'});
  }
  for(const issue of [{clipped:true},{actionBottom:null,actionSize:null},{contrast:2}]) {
    let calls=0;
    await assert.rejects(improveComponent(starterExample('stillness'),{component:'hero'},{
      inspect:async(...args)=>{
        const results=await inspect(...args);
        if(calls) Object.assign(results[1].capture,issue);
        return results;
      },
      vision:async()=>++calls===1?spec:{decision:'accept',observation:'Good.'},
    }),/Kept the current design/);
    assert.equal(calls,3);
  }
});
test('keep, cancellation, missing images and hidden components fail closed',async()=>{
  const site=starterExample('stillness');
  const go=options=>improveComponent(site,{component:'hero'},{inspect,...options});
  await assert.rejects(go({vision:async({images})=>images.length===2?spec:{decision:'keep',observation:'Keep original.'}}),/Keep original/);
  const controller=new AbortController();
  await assert.rejects(go({signal:controller.signal,vision:async()=>{controller.abort();return spec;}}),{name:'AbortError'});
  await assert.rejects(go({inspect:async()=>[]}),/Two component/);
  site.sections.find(s=>s.type==='about').hidden=true;
  assert(!componentSlots(site).about);
  await assert.rejects(improveComponent(site,{component:'about'},{inspect}),/visible/);
});
test('multiple component files rebuild from the same slots with no review text or private fields',async()=>{
  let site=starterExample('stillness');
  const keys=['hero','services','about','footer'];
  site.design.headline='Keep this & that';
  for (const component of keys) {
    const data=await improveComponent(site,{component},{inspect});
    site=data.candidate;
  }
  site=visibleSite(site);
  const html=exportSiteHtml(site);
  assert.match(html,/Keep this &amp; that/);
  assert.equal((html.match(/data-piece=/g)||[]).length>4,true);
  await verifySource(site,html);
  const files=unzipSync(sourceArchive(site,html));
  for(const name of ['Hero','Services','About','Footer']) {
    for(const ext of ['js','css']) assert(files['src/components/'+name+'.'+ext]);
  }
  assert.doesNotMatch(Buffer.from(files['site.json']).toString(),/visible detail|jpeg|observation|visionCalls/);
});
test('provider image blocks keep text requests unchanged and never send image URLs',()=>{
  assert.equal(visionMessage('anthropic','text'),'text');
  assert.equal(visionMessage('anthropic','text',['img'])[0].source.data,'img');
  assert.equal(visionMessage('openrouter','text',['img'])[1].image_url.url,'data:image/jpeg;base64,img');
  assert.equal(visionMessage('openai','text',['img'])[0].content[1].image_url,'data:image/jpeg;base64,img');
});
