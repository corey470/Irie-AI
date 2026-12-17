import {createHash} from 'node:crypto';
import {freeBeta} from './freeBeta.js';
import {plans,activePlan,accrue} from './entitlements.js';

const day=86400000;
const live=()=>process.env.IRIE_STRIPE_LIVE==='1';
const version=data=>createHash('sha256').update(JSON.stringify(data)).digest('hex');
const isPlan=value=>Object.hasOwn(plans,value);
const actions={
  flag:['flagged',true],clear:['flagged',false],
  suspend:['suspended',true],restore:['suspended',false],
  blockShares:['sharesBlocked',true],allowShares:['sharesBlocked',false],
  blockBuilds:['buildsBlocked',true],allowBuilds:['buildsBlocked',false],
};
const switches={
  pauseSignup:['signupPaused',true],resumeSignup:['signupPaused',false],
  pauseBuilds:['buildsPaused',true],resumeBuilds:['buildsPaused',false],
};

export function systemState(db) {
  const s=db.ownerSettings || {};
  return {freeBeta,signupPaused:!!s.signupPaused,buildsPaused:!!s.buildsPaused,revision:s.revision || 0};
}

// Only project billing facts we can substantiate from this environment's Stripe sync.
export function memberState(user,now) {
  const a=user.access || {};
  const b=user.billing?.live===live()?user.billing:null;
  const lastPlan=isPlan(b?.plan) && b.subscription && b.paidUntil>0?b.plan:b?.lastPaidPlan;
  const extension=a.extension?.live===live() && a.extension.until>now?a.extension:null;
  const paid=!!(b?.subscription && b.paidUntil>now && isPlan(b.plan));
  const issue=['past_due','unpaid','incomplete','paused'].includes(b?.status) ||
    (!!b?.subscription && !paid && !['trialing','canceled'].includes(b.status));
  const payment=b?.deferredUntil>now?'Deferred':issue?'Needs review':paid?'Paid':b?.status==='trialing'?'Trial':b?.ended?'Ended':
    b?.checkout?'Checkout started':user.billing && !b?'Other environment':'No payment due';
  // Preview the same monthly reset the customer's next request would receive.
  const copy={...user};
  accrue(copy,()=>{},now);
  const state={
    suspended:!!a.suspended,flagged:!!a.flagged,sharesBlocked:!!a.sharesBlocked,buildsBlocked:!!a.buildsBlocked,
    plan:activePlan(user,now),credits:copy.credits || 0,payment,issue,extension,
    extendPlan:isPlan(lastPlan)?lastPlan:null,
    billing:{linked:!!b?.customer,deferredUntil:b?.deferredUntil || null,paidUntil:b?.paidUntil || null,plan:b?.reportedPlan || lastPlan || null,
      interval:b?.reportedInterval || b?.interval || null,status:b?.status || null,
      cancelAtEnd:!!b?.cancelAtEnd,invoice:b?.invoice || null,synced:b?.synced || null}
  };
  return {...state,revision:version([a.revision || 0,state])};
}

export function ownerReport(db,report,query) {
  const audit=db.ownerAudit || [];
  const publicEntry=({operation,charge,subscription,reference,...details})=>details;
  const page=Math.max(1,Math.min(Number.isSafeInteger(query.logPage)?query.logPage:1,Math.ceil(audit.length/25)));
  const history=audit.slice(Math.max(0,audit.length-page*25),audit.length-(page-1)*25).reverse().map(publicEntry);
  for (const row of report.rows) {
    const user=db.users.find(u=>u.id===row.id);
    const billing=user.billing?.live===live()?user.billing:null;
    row.invoices=(billing?.recentInvoices || []).map(({at,status,currency,paid,due})=>({at,status,currency,paid,due}));
    row.creditOrders=Object.entries(billing?.orders || {}).filter(([id,o])=>o.plan==='credits' && user.purchases?.[id])
      .slice(-6).reverse().map(([,o])=>({at:Date.parse(o.acceptedAt),credits:o.credits,amount:o.amount,reversed:o.reversed || 0}));
    row.sites=db.projects.filter(p=>p.userId===row.id).map(p=>({
      name:typeof p.name==='string'?p.name.slice(0,120):'Untitled project',
      status:p.status==='published'?'Published':p.shareToken?'Shared':'Draft'
    }));
    row.history=[];
    for(let i=audit.length-1;i>=0 && row.history.length<5;i--)
      if(audit[i].member===row.id)row.history.push(publicEntry(audit[i]));
  }
  return {...report,system:systemState(db),history,logPage:page,logPages:Math.max(1,Math.ceil(audit.length/25))};
}

