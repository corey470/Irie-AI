import assert from 'node:assert/strict';
import {starterExample} from '../shared/websiteStudio.js';
import {improvePage} from '../server/pageDesign.js';
import {reviewHtml} from '../server/pageCapture.js';
import {verifySource} from '../server/verifySource.js';
const planned=starterExample('type');
planned.design.serviceDetails=planned.design.business.services.map(name=>({name}));
planned.design.pagePlan={hero:'masthead',serviceLayout:'list',order:['services','about','contact'],gallery:[],team:[],reviews:[],visitorActions:[],links:[]};
const film=starterExample('feature');
film.design.cinematic={palette:'tidal',shot:'framed'};
const scene=starterExample('stillness');
scene.media={scene:'/api/fal/assets/00000000-0000-0000-0000-000000000000.glb'};
const examples={'open-road':starterExample('open-road'),'signal-bloom':starterExample('signal-bloom'),planned,film,scene};
for (const [key,site] of Object.entries(examples)){
  if(process.argv.length>2 && !process.argv.includes('--team') && !process.argv.includes(key))continue;
  const run={};
  try{
    const base=structuredClone(site);
    const {candidate,comparison}=await improvePage(site,process.argv.includes('--team')?{reviewer:'explore'}:{},{run});
    assert.deepEqual(site,base);
    assert.deepEqual(candidate.sections,site.sections);
    const html=reviewHtml(candidate);
    assert(html.includes('irie-region-styles'));
    await verifySource(candidate,html);
    console.log('PASS',key,comparison.passes);
  }catch(e){console.log('FAIL',key,e.message.slice(0,170),run.iterations?.at(-1)?.problems);process.exitCode=1;}
}
