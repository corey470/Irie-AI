import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const account='acct_1Un58aBhY7WkvuzY';
const env={IRIE_OWNER_STRIPE_MODE:'sandbox',IRIE_OWNER_STRIPE_ACCOUNT:account,
  IRIE_OWNER_STRIPE_KEY:'rk_test_fixture',IRIE_STRIPE_LIVE:'0',IRIE_LAUNCH_HOLD:'0',IRIE_FREE_BETA:'0',
  STRIPE_PRICE_STARTER_MONTHLY:'monthly',IRIE_DATA_KEY:randomBytes(32).toString('base64')};
Object.assign(process.env,env);
const cwd=process.cwd(),temp=mkdtempSync(join(tmpdir(),'irie-sandbox-test-'));
process.chdir(temp);
const {ownerStripe,ownerStripeConfig}=await import('./ownerStripe.js');
const {db_}=await import('./store.js');
const {activePlan,paidPlan}=await import('./entitlements.js');
test.after(()=>{process.chdir(cwd);rmSync(temp,{recursive:true,force:true});});

const now=Date.now(),end=Math.floor(now/1000)+30*86400;
function fixture(){
  const u={id:'u',email:'example@example.org',credits:50,billing:{customer:'c',live:false,subscription:'s',plan:'starter',paidUntil:end*1000}};
  const db=db_();
  Object.assign(db,{users:[u],events:[],projects:[],ownerAudit:[]});
  const obj={customer:'c',livemode:false};
  const meta={irieUser:'u'};
  const item={quantity:1,current_period_start:end-31*86400,current_period_end:end,
    price:{id:'monthly',currency:'usd',unit_amount:2000,recurring:{interval:'month',interval_count:1}}};
  const sub={...obj,id:'s',status:'active',collection_method:'charge_automatically',metadata:meta,
    items:{data:[item]},latest_invoice:{id:'in',status:'paid',amount_paid:2000}};
  const inv={...obj,parent:{subscription_details:{subscription:'s'}},currency:'usd',status:'paid',
    payments:{data:[{status:'paid',amount_paid:2000,payment:{type:'payment_intent',payment_intent:'pi'}}]}};
  const charge={...obj,id:'ch',payment_intent:'pi',currency:'usd',paid:true,captured:true,
    status:'succeeded',amount_refunded:0,amount_captured:2000,created:Math.floor(now/1000)};
  const writes=[];
  const client={
    accounts:{retrieve:async()=>({id:account})},
    customers:{retrieve:async()=>({id:'c',metadata:meta,livemode:false})},
    charges:{list:async()=>({data:[charge]})},
    invoices:{list:async()=>({data:[inv]}),createPreview:async()=>({...obj,amount_due:0,lines:{data:[{amount:0}]}})},
    subscriptions:{retrieve:async()=>structuredClone(sub),update:async(id,patch,opts)=>{
      writes.push({id,patch,opts});
      if(patch.trial_end){
        sub.status='trialing';sub.trial_end=patch.trial_end;item.current_period_end=patch.trial_end;
        sub.metadata={...meta,...patch.metadata};sub.latest_invoice={amount_paid:0,status:'paid'};
      }else sub.cancel_at_period_end=patch.cancel_at_period_end;
      return structuredClone(sub);
    },cancel:async(id,patch)=>{writes.push({id,patch});sub.status='canceled';return structuredClone(sub);}},
    refunds:{create:async(patch,opts)=>{
      writes.push({patch,opts});
      charge.amount_refunded+=patch.amount;
      return {...patch,id:'re_fixture',payment_intent:'pi',currency:'usd',status:'succeeded'};
    }}
  };
  const api=ownerStripe({store:db_,save:()=>{},clock:()=>now,actor:'owner@example.invalid',client});
  const call=(action,revision,data={})=>api.handle({member:u.id,action,revision,reason:'Rehearsal',...data});
  return {call,view:()=>call('inspect'),db,client,charge,inv,sub,u,writes};
}

test('owner writes require separate matching credentials and both holds off',()=>{
  assert.equal(ownerStripeConfig(env).live,false);
  for(const patch of [{IRIE_FREE_BETA:'1'},{IRIE_LAUNCH_HOLD:'1'},{IRIE_OWNER_STRIPE_MODE:'live'},
    {IRIE_STRIPE_LIVE:'1'},{IRIE_OWNER_STRIPE_ACCOUNT:'other'},{IRIE_OWNER_STRIPE_KEY:''},{IRIE_OWNER_STRIPE_KEY:'sk_live_fixture'}])
    assert.equal(ownerStripeConfig({...env,...patch}),null);
});

