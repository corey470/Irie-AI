import assert from 'node:assert/strict';
import test from 'node:test';
import {changeAccess,memberState,systemState,ownerReport} from './ownerControls.js';
import {activePlan,paidPlan} from './entitlements.js';
import {freeBeta} from './freeBeta.js';
import {activityReport} from './betaActivity.js';

const now=Date.now(),day=86400000;
const live=process.env.IRIE_STRIPE_LIVE==='1';
const actor='owner@example.invalid';
function fixture(){
  const u={id:'demo',email:'customer@example.org',credits:40,createdAt:new Date(now-day).toISOString()};
  const db={users:[u],events:[],projects:[{userId:u.id,kind:'website',shareToken:'private',site:{text:'private'}}],
    sessions:[{userId:u.id},{userId:'other'}]};
  const edit=(action,value,revision=memberState(u,now).revision,save=()=>{})=>
    changeAccess(db,{action,member:u.id,reason:'Account review',value,revision},actor,now,save);
  return {u,db,edit};
}

test('membership extensions respect paid time, environment and beta locks without changing Stripe or enabling AI',()=>{
  const {u,edit}=fixture();
  assert.equal(edit('extend',30).status,400);
  u.billing={live,subscription:'private',plan:'plus',paidUntil:now+day};
  const original=JSON.stringify(u.billing);
  const rev=memberState(u,now).revision;
  assert.equal(edit('extend',300).status,400);
  assert(edit('extend',30,rev).ok);
  assert.equal(edit('extend',30,rev).status,409);
  assert(edit('extend',7).ok);
  assert.equal(u.access.extension.until,now+38*day);
  assert.equal(JSON.stringify(u.billing),original);
  assert.equal(paidPlan(u,now+day),'free');
  assert.equal(activePlan(u,now+day),freeBeta?'free':'plus');
  assert.equal(activePlan(u,now+38*day),'free');
  u.access.extension.live=!live;
  assert.equal(activePlan(u,now+day),'free');
  u.access.extension.live=live;
  assert(edit('endExtension').ok);
  assert.equal(activePlan(u,now+day),'free');
  assert.equal(activePlan(u,now),freeBeta?'free':'plus');
});

test('review, suspension and reversal preserve other users, prevent replay and keep links revoked',()=>{
  const {u,db,edit}=fixture();
  assert.equal(edit('enableBilling').status,400);
  assert.equal(edit('enableAI').status,400);
  assert.equal(edit('suspend',null,undefined,()=>{throw Error('write failed');}).status,503);
  assert.equal(db.projects[0].shareToken,'private');
  assert.equal(db.sessions.length,2);
  assert.equal(db.ownerAudit.length,0);
  const rev=memberState(u,now).revision;
  assert(edit('flag').ok);
  assert.equal(edit('suspend',null,rev).status,409);
  assert.equal(activityReport(db,{filter:'review'},now).count,1);
  assert(edit('suspend').ok);
  assert.equal(activityReport(db,{filter:'suspended'},now).count,1);
  assert.deepEqual(db.sessions,[{userId:'other'}]);
  assert(edit('restore').ok);
  assert.equal(db.projects[0].shareToken,null);
  assert.equal(db.ownerAudit[1].links,1);
  assert.equal(db.ownerAudit[1].sessions,1);
  assert.equal(db.ownerAudit[1].actor,actor);
  assert(edit('clear').ok);
  assert.equal(activityReport(db,{filter:'review'},now).count,0);
  const before=memberState(u,now).revision;
  const result=edit('credits',25);
  if(freeBeta){
    assert(result.ok);
    assert.equal(u.credits,65);
    assert.equal(edit('credits',25,before).status,409);
  } else assert.equal(result.status,400);
});

test('payment review and log do not include customer secrets or confuse unpaid subscriptions with beta accounts',()=>{
  const {u,db,edit}=fixture();
  assert.equal(memberState(u,now).payment,'No payment due');
  u.billing={customer:'private',subscription:'private',orders:{private:true},live,status:'unpaid',lastPaidPlan:'starter'};
  assert.equal(activityReport(db,{filter:'payment'},now).count,1);
  assert(edit('extend',7).ok);
  const full=ownerReport(db,activityReport(db,{},now),{});
  assert.equal(full.rows[0].access.payment,'Needs review');
  assert.equal(full.rows[0].history.length,1);
  assert(!JSON.stringify(full).includes('private'));
  const toggle={action:'pauseSignup',member:null,revision:0,reason:'Spam review'};
  assert.equal(changeAccess(db,{...toggle,reason:''},actor,now,()=>{}).status,400);
  assert(changeAccess(db,toggle,actor,now,()=>{}).ok);
  assert(systemState(db).signupPaused);
  assert.equal(changeAccess(db,toggle,actor,now,()=>{}).status,409);
  assert.equal(changeAccess(db,{...toggle,action:'resumeSignup',member:u.id},actor,now,()=>{}).status,400);
});
