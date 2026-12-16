import { freeBeta, paused } from './freeBeta.js';
import { activePlan } from './entitlements.js';
import { findUser, persistNow } from './store.js';

const off = { daily:0, monthly:0, falPerCall:0, falMonthly:0 };
const ceilings = {
  free: off,
  starter: { daily:10, monthly:100, falPerCall:100, falMonthly:500 },
  plus: { daily:30, monthly:300, falPerCall:300, falMonthly:1500 },
  pro: { daily:90, monthly:900, falPerCall:500, falMonthly:4000 },
};
const fields = Object.keys(off);
const denied = (status, code, message) => Object.assign(new Error(message), {status, code});

export function budget(user, now=Date.now()) {
  const plan = activePlan(user, now);
  const max = ceilings[plan];
  const day = new Date(now).toISOString().slice(0,10);
  const month = day.slice(0,7);
  const saved = user?.aiBudget;
  const limits = Object.fromEntries(fields.map(field => [field, Math.min(saved?.limits?.[field] || 0, max[field])]));
  const usage = {
    day, month,
    today: saved?.usage?.day === day ? saved.usage.today : 0,
    requests: saved?.usage?.month === month ? saved.usage.requests : 0,
    falCents: saved?.usage?.month === month ? saved.usage.falCents : 0,
  };
  return {plan, max, limits, usage};
}

function checkPlan(state) {
  if (state.plan === 'free') throw denied(402,'ai_plan','AI generation requires a paid plan. You can still build and edit templates for free.');
}

export function setBudget(user, input) {
  const state = budget(user);
  checkPlan(state);
  if (!input || Object.keys(input).length !== fields.length || fields.some(k =>
    !Object.hasOwn(input,k) || !Number.isSafeInteger(input[k]) || input[k]<0 || input[k]>state.max[k])) {
    throw denied(400,'ai_limits','Use whole request counts and cents within your plan limits.');
  }
  user.aiBudget = {limits:{...input}, usage:state.usage};
  persistNow();
  return budget(user);
}

export function requireAI(userId, cents=0) {
  const state = budget(findUser(userId));
  checkPlan(state);
  const {limits,usage} = state;
  if (!limits.daily || !limits.monthly) throw denied(403,'ai_off','Set daily and monthly AI limits in Settings before generating.');
  if (usage.today >= limits.daily || usage.requests >= limits.monthly)
    throw denied(429,'ai_cap','Your daily or monthly AI request limit is reached. Check Settings.');
  if (cents && (!limits.falPerCall || !limits.falMonthly))
    throw denied(403,'fal_off','Set both fal spending limits in Settings before generating.');
  if (cents > limits.falPerCall || (cents && usage.falCents+cents > limits.falMonthly))
    throw denied(429,'fal_cap','This estimate exceeds your per-request or remaining monthly fal limit.');
  return state;
}

// One writer owns the protected store. Recheck after any async work, then
// persist synchronously before dispatch. A timeout can still be billable.
export function reserveAI(userId, cents=0) {
  if (!Number.isSafeInteger(cents) || cents < 0) throw new Error('Invalid reservation');
  const {usage} = requireAI(userId,cents);
  usage.today++;
  usage.requests++;
  usage.falCents += cents;
  findUser(userId).aiBudget.usage = usage;
  persistNow();
}

function toCents(value) {
  if (typeof value !== 'string' || !/^\d{1,12}(?:\.\d{1,18})?$/.test(value)) throw Error();
  const [whole,fraction=''] = value.split('.');
  return Number(whole)*100 + Number(fraction.padEnd(2,'0').slice(0,2)) + Number(/[1-9]/.test(fraction.slice(2)));
}

export async function reserveFal(userId, endpoint, input, key, signal) {
  requireAI(userId,1);
  const timeout = AbortSignal.timeout(12000);
  let cents;
  try {
    const response = await fetch('https://api.fal.ai/v1/models/pricing/estimate?expand=account_pricing', {
      method:'POST', redirect:'error', signal:signal ? AbortSignal.any([timeout,signal]) : timeout,
      headers:{Authorization:'Key '+key,'Content-Type':'application/json','X-Fal-Store-IO':'0'},
      body:JSON.stringify({items:[{endpoint_id:endpoint,input}]}),
    });
    if (!response.ok) throw Error();
    const quote = await response.json();
    const item = quote.items?.[0];
    if (quote.currency !== 'USD' || quote.pricing !== 'account' || quote.status !== 'complete' ||
        quote.items.length !== 1 || item.endpoint_id !== endpoint || item.count !== 1 ||
        item.status !== 'complete' || item.error || item.warnings?.length) throw Error();
    cents = Math.max(1, ...[quote,item].flatMap(row => [toCents(row.cost_subtotal),toCents(row.cost_total)]));
  } catch {
    signal?.throwIfAborted();
    throw denied(422,'fal_quote','No complete fal price estimate was available. Generation was blocked.');
  }
  signal?.throwIfAborted();
  reserveAI(userId,cents);
  const user=findUser(userId);
  const month=user.aiBudget.usage.month;
  return reported=>{
    if (typeof reported !== 'number' || !Number.isFinite(reported) || reported<=0 || user.aiBudget.usage.month !== month) return;
    const actual=Math.ceil(reported*100);
    if (actual>cents) {
      user.aiBudget.usage.falCents+=actual-cents;
      persistNow();
    }
  };
}

function respond(res, error) {
  if (!error.status) throw error;
  return res.status(error.status).json({error:error.message,code:error.code});
}

export function aiRoutes(app, auth) {
  app.get('/api/ai-budget',auth,(req,res)=>res.json(budget(req.user)));
  app.put('/api/ai-budget',auth,(req,res)=>{
    try { res.json(setBudget(req.user, req.body)); } catch(error) { respond(res,error); }
  });
  const guard = (fal=false) => (req,res,next) => {
    if (freeBeta) return paused(res);
    try { requireAI(req.user.id,fal ? 1 : 0); } catch(error) { return respond(res,error); }
    next();
  };
  app.post(['/api/projects/:id/research','/api/operator/businesses/:id/research','/api/llm/test',
    '/api/tts/speak','/api/templates/design','/api/projects/:id/talk'],auth,guard());
  app.post('/api/projects/:id/media',auth,guard(true));
  app.post('/api/projects/:id/design-site',auth,(req,res,next)=>{
    const model=req.body?.model;
    if (model === 'irie-template') return next();
    guard(typeof model === 'string' && model.startsWith('fal:'))(req,res,next);
  });
  app.post('/api/projects/:id/redesign',auth,(req,res,next)=>{
    const {component,reviewer,model}=req.body || {};
    if (component === undefined ? !model : ['metrics','explore'].includes(reviewer)) return next();
    guard(reviewer==='fal')(req,res,next);
  });
}
