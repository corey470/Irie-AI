import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomBytes,randomUUID} from 'node:crypto';
import express from 'express';
import {once} from 'node:events';
import {freezePublication,syncWebsiteAgent,publishedView} from './publication.js';
import {agentContext} from './agent-context.js';
import {allowedTools} from '../shared/calendarConfig.js';
import {activePlan,accrue,limitFor} from './entitlements.js';

test('approved facts, greeting, cleared phone and hidden services follow publication',()=>{
  const project={kind:'both',site:{design:{business:{name:'June',city:'Austin',address:'Park',hours:'Monday',phone:'1234567',services:['Buns']}},sections:[]}};
  syncWebsiteAgent(project);
  project.agent.recordsCalls=true;
  freezePublication(project);
  project.site.design.business={name:'July',hours:'Friday',services:['Muffins']};
  syncWebsiteAgent(project);
  assert.match(agentContext(project).system,/Friday/);
  assert.match(project.agent.greeting,/July/);
  assert.equal(project.agent.recordsCalls,true);
  assert.equal(project.agent.functions.transfer.enabled,false);
  assert.equal(publishedView(project).site.design.business.name,'June');
  const before=agentContext(publishedView(project)).system;
  for(const word of ['June','Monday','Park','Buns']) assert(before.includes(word));
  assert.doesNotMatch(before,/Friday|July|Muffins/);
  freezePublication(project);
  assert.match(agentContext(publishedView(project)).system,/Muffins/);
  project.site.sections.push({type:'services',hidden:true});
  freezePublication(project);
  assert.doesNotMatch(agentContext(publishedView(project)).system,/Muffins|Buns|Park|1234567/);
  assert.deepEqual(allowedTools({capabilities:['availability','lookup','book'],connected:false}),[]);
});

test('only paid periods count and monthly resets preserve carried credits without repeat grants',()=>{
  const u={credits:50,plan:'pro'};
  assert.equal(activePlan(u),'free');
  const start=Date.UTC(2026,0,31);
  u.billing={subscription:'sub',plan:'starter',interval:'yearly',periodStart:start,
    paidUntil:Date.UTC(2027,0,31),live:process.env.IRIE_STRIPE_LIVE==='1'};
  for (const day of [27,28,28]) accrue(u,()=>{},Date.UTC(2026,1,day));
  assert.equal(u.credits,450);
  u.credits-=30;
  u.included.remaining-=30;
  u.included.used=30;
  accrue(u,()=>{},Date.UTC(2026,1,28,23,59));
  assert.equal(u.credits,420);
  accrue(u,()=>{},Date.UTC(2026,2,1));
  assert.equal(u.credits,450);
  accrue(u,()=>{},Date.UTC(2027,0,30));
  assert.equal(u.credits,450);
  assert.equal(activePlan(u,u.billing.paidUntil),'free');
});

