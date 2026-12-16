import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {randomBytes,randomUUID} from 'node:crypto';

test('protected AI reservations at provider boundaries',async t=>{
  const cwd=process.cwd(), dir=mkdtempSync(join(tmpdir(),'irie-ai-budget-'));
  const original=globalThis.fetch;
  process.chdir(dir);
  t.after(()=>{globalThis.fetch=original;process.chdir(cwd);rmSync(dir,{recursive:true,force:true});});
  Object.assign(process.env,{IRIE_DATA_KEY:randomBytes(32).toString('base64'),IRIE_HOSTED_PREVIEW:'1',IRIE_STRIPE_LIVE:'0'});
  const {createUser,publicUser,persistNow}=await import('./store.js');
  const {setBudget,budget,reserveAI,requireAI}=await import('./aiBudget.js');
  const {falCompletion,submitFal,connectFal}=await import('./fal.js');
  const {chat,chatStream,setUserSettings}=await import('./llm.js');
  const user=createUser({email:'fixture@example.invalid',password:randomUUID()});
  const {id}=user;
  const limits={daily:5,monthly:6,falPerCall:25,falMonthly:40};
  const paid={plan:'starter',paidUntil:Date.now()+86400000,subscription:'fixture',live:false};
  let price='0.240000001',mode='',sent=0,quoted=0;
  // No network passthrough. The simulated quote includes the submitted input.
  globalThis.fetch=async (url,init)=>{
    if(url.includes('pricing?endpoint_id')) return Response.json({prices:[]});
    if(url.includes('/pricing/estimate?')){
      quoted++;
      const {items:[{endpoint_id,input}]}=JSON.parse(init.body);
      assert.equal(input.prompt,'example');
      const info={status:'complete',cost_total:price,cost_subtotal:price};
      if(mode==='timeout')throw Error();
      if(mode==='partial') info.status='partial';
      if(mode==='discount') info.cost_total=null;
      if(mode==='expired') user.billing.paidUntil=0;
      const item={...info,endpoint_id,count:1,warnings:[]};
      return Response.json({...info,pricing:'account',currency:'USD',items:[item]});
    }
    if(url.startsWith('https://queue.fal.run/')) { sent++;return Response.json({request_id:randomUUID()}); }
    if(url.startsWith('https://fal.run/')) { sent++;if(mode==='failure')throw Error();return Response.json({usage:{cost:0.35}}); }
    if(url.endsWith('/models'))return Response.json({data:[{id:'fixture'}]});
    if(url.endsWith('/chat/completions')) {sent++;return Response.json({choices:[{message:{content:'reply'}}]});}
    throw Error('Unexpected provider');
  };
  const completion=()=>falCompletion(id,{prompt:'example'});
  const media=()=>submitFal(id,{endpoint:'studio/image'},{prompt:'example'});
  await connectFal(id,'fal_sk_'+randomUUID());
  await t.test('credits and legacy plan flags cannot unlock AI',async()=>{
    user.plan='pro';user.credits=9999;
    assert.throws(()=>setBudget(user,limits),{code:'ai_plan'});
    await assert.rejects(media,{code:'ai_plan'});
    user.billing={...paid,live:true};
    await assert.rejects(completion,{code:'ai_plan'});
    user.billing={...paid};
    await assert.rejects(completion,{code:'ai_off'});
    assert.equal(quoted,0);
  });
  await t.test('zero limits and invalid values fail closed',async()=>{
    for(const daily of [11,1.1,-1,'5',null])assert.throws(()=>setBudget(user,{...limits,daily}),{status:400});
    assert.throws(()=>setBudget(user,{...limits,falMonthly:501}),{status:400});
    assert.throws(()=>setBudget(user,{...limits,usage:{}}),{status:400});
    setBudget(user,{...limits,falMonthly:0});
    await assert.rejects(completion,{code:'fal_off'});
    assert.equal(quoted,0);
  });
  await t.test('price unavailable, partial, too high or account expires during quote',async()=>{
    setBudget(user,limits);
    for(mode of ['timeout','partial','discount'])await assert.rejects(media,{code:'fal_quote'});
    mode='expired';
    await assert.rejects(completion,{code:'ai_plan'});
    user.billing={...paid};
    mode='';price='0.250000001';
    await assert.rejects(media,{code:'fal_cap'});
    assert.equal(sent,0);
    assert.equal(budget(user).usage.requests,0);
  });
  await t.test('concurrent text and media calls compete for the same budget',async()=>{
    price='0.240000001';
    const results=await Promise.allSettled([media(),completion()]);
    assert.equal(results.filter(x=>x.status==='fulfilled').length,1);
    assert.equal(results.find(x=>x.status==='rejected').reason.code,'fal_cap');
    assert.equal(sent,1);
    assert.equal(budget(user).usage.falCents,25);
    assert.equal(publicUser(user).aiBudget,undefined);
    const {readProtected}=await import('./protectedData.js');
    assert.equal(readProtected(join(process.cwd(),'data','db.json')).users[0].aiBudget.usage.falCents,25);
  });
  await t.test('unconfirmed dispatch stays reserved and cannot be retried over limit',async()=>{
    mode='failure';price='0.15';
    await assert.rejects(completion,{code:'review_failed'});
    assert.equal(sent,2);
    assert.equal(budget(user).usage.falCents,40);
    setBudget(user,limits);
    await assert.rejects(completion,{code:'fal_cap'});
    assert.equal(sent,2);
  });
  await t.test('direct provider chat, streaming, downgrade, renewal and calendar rollover',async()=>{
    setUserSettings(id,{provider:'openai',model:'fixture',apiKey:randomUUID(),enabled:true});
    setBudget(user,{...limits,daily:3});
    assert.equal((await chat(id,{})).text,'reply');
    await assert.rejects(()=>chatStream(id,{}),{code:'ai_cap'});
    assert.equal(sent,3);
    user.billing.plan='pro';
    setBudget(user,{...limits,daily:90,monthly:3});
    assert.throws(()=>reserveAI(id),{code:'ai_cap'});
    user.billing.plan='starter';
    assert.equal(budget(user).limits.daily,10);
    user.billing.paidUntil=0;
    assert.throws(()=>requireAI(id),{code:'ai_plan'});
    user.billing={...paid};
    assert.throws(()=>requireAI(id),{code:'ai_cap'});
    user.aiBudget.usage.day='2001-01-01';
    assert.equal(budget(user).usage.today,0);
    assert.equal(budget(user).usage.falCents,40);
    user.aiBudget.usage.month='2001-01';
    assert.equal(requireAI(id).usage.requests,0);
    assert.equal(requireAI(id).usage.falCents,0);
    mode='reported';
    await completion();
    assert.equal(budget(user).usage.falCents,35);
    await assert.rejects(media,{code:'fal_cap'});
  });
  persistNow();
});
