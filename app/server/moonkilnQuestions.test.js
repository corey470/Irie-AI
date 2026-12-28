import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import {installBeta} from './freeBeta.js';
import {once} from 'node:events';
import {randomBytes} from 'node:crypto';
import {mkdtempSync,rmSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {recordedAnswer} from '../shared/miaReplyLibrary.js';

const root=process.cwd();
const folder=mkdtempSync(path.join(os.tmpdir(),'moonkiln-questions-'));
process.chdir(folder);
process.env.IRIE_DATA_KEY=randomBytes(32).toString('base64');
const {installRecordings,withRecordings}=await import('./miaRecordings.js');
const {createNarrator}=await import('./miaNarrator.js');
test.after(()=>{process.chdir(root);rmSync(folder,{recursive:true,force:true})});

test('Moonkiln visitor opt-in, private review, offline audio, share lock and retirement',async t=>{
  const p={id:'prj_ABCDEFGHIJKL',status:'draft',kind:'both',agent:{},site:{sections:[]},updatedAt:'0'};
  const demo={name:'Mia',business:'Moonkiln Pottery Demo',services:'Wheel class $65 per person, including clay and firing\nGlaze workshop $38 per person, including one bowl'};
  let time=0;
  const scripts=[];
  const mp3=Buffer.concat(Array.from({length:18},()=>Buffer.concat([Buffer.from([255,251,144,0]),Buffer.alloc(413)])));
  const narrator=createNarrator({projects:()=>[p],profile:()=>demo,save:()=>{},now:()=>time,
    render:async script=>{scripts.push(script);return mp3}});
  const app=express();
  app.use(express.json());
  installBeta(app);
  installRecordings(app,{auth:(req,res,next)=>req.headers.owner==='moonkiln'?next():res.sendStatus(401),
    shared:token=>p.shareToken===token ? p : null,owned:req=>req.params.id===p.id?p:null,
    profile:()=>demo,changed:()=>{p.updatedAt=String(++time);narrator.observe()},save:()=>{},narrator});
  const server=app.listen(0,'127.0.0.1');
  t.after(()=>server.close());
  await once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port;
  const project='/api/projects/'+p.id;
  const api=async(path,body,status=200,owner=true,method=body?'POST':'GET')=>{
    const res=await fetch(base+path,{method,body:JSON.stringify(body),headers:{'content-type':'application/json',owner:owner?'moonkiln':''}});
    assert.equal(res.status,status,method+' '+path.split('/').at(-1));
    if(status===200)return res.headers.get('content-type').includes('audio') ? res.arrayBuffer() : res.json();
  };
  const inbox=project+'/questions';
  const token='moonkiln'.repeat(3);
  const link='/api/preview/'+token+'/questions';
  const question='Are there storage lockers by the kiln?';
  const body={question,consent:true};
  const prompt='Do you have lockers for bags?';
  const text='Moonkiln has lockers by the front desk.';
  await api(link,body,404,false);
  p.shareToken=token;p.sharedDemo=demo;
  await api(link,{question},400,false);
  await api(link,{...body,question:'Call me at 555-555-0110'},400,false);
  await api(link,{...body,question:'Hours'},409,false);
  await api(link,body,200,false);
  await api(link,body,200,false);
  assert.equal(scripts.length,0);
  assert(!JSON.stringify(withRecordings(p,demo,p.site,project)).includes(question));
  await api(inbox,undefined,401,false);
  const list=await api(inbox);
  assert.equal(list.questions.length,1);
  const draft={id:list.questions[0].id,question:prompt,text,updatedAt:list.updatedAt,approved:true};
  await api(inbox,draft,409,true,'PATCH');
  delete p.shareToken;delete p.sharedDemo;
  await api(inbox,{...draft,approved:false},400,true,'PATCH');
  await api(inbox,{...draft,updatedAt:'old'},409,true,'PATCH');
  const saved=await api(inbox,draft,200,true,'PATCH');
  assert.equal(saved.questions.length,0);
  assert.equal(scripts.length,0);
  const read=()=>withRecordings(p,demo,p.site,project);
  assert.equal(recordedAnswer(read(),prompt).answer,text);
  for(let i=0;i<18;i++){time+=4000;await narrator.tick()}
  assert(scripts.includes(text));
  assert(!scripts.includes(question));
  const result=recordedAnswer(read(),'Please do you have lockers for bags?');
  assert.equal(result.answer,text);
  assert.match(result.audio,/recordings\/answer-/);
  assert.equal((await api(result.audio)).byteLength,mp3.length);
  assert(!JSON.stringify(read()).includes(question));
  assert(!recordedAnswer(read(),'Do you have lockers for ten bags?').audio);
  await api(inbox,{...draft,id:saved.replies[0].id,text:'Ask at the Moonkiln desk.',updatedAt:saved.updatedAt},200,true,'PATCH');
  await api(result.audio,undefined,404);
  assert(!recordedAnswer(read(),prompt).audio);
  assert.equal(recordedAnswer(read(),prompt).answer,'Ask at the Moonkiln desk.');
  assert(!recordedAnswer(withRecordings({...p,agentSourceId:'changed'},demo,p.site,project),prompt).audio);
});
