import Stripe from 'stripe';
import {createHash} from 'node:crypto';
import {applySubscription,matchPrice,recordCreditRefund} from './billing.js';
import {freeBeta} from './freeBeta.js';

const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const fail=(message,status=409)=>{throw Object.assign(new Error(message),{ownerStatus:status});};
const day=86400;
const date=seconds=>new Date(seconds*1000).toISOString().slice(0,10);
const sandbox='acct_1Un58aBhY7WkvuzY';

// A separate credential is mandatory. Checkout keys are never a fallback.
export function ownerStripeConfig(env=process.env){
  const key=env.IRIE_OWNER_STRIPE_KEY || '';
  const live=env.IRIE_STRIPE_LIVE==='1';
  if(freeBeta || env.IRIE_FREE_BETA==='1' || env.IRIE_LAUNCH_HOLD==='1')return null;
  if(live){
    if(env.IRIE_OWNER_STRIPE_MODE!=='live' || !/^rk_live_\w+$/.test(key) ||
       !/^acct_\w+$/.test(env.IRIE_STRIPE_ACCOUNT_ID) || env.IRIE_STRIPE_ACCOUNT_ID===sandbox ||
       env.IRIE_OWNER_STRIPE_ACCOUNT!==env.IRIE_STRIPE_ACCOUNT_ID)return null;
  } else if(env.IRIE_OWNER_STRIPE_MODE!=='sandbox' || !/^[rs]k_test_\w+$/.test(key) ||
     env.IRIE_OWNER_STRIPE_ACCOUNT!==sandbox)return null;
  return {live,account:env.IRIE_OWNER_STRIPE_ACCOUNT};
}

async function inspect(client,config,user,db){
  const {customer,subscription,ended,orders={}}=user.billing;
  const target=subscription || ended;
  const {live,account}=config;
  if((await client.accounts.retrieve()).id!==account)fail('Stripe account mismatch.',403);
  const c=await client.customers.retrieve(customer);
  if(c.deleted || c.id!==customer || c.livemode!==live || c.metadata?.irieUser!==user.id)
    fail('The Stripe customer does not match this member.',403);
  const [sub,charges,invoices,sessions]=await Promise.all([
    target?client.subscriptions.retrieve(target,{expand:['latest_invoice']}):null,
    client.charges.list({customer,limit:25}),
    target?client.invoices.list({customer,subscription:target,status:'paid',limit:10,expand:['data.payments']}):null,
    Object.keys(orders).length?client.checkout.sessions.list({customer,limit:25}):null
  ]);
  const own=obj=>obj.customer===customer && obj.livemode===live;
  if(target && (!sub || sub.id!==target || !own(sub) || sub.metadata?.irieUser!==user.id))
    fail('Subscription ownership could not be verified.',403);
  const payments=new Map();
  for(const inv of invoices?.data || []){
    if(!own(inv) || inv.currency!=='usd' || inv.status!=='paid' ||
       (inv.parent?.subscription_details?.subscription || inv.subscription)!==target)continue;
    for(const p of inv.payments?.data || [])if(p.status==='paid' && p.payment?.type==='payment_intent')
      payments.set(p.payment.payment_intent,{type:'Subscription',amount:p.amount_paid});
  }
  for(const s of sessions?.data || []){
    const order=orders[s.id];
    if(own(s) && s.mode==='payment' && s.payment_status==='paid' && s.currency==='usd' &&
       order?.plan==='credits' && user.purchases?.[s.id]===order.credits && s.metadata?.irieUser===user.id &&
       order.policy===s.metadata.policy && Number(s.metadata.credits)===order.credits)
      payments.set(s.payment_intent,{type:'Build credits',session:s,amount:s.amount_total});
  }
  const eligible=[];
  for(const ch of charges.data){
    const link=ch.payment_intent && payments.get(ch.payment_intent);
    if(!link || !own(ch) || ch.currency!=='usd' || !ch.paid || !ch.captured || ch.disputed ||
       ch.status!=='succeeded' || link.amount!==ch.amount_captured || !Number.isSafeInteger(ch.amount_refunded))continue;
    eligible.push({ch,link,summary:{key:digest(ch.id),type:link.type,at:ch.created*1000,
      amount:ch.amount_captured,refunded:ch.amount_refunded,remaining:ch.amount_captured-ch.amount_refunded}});
  }
  const item=sub?.items?.data?.[0];
  const end=item?.current_period_end;
  const scheduled=!!(sub?.cancel_at_period_end || sub?.cancel_at);
  const current=!!subscription && !!sub && !['canceled','incomplete_expired'].includes(sub.status) &&
    !sub.schedule && !sub.pending_update && !sub.pause_collection;
  const canMove=current && !scheduled && sub.status==='active' && sub.collection_method==='charge_automatically' &&
    sub.items.data.length===1 && item.quantity===1 && !!matchPrice(item.price) && sub.latest_invoice?.status==='paid' &&
    sub.latest_invoice.amount_paid>0 && user.billing.paidUntil===end*1000 && end*1000>Date.now();
  const view={mode:live?'Live':'Sandbox',status:sub?.status || 'none',scheduled,
    end:(sub?.cancel_at || sub?.trial_end && sub.status==='trialing' && sub.trial_end || end || 0)*1000,
    canCancel:current,canResume:current && !!sub.cancel_at_period_end,
    minDate:canMove?date(end+day):null,maxDate:canMove?date(end+90*day):null,
    payments:eligible.map(e=>e.summary)};
  const revision=digest([user.id,account,customer,target,view,sub?.latest_invoice?.id,
    item?.price?.id,sub?.cancel_at,(db.ownerAudit || []).filter(e=>e.member===user.id && e.stripeMode).length]);
  return {view:{...view,revision},eligible,sub,end};
}

