import { publicOrigin } from './billing.js';
import { db_, findUser, persistNow } from './store.js';
import { inboxReplyContact, inboxStatus, miaInboxPath } from '../shared/miaInbox.js';
import { visitorRequestTypes } from '../shared/visitorRequests.js';

const delayByAttempt = [60_000, 300_000, 900_000, 3_600_000];
const maxAge = 12 * 60 * 60_000;
const ownerWindow = 15 * 60_000;
let running = false;
let wakeup = null;

export function newMiaOwnerAlert(now) {
  return { attempts:0, nextAt:now };
}

export function miaOwnerEmail({ to, from, origin, projectId, request }) {
  const label = visitorRequestTypes[request.type].label.toLowerCase();
  const link = origin + miaInboxPath(projectId,request.id);
  return {
    from, to:[to], subject:'New '+label+' in your Mia inbox',
    text:'Mia saved a new '+label+' for your project. Open the request to see the details and reply.\n\n'+link,
  };
}

function mailConfig() {
  const origin = publicOrigin();
  const { RESEND_API_KEY:key, IRIE_RECOVERY_FROM:from } = process.env;
  return key && from && origin ? {key,from,origin} : null;
}

async function deliver({project,request,config}, now) {
  const alert = request.ownerAlert;
  const owner = findUser(project.userId);
  const address = inboxReplyContact(owner?.email);
  if (alert.attempts >= delayByAttempt.length || request.savedAt + maxAge <= now ||
      inboxStatus(request) !== 'new' || !owner || owner.access?.suspended || owner.access?.sharesBlocked ||
      address?.channel !== 'email' || /\.(?:invalid|test|example|localhost)$/i.test(address.address)) {
    alert.nextAt = null;
    persistNow();
    return;
  }

  const recent = (owner.miaAlertTimes || []).filter(time => time > now - ownerWindow);
  if (recent.length >= 10) {
    alert.nextAt = recent[0] + ownerWindow;
    persistNow();
    return;
  }

  // Persist the attempt before sending. A restart can retry with the same provider key.
  owner.miaAlertTimes = [...recent,now];
  alert.nextAt = now + delayByAttempt[alert.attempts++];
  persistNow();

  try {
    const response = await fetch('https://api.resend.com/emails',{
      method:'POST', redirect:'error', signal:AbortSignal.timeout(10_000),
      headers:{
        authorization:'Bearer '+config.key, 'content-type':'application/json',
        'Idempotency-Key':'mia-owner-request/'+project.id+'/'+request.id,
      },
      body:JSON.stringify(miaOwnerEmail({...config,to:address.address,projectId:project.id,request})),
    });
    if (response.ok) {
      const {id} = await response.json();
      if (typeof id !== 'string' || !id) return;
      alert.providerId=id;
      alert.acceptedAt=Date.now();
      alert.nextAt=null;
    } else if (response.status<500 && ![408,409,429].includes(response.status)) {
      alert.nextAt=null;
      alert.failedAt=Date.now();
    }
    persistNow();
  } catch {
    // Leave the persisted retry in place. Visitor confirmation does not depend on email.
  }
}

export async function processMiaOwnerAlerts(now = Date.now()) {
  const config = mailConfig();
  if (!config || running) return;
  running = true;
  try {
    const pending = db_().projects.flatMap(project => (project.miaMessages || [])
      .filter(request => Number.isFinite(request.ownerAlert?.nextAt) && request.ownerAlert.nextAt <= now)
      .map(request => ({project,request,config})));
    pending.sort((a,b)=>a.request.savedAt-b.request.savedAt);
    for (const job of pending.slice(0,12)) {
      const current = job.project.miaMessages?.find(message => message.id === job.request.id);
      if (current && db_().projects.includes(job.project)) await deliver({...job,request:current},Date.now());
    }
  } finally {
    running = false;
  }
}

export function wakeMiaOwnerAlerts() {
  if (wakeup || !mailConfig()) return;
  wakeup = setTimeout(() => {
    wakeup=null;
    processMiaOwnerAlerts().catch(()=>console.warn('Mia owner email queue could not be processed.'));
  },100);
  wakeup.unref();
}

export function startMiaOwnerAlerts() {
  if (!mailConfig()) return;
  setInterval(wakeMiaOwnerAlerts,20_000).unref();
  wakeMiaOwnerAlerts();
}
