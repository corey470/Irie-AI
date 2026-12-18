import test from 'node:test';
import assert from 'node:assert/strict';
import {activityReport,recordVisit} from './betaActivity.js';
import {firstCustomerCampaign} from '../shared/signupCampaign.js';

const now=Date.parse('2026-12-16T16:00:00Z');
const hour=3600000;
const at=h=>new Date(now-h*hour).toISOString();
const user=(id,h)=>({id,createdAt:at(h),name:'Owner '+id,email:id+'@example.org'});
const build=(userId,project,h,kind='website')=>({userId,kind:'build',at:at(h),detail:{project,kind}});
test('visits group by Eastern day and only qualify after 24 hours, even inside the write cooldown',()=>{
  const customer=user('one',24);
  let saves=0;
  for (const ago of [24*hour,24*hour-10,1000])recordVisit(customer,()=>saves++,now-ago);
  assert.equal(saves,2);
  assert(!customer.returnedToProjects);
  recordVisit(customer,()=>saves++,now);
  recordVisit(customer,()=>saves++,now+1000);
  assert.equal(saves,3);
  assert.equal(customer.workspaceActivity.firstReturnAt,now);
  assert.equal(customer.workspaceActivity.days,2);
  recordVisit(customer,()=>saves++,now+24*hour);
  assert.equal(customer.workspaceActivity.days,3);
  assert.equal(customer.workspaceActivity.firstReturnAt,now);
});
test('report distinguishes rebuilds, agents, draft-only accounts, deleted projects, test users and eligible returns',()=>{
  const users=[user('one',72),user('two',2),user('three',48),user('qa',100)];
  users[0].returnedToProjects=true;
  users[0].password='private';
  users[3].email='qa@example.INVALID';
  const db={users,events:[build('one','a',8),build('one','a',18),build('one','deleted',12,'both'),
    build('qa','q',2),build('three','agent',8,'agent'),{kind:'duplicate',userId:'two'}],
    projects:[{userId:'one',kind:'website',shareToken:'private',site:{text:'private'}},
      {userId:'two',kind:'website',shareToken:'private',site:{example:true}}]};
  const report=activityReport(db,{},now);
  assert.deepEqual(report.totals,{accounts:3,eligible:2,returned:1,built:1,websites:2,builds:3});
  assert(!JSON.stringify(report).includes('private'));
  assert.equal(report.rows[0].drafts,1);
  assert.equal(report.rows[0].shares,0);
  const row=activityReport(db,{filter:'returned'},now).rows[0];
  assert.equal(row.firstReturn,null);
  assert.equal(row.shares,1);
  assert.equal(row.firstBuild,now-18*hour);
  assert.equal(row.lastBuild,now-8*hour);
  assert.equal(activityReport(db,{filter:'built'},now).count,1);
  assert.equal(activityReport(db,{filter:'waiting'},now).count,2);
  assert.equal(activityReport(db,{search:'ONE@'},now).count,1);
  assert.equal(activityReport(db,{search:'owner tw'},now).count,1);
});
test('period covers signup dates in Eastern time, retains lifetime progress and clamps pagination',()=>{
  const users=Array.from({length:24},(_,i)=>user('person'+i,i));
  users.push({...user('boundary',0),createdAt:'2026-12-10T05:00:00Z'},
    {...user('earlier',0),createdAt:'2026-12-10T04:59:59Z'});
  const db={users,projects:[],events:[build('boundary','a',0)]};
  const result=activityReport(db,{days:7,page:500},now);
  assert.equal(result.count,25);
  assert.equal(result.page,2);
  assert.equal(result.rows.length,5);
  assert.equal(activityReport(db,{days:7,sort:'websites'},now).rows[0].name,'Owner boundary');
  assert.equal(activityReport(db,{days:30},now).count,26);
});

test('campaign totals count invited signups and first sites while keeping test accounts separate',()=>{
  const campaign=firstCustomerCampaign.id;
  const users=[user('invited',4),user('waiting',5),user('direct',6),{...user('test',7),email:'test@example.invalid'}];
  const signup=(userId,value)=>({userId,kind:'signup',at:at(3),detail:{entry:'quick',campaign:value}});
  const db={users,projects:[],events:[signup('invited',campaign),signup('waiting',campaign),signup('test',campaign),
    signup('direct','unrecognized'),build('invited','a',2,'both'),build('invited','a',1,'both'),build('waiting','agent',1,'agent')]};
  const report=activityReport(db,{campaign},now);
  assert.deepEqual(report.totals,{accounts:2,eligible:0,returned:0,built:1,websites:1,builds:2});
  assert.equal(report.rows[0].campaign,campaign);
  assert.equal(report.rows[0].firstBuild,now-2*hour);
  assert.deepEqual(activityReport(db,{campaign,filter:'waiting'},now).rows.map(row=>row.id),['waiting']);
  assert.deepEqual(activityReport(db,{campaign,filter:'test'},now).rows.map(row=>row.id),['test']);
  assert.equal(activityReport(db,{},now).totals.accounts,3);
});