test('wrong accounts, customers, charges and subscriptions cannot be targeted',async()=>{
  const {view,client,sub,inv,charge}=fixture();
  charge.livemode=true;
  assert.equal((await view()).payments.length,0);
  charge.livemode=false;inv.parent.subscription_details.subscription='other';
  assert.equal((await view()).payments.length,0);
  sub.customer='someone';
  assert.equal((await view()).status,403);
  sub.customer='c';client.customers.retrieve=async()=>({id:'c',livemode:false,metadata:{irieUser:'other'}});
  assert.equal((await view()).status,403);
  client.accounts.retrieve=async()=>({id:'other'});
  assert.equal((await view()).status,403);
});

test('server derives amount left, refuses invalid cents, duplicate actions and unlinked charges',async()=>{
  const {view,call,writes,db}=fixture();
  const {revision,payments}=await view(),payment=payments[0].key;
  for(const amount of [0,-1,0.5,2001,'100'])assert.equal((await call('refund',revision,{amount,payment})).status,400);
  assert.equal((await call('refund',revision,{amount:500,payment:'other'})).status,400);
  assert.equal((await call('refund',revision,{amount:500,payment,reason:''})).status,400);
  const data={amount:525,payment};
  const [ok,again]=await Promise.all([call('refund',revision,data),call('refund',revision,data)]);
  assert.equal(ok.outcome,'succeeded');
  assert.equal(again.status,409);
  assert.equal((await call('refund',revision,data)).status,409);
  assert.equal(writes.length,1);
  assert.equal(writes[0].patch.charge,'ch');
  assert(writes[0].opts.idempotencyKey);
  assert.equal(db.ownerAudit[0].amount,525);
  assert.equal((await view()).payments[0].remaining,1475);
});

test('lost refund responses are recorded and block resubmission',async()=>{
  const {view,call,client,db}=fixture();
  const v=await view();
  const data={payment:v.payments[0].key,amount:2000};
  client.refunds.create=async()=>{throw Error('private');};
  const result=await call('refund',v.revision,data);
  assert.equal(result.status,502);assert(!result.error.includes('private'));
  assert.equal(db.ownerAudit[0].outcome,'unknown');
  assert.equal((await call('refund',(await view()).revision,data)).status,409);
});

test('renewal can be stopped, restored or canceled immediately without proration',async()=>{
  const {view,call,u,writes}=fixture();
  assert((await call('cancelAtEnd',(await view()).revision)).ok);
  assert.equal(u.billing.cancelAtEnd,true);
  assert.equal((await view()).minDate,null);
  assert((await call('resumeRenewal',(await view()).revision)).ok);
  assert.equal(u.billing.cancelAtEnd,false);
  assert((await call('cancelNow',(await view()).revision)).ok);
  assert.deepEqual(writes[2].patch,{prorate:false,invoice_now:false,expand:['latest_invoice']});
  assert.equal(activePlan(u),'free');
});

test('date must be later, have a zero preview and preserve access without extra paid AI',async()=>{
  const {view,call,u,writes,client}=fixture();
  const {revision,minDate}=await view();
  for(const newDate of ['2020-01-01','2099-01-01','invalid'])
    assert.equal((await call('moveRenewal',revision,{newDate})).status,400);
  const preview=client.invoices.createPreview;
  client.invoices.createPreview=async()=>({customer:'c',livemode:false,amount_due:100});
  assert.equal((await call('moveRenewal',revision,{newDate:minDate})).status,409);
  assert.equal(writes.length,0);
  client.invoices.createPreview=preview;
  assert((await call('moveRenewal',(await view()).revision,{newDate:minDate})).ok);
  assert.equal(writes[0].patch.proration_behavior,'none');
  assert.equal(paidPlan(u,end*1000),'free');
  assert.equal(activePlan(u,end*1000),'starter');
  assert.equal(activePlan(u,(end+86400)*1000),'free');
});

test('a webhook during inspection refreshes once, but never retries a change or crosses customers',async()=>{
  const {view,u,sub,client,call,writes}=fixture();
  let reads=0;
  client.subscriptions.retrieve=async()=>{
    reads++;
    const response=structuredClone(sub);
    if(reads===1){
      sub.cancel_at_period_end=true;
      u.billing={...u.billing,cancelAtEnd:true};
    }
    return response;
  };
  const fresh=await view();
  assert.equal(reads,2);
  assert.equal(fresh.canResume,true);
  client.subscriptions.retrieve=async()=>{
    reads++;
    u.billing={...u.billing};
    return structuredClone(sub);
  };
  assert.equal((await call('resumeRenewal',fresh.revision)).status,409);
  assert.equal(reads,3);
  assert.equal(writes.length,0);
  assert.equal((await view()).status,409);
  assert.equal(reads,5);
  client.subscriptions.retrieve=async()=>{
    reads++;
    u.billing={...u.billing,customer:'other'};
    return structuredClone(sub);
  };
  assert.equal((await view()).status,409);
  assert.equal(reads,6);
});