function prepare(input,state,user,actor,clock,config){
  const {view,eligible,sub,end}=state;
  const {action,revision,amount,payment,newDate}=input;
  if(revision!==view.revision)fail('Stripe details changed. Reload and review the new amounts and dates.');
  const reason=typeof input.reason==='string'?input.reason.trim():'';
  if(reason.length<4 || reason.length>250)fail('Enter a reason of 4–250 characters.',400);
  const entry={at:clock(),actor,target:user.email,member:user.id,action,reason,stripeMode:view.mode,outcome:'pending'};
  const op=digest([config.account,user.id,revision,action,payment,amount,newDate]);
  const options={idempotencyKey:'irie-owner-'+op};
  let run;
  if(action==='refund'){
    const match=eligible.find(e=>e.summary.key===payment);
    if(!match || !Number.isSafeInteger(amount) || amount<1 || amount>match.summary.remaining)
      fail('Choose a payment and an amount within the refundable balance.',400);
    entry.operation=op;
    entry.charge=match.ch.id;
    entry.amount=amount;
    entry.paymentAt=match.summary.at;
    entry.paymentType=match.summary.type;
    run=async client=>{
      const result=await client.refunds.create({charge:match.ch.id,amount,metadata:{irieOperation:op}},options);
      // Refund objects need not include livemode. Mode comes from the verified
      // account, key and charge. Reject any contradictory response.
      if((result.livemode!==undefined && result.livemode!==config.live) || !result.id || !result.status ||
         result.charge!==match.ch.id || result.amount!==amount ||
          result.currency!=='usd' || result.payment_intent!==match.ch.payment_intent)throw Error('Refund mismatch');
      if(match.link.session)recordCreditRefund(user,match.link.session,{livemode:config.live,...result});
      return {outcome:result.status,reference:result.id};
    };
  } else {
    if(!view.canCancel)fail('This subscription cannot be changed here.');
    let patch;
    entry.previousDate=view.end;
    entry.subscription=sub.id;
    if(action==='cancelAtEnd' && !view.scheduled)patch={cancel_at_period_end:true};
    else if(action==='resumeRenewal' && view.canResume)patch={cancel_at_period_end:false};
    else if(action==='moveRenewal' && view.minDate){
      if(typeof newDate!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(newDate) ||
        newDate<view.minDate || newDate>view.maxDate || !Number.isFinite(Date.parse(newDate)) ||
        date(Date.parse(newDate)/1000)!==newDate)fail('Choose a valid later renewal date within 90 days.',400);
      const until=Date.parse(newDate)/1000+end%day;
      entry.newDate=until*1000;
      patch={trial_end:until,proration_behavior:'none',metadata:{irieDeferredUntil:String(until)}};
    } else if(action!=='cancelNow')fail('This change is unavailable.',400);
    run=async client=>{
      if(action==='moveRenewal'){
        const preview=await client.invoices.createPreview({customer:sub.customer,subscription:sub.id,
          subscription_details:{trial_end:patch.trial_end,proration_behavior:'none'}});
        if(preview.livemode!==config.live || preview.customer!==sub.customer || preview.amount_due!==0 ||
           preview.lines?.data?.some(line=>line.amount!==0))fail('Stripe did not confirm a zero-cost change. No billing date was changed.');
      }
      const result=patch?await client.subscriptions.update(sub.id,{...patch,expand:['latest_invoice']},options):
        await client.subscriptions.cancel(sub.id,{invoice_now:false,prorate:false,expand:['latest_invoice']});
      if(result.id!==sub.id || result.customer!==sub.customer || result.livemode!==config.live ||
         result.metadata?.irieUser!==user.id)throw Error('Subscription mismatch');
      applySubscription(user,result);
      if(action==='moveRenewal' && (result.trial_end!==patch.trial_end || result.status!=='trialing' ||
         result.items.data[0].current_period_end!==patch.trial_end))throw Error('Date not confirmed');
      if(action==='cancelNow' && result.status!=='canceled')throw Error('Cancellation not confirmed');
      if(patch?.cancel_at_period_end!=null && result.cancel_at_period_end!==patch.cancel_at_period_end)
        throw Error('Renewal not confirmed');
      return {outcome:'confirmed',reference:result.id};
    };
  }
  return {entry,run};
}

