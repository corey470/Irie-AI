import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import express from 'express';
import cookieParser from 'cookie-parser';
import {installBeta} from './freeBeta.js';
import {adminRoutes} from './admin.js';

const origin='https://admin.example.invalid';
const owner='owner@example.invalid';
async function fixture(t,configured=true,beta=true) {
  process.env.IRIE_ADMIN_EMAIL=configured?owner:'';
  process.env.IRIE_PUBLIC_ORIGIN=origin;
  process.env.IRIE_RECOVERY_FROM='noreply@example.invalid';
  process.env.RESEND_API_KEY='fake';
  let time=Date.now();
  const deliveries=[];
  const app=express();
  if(beta)installBeta(app);
  app.use(cookieParser(),express.json());
  const db={users:[],events:[],projects:[]};
  adminRoutes(app,{clock:()=>time,store:()=>db,save:()=>{},send:async(email,code)=>{deliveries.push({email,code});}});
  const server=app.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>server.close());
  const call=(route,body={},cookie='',from=origin)=>fetch('http://127.0.0.1:'+server.address().port+'/api/admin/'+route,{
    method:'POST',headers:{cookie,origin:from,'content-type':'application/json'},body:JSON.stringify(body)
  });
  return {call,deliveries,advance:ms=>time+=ms};
}
const readCookie=(res,prefix)=>res.headers.getSetCookie().find(c=>c.startsWith(prefix+'='))?.split(';')[0];
const challenge=r=>readCookie(r,'__Host-irie_owner_challenge');
const session=r=>readCookie(r,'__Host-irie_owner');

test('no configured mailbox means no owner access',async t=>{
  const {call,deliveries}=await fixture(t,false);
  assert.equal((await call('request',{email:owner})).status,503);
  assert.equal((await call('report')).status,503);
  assert.equal(deliveries.length,0);
});
test('dashboard requires separate, same-origin, single-use, browser-bound proof and secure revocable sessions',async t=>{
  const {call,deliveries}=await fixture(t);
  assert.equal((await call('report',{role:'admin'},'irie_session=ordinary')).status,401);
  assert.equal((await call('request',{email:owner},'','https://elsewhere.invalid')).status,403);
  const fake=await call('request',{email:'customer@example.invalid'});
  assert.equal(deliveries.length,0);
  const real=await call('request',{email:owner.toUpperCase()});
  assert.deepEqual(await real.json(),await fake.json());
  assert.equal(deliveries[0].email,owner);
  const payload={code:deliveries[0].code};
  assert.equal((await call('verify',payload,challenge(fake))).status,401);
  const proof=await call('verify',payload,challenge(real));
  assert.equal(proof.status,200);
  const cookie=session(proof);
  assert(cookie && proof.headers.getSetCookie().some(c=>c.startsWith(cookie)&&/Secure/.test(c)&&/HttpOnly/.test(c)&&/SameSite=Strict/.test(c)));
  assert.equal((await call('verify',payload,challenge(real))).status,401);
  assert.equal((await call('report',{},cookie,'https://evil.invalid')).status,403);
  const report=await call('report',{},cookie);
  assert.equal(report.status,200);
  assert.match(report.headers.get('cache-control'),/no-store/);
  assert.equal((await call('stripe',{action:'refund'},'irie_session=ordinary')).status,503);
  assert.equal((await call('stripe',{action:'refund'},cookie)).status,503);
  const toggle={action:'pauseSignup',member:null,revision:0,reason:'Spam prevention'};
  assert.equal((await call('change',toggle,'irie_session=ordinary')).status,401);
  assert.equal((await call('change',toggle,cookie,'https://evil.invalid')).status,403);
  assert.equal((await call('change',toggle,cookie)).status,200);
  assert.equal((await (await call('report',{},cookie)).json()).system.signupPaused,true);
  assert.equal((await call('change',toggle,cookie)).status,409);
  assert.equal((await call('logout',{},cookie)).status,200);
  assert.equal((await call('change',toggle,cookie)).status,401);
  assert.equal((await call('report',{},cookie)).status,401);
});
test('codes, attempts and sessions are bounded',async t=>{
  const {call,deliveries,advance}=await fixture(t);
  const start=async()=>challenge(await call('request',{email:owner}));
  const first=await start();
  for(let i=0;i<5;i++)await call('verify',{code:'invalid'},first);
  assert.equal((await call('verify',{code:deliveries[0].code},first)).status,401);
  const second=await start();
  advance(600000);
  assert.equal((await call('verify',{code:deliveries[1].code},second)).status,401);
  const third=await start();
  const cookie=session(await call('verify',{code:deliveries[2].code},third));
  assert.equal((await call('report',{},cookie)).status,200);
  advance(8*3600000);
  assert.equal((await call('report',{},cookie)).status,401);
  for(let i=0;i<8;i++)await start();
  assert.equal(deliveries.length,7);
  assert.equal((await call('request',{email:owner})).status,429);
});

test('owner Stripe route rejects ordinary sessions, cross-origin writes and use without a dedicated key',async t=>{
  delete process.env.IRIE_OWNER_STRIPE_KEY;
  const {call,deliveries}=await fixture(t,true,false);
  const input={member:'id',action:'refund',amount:100};
  assert.equal((await call('stripe',input,'irie_session=ordinary')).status,401);
  const request=await call('request',{email:owner});
  const cookie=session(await call('verify',{code:deliveries[0].code},challenge(request)));
  assert.equal((await call('stripe',input,cookie,'https://other.invalid')).status,403);
  assert.equal((await call('stripe',input,cookie)).status,403);
  await call('logout',{},cookie);
  assert.equal((await call('stripe',input,cookie)).status,401);
});
