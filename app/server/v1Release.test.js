import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {Server} from 'node:net';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {editableSite} from '../shared/siteEdits.js';
import {inboxReplyContact,inboxReplyLink,inboxReplySubject} from '../shared/miaInbox.js';

test('Mia inbox reply drafts use one visitor contact and preserve message text', () => {
  const body='Thanks for the details!\nWhat days & times work?';
  const email=inboxReplyContact('avery+quote@example.invalid');
  const phone=inboxReplyContact('+1 (937) 555-0142');
  const mail=new URL(inboxReplyLink(email,inboxReplySubject({type:'estimate'}),body));
  const text=new URL(inboxReplyLink(phone,'',body));
  assert.equal(mail.protocol,'mailto:');
  assert.equal(decodeURIComponent(mail.pathname),'avery+quote@example.invalid');
  assert.equal(mail.searchParams.get('subject'),'Re: Estimate request');
  assert.equal(mail.searchParams.get('body'),body.replace('\n','\r\n'));
  assert.equal(text.protocol,'sms:');
  assert.equal(text.pathname,'+19375550142');
  assert.equal(text.searchParams.get('body'),body);
  assert.equal(inboxReplyContact('test@example.invalid?bcc=foo@example.invalid'),null);
  assert.equal(inboxReplyContact('test,second@example.invalid'),null);
  assert.equal(inboxReplyContact(''),null);
});

