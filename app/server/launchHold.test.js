import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {execFileSync,spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createServer} from 'node:net';
import {isStagingMiaRehearsal} from './freeBeta.js';

test('held Mia rehearsal opens only the selected private staging project before expiry',t=>{
  const keys=['IRIE_STAGING_MIA_REHEARSAL','IRIE_PUBLIC_ORIGIN'];
  const previous=keys.map(key=>process.env[key]);
  t.after(()=>keys.forEach((key,i)=>{if(previous[i]===undefined) delete process.env[key]; else process.env[key]=previous[i];}));
  const now=Date.now();
  const project='prj_123456789012';
  const hostname='stage-irie-ai.coreysteward.com';
  process.env.IRIE_PUBLIC_ORIGIN='https://'+hostname;
  process.env.IRIE_STAGING_MIA_REHEARSAL=project+':'+(now+60_000);
  const check=(path,method,host=hostname,time=now)=>isStagingMiaRehearsal({path,method,hostname:host},time);
  assert(check('/mia/private/'+project+'/call','POST'));
  assert(check('/mia/agents/'+project+'/tools/save_staff_message','POST'));
  assert(check('/projects/'+project+'/mia-embed','PUT'));
  assert(!check('/mia/private/prj_ABCDEFGHIJKL/call','POST'));
  assert(!check('/mia/private/'+project+'/call','POST','ai.irielaunch.com'));
  assert(!check('/mia/private/'+project+'/call','POST',hostname,now+60_000));
  assert(!check('/mia/embed/'+project+'/token/call','POST'));
  assert(!check('/sites/test/mia/call','POST'));
  assert(!check('/billing','POST'));
});

test('production hold serves the announcement and health only, leaving the signed webhook route in place',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'launch-hold-'));
  const listener=createServer().listen(0,'127.0.0.1');
  await once(listener,'listening');
  const {port}=listener.address();
  await new Promise(resolve=>listener.close(resolve));
  const child=spawn(process.execPath,[fileURLToPath(new URL('./index.js',import.meta.url))],{
    cwd:dir,env:{IRIE_DATA_KEY:randomBytes(32).toString('base64'),PATH:process.env.PATH,HOME:dir,IRIE_LAUNCH_HOLD:'1',IRIE_HOSTED_PREVIEW:'1',
      IRIE_AI_BIND_HOST:'127.0.0.1',PORT:String(port),IRIE_PUBLIC_ORIGIN:'https://billing.example.org',
      IRIE_STRIPE_SANDBOX_KEY:'fixture',STRIPE_WEBHOOK_SECRET:'fixture'},
    stdio:'ignore',
  });
  t.after(async()=>{
    if(child.exitCode===null && !child.signalCode) {
      const ended=once(child,'exit');
      child.kill();
      await ended;
    }
    rmSync(dir,{recursive:true,force:true});
  });
  const get=(path,method='GET')=>fetch('http://127.0.0.1:'+port+path,{method});
  let health;
  for(let i=0;i<100 && !health;i++){
    try {health=await get('/api/health');}catch{await new Promise(done=>setTimeout(done,75));}
  }
  assert.equal(health?.status,200);
  const page=await get('/');
  assert.match(page.headers.get('x-robots-tag'),/noindex/);
  assert.match(await page.text(),/Opening soon/);
  for(const path of ['/projects','/api/session','/api/billing','/index.html','/api/health/extra'])
    assert.equal((await get(path)).status,503);
  for(const path of ['/api/auth/signup','/api/plan','/api/auth/forgot'])
    assert.equal((await get(path,'POST')).status,503);
  assert.equal((await get('/api/billing/webhook','POST')).status,400);
});

test('Stripe reconciliation during the customer hold preserves credits and published revisions',t=>{
  const dir=mkdtempSync(join(tmpdir(),'irie-held-billing-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const store=new URL('./store.js',import.meta.url).href;
  const billing=new URL('./billing.js',import.meta.url).href;
  const entitlements=new URL('./entitlements.js',import.meta.url).href;
  execFileSync(process.execPath,['--input-type=module','--eval',`
    import assert from 'node:assert/strict';
    import {createUser,db_,siteBySlug} from ${JSON.stringify(store)};
    import {applySubscription} from ${JSON.stringify(billing)};
    import {accrue} from ${JSON.stringify(entitlements)};
    const now=Math.floor(Date.now()/1000);
    const user=createUser({email:'held@example.invalid',password:'isolated test'});
    user.credits=350;
    user.included={month:new Date().toISOString().slice(0,7),used:100,remaining:300};
    user.billing={customer:'test_customer',subscription:'sub_test',live:false,plan:'starter',paidUntil:(now+3600)*1000};
    const site={id:'site',userId:user.id,status:'published',slug:'orchard',publishedAt:'2026-01-01',publishedSite:{headline:'Saved'}};
    db_().projects.push(site);
    const allowance={...user.included};
    accrue(user,()=>assert.fail('Hold must not spend or grant an allowance.'));
    applySubscription(user,{
      id:'sub_test',customer:'test_customer',livemode:false,status:'active',
      latest_invoice:{status:'paid',amount_paid:2000},
      items:{data:[{quantity:1,current_period_start:now-100,current_period_end:now+1800,
        price:{id:'price_test',currency:'usd',unit_amount:2000,recurring:{interval:'month',interval_count:1}}}]},
    });
    assert.equal(user.billing.paidUntil,(now+1800)*1000);
    assert.equal(user.credits,350);
    assert.deepEqual(user.included,allowance);
    assert.equal(site.status,'published');
    assert.equal(site.publishedSite.headline,'Saved');
    assert.equal(siteBySlug(site.slug),null);
  `],{cwd:dir,env:{PATH:process.env.PATH,IRIE_DATA_KEY:randomBytes(32).toString('base64'),
    IRIE_FREE_BETA:'1',IRIE_LAUNCH_HOLD:'1',STRIPE_PRICE_STARTER_MONTHLY:'price_test'}});
});
