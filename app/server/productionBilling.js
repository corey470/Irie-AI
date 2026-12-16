import Stripe from 'stripe';
import {plans} from './entitlements.js';

export const refundEvents = ['refund.created','refund.updated','refund.failed'];
export const events = [
  ...refundEvents,
  'checkout.session.completed','checkout.session.async_payment_succeeded',
  'invoice.paid','invoice.payment_failed','invoice.payment_action_required',
  ...['created','updated','paused','resumed','deleted'].map(s=>'customer.subscription.'+s),
];

export const priceSlots = Object.entries(plans).flatMap(([plan,spec])=>
  ['month','year'].map(interval=>({
    name:('STRIPE_PRICE_'+plan+'_'+interval+'ly').toUpperCase(),
    plan, interval, amount:spec[interval+'ly'],
  })));

export function productionIssues(env) {
  const issues=[];
  let origin;
  try { origin = new URL(env.IRIE_PUBLIC_ORIGIN); } catch {}
  if (!origin || origin.protocol!=='https:' || origin.origin!==env.IRIE_PUBLIC_ORIGIN ||
      !origin.hostname.includes('.') || /^(?:stage|staging|test|dev|localhost)[.-]/i.test(origin.hostname))
    issues.push('Production HTTPS origin');
  if (!/^acct_[a-zA-Z0-9]+$/.test(env.IRIE_STRIPE_ACCOUNT_ID)) issues.push('Expected Stripe account');
  if (!/^rk_live_\w+$/.test(env.STRIPE_SECRET_KEY) || env.IRIE_STRIPE_SANDBOX_KEY) issues.push('Restricted live credential');
  if (!/^whsec_\w+$/.test(env.STRIPE_WEBHOOK_SECRET)) issues.push('Endpoint signing secret');
  if (!/^bpc_\w+$/.test(env.STRIPE_PORTAL_CONFIGURATION)) issues.push('Dedicated portal');
  const ids = priceSlots.map(s=>env[s.name]);
  if (new Set(ids).size!==ids.length || ids.some(id=>!/^price_\w+$/.test(id))) issues.push('Six distinct prices');
  return issues;
}

function requireCheck(ok,label) {
  if (!ok) throw new Error(label);
}

export function liveClient(env) {
  if (productionIssues(env).length) return null;
  return new Stripe(env.STRIPE_SECRET_KEY,{
    stripeAccount:env.IRIE_STRIPE_ACCOUNT_ID, timeout:10000, maxNetworkRetries:1,
  });
}

// Use only the runtime key's read permissions. Never create a checkout to test configuration.
export async function verifyCatalog(client,env) {
  const prices=await Promise.all(priceSlots.map(s=>client.prices.retrieve(env[s.name])));
  const products=new Map();
  for (const [i,p] of prices.entries()) {
    const slot=priceSlots[i];
    requireCheck(p.id===env[slot.name] && p.active && p.livemode && p.currency==='usd' &&
      p.unit_amount===slot.amount && p.recurring?.interval===slot.interval &&
      p.recurring.interval_count===1 && p.recurring.usage_type==='licensed' &&
      !p.transform_quantity && typeof p.product==='string',slot.name);
    const group=products.get(p.product) ?? {plan:slot.plan,prices:new Set()};
    requireCheck(group.plan===slot.plan,'Product mapping');
    group.prices.add(p.id);
    products.set(p.product,group);
  }
  const portal=await client.billingPortal.configurations.retrieve(env.STRIPE_PORTAL_CONFIGURATION,
    {expand:['features.subscription_update.products']});
  const f=portal.features, update=f.subscription_update;
  requireCheck(portal.active && portal.livemode && portal.id===env.STRIPE_PORTAL_CONFIGURATION &&
    portal.default_return_url===env.IRIE_PUBLIC_ORIGIN+'/settings#billing' &&
    (!f.customer_update?.enabled || !f.customer_update.allowed_updates?.some(k=>k==='address'||k==='shipping')) &&
    f.subscription_cancel?.enabled && f.subscription_cancel.mode==='at_period_end' &&
    f.invoice_history?.enabled && f.payment_method_update?.enabled &&
    update?.enabled && update.proration_behavior==='always_invoice' &&
    update.default_allowed_updates?.length===1 && update.default_allowed_updates[0]==='price',
    'Portal settings');
  const actual=update.products;
  requireCheck(products.size===3 && actual?.length===3 && new Set(actual.map(p=>p.product)).size===3 &&
    actual.every(p=>p.prices.length===2 && new Set(p.prices).size===2 &&
      p.prices.every(id=>products.get(p.product)?.prices.has(id))), 'Portal catalog');
}

// Use an independent, short-lived read credential for operator checks only.
export async function verifyAccount(audit,env) {
  const account=await audit.accounts.retrieve();
  requireCheck(account.id===env.IRIE_STRIPE_ACCOUNT_ID,'Account mismatch');
  requireCheck(account.details_submitted && account.charges_enabled && account.payouts_enabled &&
    !account.requirements?.disabled_reason && !account.requirements?.past_due?.length &&
    !account.requirements?.currently_due?.length,'Activation and payouts');
  const hook=await audit.webhookEndpoints.retrieve(env.IRIE_STRIPE_WEBHOOK_ID);
  requireCheck(hook.livemode && hook.status==='enabled' && hook.api_version===Stripe.API_VERSION &&
    hook.url===env.IRIE_PUBLIC_ORIGIN+'/api/billing/webhook' &&
    events.every(name=>hook.enabled_events.includes(name)), 'Webhook configuration');
}
