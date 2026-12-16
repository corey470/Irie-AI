import crypto from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {starterExample} from '../shared/websiteStudio.js';
import {allBindings,canCompose} from '../shared/components.js';
import {compileLayouts} from './layoutCompiler.js';
import {improvePage} from './pageDesign.js';
import {componentFiles} from './componentSource.js';

test('isolated layouts accept computed structures, reject broken bindings and terminate loops',async()=>{
  const bindings={about:['title','story']};
  const {about}=await compileLayouts("return row(18*2,slots[0],box({gap:22},slots[1]))",bindings);
  assert.equal(about.style.split,36);
  for(const source of [
    "return stack('title','title')","return stack('title')","return stack('title','story','photo')",
    "return box({gap:999},...slots)","return box({html:'opaque'},...slots)",
    "return box({tone:'url(x)'},...slots)","return stack(process.cwd(),...slots)",
    "return fetch('invalid')","while (true) {}",
  ]) await assert.rejects(compileLayouts(source,bindings),{code:'design_input'});
  await assert.rejects(compileLayouts('return stack(...slots)',bindings,AbortSignal.abort()),{name:'AbortError'});
});

const plan={palette:'forest',font:'modern',first:'gallery',title:70,gap:24,space:28,radius:14,focus:50,horizon:54,
  code:"if(key==='about') return row(34,...slots); return base();",observation:'Keep related work together.'};
const inspect=async site=>[1440,390].map((width,i)=>{
  const jpeg=site.design.components?'/9j/Aw==':'/9j/AQ==';
  return {width,height:i?844:900,issues:[],visual:{verified:[]},
    capture:{height:2300,pieces:['hero','about','footer'],images:2,anchors:4,actionBottom:290,
      measured:10,motion:{visible:true},jpeg,sheet:jpeg}};
});

test('vision sees two screen sizes, revises repeated output and leaves the draft alone',async()=>{
  const site=starterExample('stillness'),original=structuredClone(site),run={},calls=[];
  const {candidate,comparison}=await improvePage(site,{},{
    inspect,run,vision:async ({images})=>{
      calls.push(images.length);
      return [plan,{...plan,decision:'revise'},{decision:'accept',observation:'Clearer spacing.'}][calls.length-1];
    }
  });
  assert.deepEqual(calls,[2,4,4]);
  assert.equal(candidate.design.art.order[0],'gallery');
  assert.equal(comparison.passes,2);
  assert.match(comparison.corrections.join(' '),/repeated/);
  assert.notEqual(run.iterations[0].programHash,run.iterations[1].programHash);
  assert(!JSON.stringify(run).includes('/9j/'));
  assert.deepEqual(site,original);
});

test('one custom component compiles into React without carrying the submitted program',async()=>{
  const site=starterExample('stillness');
  const program="const privateMarker=29; return row(privateMarker,...slots);";
  const {candidate}=await improvePage(site,{target:'gallery',program},{inspect});
  assert.deepEqual(Object.keys(candidate.design.components),['gallery']);
  assert.equal(candidate.design.components.gallery.tree.style.split,29);
  const files=componentFiles(candidate.design.components);
  assert.ok(files['src/components/Gallery.js']);
  assert(!JSON.stringify(files).includes('privateMarker'));
  assert.equal(candidate.design.art,site.design.art);
  site.sections.find(s=>s.type==='gallery').hidden=true;
  assert(!allBindings(site).gallery);
  await assert.rejects(improvePage(site,{target:'gallery',program},{inspect}),{code:'review_failed'});
  for(const key of ['pagePlan','cinematic','sourceTemplate']) assert(!canCompose({...site,design:{...site.design,[key]:{}}}));
});

test('browser evidence has veto power over vision approval',async()=>{
  const site=starterExample('stillness');
  for(const fail of [r=>r.pop(),r=>r[1].capture.pieces.pop(),r=>r[1].capture.anchors--,r=>r[0].issues.push('overflow')]){
    await assert.rejects(improvePage(site,{},{
      inspect:async s=>{const rows=await inspect(s);if(s.design.art)fail(rows);return rows;},
      vision:async({images})=>images.length===2?plan:{observation:'OK',decision:'accept'}
    }),{code:'review_failed'});
  }
});

test('review queue recovery, artifact checksums, retention and idempotent credits use a private store',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'irie-job-'));
  try {
    execFileSync(process.execPath,['--input-type=module','-e',`
      import assert from 'node:assert/strict';
      import fs from 'node:fs';
      import {canResume,saveArtifact,readArtifact,pruneArtifacts,enterQueue} from '${new URL('./designJobs.js',import.meta.url)}';
      import {readProtected} from '${new URL('./protectedData.js',import.meta.url)}';
      import {spendCredits,db_,persistNow} from '${new URL('./store.js',import.meta.url)}';
      const run={id:'run_unit',state:'running'};
      const p={id:'prj_test',updatedAt:'rev',designRun:run};
      db_().projects.push(p);
      const done=await enterQueue(p,{reviewer:'metrics'},{run,controller:new AbortController()});
      assert(canResume(p));
      assert.equal(readProtected('data/db.json').projects[0].designJob.attempt,1);
      p.designJob.input.reviewer='connected';
      assert(!canResume(p));
      p.designJob.input.reviewer='local';
      p.designJob.attempt=2;
      assert(!canResume(p));
      done();
      const item={id:run.id},bytes=Buffer.from('verified');
      saveArtifact(p,item,bytes,run);
      p.designRecords=[item.artifact];
      pruneArtifacts(p);
      assert.deepEqual(readArtifact(p,item.artifact,'source.zip'),bytes);
      assert.equal(readArtifact(p,item.artifact,'../db.json'),null);
      fs.writeFileSync('data/design-reviews/prj_test/run_unit/source.zip','changed');
      assert.equal(readArtifact(p,item.artifact,'source.zip'),null);
      pruneArtifacts(p,true);
      assert.equal(readArtifact(p,item.artifact,'report.json'),null);
      const user={id:'usr_test',credits:10};
      for(let i=0;i<2;i++) assert(spendCredits(user,10,'work','build',run.id));
      assert(!spendCredits(user,10,'unrelated','build',run.id));
      assert.equal(user.credits,0);
      assert.equal(db_().events.length,1);
      persistNow();
    `],{cwd:dir,env:{IRIE_DATA_KEY:crypto.randomBytes(32).toString('base64')},timeout:10000});
  } finally {fs.rmSync(dir,{recursive:true,force:true});}
});

test('a gallery rewrite after a full redesign changes only the gallery layout',async()=>{
  const {candidate:page}=await improvePage(starterExample('stillness'),{},{inspect});
  const original=structuredClone(page);
  let calls=0;
  const {candidate,comparison}=await improvePage(page,{target:'gallery'},{inspect:async s=>{
    const results=await inspect(s);
    if(!calls++) for(const item of results) item.capture.jpeg='/9j/AA==';
    return results;
  }});
  assert.deepEqual(page,original);
  assert.notDeepEqual(candidate.design.components.gallery.tree,page.design.components.gallery.tree);
  assert.match(comparison.corrections.join(' '),/already used/);
  candidate.design.components.gallery=page.design.components.gallery;
  assert.deepEqual(candidate,page);
});
