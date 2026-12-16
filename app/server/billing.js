import {liveClient,verifyCatalog} from './productionBilling.js';
import Stripe from 'stripe';
import { randomInt } from 'node:crypto';
import { plans, accrue, activePlan, publishedWithinLimit } from './entitlements.js';
import { db_, persistNow, addEvent } from './store.js';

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
  if (!b.subscription && (ended || subscription.id === b.ended)) return;
  const paid = match && subscription.items.data.length === 1 && item.quantity === 1 &&
    subscription.status === 'active' && !subscription.pause_collection && invoice?.status === 'paid' &&
    invoice.amount_paid > 0 && item.current_period_end > item.current_period_start;
  // A pending checkout does not reserve the account forever.
  if (!b.subscription && !paid) {
    if (ended && b.checkout) {
      delete b.checkout;
      delete b.selection;
      persistNow();
    }
    return;
  }
  // Stripe's portal can set cancel_at to the period boundary without setting
  // cancel_at_period_end. Never extend access beyond either date.
  const cancellation = Number.isSafeInteger(subscription.cancel_at) && subscription.cancel_at > 0
    ? subscription.cancel_at : null;
  const paidUntil = paid ? Math.min(item.current_period_end, cancellation ?? Infinity) * 1000 : 0;
  const previous = b.plan;
  user.billing = { customer:b.customer, live:b.live, subscription:ended ? null : subscription.id,
    ended:ended ? subscription.id : b.ended, plan:paid ? match.plan : 'free',
    interval:paid ? match.interval : null, periodStart:paid ? item.current_period_start*1000 : 0,
    paidUntil, cancelAtEnd:Boolean(!ended && (subscription.cancel_at_period_end || cancellation)) };
  user.plan = activePlan(user);
  accrue(user,addEvent);
  if (previous !== user.plan) addEvent(user.id,'plan',{plan:user.plan});
  const allowed = new Set(publishedWithinLimit(user,db_().projects));
  for (const p of db_().projects) {
    if (p.userId === user.id && p.status === 'published' && !allowed.has(p)) {
      p.status = 'draft';
      addEvent(user.id,'unpublish',{project:p.id,reason:'subscription'});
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
  const count=Number(session.metadata?.credits);
  const cost=creditCost(count);
  if (!cost || !session.id || user.purchases?.[session.id] || session.mode!=='payment' ||
    session.customer!==user.billing?.customer || session.livemode!==user.billing.live ||
    session.metadata?.irieUser!==user.id || session.payment_status!=='paid' ||
    session.currency!=='usd' || session.amount_subtotal!==cost || session.amount_total<cost) return;
  user.purchases ||= {};
  user.purchases[session.id]=count;
  user.credits+=count;
  addEvent(user.id,'credits',{amount:count,category:'Credit purchase'});
  persistNow();
}

export function portalOptions(customer, origin, configuration) {
  return {
    customer,
    return_url:origin+'/settings#billing',
    ...(configuration ? {configuration} : {}),
  };
}

export function billingRoutes(app, auth) {
  const live = process.env.IRIE_STRIPE_LIVE === '1';
  const sandboxKey = !live && process.env.IRIE_STRIPE_SANDBOX_KEY;
  const key = sandboxKey || process.env.STRIPE_SECRET_KEY || '';
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const origin = publicOrigin();
  const sandboxReady = !live && secret && origin &&
    (/^(sk|rk)_test_/.test(key) || (sandboxKey && !key.includes('_live_')));
  const client = live ? liveClient(process.env) : sandboxReady ? new Stripe(key,{timeout:10000,maxNetworkRetries:1}) : null;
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
      if (plan==='credits') {
        const credits=req.body.credits;
        const cost=creditCost(credits);
        if (!cost || activePlan(user)==='free') return res.status(400).json({error:'A paid plan is required for purchases of 50 to 10,000 credits.'});
        const session=await client.checkout.sessions.create({mode:'payment',customer:user.billing.customer,
          integration_identifier:identifier('irie_credits'),
          line_items:[{price_data:{currency:'usd',unit_amount:cost,product_data:{name:credits+' Irie AI credits'}},quantity:1}],
          metadata:{irieUser:user.id,credits:String(credits)},
          success_url:origin+'/settings?checkout=credits#billing',cancel_url:origin+'/settings?checkout=cancel#billing'});
        return res.json({url:session.url});
      }
      if (user.billing?.subscription) {
        const session=await client.billingPortal.sessions.create(
          portalOptions(user.billing.customer,origin,process.env.STRIPE_PORTAL_CONFIGURATION)
        );
        return res.json({url:session.url});
      }
      if (!Object.hasOwn(plans,plan) || !['monthly','yearly'].includes(interval) || !priceId(plan,interval))
        return res.status(400).json({error:'Choose an available subscription.'});
      const price=await client.prices.retrieve(priceId(plan,interval));
      if (price.livemode!==live || !price.active || matchPrice(price)?.plan !== plan) return res.status(409).json({error:'Price verification failed. Your account has not been charged.'});
      if (!user.billing?.customer) {
        const customer=await client.customers.create({email:user.email,metadata:{irieUser:user.id}},{idempotencyKey:'irie-customer-'+user.id});
        user.billing={customer:customer.id,live};
        persistNow();
      }
      const b=user.billing;
      if (b.checkout) {
        const previous=await client.checkout.sessions.retrieve(b.checkout);
        if (previous.status==='open') {
          if (b.selection===plan+interval) return res.json({url:previous.url});
          await client.checkout.sessions.expire(previous.id);
        } else if (previous.status==='complete') {
          return res.status(409).json({error:'Waiting for Stripe to confirm your subscription. Refresh billing shortly.'});
        }
      }
      const metadata={irieUser:user.id};
      const session=await client.checkout.sessions.create({mode:'subscription',customer:b.customer,
        integration_identifier:identifier('irie_subscription'),
        line_items:[{price:price.id,quantity:1}],metadata,subscription_data:{metadata},
        success_url:origin+'/settings?checkout=success#billing',cancel_url:origin+'/settings?checkout=cancel#billing'});
      b.checkout=session.id;
      b.selection=plan+interval;
      persistNow();
      return res.json({url:session.url});
    } catch {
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
    let id;
    if (['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(event.type) && obj.payment_status==='paid') id=obj.subscription;
    if (['invoice.paid','invoice.payment_failed','invoice.payment_action_required'].includes(event.type))
      id=obj.parent?.subscription_details?.subscription || obj.subscription;
    if (event.type.startsWith('customer.subscription.')) id=obj.id;
    const user=db_().users.find(u=>u.billing?.customer && u.billing.customer===obj.customer && u.billing.live===live);
    if (user && obj.mode==='payment' && ['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(event.type)) {
      try {settleCredits(user,obj);return res.sendStatus(200);}
      catch {return res.sendStatus(503);}
    }
    if (!id || !user) return res.sendStatus(200);
    // Serialize per account and reconcile with Stripe's current view even on late deliveries.
    const task=(pending.get(user.id) || Promise.resolve()).catch(()=>{}).then(async()=>{
      const sub=await client.subscriptions.retrieve(id,{expand:['latest_invoice']});
      if (sub.metadata?.irieUser===user.id) applySubscription(user,sub);
    });
    pending.set(user.id,task);
    try {await task;res.sendStatus(200);}
    catch {res.sendStatus(503);}
    finally {if (pending.get(user.id)===task) pending.delete(user.id);}
  });
}
