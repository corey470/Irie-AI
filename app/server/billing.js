import {checkoutVersion} from '../shared/checkout.js';
import {acceptedOrder,eligibleCustomer,sandboxTax,serviceAddress} from './usCheckout.js';
import {liveClient,verifyCatalog,refundEvents} from './productionBilling.js';
import Stripe from 'stripe';
import { randomInt } from 'node:crypto';
import { plans, accrue, activePlan, paidPlan, publishedWithinLimit } from './entitlements.js';
import { db_, persistNow, addEvent } from './store.js';
import { freeBeta } from './freeBeta.js';

export function publicOrigin() {
  try {
    const url = new URL(process.env.IRIE_PUBLIC_ORIGIN);
    if (url.protocol === 'https:' && !url.username && !url.password) return url.origin;
  } catch {}
  return '';
}

function priceId(plan, interval) {
  return process.env['STRIPE_PRICE_'+plan.toUpperCase()+'_'+interval.toUpperCase()];
}

export function matchPrice(price) {
  if (!price?.id || price.currency !== 'usd' || price.recurring?.interval_count !== 1) return null;
  const interval = {month:'monthly',year:'yearly'}[price.recurring.interval];
  for (const [plan,spec] of Object.entries(plans)) {
    if (interval && priceId(plan,interval) === price.id && price.unit_amount === spec[interval]) return {plan,interval};
  }
  return null;
}

export function applySubscription(user, subscription) {
  const b = user.billing;
  if (b?.customer !== subscription.customer || b.live !== subscription.livemode) return;
  if (b.subscription && b.subscription !== subscription.id) return;
  const invoice = subscription.latest_invoice;
  const item = subscription.items?.data?.[0];
  const match = matchPrice(item?.price);
  const ended = ['canceled','incomplete_expired'].includes(subscription.status);
  if (!b.subscription && subscription.id===b.ended) return;
  if (!b.subscription && ended && b.pendingSubscription!==subscription.id) return;
  const paid = match && subscription.items.data.length === 1 && item.quantity === 1 &&
    subscription.status === 'active' && !subscription.pause_collection && invoice?.status === 'paid' &&
    invoice.amount_paid > 0 && item.current_period_end > item.current_period_start;
  // Keep payment evidence independently from the entitlement. A failed first
  // invoice needs attention even when there is no paid subscription to grant.
  const synced=Date.now();
  const snapshot={
    status:subscription.status,synced,reportedPlan:match?.plan,reportedInterval:match?.interval,
    invoice:invoice && typeof invoice==='object'?{
      status:invoice.status,currency:invoice.currency,paid:invoice.amount_paid,
      due:invoice.amount_remaining,paidAt:invoice.status_transitions?.paid_at*1000 || null,
    }:null,
  };
  if(snapshot.invoice && invoice.id){
    const recent=(b.recentInvoices || []).filter(item=>item.id!==invoice.id);
    snapshot.recentInvoices=[{id:invoice.id,at:invoice.created*1000 || synced,...snapshot.invoice},...recent].slice(0,6);
  } else snapshot.recentInvoices=b.recentInvoices;
  // A pending checkout does not reserve the account forever.
  if (!b.subscription && !paid) {
    if (b.checkout) {
      Object.assign(b,snapshot);
      if(ended){
        delete b.checkout;
        delete b.pendingSubscription;
        b.ended=subscription.id;
      } else b.pendingSubscription=subscription.id;
      persistNow();
    }
    return;
  }
  // Stripe's portal can set cancel_at to the period boundary without setting
  // cancel_at_period_end. Never extend access beyond either date.
  const cancellation = Number.isSafeInteger(subscription.cancel_at) && subscription.cancel_at > 0
    ? subscription.cancel_at : null;
  const paidUntil = paid ? Math.min(item.current_period_end, cancellation ?? Infinity) * 1000 : 0;
  // Moving the renewal starts a zero-dollar Stripe trial immediately.
  // Retain only the previously verified plan for that same subscription.
  const deferred=match && b.subscription===subscription.id && b.plan===match.plan &&
    (b.paidUntil>Date.now() || b.deferredUntil>Date.now()) && subscription.status==='trialing' &&
    !subscription.pause_collection && subscription.items.data.length===1 && item.quantity===1 &&
    subscription.trial_end===Number(subscription.metadata?.irieDeferredUntil) &&
    subscription.trial_end===item.current_period_end && subscription.trial_end*1000<=b.paidUntil+90*86400000;
  const previous = b.plan;
  user.billing = {
    ...snapshot,
    lastPaidPlan:paid?match.plan:(b.lastPaidPlan || (b.paidUntil && b.subscription?b.plan:null)),
    orders:b.orders, creditCheckout:b.creditCheckout, customer:b.customer, live:b.live, subscription:ended ? null : subscription.id,
    ended:ended ? subscription.id : b.ended, plan:paid || deferred ? match.plan : 'free',
    deferredUntil:deferred?Math.min(subscription.trial_end,cancellation ?? Infinity)*1000:0,
    interval:paid ? match.interval : null, periodStart:paid ? item.current_period_start*1000 : 0,
    paidUntil:deferred?Math.min(b.paidUntil,(cancellation ?? Infinity)*1000):paidUntil, cancelAtEnd:Boolean(!ended && (subscription.cancel_at_period_end || cancellation)) };
  user.plan = activePlan(user);
  accrue(user,addEvent);
  if (previous !== user.plan) addEvent(user.id,'plan',{plan:user.plan});
  if (!freeBeta) {
    const allowed = new Set(publishedWithinLimit(user,db_().projects));
    for (const p of db_().projects) {
      if (p.userId === user.id && p.status === 'published' && !allowed.has(p)) {
        p.status = 'draft';
        addEvent(user.id,'unpublish',{project:p.id,reason:'subscription'});
      }
    }
  }
  persistNow();
}