export function changeAccess(db,input,actor,now,save) {
  const {action,member,revision,value}=input || {};
  const reason=typeof input?.reason==='string'?input.reason.trim():'';
  const bad={status:400,error:'Choose an available action and give a reason (4–250 characters).'};
  const conflict={status:409,error:'This record changed. Close this dialog and refresh before trying again.'};
  if(typeof action!=='string' || reason.length<4 || reason.length>250)return bad;
  const global=Object.hasOwn(switches,action);
  const u=global?null:db.users.find(x=>x.id===member);
  if(global?member!==null:!u || typeof member!=='string')return bad;
  const current=global?systemState(db):memberState(u,now);
  if(revision!==current.revision)return conflict;
  const before=global?db.ownerSettings:u.access;
  const next={...before,revision:(before?.revision || 0)+1};
  const entry={at:now,actor,member,target:u?.email || 'All customers',action,reason};
  const toggle=global?switches[action]:Object.hasOwn(actions,action)?actions[action]:null;
  if(toggle){
    const [key,on]=toggle;
    if(current[key]===on)return conflict;
    next[key]=on;
  } else if(action==='extend'){
    if(!current.extendPlan || ![7,30,90].includes(value) || current.suspended)return bad;
    const until=Math.max(now,current.billing.paidUntil || 0,current.extension?.until || 0)+value*day;
    if(until>Math.max(now,current.billing.paidUntil || 0)+365*day)
      return {status:400,error:'Extensions are limited to one year beyond paid access.'};
    next.extension={plan:current.extendPlan,until,live:live()};
    entry.days=value;
    entry.until=until;
  } else if(action==='endExtension' && current.extension){
    entry.previousUntil=current.extension.until;
    delete next.extension;
  } else if(action==='credits' && freeBeta && !current.suspended && [10,25,50].includes(value)){
    entry.credits=value;
  } else if(action!=='signOut')return bad;

  const sessions=db.sessions;
  const links=[];
  const audit=db.ownerAudit ||= [];
  const oldCredits=u?.credits;
  if(global)db.ownerSettings=next;
  else {
    u.access=next;
    if(entry.credits)u.credits=(oldCredits || 0)+entry.credits;
    if(action==='suspend' || action==='signOut'){
      db.sessions=sessions.filter(s=>s.userId!==member);
      entry.sessions=sessions.length-db.sessions.length;
    }
    if(action==='suspend' || action==='blockShares'){
      for(const p of db.projects)if(p.userId===member && p.shareToken){
        links.push([p,p.shareToken,p.sharedAt,p.sharedDemo]);
        delete p.sharedDemo;
        p.shareToken=null;p.sharedAt=null;
      }
      entry.links=links.length;
    }
  }
  audit.push(entry);
  try {save();}
  catch {
    audit.pop();
    db.sessions=sessions;
    if(global)db.ownerSettings=before;
    else {u.access=before;u.credits=oldCredits;}
    for(const [p,token,at,demo] of links){p.shareToken=token;p.sharedAt=at;if(demo)p.sharedDemo=demo;}
    return {status:503,error:'Could not save. Refresh and try again.'};
  }
  return {ok:true};
}