export function ownerStripe({store,save,clock,actor,client}){
  const config=ownerStripeConfig();
  const gateway=config && (client || new Stripe(process.env.IRIE_OWNER_STRIPE_KEY,{timeout:10000,maxNetworkRetries:1}));
  const busy=new Set();
  return {
    mode:config?(config.live?'Live':'Sandbox'):null,
    async handle(input){
      const current=ownerStripeConfig();
      if(!config || !current || config.account!==current.account || config.live!==current.live)
        return {status:403,error:'Owner billing changes are locked.'};
      const db=store(),user=db.users.find(u=>u.id===input.member);
      if(!user?.billing?.customer || user.billing.live!==config.live)return {status:404,error:'No matching Stripe customer.'};
      if(busy.has(user.id))return {status:409,error:'A Stripe request is already running for this member.'};
      busy.add(user.id);
      let entry;
      try {
        let billing=user.billing;
        let state=await inspect(gateway,config,user,db);
        // A signed subscription event can replace billing during a read.
        // Retry once for the same customer only. A mutation always fails stale.
        if(input.action==='inspect' && user.billing!==billing &&
           user.billing?.customer===billing.customer && user.billing.live===config.live){
          billing=user.billing;
          state=await inspect(gateway,config,user,db);
        }
        if(user.billing!==billing)fail('Billing changed. Refresh and try again.');
        if(input.action==='inspect'){
          // Reconcile a lost subscription response only against fresh provider state.
          const pending=db.ownerAudit?.find(e=>e.member===user.id && e.stripeMode===state.view.mode &&
            e.subscription && e.subscription===state.sub?.id && ['pending','unknown'].includes(e.outcome));
          const sub=state.sub;
          if(pending && ((pending.action==='cancelNow' && sub.status==='canceled') ||
              (pending.action==='moveRenewal' && sub.trial_end*1000===pending.newDate && sub.status==='trialing') ||
              (pending.action==='cancelAtEnd' && sub.cancel_at_period_end) ||
              (pending.action==='resumeRenewal' && !sub.cancel_at && !sub.cancel_at_period_end && sub.status==='active'))){
            applySubscription(user,sub);
            pending.outcome='confirmed';
            save();
          }
          return state.view;
        }
        if(db.ownerAudit?.some(e=>e.member===user.id && e.stripeMode && ['pending','unknown','requires_action'].includes(e.outcome)))
          fail('A previous change still needs reconciliation. Check Stripe before continuing.');
        const op=prepare(input,state,user,actor,clock,config);
        const audit=db.ownerAudit ||= [];
        audit.push(op.entry);
        try{save();}catch{audit.pop();fail('Could not save the audit record. No request sent.',503);}
        entry=op.entry;
        const result=await op.run(gateway);
        // A terminal signed webhook can arrive before the write response.
        if(entry.outcome==='pending')Object.assign(entry,result);
        save();
        return {ok:true,outcome:entry.outcome};
      } catch(e){
        if(entry && entry.outcome==='pending'){
          entry.outcome=e.ownerStatus || [400,402,403,404].includes(e.statusCode)?'rejected':'unknown';
          try{save();}catch{entry.outcome='unknown';}
        }
        if(entry && !['unknown','rejected'].includes(entry.outcome))
          return {status:503,error:'Stripe responded. Refresh and verify the payment and audit history before any further change.'};
        return {status:e.ownerStatus || 502,error:e.ownerStatus?e.message:
          entry?.outcome==='unknown'?'Result uncertain. Check Stripe and the audit log before retrying.':
          'Stripe could not complete the request. Check permissions and refresh.'};
      } finally {busy.delete(user.id);}
    }
  };
}