const identifier = label => label+'_'+Array.from({length:8},()=>String.fromCharCode(97+randomInt(26))).join('');

export function creditCost(count) {
  if (!Number.isInteger(count) || count<50 || count>10000) return null;
  return count * (count>=1000 ? 5 : 8);
}

export function settleCredits(user,session) {
  const order=user.billing?.orders?.[session.id];
  if (session.metadata?.policy && (order?.policy!==session.metadata.policy ||
      order?.credits!==Number(session.metadata.credits) || (session.metadata.testTax==='yes' && session.automatic_tax?.status!=='complete'))) return;
  const count=Number(session.metadata?.credits);
  const cost=creditCost(count);
  if (!cost || !session.id || user.purchases?.[session.id] || session.mode!=='payment' ||
    session.customer!==user.billing?.customer || session.livemode!==user.billing.live ||
    session.metadata?.irieUser!==user.id || session.payment_status!=='paid' ||
    session.currency!=='usd' || session.amount_subtotal!==cost || session.amount_total<cost) return;
  user.purchases ||= {};
  user.purchases[session.id]=count;
  if (order) order.remaining=count;
  user.credits+=count;
  addEvent(user.id,'credits',{amount:count,category:'Credit purchase'});
  if (order) reconcileCreditBalance(user,order,session.amount_total);
  persistNow();
}

// Multiple refunds can arrive before the paid event, out of order, or more than once.
// Reverse whole unused credits from this purchase only, including tax in both totals.
function reconcileCreditBalance(user,order,total) {
  if (!Number.isInteger(order.remaining)) return;
  const refunded=Object.values(order.refunds || {}).reduce((sum,r)=>sum+r.amount,0);
  const target=Math.floor(order.credits*Math.min(total,refunded)/total);
  const previous=order.reversed || 0;
  const change=Math.min(order.remaining,target-previous);
  if (!change) return;
  order.remaining-=change;
  order.reversed=previous+change;
  user.credits-=change;
  addEvent(user.id,'credits',{amount:-change,category:change>0?'Credit refund':'Failed refund restored'});
}

