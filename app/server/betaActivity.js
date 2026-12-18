import {memberState} from './ownerControls.js';
import {recordReturn} from './freePreview.js';
import {signupCampaign} from '../shared/signupCampaign.js';

const dayMs=86400000;
const eastern=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'});
const day=ms=>eastern.format(ms);
const website=kind=>kind==='website' || kind==='both';
const iso=ms=>new Date(ms).toISOString();

// Keep only a rolling last visit, a day count and the first qualifying return.
// A dashboard refresh, public preview or background poll is not a visit.
export function recordVisit(user, save, now=Date.now()) {
  const joined=Date.parse(user.createdAt);
  if (!Number.isFinite(joined) || now<joined) return;
  const activity=user.workspaceActivity ||= {days:0};
  let firstReturn=false;
  recordReturn(user,()=>{ firstReturn=true; activity.firstReturnAt=now; },now);
  const today=day(now);
  if (!firstReturn && activity.lastDay===today && now-activity.lastAt<60000) return;
  if (today!==activity.lastDay) activity.days++;
  activity.lastDay=today;
  activity.lastAt=now;
  save();
}

export function activityReport({users,events,projects}, query={}, now=Date.now()) {
  const range=[7,30].includes(query.days) ? query.days : 0;
  const start=range ? iso(Date.parse(day(now)+'T00:00:00Z')-(range-1)*dayMs).slice(0,10) : '';
  const records=new Map();
  for (const u of users) {
    const joined=Date.parse(u.createdAt);
    if (!Number.isFinite(joined) || joined>now || day(joined)<start || !u.email || /\.invalid$/i.test(u.email)!==(query.filter==='test')) continue;
    const activity=u.workspaceActivity;
    records.set(u.id,{id:u.id,access:memberState(u,now),
      name:typeof u.name==='string'?u.name.slice(0,150):'',
      email:u.email, joined, eligible:now-joined>=dayMs, returned:!!u.returnedToProjects,
      firstReturn:activity?.firstReturnAt || null, lastVisit:activity?.lastAt || null,
      visitDays:activity?.days || 0, firstBuild:null,lastBuild:null, builds:0, websites:0,
      drafts:0, shares:0, quick:false, campaign:'',
    });
  }
  const seen=new Set();
  for (const {userId,kind,detail,at} of events) {
    const row=records.get(userId);
    if (!row) continue;
    if (kind==='signup') {
      row.quick=detail?.entry==='quick';
      row.campaign=signupCampaign(detail?.campaign);
    }
    if (kind!=='build' || !website(detail?.kind) || !detail.project) continue;
    const stamp=Date.parse(at);
    if (!Number.isFinite(stamp) || stamp<row.joined || stamp>now) continue;
    const key=userId+'/'+detail.project;
    if (!seen.has(key)) {seen.add(key);row.websites++;}
    row.builds++;
    row.firstBuild=Math.min(row.firstBuild ?? stamp,stamp);
    row.lastBuild=Math.max(row.lastBuild ?? stamp,stamp);
  }
  for (const project of projects) {
    const row=records.get(project.userId);
    if (!row || !website(project.kind)) continue;
    row.drafts++;
    if (project.shareToken && project.site && !project.site.example) row.shares++;
  }
  const campaign=signupCampaign(query.campaign);
  const rows=[...records.values()].filter(row=>!campaign || row.campaign===campaign);
  const totals={accounts:rows.length,built:0,eligible:0,returned:0,websites:0,builds:0};
  for (const row of rows) {
    if (row.websites) totals.built++;
    totals.websites+=row.websites;
    totals.builds+=row.builds;
    if (row.eligible) totals.eligible++;
    if (row.returned && row.eligible) totals.returned++;
  }
  const search=typeof query.search==='string'?query.search.trim().toLowerCase().slice(0,254):'';
  const matches=rows.filter(row=>{
    if (search && !(row.name+' '+row.email).toLowerCase().includes(search)) return false;
    switch(query.filter) {
      case 'review': return row.access.flagged || row.access.issue;
      case 'suspended': return row.access.suspended;
      case 'payment': return row.access.issue;
      case 'extended': return !!row.access.extension;
      case 'built': return row.websites>0;
      case 'waiting': return !row.websites;
      case 'returned': return row.returned && row.eligible;
      default: return true;
    }
  });
  const rank=row=>query.sort==='websites'?row.websites:query.sort==='active'?
    Math.max(row.lastVisit||0,row.lastBuild||0,row.joined):row.joined;
  matches.sort((a,b)=>rank(b)-rank(a) || b.joined-a.joined || a.email.localeCompare(b.email));
  const size=20;
  const pages=Math.max(1,Math.ceil(matches.length/size));
  const page=Number.isSafeInteger(query.page)?Math.max(1,Math.min(query.page,pages)):1;
  return {asOf:now,totals,count:matches.length,page,pages,rows:matches.slice((page-1)*size,page*size)};
}
