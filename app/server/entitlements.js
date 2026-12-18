import {freeBeta} from './freeBeta.js';

export const plans = {
  starter: {limit:1, credits:400, monthly:2000, yearly:19200},
  plus: {limit:5, credits:1000, monthly:4000, yearly:38400},
  pro: {limit:Infinity, credits:3000, monthly:10000, yearly:96000},
};

// Ignore legacy simulator grants. A return URL never proves payment.
export function paidPlan(user, now = Date.now()) {
  if (freeBeta) return 'free';
  const b = user?.billing;
  return b?.paidUntil > now && b.subscription && Object.hasOwn(plans,b.plan) &&
    b.live === (process.env.IRIE_STRIPE_LIVE === '1') ? b.plan : 'free';
}

// Owner extensions grant site access without changing Stripe or enabling paid AI.
export function activePlan(user,now=Date.now()) {
  const paid=paidPlan(user,now);
  if(freeBeta || paid!=='free')return paid;
  const b=user?.billing;
  if(b?.deferredUntil>now && b.subscription && b.live===(process.env.IRIE_STRIPE_LIVE==='1') &&
     Object.hasOwn(plans,b.plan))return b.plan;
  const grant=user?.access?.extension;
  return grant?.until>now && grant.live===(process.env.IRIE_STRIPE_LIVE==='1') &&
    Object.hasOwn(plans,grant.plan)?grant.plan:'free';
}

export function limitFor(user) {
  return plans[activePlan(user)]?.limit || 0;
}

export function publishedWithinLimit(user, projects) {
  return projects.filter(p => p.userId === user.id && p.status === 'published')
    .sort((a,b) => (a.publishedAt || '').localeCompare(b.publishedAt || '') || a.id.localeCompare(b.id))
    .slice(0, limitFor(user));
}

// Included credits reset at midnight UTC on the first. Preserve all other
// credits and remember usage through retries, upgrades and resubscriptions.
export function accrue(user, record, now = Date.now()) {
  if (freeBeta) return;
  const month = new Date(now).toISOString().slice(0,7);
  const allowance = plans[activePlan(user,now)]?.credits || 0;
  const previous = user.included;
  if (!previous && !allowance) return;
  const used = previous?.month===month ? previous.used : 0;
  const remaining = Math.max(0,allowance-used);
  const amount = remaining-(previous?.remaining || 0);
  user.included={month,used,remaining};
  if (amount) {
    user.credits+=amount;
    record(user.id,'allowance',{amount,month,plan:activePlan(user,now)});
  }
}
