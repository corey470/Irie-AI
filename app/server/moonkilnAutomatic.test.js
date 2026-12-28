import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {randomBytes} from 'node:crypto';



const root=process.cwd();
const folder=mkdtempSync(path.join(os.tmpdir(),'moonkiln-narrator-'));
process.chdir(folder);
process.env.IRIE_DATA_KEY=randomBytes(32).toString('base64');
const {createNarrator}=await import('./miaNarrator.js');
const {inventory,withRecordings,removeRecordings}=await import('./miaRecordings.js');
test.after(()=>{process.chdir(root);rmSync(folder,{recursive:true,force:true});});
const mp3=Buffer.concat(Array.from({length:18},()=>Buffer.concat([Buffer.from([255,251,144,0]),Buffer.alloc(413)])));
const website=()=>({id:'prj_ABCDEFGHIJKL',status:'draft',kind:'both',agent:{},site:{sections:[]},updatedAt:'0'});
const facts=()=>({business:'Moonkiln Pottery Demo',name:'Mia',greeting:'Hi, I’m Mia at Moonkiln!',hours:'Wednesday to Sunday',location:'Lantern Bay',
 services:'Wheel class $65 per person, including clay and firing\nGlaze workshop $38 per person, including one bowl\nPrivate pottery party from $280 for up to six guests'});
function fixture(t,custom){
  const p=website(),demo=facts(),projects=[],calls=[];
  let time=0;
  const queue=createNarrator({projects:()=>projects,profile:()=>demo,save:()=>{},now:()=>time,
    render:async line=>{calls.push(line);return custom?custom(line):mp3;}});
  projects.push(p);
  queue.observe();
  const advance=async(n=25)=>{for(let i=0;i<n;i++){time+=3000;await queue.tick();}};
  const read=()=>withRecordings(p,demo,p.site,'/private')?.recordings || [];
  t.after(()=>removeRecordings(p));
  return {p,demo,queue,advance,calls,read,projects};
}
test('Moonkiln build makes a full set, versions stay stable until the corresponding fact changes',async t=>{
 const {p,demo,queue,calls,advance,read}=fixture(t);
 await advance();
 assert.equal(p.miaAudio.state,'ready');
 assert.equal(calls.length,7);
 assert.equal(calls[0],demo.greeting);
 const versions=Object.fromEntries(read().map(clip=>[clip.id,clip.audio]));
 assert(!readFileSync('data/mia-clips-'+p.id+'.json').includes('Moonkiln'));
 p.updatedAt='1';queue.observe();await advance();
 assert.equal(calls.length,7);
 demo.services=demo.services.replace('$65','$71');
 p.updatedAt='2';queue.observe();
 assert(!read().some(clip=>clip.text.includes('$65')));
 await advance();
 assert.equal(calls.length,9);
 assert.equal(calls.slice(7).filter(s=>s.includes('$71')).length,2);
 for(const clip of read())assert.equal(clip.audio!==versions[clip.id],['services','service-0'].includes(clip.id));
 demo.greeting='Welcome back to Moonkiln.';p.updatedAt='3';queue.observe();await advance();
 assert.equal(calls.at(-1),demo.greeting);
 assert.equal(calls.length,10);
});
test('Moonkiln in-flight save cannot resurrect a deleted draft',async t=>{
 let accept;
 const {p,advance,projects,read}=fixture(t,()=>new Promise(resolve=>{accept=resolve}));
 const active=advance(1);
 projects.pop();accept(mp3);await active;
 assert.deepEqual(read(),[]);
});
test('Moonkiln pauses for sharing and stale results never replace current clips',async t=>{
 let release;
 const {p,demo,queue,advance,read}=fixture(t,()=>new Promise(resolve=>{release=resolve}));
 const first=advance(1);
 demo.greeting='A new Moonkiln greeting!';p.updatedAt='1';queue.observe();release(mp3);await first;
 assert.equal(read().length,0);
 const second=advance(1);
 p.shareToken='test';queue.observe();release(mp3);await second;
 assert.equal(read().length,0);
 assert.equal(p.miaAudio.state,'paused');
 p.shareToken=null;queue.observe();assert.equal(p.miaAudio.state,'waiting');
});
test('Moonkiln keeps answering in text when the private worker is unavailable',async t=>{
 const {p,queue,advance,read,projects}=fixture(t,async()=>{throw Error('offline')});
 await advance(60);assert.equal(p.miaAudio.state,'retry');assert.equal(read().length,0);
 const resumed=createNarrator({projects:()=>projects,profile:facts,save:()=>{},now:()=>1e9,render:async()=>mp3});
 for(let n=0;n<10;n++)await resumed.tick();
 assert.equal(p.miaAudio.state,'ready');
 assert.equal(read().length,7);
});
