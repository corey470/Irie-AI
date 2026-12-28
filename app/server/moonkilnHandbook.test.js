import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import {once} from 'node:events';
import {installBeta} from './freeBeta.js';
import {installHandbook} from './miaHandbook.js';
import {installQuestions,reviewed} from './miaQuestions.js';
import {profileFor} from '../shared/rehearsal.js';
import {recordedAnswer} from '../shared/miaReplyLibrary.js';

test('Moonkiln operator controls the linked file, owner suggestions and approved replies',async t=>{
  const user={id:'studio',access:{}};
  const business={name:'Moonkiln Pottery',services:['Wheel class $65']};
  const agent={id:'prj_aaaaaaaaaaaa',userId:user.id,status:'draft',kind:'agent',business,rehearsal:{name:'Mia'},agent:{}};
  const site={...agent,id:'prj_bbbbbbbbbbbb',kind:'both',site:{sections:[]},agentSourceId:agent.id,updatedAt:'0'};
  const rows=[agent,site];
  let time=100000;
  const app=express();
  app.use(express.json());
  installBeta(app);
  const opts={
    auth:(req,res,next)=>{if(!req.headers.operator)return res.sendStatus(401);req.user={...user,id:req.headers.operator};next()},
    owned:req=>rows.find(row=>row.id===req.params.id && row.userId===req.user.id),
    profile:profileFor,linked:p=>p.agentSourceId?agent:null,projects:()=>rows,users:()=>[user],
    save:()=>{},now:()=>time,changed:p=>{p.updatedAt='1'},
  };
  installHandbook(app,opts);
  installQuestions(app,opts);
  const server=app.listen(0,'127.0.0.1');
  t.after(()=>server.close());
  await once(server,'listening');
  const call=async(path,data,operator='studio',status=200,method=data?'POST':'GET')=>{
    const r=await fetch('http://127.0.0.1:'+server.address().port+'/api/'+path,{
      method,headers:{'content-type':'application/json',operator},body:JSON.stringify(data || undefined)});
    const text=await r.text();
    assert.equal(r.status,status,text.slice(0,100));
    if(status===200) return path.includes('download')?text:JSON.parse(text);
  };
  const a='projects/'+agent.id+'/mia-book',s='projects/'+site.id+'/mia-book';
  const inbox='projects/'+site.id+'/questions';
  const brief=(token,answers,status)=>call('mia-brief',{token,answers},'',status);
  await call(a,null,'',401);
  await call(s,null,'someone-else',404);
  const start=await call(a);
  assert.equal((await call(s)).body,start.body);
  const body=start.body+'\nInternal decision only';
  const saved=await call(a,{action:'save',revision:start.revision,body});
  assert.equal((await call(s)).body,body);
  const questions=['How do the lockers work?'];
  await call(s,{revision:saved.revision,action:'invite',questions:[questions[0],'Please '+questions[0]]},'studio',400);
  const invite=await call(s,{revision:saved.revision,action:'invite',questions});
  assert.deepEqual(await brief(invite.token),{business:business.name,questions});
  assert(!JSON.stringify(rows).includes(invite.token));
  await brief(invite.token,[''],400);
  await brief(invite.token,['Use the front desk']);
  await brief(invite.token,undefined,404);
  await call(a,{action:'save',revision:invite.revision,body:'Stale'},'studio',409);
  const pending=await call(a);
  assert.equal(pending.pending.length,1);
  assert.equal((await call(s)).pending[0].canDraft,true);
  assert.equal(pending.pending[0].canDraft,false);
  assert.equal((await call(s)).pending[0].scope,(await call(inbox)).businessScope);
  assert.equal((await call(inbox)).replies.length,0);
  assert(!JSON.stringify(await call(inbox)).includes('front desk'));
  assert.equal(pending.body,body);
  assert(!JSON.stringify(reviewed(site,profileFor(site))).includes('front desk'));
  const update=await call(s,{action:'save',id:pending.pending[0].id,revision:pending.revision,body:body+'\nUse the front desk'});
  assert.equal(update.pending.length,0);
  const reply={id:'new',updatedAt:'0',question:'Are there storage lockers by the kiln?',text:'Ask at the front desk for a locker key.'};
  await call(inbox,reply,'studio',400,'PATCH');
  await call(inbox,{...reply,approved:true},'studio',200,'PATCH');
  assert.equal(recordedAnswer(reviewed(site,profileFor(site)),reply.question).answer,reply.text);
  assert((await call(s+'?download=1')).includes(reply.text));
  const approve=(batch,status=200)=>call(inbox,{id:'new',approved:true,updatedAt:site.updatedAt,batch},'studio',status,'PATCH');
  const library=Array.from({length:64},(_,i)=>({
    question:'Does Moonkiln have glaze sample '+(i+1)+'?',
    aliases:['Can I see glaze sample '+(i+1)+'?'],
    text:'Ask at the studio desk for sample '+(i+1)+'.',
  }));
  const current=()=>reviewed(site,profileFor(site));
  await approve([{...library[0],aliases:[reply.question]}],409);
  await approve([library[0],{...library[1],text:'private@example.invalid'}],400);
  await approve([{...library[0],aliases:['Hours']}],409);
  await approve(library.slice(0,17),400);
  assert.equal(current().ownerReplies.length,1);
  await call(inbox,{question:library[0].aliases[0],consent:true});
  assert.equal((await call(inbox)).questions.length,1);
  for(let i=0;i<63;i+=16) await approve(library.slice(i,Math.min(63,i+16)));
  assert.equal((await call(inbox)).questions.length,0);
  assert.equal(current().ownerReplies.length,64);
  await approve([library[63]],409);
  for(const row of library.slice(0,63)){
    assert.equal(recordedAnswer(current(),'Please '+row.aliases[0]).answer,row.text);
    assert.equal(recordedAnswer(current(),row.question).answer,row.text);
  }
  assert(!recordedAnswer(current(),'Can I see glaze sample 64?').answer.includes('sample 63.'));
  assert(!recordedAnswer(current(),'Can I see glaze sample 63 for free?').answer.includes('sample 63.'));
  assert((await call(s+'?download=1')).includes('> Can I see glaze sample 63?'));
  const lastRow=current().ownerReplies.find(row=>row.question===library[62].question);
  await call(inbox,{id:lastRow.id,updatedAt:site.updatedAt,approved:true,question:lastRow.question,
    aliases:['Can I try sample 63?'],text:'That sample has retired.'},'studio',200,'PATCH');
  assert.equal(recordedAnswer(current(),'Can I try sample 63?').answer,'That sample has retired.');
  assert(!recordedAnswer(current(),lastRow.aliases[0]).answer.includes('retired'));
  assert(!JSON.stringify(current()).includes('Internal decision'));
  const restored=await call(a,{action:'restore',id:update.history[0].id,revision:update.revision});
  assert.equal(restored.body,body);
  const first=await call(a,{action:'invite',revision:restored.revision,questions});
  const second=await call(a,{action:'invite',revision:first.revision,questions});
  await brief(first.token,undefined,404);
  await call(a,{action:'revoke',revision:second.revision});
  await brief(second.token,undefined,404);
  const last=await call(a,{action:'invite',revision:(await call(a)).revision,questions});
  user.access.sharesBlocked=true;
  await brief(last.token,undefined,404);
  user.access.sharesBlocked=false;
  site.business={name:'Moonkiln Annex'};
  assert(!(await call(s)).body.includes('Internal decision'));
  time+=73*3600000;
  await brief(last.token,undefined,404);
});