test('V1 preserves linked agents and scopes published voice to the owner-approved site',async t=>{
  const originalCwd=process.cwd(), originalEnv={...process.env}, http=globalThis.fetch;
  const tmp=mkdtempSync(join(tmpdir(),'irie-v1-'));
  let server,persist;
  t.after(async()=>{
    if (server?.listening) await new Promise((resolve,reject)=>server.close(error=>error?reject(error):resolve()));
    persist?.();
    globalThis.fetch=http;
    process.chdir(originalCwd);
    for(const key of Object.keys(process.env)) if(!Object.hasOwn(originalEnv,key)) delete process.env[key];
    Object.assign(process.env,originalEnv);
    rmSync(tmp,{recursive:true,force:true});
  });
  process.chdir(tmp);
  mkdirSync('dist');
  writeFileSync('dist/index.html','<!doctype html><html lang="en"><head><title>Workspace</title><meta property="og:image" content="/ordinary-preview.png" /></head></html>');
  Object.assign(process.env,{
    IRIE_DATA_KEY:randomBytes(32).toString('base64'),IRIE_V1_WORKSPACE:'1',
    IRIE_FREE_BETA:'0',IRIE_LAUNCH_HOLD:'0',IRIE_STRIPE_LIVE:'0',IRIE_PUBLIC_VOICE_ENABLED:'0',
    IRIE_PUBLIC_ORIGIN:'https://irie-v1.example.test',
    RESEND_API_KEY:'fixture',IRIE_RECOVERY_FROM:'notifications@example.test',
    IRIE_HOSTED_PREVIEW:'1',IRIE_AI_BIND_HOST:'127.0.0.1',PORT:'0',
  });
  let voiceRequest, privateVoiceCalls=0;
  const ownerAlerts=[];
  const visitorReceipts=[];
  globalThis.fetch=async(input,options)=>{
    const url=new URL(input instanceof Request ? input.url : input);
    if (url.href==='https://api.resend.com/emails') {
      const key=options.headers['Idempotency-Key'];
      const mail=JSON.parse(options.body);
      if (key.startsWith('mia-visitor-receipt/')) {
        visitorReceipts.push({key,mail});
        return Response.json({id:'receipt-fixture'});
      }
      ownerAlerts.push({key,mail});
      return ownerAlerts.length===1 ? new Response(null,{status:503}) : Response.json({id:'resend-fixture'});
    }
    if (url.origin==='https://api.retellai.com') {
      if (url.pathname==='/create-retell-llm') return Response.json({llm_id:'llm_v1'});
      if (url.pathname==='/create-agent') return Response.json({agent_id:'agent_v1'});
      if (url.pathname==='/v3/create-web-call') {
        voiceRequest=JSON.parse(options.body);
        if (voiceRequest.agent_id==='agent_private_preview') privateVoiceCalls++;
        const callId=voiceRequest.agent_id==='agent_private_preview' && privateVoiceCalls>1
          ? 'fixture-guest-'+privateVoiceCalls : 'fixture-call';
        return Response.json({access_token:'fixture-token',call_id:callId,transport:'gateway'});
      }
    }
    assert.equal(url.hostname,'127.0.0.1','Provider fetches are forbidden in this fixture.');
    return http(input,options);
  };
  const listen=Server.prototype.listen;
  Server.prototype.listen=function(...args){server=this;return listen.apply(this,args);};
  try { await import('./index.js'); } finally {Server.prototype.listen=listen;}
  if(!server.listening) await once(server,'listening');
  const origin='http://127.0.0.1:'+server.address().port;
  const {findUserByEmail,projectById,persistNow}=await import('./store.js');
  const {setRetellSettings}=await import('./retell.js');
  persist=persistNow;
  const entry=await (await fetch(origin+'/projects')).text();
  assert.match(entry,/<html data-customer-workspace /);
  assert.doesNotMatch(entry,/data-free-beta/);
  const invite=await (await fetch(origin+'/?campaign=v1-first-customers&preview=2')).text();
  assert.match(invite,/content="https:\/\/irie-v1\.example\.test\/\?campaign=v1-first-customers&amp;preview=2"/);
  assert.match(invite,/content="https:\/\/irie-v1\.example\.test\/share\/irie-ai-v1-invite-v2\.png"/);
  assert.equal((invite.match(/property="og:image"/g) || []).length,1);
  assert.doesNotMatch(invite,/ordinary-preview\.png/);
  const untagged=await (await fetch(origin+'/?campaign=unknown')).text();
  assert.match(untagged,/ordinary-preview\.png/);
  assert.doesNotMatch(untagged,/irie-ai-v1-invite/);
  const paintingPage=await fetch(origin+'/demo/dezzyraes',{headers:{'User-Agent':'facebookexternalhit/1.1'}});
  assert.equal(paintingPage.status,200);
  const painting=await paintingPage.text();
  assert.match(painting,/<meta property="og:title" content="DezzyRae’s Interior Painting · Try Mia"/);
  assert.match(painting,/<meta property="og:description" content="Hear Mia and try a sample painting estimate without typing\."/);
  assert.match(painting,/<meta property="og:image" content="https:\/\/irie-v1\.example\.test\/showcase\/dezzyraes-share\.jpg"/);
  assert.match(painting,/<meta property="og:url" content="https:\/\/irie-v1\.example\.test\/demo\/dezzyraes"/);
  assert.equal((painting.match(/property="og:image"/g) || []).length,1);
  assert.doesNotMatch(painting,/ordinary-preview\.png/);
  const dentalDemo=await (await fetch(origin+'/demo/tonys-dental')).text();
  assert.match(dentalDemo,/ordinary-preview\.png/);
  assert.doesNotMatch(dentalDemo,/dezzyraes-share/);


  async function call(path, {body, method=body ? 'POST' : 'GET', cookie, headers={}}={}) {
    const response=await fetch(origin+'/api/'+path,{
      method,headers:{'Content-Type':'application/json',...(cookie ? {cookie} : {}),...headers},
      body:body === undefined ? undefined : JSON.stringify(body),
    });
    const raw=await response.text();
    return {status:response.status, data:response.headers.get('content-type')?.startsWith('application/json') ? JSON.parse(raw) : raw,
      cookie:response.headers.get('set-cookie')?.split(';')[0]};
  }
  const email='delivered+owner-alert-fixture@resend.dev';
  const {cookie}=await call('auth/signup',{body:{email,name:'Release Test',password:randomUUID()}});
  const customer=(path,body,method)=>call(path,{body,method,cookie});
  const {data:{project:agent}}=await customer('projects',{kind:'agent',rehearsal:{
    name:'Mia',role:'receptionist',tone:'Warm',business:'Public Works Studio',services:'Design reviews',
    note:'A private intake note',takeMessages:true,
  }});
  assert(agent.rehearsal);
  const {data:{project:draft}}=await customer('projects',{kind:'both',studio:{start:'bistro'},
    fromAgent:{id:agent.id,updatedAt:agent.updatedAt}});
  const projectPath='projects/'+draft.id;
  assert.equal((await customer(projectPath+'/facts',{
    mode:'from-scratch',name:'Lake Orange Café',description:'A neighborhood café.',
    services:['Citrus cake','Coffee'],city:'Orlando',hoursText:'Saturday 9 am to noon',
  },'PATCH')).status,200);
  const built=await customer(projectPath+'/design-site',{model:'irie-template',animation:1,templatePhoto:true});
  assert.equal(built.status,200);
  assert.equal(built.data.project.linkedAgent.id,agent.id);
  const preview=(await customer(projectPath+'/draft')).data;
  assert.equal(preview.rehearsal.business,'Lake Orange Café');
  assert.equal(preview.rehearsal.note,'');
  const privatePath=projectPath+'/draft?view=private-demo';
  assert.equal((await customer(privatePath)).status,404);
  const privateHtml='<!doctype html><html><title>Private painting demo</title><p>Private Mia demo</p></html>';
  mkdirSync('data/private-draft-previews');
  writeFileSync('data/private-draft-previews/'+draft.id+'.html',privateHtml);
  const {cookie:otherCookie}=await call('auth/signup',{
    body:{email:'other@example.invalid',name:'Other Customer',password:randomUUID()},
  });
  const {data:{project:requestSite}}=await customer('projects',{kind:'both',studio:{start:'original'}});
  const intakeProject=projectById(requestSite.id);
  intakeProject.site=structuredClone(projectById(draft.id).site);
  intakeProject.site.generation.model='GetDesign layout';
  intakeProject.agent=structuredClone(projectById(draft.id).agent);
  const sharePath='projects/'+requestSite.id+'/share';
  const inboxPath='projects/'+requestSite.id+'/mia-messages';
  // Recordings require owner approval, a matching saved answer and a Mia-enabled preview.
  intakeProject.rehearsal={...intakeProject.rehearsal,name:'Mia'};
  const clipPath='projects/'+requestSite.id+'/recordings';
  const catalog=(await customer(clipPath)).data;
  assert(catalog.lines.some(line=>line.id==='welcome'));
  assert.equal((await call(clipPath,{cookie:otherCookie})).status,404);
  const source=readFileSync(new URL('../public/audio/hero/mia.mp3',import.meta.url));
  const upload={slot:'welcome',key:catalog.lines[0].key,updatedAt:catalog.updatedAt,confirmed:true,script:'A test greeting.',mp3:source.toString('base64')};
  assert.equal((await customer(clipPath,{...upload,confirmed:false},'PUT')).status,409);
  assert.equal((await customer(clipPath,{...upload,key:'another answer'},'PUT')).status,409);
  assert.equal((await customer(clipPath,{...upload,mp3:'AAAA'},'PUT')).status,400);
  const stored=await customer(clipPath,upload,'PUT');
  assert.equal(stored.status,200);
  assert.equal((await customer(clipPath,upload,'PUT')).status,409);
  assert(!readFileSync('data/mia-clips-'+requestSite.id+'.json').includes(source.subarray(230,360)));
  const privateAudio=stored.data.lines[0].audio;
  assert.equal((await fetch(origin+privateAudio)).status,401);
  assert.equal((await fetch(origin+privateAudio,{headers:{cookie:otherCookie}})).status,404);
  assert.equal((await fetch(origin+privateAudio,{headers:{cookie}})).status,200);
  const voiceBefore=(await customer('projects/'+requestSite.id+'/draft')).data.rehearsal;
  assert.equal(voiceBefore.recordings[0].audio,privateAudio);
  const oldBusiness=intakeProject.business;
  intakeProject.business={...oldBusiness,name:'A different company'};
  assert.equal((await fetch(origin+privateAudio,{headers:{cookie}})).status,404);
  intakeProject.business=oldBusiness;
  const {data:shareReadback}=await customer(sharePath);
  assert(shareReadback.canAcceptRequests);
  const payload={requestId:randomUUID(),type:'estimate',name:'Fixture Visitor',callback:'delivered+visitor-alert-fixture@resend.dev',text:'Fixture request for two rooms.'};
  assert.equal((await customer(sharePath,{acceptRequests:true})).status,409);
  const previewPath=reply=>'preview/'+reply.data.share.token;
  const postRequest=(path,body)=>call(path+'/requests',{body});
  const demoOnly=previewPath(await customer(sharePath,{includeDemo:true,updatedAt:shareReadback.updatedAt}));
  assert.equal((await postRequest(demoOnly,{...payload,confirmed:true})).status,404);
  const sharedAudio=(await call(demoOnly)).data.demo.recordings[0];
  assert.equal(sharedAudio.text,upload.script);
  assert(sharedAudio.audio.startsWith('/api/'+demoOnly+'/recordings/'));
  assert(!JSON.stringify(sharedAudio).includes(requestSite.id));
  const partial=await fetch(origin+sharedAudio.audio,{headers:{range:'bytes=0-1'}});
  assert.equal(partial.status,206);
  assert.equal(partial.headers.get('content-type'),'audio/mpeg');
  assert.equal((await partial.arrayBuffer()).byteLength,2);
  assert.equal((await customer(clipPath,{...upload,updatedAt:stored.data.updatedAt},'PUT')).status,409);

  assert.equal((await customer(sharePath,undefined,'DELETE')).status,200);
  assert.equal((await fetch(origin+sharedAudio.audio)).status,404);
  const requestsEnabled=previewPath(await customer(sharePath,{includeDemo:true,acceptRequests:true,updatedAt:shareReadback.updatedAt}));
  assert.equal((await call(requestsEnabled)).data.acceptsRequests,true);
  assert.equal((await postRequest(requestsEnabled,payload)).status,400);
  assert.equal((await postRequest(requestsEnabled,{...payload,callback:'bogus',confirmed:true})).status,422);
  assert.deepEqual((await customer(inboxPath)).data.messages,[]);
  assert.deepEqual(ownerAlerts,[]);
  assert.equal((await call(inboxPath)).status,401);
  assert.equal((await call(inboxPath,{cookie:otherCookie})).status,404);
  const receipt=await postRequest(requestsEnabled,{...payload,confirmed:true});
  assert.deepEqual(receipt.data,{saved:true});
  assert.deepEqual((await postRequest(requestsEnabled,{...payload,confirmed:true})).data,receipt.data);
  assert.equal((await postRequest(requestsEnabled,{...payload,confirmed:true,text:'Changed after saving'})).status,409);
  const {messages}= (await customer(inboxPath)).data;
  assert.equal(messages.length,1);
  assert.equal(messages[0].type,'estimate');
  assert.equal(messages[0].source,'website-preview');
  assert.equal(messages[0].text,payload.text);
  assert.equal(messages[0].callback,payload.callback);
  assert.equal(messages[0].status,'new');
  assert.equal(messages[0].ownerAlert,undefined);
  assert.equal(messages[0].visitorReceipt,undefined);
  const targetInbox=inboxPath+'?request='+payload.requestId;
  assert.equal((await customer(targetInbox)).data.messages[0].id,payload.requestId);
  assert.equal((await call(targetInbox,{cookie:otherCookie})).status,404);
  const {processMiaRequestEmails}=await import('./miaRequestEmails.js');
  await processMiaRequestEmails();
  assert.equal(ownerAlerts.length,1);
  intakeProject.miaMessages[0].ownerAlert.nextAt=Date.now();
  await processMiaRequestEmails();
  assert.equal(ownerAlerts.length,2);
  assert.deepEqual(ownerAlerts[1],ownerAlerts[0]);
  assert.deepEqual(ownerAlerts[1].mail.to,[email]);
  assert.match(ownerAlerts[1].mail.subject,/estimate request/i);
  assert(ownerAlerts[1].mail.text.includes(process.env.IRIE_PUBLIC_ORIGIN+'/projects/'+requestSite.id+'?view=agent&request='+payload.requestId));
  for(const privateValue of [payload.name,payload.callback,payload.text]) assert(!ownerAlerts[1].mail.text.includes(privateValue));
  assert.equal(intakeProject.miaMessages[0].ownerAlert.providerId,'resend-fixture');
  await processMiaRequestEmails();
  assert.equal(ownerAlerts.length,2);
  assert.equal(visitorReceipts.length,1);
  const {key,mail}=visitorReceipts[0];
  assert.equal(key,'mia-visitor-receipt/'+requestSite.id+'/'+payload.requestId);
  assert.deepEqual(mail.to,[payload.callback]);
  assert.equal(mail.subject,'We received your estimate request');
  assert(mail.text.includes(payload.text));
  assert.match(mail.text,/What happens next/);
  assert(!mail.text.includes('/projects/'));
  assert.equal(intakeProject.miaMessages[0].visitorReceipt.providerId,'receipt-fixture');
  const contacted={id:payload.requestId,previousStatus:'new',status:'contacted'};
  assert.equal((await call(inboxPath,{method:'PATCH',body:contacted})).status,401);
  assert.equal((await call(inboxPath,{method:'PATCH',body:contacted,cookie:otherCookie})).status,404);
  // Records saved before status tracking are treated as new.
  delete intakeProject.miaMessages[0].status;
  assert.equal((await customer(inboxPath+'?status=new')).data.messages[0].status,'new');
  const moved=await customer(inboxPath,contacted,'PATCH');
  assert.equal(moved.status,200);
  assert.equal(moved.data.message.status,'contacted');
  assert.equal((await customer(inboxPath,contacted,'PATCH')).status,200);
  assert.equal((await customer(inboxPath,{...contacted,status:'closed'},'PATCH')).status,409);
  assert.equal((await customer(inboxPath,{...contacted,previousStatus:'contacted',status:'closed'},'PATCH')).status,200);
  assert.deepEqual((await customer(inboxPath+'?status=contacted')).data.messages,[]);
  assert.equal((await customer(inboxPath+'?status=closed')).data.messages[0].status,'closed');
  assert.equal((await customer(inboxPath+'?status=arbitrary')).status,400);
  assert.equal(JSON.stringify((await call(requestsEnabled)).data).includes(payload.callback),false);
  assert.equal(readFileSync('data/db.json').includes(payload.text),false);
  assert.equal((await customer(sharePath,undefined,'DELETE')).status,200);
  assert.equal((await postRequest(requestsEnabled,{...payload,requestId:randomUUID(),confirmed:true})).status,404);
  assert.equal((await customer(inboxPath,{id:payload.requestId},'DELETE')).data.deleted,true);
  assert.equal((await customer('projects/'+requestSite.id,undefined,'DELETE')).status,200);
  assert.throws(()=>readFileSync('data/mia-clips-'+requestSite.id+'.json'),{code:'ENOENT'});

  assert.equal((await call(privatePath)).status,401);
  assert.equal((await call(privatePath,{cookie:otherCookie})).status,404);
  assert.equal((await customer(projectPath)).data.project.privateDemo,true);
  const privateDemo=await fetch(origin+'/api/'+privatePath,{headers:{cookie}});
  assert.equal(privateDemo.status,200);
  assert.match(privateDemo.headers.get('content-type'),/^text\/html/);
  assert.equal(privateDemo.headers.get('cache-control'),'private, no-store');
  assert.match(privateDemo.headers.get('content-security-policy'),/frame-ancestors 'self'; sandbox allow-scripts allow-forms$/);
  assert.equal(await privateDemo.text(),privateHtml);
  assert.equal((await customer(projectPath+'/publish',{mode:'website'})).status,402);

  const owner=findUserByEmail(email);
  const {readProtected,writeProtected}=await import('./protectedData.js');
  const voicePath=projectPath+'/draft/voice/call';
  const startVoice=(session, consent=true, requestOrigin='https://irie-v1.example.test')=>
    call(voicePath,{body:{voiceConsent:consent},cookie:session,headers:{origin:requestOrigin}});
  assert.equal((await startVoice(cookie)).status,404);
  writeProtected(join(process.cwd(),'data/private-draft-voice.json'),{
    [draft.id]:{ownerId:owner.id,agentId:'agent_private_preview',agentVersion:0,apiKey:'fixture-private-voice'},
  });
  assert.equal((await customer(projectPath)).data.project.privateDemoVoice,true);
  assert.equal((await startVoice()).status,401);
  assert.equal((await startVoice(otherCookie)).status,404);
  assert.equal((await startVoice(cookie,false)).status,403);
  assert.equal((await startVoice(cookie,true,'https://outside.example.test')).status,403);
  assert.equal(privateVoiceCalls,0);
  assert.equal((await startVoice(cookie)).data.accessToken,'fixture-token');
  assert.equal(voiceRequest.agent_override.agent.data_storage_setting,'basic_attributes_only');
  assert.equal(voiceRequest.agent_version,0);
  assert.equal((await startVoice(cookie)).status,429);
  assert.equal(privateVoiceCalls,1);

  const estimatesPath=projectPath+'/draft/estimates';
  assert.equal((await call(estimatesPath)).status,401);
  assert.equal((await call(estimatesPath,{cookie:otherCookie})).status,404);
  assert.deepEqual((await customer(estimatesPath)).data.requests,[]);
  const estimateToken=voiceRequest.retell_llm_dynamic_variables.irie_estimate_token;
  const requestTool=(name,args,replies,{token=estimateToken,id='fixture-call',target=projectPath}={})=>
    call(target+'/draft/voice/estimate-tool',{
      body:{name,args,call:{call_id:id,agent_id:'agent_private_preview',call_type:'web_call',
        transcript_object:replies.map(turn=>typeof turn==='string'?{role:'user',content:turn}:turn)}},
      headers:{authorization:'Bearer '+token},
    });
  const details={rooms:'Living room and hallway',surfaces:'Walls and trim',colors:'Sage green'};
  const firstReply='The living room and hallway walls and trim in sage green.';
  assert.equal((await requestTool('prepare_estimate_request',details,[firstReply],{token:'invalid'})).status,401);
  assert.equal((await requestTool('prepare_estimate_request',details,[firstReply],{id:'another-call'})).status,401);
  assert.equal((await requestTool('prepare_estimate_request',details,[firstReply],{target:'projects/'+agent.id})).status,404);
  const prepared=(await requestTool('prepare_estimate_request',details,[firstReply])).data;
  assert.equal(prepared.status,'awaiting_confirmation');
  assert.deepEqual(prepared.details,details);
  assert.deepEqual((await customer(estimatesPath)).data.requests,[]);
  const confirmation={confirmation_id:prepared.confirmation_id,confirmed:true};
  assert.equal((await requestTool('save_estimate_request',confirmation,[firstReply])).data.status,'confirmation_required');
  assert.equal((await requestTool('save_estimate_request',confirmation,[firstReply,'Yes, but change the color.'])).data.status,'confirmation_required');
  assert.equal((await requestTool('save_estimate_request',{...confirmation,confirmation_id:'wrong'},[firstReply,'Yes.'])).data.status,'confirmation_required');
  assert.deepEqual((await customer(estimatesPath)).data.requests,[]);
  assert.equal((await requestTool('save_estimate_request',confirmation,[firstReply,'Yes, save it.'])).data.status,'confirmation_required');
  const readback={role:'agent',content:'Living room and hallway, walls and trim in sage green. Should I save this estimate request?'};
  assert.equal((await requestTool('save_estimate_request',confirmation,[firstReply,readback,'Make it blue instead.',readback,'Yes.'])).data.status,'confirmation_required');
  const repeated=[firstReply,readback,'Can you read it back again?',readback,'Yes, save it.'];
  const saved=(await requestTool('save_estimate_request',confirmation,repeated)).data;
  assert.equal(saved.status,'saved');
  assert.deepEqual((await requestTool('save_estimate_request',confirmation,[firstReply,'Yes, save it.'])).data,saved);
  const inbox=(await customer(estimatesPath)).data.requests;
  assert.equal(inbox.length,1);
  assert.deepEqual(inbox[0].details,details);
  assert.deepEqual(Object.keys(inbox[0]).sort(),['details','id','savedAt']);

  const invitation=projectPath+'/draft/invite';
  const guestPath='guest-preview/'+draft.id;
  const originHeaders={origin:'https://irie-v1.example.test'};
  const ownerInvite=method=>call(invitation,{method,cookie,headers:originHeaders});
  assert.deepEqual((await ownerInvite('GET')).data,{invite:null});
  assert.equal((await call(invitation,{method:'POST',cookie:otherCookie,headers:originHeaders})).status,404);
  assert.equal((await call(invitation,{method:'POST',cookie})).status,403);
  const guestLink=(await ownerInvite('POST')).data.invite;
  const url=new URL(guestLink.url);
  assert.equal(url.pathname,'/private-preview/'+draft.id);
  assert.equal(guestLink.callsRemaining,5);
  assert.deepEqual((await ownerInvite('POST')).data.invite,guestLink);
  const body={token:url.hash.slice(1)};
  assert.equal((await call(guestPath+'/session',{body})).status,403);
  assert.equal((await call(guestPath+'/html')).status,404);
  const guest=(await call(guestPath+'/session',{body,headers:originHeaders})).cookie;
  assert(guest.startsWith('irie_private_preview='));
  assert.deepEqual((await call(guestPath+'/session',{cookie:guest})).data,{name:projectById(draft.id).name});
  assert.equal((await call(guestPath+'/html',{cookie:guest})).data,privateHtml);
  assert.equal((await call(estimatesPath,{cookie:guest})).status,401);
  assert.equal((await call('guest-preview/'+agent.id+'/html',{cookie:guest})).status,404);

  const voiceFile=join(process.cwd(),'data/private-draft-voice.json');
  const bypassCooldown=()=>{
    const voice=readProtected(voiceFile,{});
    voice[draft.id].starts=[];
    writeProtected(voiceFile,voice);
  };
  const guestCall=()=>call(guestPath+'/voice/call',{body:{voiceConsent:true},cookie:guest,headers:originHeaders});
  bypassCooldown();
  const started=(await guestCall()).data;
  const guestEstimate={token:voiceRequest.retell_llm_dynamic_variables.irie_estimate_token,id:started.callId};
  const guestPrepared=(await requestTool('prepare_estimate_request',details,[firstReply],guestEstimate)).data;
  assert.equal(guestPrepared.status,'awaiting_confirmation');
  assert.equal((await requestTool('save_estimate_request',{confirmation_id:guestPrepared.confirmation_id,confirmed:true},
    [firstReply,readback,'Yes, save it.'],guestEstimate)).data.status,'saved');
  assert.equal((await customer(estimatesPath)).data.requests[0].source,'guest');
  assert.equal((await ownerInvite('GET')).data.invite.callsRemaining,4);
  for (let n=0; n<4; n++) {
    bypassCooldown();
    assert.equal((await guestCall()).status,200);
  }
  bypassCooldown();
  assert.equal((await guestCall()).status,429);
  assert.equal((await ownerInvite('DELETE')).status,204);
  assert.equal((await call(guestPath+'/html',{cookie:guest})).status,404);
  assert.equal((await requestTool('prepare_estimate_request',details,[firstReply],guestEstimate)).status,404);
  assert.equal((await call(guestPath+'/session',{body,headers:originHeaders})).status,404);
  const fresh=(await ownerInvite('POST')).data.invite;
  assert.notEqual(fresh.url,guestLink.url);

  owner.access={extension:{plan:'starter',live:false,until:Date.now()+60000}};
  persistNow();
  assert.equal((await customer(projectPath+'/publish',{mode:'project'})).status,409);
  const release=await customer(projectPath+'/publish',{mode:'website'});
  assert.equal(release.status,200);
  const siteRoute='sites/'+release.data.project.slug;
  assert.equal(release.data.project.publishedKind,'website');
  assert.equal(release.data.project.privateDemo,false);
  assert.equal((await startVoice(cookie)).status,404);
  assert.equal((await customer(estimatesPath)).status,404);
  assert.equal((await customer(privatePath)).status,404);
  const publicSite=await call(siteRoute);
  assert.equal(publicSite.status,200);
  assert.equal(publicSite.data.agent,null);
  assert.equal(publicSite.data.project.kind,'website');
  assert.equal((await call(siteRoute+'/talk',{body:{message:'Hello'}})).status,404);
  assert.equal((await customer(projectPath+'/publish',{mode:'talking'})).status,409);
  assert.equal((await call(siteRoute+'/mia')).status,404);
  const changes=editableSite(release.data.project.site);
  changes.headline='A saved draft update';
  assert.equal((await customer(projectPath+'/content',{updatedAt:release.data.project.updatedAt,changes},'PATCH')).status,200);
  assert.notEqual((await call(siteRoute)).data.site.design.headline,changes.headline);

  process.env.IRIE_PUBLIC_VOICE_ENABLED='1';
  setRetellSettings(owner.id,{apiKey:'fixture-provider-key',voiceId:'fixture-voice'});
  const privateSetup={ownerOnly:true,takeMessages:true,timeZone:'America/New_York'};
  assert.equal((await customer(projectPath+'/mia-embed',privateSetup,'PUT')).status,200);
  assert.equal((await customer(projectPath+'/publish',{mode:'talking'})).status,409);
  const setup=await customer(projectPath+'/mia-embed',{...privateSetup,ownerOnly:false,hostedOnly:true},'PUT');
  assert.equal(setup.status,200);
  assert.equal(setup.data.link,'');
  const token=projectById(draft.id).miaEmbed.embedToken;
  assert.equal((await call('mia/embed/'+draft.id+'/'+token)).status,404);
  assert.equal((await call(siteRoute+'/mia')).status,404);
  const talking=await customer(projectPath+'/publish',{mode:'talking'});
  assert.equal(talking.status,200);
  assert.equal((await call(siteRoute)).data.voice,true);
  assert.equal((await call(siteRoute)).data.agent,null);
  const voice=await call(siteRoute+'/mia');
  assert.equal(voice.data.published,true);
  assert.equal(voice.data.takeMessages,true);
  assert.equal(voice.data.calendarUrl,'');
  assert.equal((await call(siteRoute+'/mia/call',{body:{}})).status,400);
  const start=await call(siteRoute+'/mia/call',{body:{voiceConsent:true,messageNotice:true}});
  assert.equal(start.status,200);
  assert.equal(voiceRequest.retell_llm_dynamic_variables.irie_calendar_mode,'off');
  const tools='mia/agents/'+draft.id+'/tools/';
  const callback={body:{call:{call_id:'fixture-call',agent_id:'agent_v1'}},
    headers:{authorization:'Bearer '+voiceRequest.retell_llm_dynamic_variables.irie_test_tool_token}};
  assert.deepEqual((await call(tools+'times',callback)).data.slots,[]);
  await customer(projectPath+'/unpublish',{});
  assert.equal((await call(siteRoute)).status,404);
  assert.equal((await call(siteRoute+'/mia')).status,404);
  assert.equal((await call(tools+'times',callback)).status,401);
});
