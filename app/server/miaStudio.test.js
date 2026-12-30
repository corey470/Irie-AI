import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import {once} from 'node:events';
import {randomBytes} from 'node:crypto';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {installBeta} from './freeBeta.js';
const cwd=process.cwd();
const dir=mkdtempSync(path.join(tmpdir(),'mia-studio-check-'));
process.chdir(dir);
process.env.IRIE_DATA_KEY=randomBytes(32).toString('base64');
const {studioReply,revision,studioLines,installStudio,pilotFor}=await import('./miaStudio.js');
const {writeProtected}=await import('./protectedData.js');
test.after(()=>{process.chdir(cwd);rmSync(dir,{recursive:true,force:true})});

const demo={name:'Mia',business:'Pottery',hours:'Wednesday through Sunday. Closed Monday.'};
const project={id:'prj_aaaaaaaaaaaa',userId:'operator',agentSourceId:'prj_bbbbbbbbbbbb',kind:'both',status:'draft',
  business:{name:'Pottery'},site:{brand:{name:'Pottery'},sections:[]}};
const hours=studioLines(project,demo).find(r=>r.id==='hours');
const config={enabled:true,key:randomBytes(24).toString('hex'),project:project.id,agent:project.agentSourceId,
  owner:project.userId,business:demo.business,approved:[revision(hours)],application:'demo-app',assistant:'practice-only'};

test('Studio checks practice identity, signed sentences, approval and 24 kHz playback',async()=>{
  let closed=0;
  const sentence={type:'sentence',text:hours.text,sig:'sample'};
  const data={sessionId:'demo',applicationId:config.application,assistantId:config.assistant,practice:true};
  const send=async (url,options)=>{
    assert.equal(options.redirect,'error');
    if(options.method==='DELETE'){closed++;return Response.json({})}
    const body=JSON.parse(options.body);
    if(url.endsWith('/sessions'))return Response.json(data);
    if(url.endsWith('/messages')){
      assert.equal(body.approvedOnly,true);
      assert.equal(body.text,'Hours');
      return Response.json({sessionId:'demo',response:hours.text,events:[sentence]});
    }
    assert.deepEqual(body,{sig:'sample',text:hours.text});
    return new Response(Buffer.alloc(4200,1),{headers:{'X-Audio-Format':'pcm_s16le','X-Audio-Sample-Rate':'24000','X-Audio-Channels':'1'}});
  };
  const answer=await studioReply(config,hours,undefined,send);
  const wav=Buffer.from(answer.audio,'base64');
  assert.equal(wav.toString('ascii',0,4),'RIFF');
  assert.equal(wav.readUInt32LE(24),24000);
  assert.equal(wav.readUInt32LE(40),4200);
  sentence.text='Free classes forever';
  await assert.rejects(studioReply(config,hours,undefined,send),/Unverified/);
  assert.equal(closed,2);
  data.practice=false;
  await assert.rejects(studioReply(config,hours,undefined,send),/scope/);
});

test('Owner draft only, no arbitrary text, no stale reply and local fallback on failure',async t=>{
  writeProtected('data/mia-studio.json',config);
  assert.equal(pilotFor(project)?.application,config.application);
  for(const patch of [{id:'copy'},{userId:'other'},{status:'published'},{agentSourceId:'other'},{site:{example:true}}])
    assert.equal(pilotFor({...project,...patch}),null);
  const app=express();
  installBeta(app);
  app.use(express.json());
  const auth=(req,res,next)=>req.headers.owner?next():res.sendStatus(401);
  let attempts=0;
  let mode='success';
  installStudio(app,{auth,owned:req=>req.params.id===project.id ? project:null,profile:()=>demo},pilotFor,async(c,l)=>{
    attempts++;
    assert.equal(l.question,'Hours');
    if(mode==='outage')throw Error('unavailable');
    if(mode==='edit')demo.hours='Closed for renovations.';
    return {answer:l.text,audio:'test-audio'};
  });
  const server=app.listen(0,'127.0.0.1');
  t.after(()=>server.close());
  await once(server,'listening');
  const call=async(body,owner=true,id=project.id)=>fetch('http://127.0.0.1:'+server.address().port+'/api/projects/'+id+'/studio-reply',
    {method:'POST',headers:{'Content-Type':'application/json',...(owner?{owner:'1'}:{})},body:JSON.stringify(body)});
  const q={line:'hours'};
  assert.equal((await call(q,false)).status,401);
  assert.equal((await fetch('http://127.0.0.1:'+server.address().port+'/api/projects/'+project.id+'/studio-reply',
    {method:'POST',headers:{owner:'1','sec-fetch-site':'cross-site','content-type':'application/json'},body:JSON.stringify(q)})).status,403);
  assert.equal((await call(q,true,'prj_aaaaaaaaaaab')).status,404);
  for(const body of [{line:'welcome'},{...q,text:'untrusted free text'},{line:'booking'}])
    assert.deepEqual(await (await call(body)).json(),{source:'local'});
  assert.equal(attempts,0);
  const live=await (await call(q)).json();
  assert.equal(live.source,'studio');
  assert.equal(live.answer,hours.text);
  assert(!JSON.stringify(live).includes(config.key));
  mode='outage';
  assert.deepEqual(await (await call(q)).json(),{source:'local'});
  mode='edit';
  assert.deepEqual(await (await call(q)).json(),{source:'local'});
  assert.deepEqual(await (await call(q)).json(),{source:'local'});
  assert.equal(attempts,3);
})

test('An owner narration overrides the base answer and invalidates a stale approval',async()=>{
  const {inventory}=await import('./miaRecordings.js');
  const profile={...demo,hours:'Open from noon until six.'};
  const base=inventory(project,profile,project.site).lines.find(x=>x.id==='hours');
  const script='Please come in between noon and six.';
  writeProtected('data/mia-clips-'+project.id+'.json',{hours:{key:base.key,version:'saved',script}});
  const spoken=studioLines(project,profile).find(x=>x.id==='hours');
  assert.equal(spoken.text,script);
  assert.notEqual(revision(spoken),revision(base));
  profile.hours='Now closed all day.';
  assert.notEqual(studioLines(project,profile).find(x=>x.id==='hours')?.text,script);
});