export function recordCreditRefund(user,session,refund) {
  const b=user.billing;
  const order=b?.orders?.[session.id];
  if (!order || order.plan!=='credits' || session.mode!=='payment' || session.customer!==b.customer ||
      session.livemode!==b.live || refund.livemode!==b.live || session.metadata?.irieUser!==user.id ||
      session.metadata.policy!==order.policy || Number(session.metadata.credits)!==order.credits ||
      !refund.payment_intent || session.payment_intent!==refund.payment_intent ||
      session.currency!=='usd' || refund.currency!=='usd' || session.amount_subtotal!==creditCost(order.credits) ||
      !Number.isSafeInteger(session.amount_total) || session.amount_total<session.amount_subtotal ||
      !Number.isSafeInteger(refund.amount) || refund.amount<=0 || refund.amount>session.amount_total ||
      !/^re_[a-zA-Z0-9]+$/.test(refund.id) || !['succeeded','failed','canceled'].includes(refund.status)) return;
  order.refunds ||= {};
  const prior=order.refunds[refund.id];
  // Failure or cancellation is terminal even if a stale success arrives later.
  if (prior && (prior.status!=='succeeded' || refund.status===prior.status)) return;
  order.refunds[refund.id]={status:refund.status,amount:refund.status==='succeeded'?refund.amount:0};
  reconcileCreditBalance(user,order,session.amount_total);
  persistNow();
}

export function portalOptions(customer, origin, configuration) {
  return {
    customer,
    return_url:origin+'/settings#billing',
    ...(configuration ? {configuration} : {}),
  };
}