test('isolated subscription lifecycle, limits and single-use email recovery',async t=>{
  const previous=process.cwd();
  const dir=mkdtempSync(join(tmpdir(),'irie-launch-'));
  process.env.IRIE_DATA_KEY = randomBytes(32).toString('base64');
  process.chdir(dir);
  t.after(()=>{process.chdir(previous);rmSync(dir,{recursive:true,force:true});});
  Object.assign(process.env,{IRIE_PUBLIC_ORIGIN:'https://site.example.invalid',IRIE_RECOVERY_FROM:'accounts@example.invalid',
    RESEND_API_KEY:randomUUID(),STRIPE_PRICE_STARTER_MONTHLY:'p1',STRIPE_PRICE_PLUS_MONTHLY:'p2',IRIE_STRIPE_LIVE:'0'});
  for (const key of ['STRIPE_SECRET_KEY','STRIPE_WEBHOOK_SECRET','IRIE_STRIPE_SANDBOX_KEY']) delete process.env[key];
  const store=await import('./store.js');
  const {applySubscription,billingRoutes,settleCredits,creditCost}=await import('./billing.js');
  const {recoveryRoutes}=await import('./recovery.js');
  const user=store.createUser({email:'client@example.invalid',password:randomUUID()});
  user.billing={customer:'c1',live:false};
  const sub={id:'s1',customer:'c1',livemode:false,status:'active',latest_invoice:{status:'paid',amount_paid:4000},
    items:{data:[{price:{id:'p2',currency:'usd',unit_amount:4000,recurring:{interval:'month',interval_count:1}},
      quantity:1,current_period_start:Math.floor(Date.now()/1000)-100,current_period_end:Math.floor(Date.now()/1000)+600}]}};
  user.billing.checkout='pending';
  applySubscription(user,{...sub,status:'incomplete',latest_invoice:{id:'pending',status:'open',amount_remaining:4000}});
  assert.equal(user.billing.status,'incomplete');
  assert.equal(user.billing.invoice.due,4000);
  assert(!user.billing.subscription);
  applySubscription(user,{...sub,customer:'other'});
  assert.equal(limitFor(user),0);
  applySubscription(user,sub);
  applySubscription(user,sub);
  assert.equal(user.credits,1050);
  assert.equal(limitFor(user),5);
  const boundary=sub.items.data[0].current_period_end;
  applySubscription(user,{...sub,cancel_at_period_end:false,cancel_at:boundary});
  assert.equal(user.billing.cancelAtEnd,true);
  assert.equal(activePlan(user,boundary*1000-1),'plus');
  assert.equal(activePlan(user,boundary*1000),'free');
  applySubscription(user,{...sub,cancel_at:boundary-60});
  assert.equal(user.billing.paidUntil,(boundary-60)*1000);
  applySubscription(user,{...sub,cancel_at_period_end:true,cancel_at:null});
  assert.equal(user.billing.cancelAtEnd,true);
  applySubscription(user,{...sub,cancel_at_period_end:false,cancel_at:null});
  assert.equal(user.billing.cancelAtEnd,false);
  assert.equal(user.credits,1050);
  for(let i=0;i<5;i++)store.db_().projects.push({userId:user.id,id:'p'+i,slug:'site'+i,status:'published',publishedAt:String(i)});
  Object.assign(sub.items.data[0].price,{id:'p1',unit_amount:2000});
  applySubscription(user,sub);
  assert.equal(user.credits,450);
  assert.equal(creditCost(49),null);
  assert.equal(creditCost(50),400);
  assert.equal(creditCost(1000),5000);
  assert.equal(creditCost(10001),null);
  const payment={mode:'payment',id:'receipt',customer:'c1',livemode:false,metadata:{irieUser:user.id,credits:'1000'},
    currency:'usd',amount_total:5000,amount_subtotal:5000,payment_status:'paid'};
  settleCredits(user,{...payment,payment_status:'unpaid'});
  settleCredits(user,{...payment,amount_subtotal:1});
  assert.equal(user.credits,450);
  settleCredits(user,payment);
  settleCredits(user,payment);
  assert.equal(user.credits,1450);
  assert(store.spendCredits(user,100,'sample'));
  assert.equal(user.included.remaining,300);
  assert.equal(limitFor(user),1);
  assert(store.siteBySlug('site0'));
  assert(!store.siteBySlug('site1'));
  assert.equal(user.credits,1350);
  applySubscription(user,{...sub,status:'past_due'});
  assert.equal(user.credits,1050);
  assert(!store.siteBySlug('site0'));
  applySubscription(user,{...sub,status:'canceled'});
  applySubscription(user,sub);
  assert.equal(limitFor(user),0);

  const app=express();
  app.use(express.json());
  billingRoutes(app,(req,res,next)=>{req.user=user;next();});
  recoveryRoutes(app);
  const server=app.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>server.close());
  const http=global.fetch;
  let mail;
  t.mock.method(global,'fetch',async(url,init)=>{
    assert.equal(url,'https://api.resend.com/emails');
    mail=JSON.parse(init.body);
    return {ok:true};
  });
  const send=(path,body)=>http('http://127.0.0.1:'+server.address().port+'/api/'+path,{
    headers:{'content-type':'application/json'},method:'POST',body:JSON.stringify(body)});
  assert.equal((await send('plan',{plan:'pro'})).status,503);
  assert.equal(limitFor(user),0);
  const session=store.createSession(user.id);
  const forgot=email=>send('auth/forgot',{email});
  const unknown=await (await forgot('nobody@example.invalid')).json();
  assert(!mail);
  assert.deepEqual(await (await forgot(user.email)).json(),unknown);
  const extract=()=>mail.text.split('#token=')[1].split('\n')[0];
  const token=extract();
  assert(mail.text.includes(process.env.IRIE_PUBLIC_ORIGIN+'/reset-password#'));
  assert(!readFileSync('data/db.json','utf8').includes(token));
  assert(!('resetHash' in store.publicUser(user)));
  assert(!('billing' in store.publicUser(user)));
  const password=randomUUID();
  const reset=token=>send('auth/reset',{password,token});
  await forgot(user.email);
  assert.equal((await reset(token)).status,400);
  user.resetExpires=Date.now()-1;
  assert.equal((await reset(extract())).status,400);
  await forgot(user.email);
  assert.equal((await reset(extract())).status,200);
  assert.equal((await reset(extract())).status,400);
  assert(!store.sessionUser(session));
  assert(store.verifyPassword(password,user.password));
  store.persistNow();
});


test('the billing portal uses the configured catalog for a shared Stripe sandbox', async()=>{
  const {portalOptions}=await import('./billing.js');
  const origin='https://example.invalid';
  const defaults={customer:'cus_fixture',return_url:origin+'/settings#billing'};
  assert.deepEqual(portalOptions('cus_fixture',origin),defaults);
  assert.deepEqual(portalOptions('cus_fixture',origin,'bpc_test'),{...defaults,configuration:'bpc_test'});
});