export function billingRoutes(app, auth, testClient) {
  const live = process.env.IRIE_STRIPE_LIVE === '1';
  const sandboxKey = !live && process.env.IRIE_STRIPE_SANDBOX_KEY;
  const key = sandboxKey || process.env.STRIPE_SECRET_KEY || '';
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const origin = publicOrigin();
  const sandboxReady = !live && secret && origin &&
    (/^(sk|rk)_test_/.test(key) || (sandboxKey && !key.includes('_live_')));
  const client = live ? liveClient(process.env) : sandboxReady ? testClient ?? new Stripe(key,{timeout:10000,maxNetworkRetries:1}) : null;
  // Coalesce reads but retry on a later request if Stripe cannot verify configuration.
  let validUntil=0, checking;
  async function ready() {
    if (!client || !live) return Boolean(client);
    if (Date.now()<validUntil) return true;
    checking ??= verifyCatalog(client,process.env)
      .then(()=>{ validUntil=Date.now()+60000; return true; })
      .catch(()=>false).finally(()=>{ checking=undefined; });
    return checking;
  }
  const tax=sandboxTax(process.env);
  const inFlight = new Set();
  const pending = new Map();

  app.get('/api/billing',auth,async(req,res)=>{
    const enabled=await ready();
    const b = req.user.billing;
    res.json({enabled,live,managed:Boolean(b?.subscription),cancelAtEnd:b?.cancelAtEnd,
      prices:Object.fromEntries(Object.keys(plans).map(plan=>[plan,['monthly','yearly'].filter(i=>enabled && priceId(plan,i))]))});
  });
  app.post('/api/plan',auth,async(req,res)=>{
    const user=req.user;
    const {plan,interval='monthly'}=req.body || {};
    if (!await ready()) return res.status(503).json({error:'Billing is unavailable. Your plan has not changed.'});
    if (inFlight.has(user.id)) return res.status(409).json({error:'A billing request is already in progress.'});
    inFlight.add(user.id);
    try {
      if (user.billing && user.billing.live !== live) return res.status(409).json({error:'This account belongs to a different billing environment.'});
      const topUp=plan==='credits';
      if (plan==='portal' && user.billing?.subscription) {
        const portal=await client.billingPortal.sessions.create(
          portalOptions(user.billing.customer,origin,process.env.STRIPE_PORTAL_CONFIGURATION)
        );
        return res.json({url:portal.url});
      }
      const credits=req.body?.credits;
      if (topUp) {
        if (!creditCost(credits) || paidPlan(user)==='free')
          return res.status(400).json({error:'A paid plan is required for purchases of 50 to 10,000 credits.'});
      } else if (user.billing?.subscription || !Object.hasOwn(plans,plan) ||
          !['monthly','yearly'].includes(interval) || !priceId(plan,interval)) {
        return res.status(400).json({error:'Choose an available subscription.'});
      }
      const amount=topUp ? creditCost(credits) : plans[plan][interval];
      const address=acceptedOrder(req.body,amount);
      if (!address) return res.status(400).json({error:'Check your U.S. address, state and ZIP code, then confirm the current price and terms.'});
      if (!topUp) {
        const price=await client.prices.retrieve(priceId(plan,interval));
        const match=matchPrice(price);
        if (price.livemode!==live || !price.active || match?.plan!==plan || match.interval!==interval)
          return res.status(409).json({error:'Price verification failed. Your account has not been charged.'});
      }
      if (!user.billing?.customer) {
        const customer=await client.customers.create({email:user.email,metadata:{irieUser:user.id}},{idempotencyKey:'irie-customer-'+user.id});
        user.billing={customer:customer.id,live};
        persistNow();
      }
      const b=user.billing;
      const previousId=topUp ? b.creditCheckout : b.checkout;
      if (previousId) {
        const previous=await client.checkout.sessions.retrieve(previousId);
        if (previous.status==='open') await client.checkout.sessions.expire(previous.id);
        else if (!topUp && previous.status==='complete')
          return res.status(409).json({error:'Waiting for Stripe to confirm your subscription. Refresh billing shortly.'});
      }
      const saved=await client.customers.retrieve(b.customer);
      if (saved.deleted || saved.shipping || saved.metadata?.irieUser!==user.id || saved.livemode!==live)
        return res.status(409).json({error:'Contact billing support to check the address on your account.'});
      // A top-up must never silently move an existing subscription to another tax location.
      if (topUp && saved.address && JSON.stringify(address)!==JSON.stringify(serviceAddress(saved.address)))
        return res.status(409).json({error:'Use your subscription address or contact billing support to change it.'});
      const customer=await client.customers.update(b.customer,{address,...(tax?{tax:{validate_location:'immediately'}}:{})});
      if (!eligibleCustomer(customer,user.id)) return res.status(409).json({error:'Check your U.S. billing address.'});
      const metadata={irieUser:user.id,policy:checkoutVersion,testTax:tax?'yes':'no',...(topUp?{credits:String(credits)}:{})};
      const acceptedAt=new Date().toISOString();
      const session=await client.checkout.sessions.create({
        customer:b.customer,customer_update:{address:'never'},adaptive_pricing:{enabled:false},
        ...(tax?{automatic_tax:{enabled:true}}:{}),metadata,
        ...(topUp ? {
          mode:'payment',integration_identifier:identifier('irie_credits'),
          line_items:[{price_data:{currency:'usd',unit_amount:amount,...(tax?{tax_behavior:'exclusive'}:{}),
            product_data:{name:credits+' IRiE AI credits',...(tax?{tax_code:'txcd_10103001'}:{})}},quantity:1}],
        } : {
          mode:'subscription',integration_identifier:identifier('irie_subscription'),
          line_items:[{price:priceId(plan,interval),quantity:1}],subscription_data:{metadata},
        }),
        success_url:origin+'/settings?checkout='+(topUp?'credits':'success')+'#billing',
        cancel_url:origin+'/settings?checkout=cancel#billing',
      });
      b.orders ||= {};
      b.orders[session.id]={acceptedAt,policy:checkoutVersion,plan,amount,state:address.state,
        ...(topUp?{credits}:{interval})};
      b[topUp?'creditCheckout':'checkout']=session.id;
      persistNow();
      return res.json({url:session.url});
    } catch (error) {
      if (error.code==='customer_tax_location_invalid')
        return res.status(400).json({error:'Stripe could not verify your location. Check your address and ZIP code.'});
      return res.status(502).json({error:'Stripe could not open billing. Please try again.'});
    } finally {inFlight.delete(user.id);}
  });

  app.post('/api/billing/webhook',async(req,res)=>{
    if (!client) return res.sendStatus(503);
    let event;
    try {event=client.webhooks.constructEvent(req.body,req.get('stripe-signature'),secret);}
    catch {return res.sendStatus(400);}
    if (event.livemode!==live) return res.sendStatus(400);
    const obj=event.data.object;
    if (refundEvents.includes(event.type)) {
      if (!obj.payment_intent || obj.object!=='refund') return res.sendStatus(200);
      try {
        const result=await client.checkout.sessions.list({payment_intent:obj.payment_intent,limit:1});
        const session=result.data[0];
        const owner=session?.customer && db_().users.find(u=>u.billing?.customer===session.customer && u.billing.live===live);
        if (owner) recordCreditRefund(owner,session,{livemode:event.livemode,...obj});
        const entry=db_().ownerAudit?.find(a=>a.action==='refund' && a.charge===obj.charge &&
          (a.reference===obj.id || (a.operation && a.operation===obj.metadata?.irieOperation)) &&
          a.stripeMode===(live?'Live':'Sandbox'));
        if(entry && ['pending','unknown','requires_action'].includes(entry.outcome) &&
           ['succeeded','canceled','failed'].includes(obj.status) && obj.amount===entry.amount){
          entry.reference=obj.id;
          entry.outcome=obj.status;
          persistNow();
        }
        return res.sendStatus(200);
      } catch {return res.sendStatus(503);}
    }
    let id;
    if (['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(event.type) && obj.payment_status==='paid') id=obj.subscription;
    if (['invoice.paid','invoice.payment_failed','invoice.payment_action_required'].includes(event.type))
      id=obj.parent?.subscription_details?.subscription || obj.subscription;
    if (event.type.startsWith('customer.subscription.')) id=obj.id;
    const user=db_().users.find(u=>u.billing?.customer && u.billing.customer===obj.customer && u.billing.live===live);
    if (user && obj.mode==='payment' && ['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(event.type)) {
      try {
        if (obj.metadata?.policy && !eligibleCustomer(await client.customers.retrieve(obj.customer),user.id))
          return res.sendStatus(409);
        settleCredits(user,obj);
        return res.sendStatus(200);
      }
      catch {return res.sendStatus(503);}
    }
    if (!id || !user) return res.sendStatus(200);
    // Serialize per account and reconcile with Stripe's current view even on late deliveries.
    const task=(pending.get(user.id) || Promise.resolve()).catch(()=>{}).then(async()=>{
      const sub=await client.subscriptions.retrieve(id,{expand:['latest_invoice']});
      if (sub.metadata?.irieUser!==user.id) return;
      if (sub.metadata.policy && sub.status==='active') {
        if (!eligibleCustomer(await client.customers.retrieve(sub.customer),user.id) ||
            (sub.metadata.testTax==='yes' && sub.latest_invoice?.automatic_tax?.status!=='complete'))
          throw Error('Review subscription location and tax');
      }
      applySubscription(user,sub);
    });
    pending.set(user.id,task);
    try {await task;res.sendStatus(200);}
    catch {res.sendStatus(503);}
    finally {if (pending.get(user.id)===task) pending.delete(user.id);}
  });
}
