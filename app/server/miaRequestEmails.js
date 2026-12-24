import { publicOrigin } from './billing.js';
import { db_, findUser, persistNow } from './store.js';
import { inboxReplyContact, inboxStatus, miaInboxPath } from '../shared/miaInbox.js';
import { visitorConfirmationText, visitorRequestTypes } from '../shared/visitorRequests.js';

const delayByAttempt = [60_000, 300_000, 900_000, 3_600_000];
const maxAge = 12 * 60 * 60_000;
const emailWindow = 15 * 60_000;
let running = false;
let wakeup = null;

export function newMiaEmail(now) {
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

export function miaReceiptBusiness(project) {
  return (project.site?.design?.business?.name || project.name || 'the business').replace(/\s+/g,' ').trim();
}

export function miaVisitorEmail({ to, from, project, request }) {
  const estimate = request.type === 'estimate';
  const label = estimate ? 'estimate request' : 'inquiry';
  const business = request.visitorReceipt.business || miaReceiptBusiness(project);
  return {
    from, to:[to], subject:'We received your '+label,
    text:visitorConfirmationText({ ...request, to, business }),
  };
}

export function miaReceiptAddress(value) {
  const contact = inboxReplyContact(value);
  return contact?.channel === 'email' && !/\.(?:invalid|test|example|localhost)$/i.test(contact.address)
    ? contact.address : null;
}

function mailConfig() {
  const origin = publicOrigin();
  const { RESEND_API_KEY:key, IRIE_RECOVERY_FROM:from } = process.env;
  return key && from && origin ? {key,from,origin} : null;
}

function recentReceipts(to, now) {
  return db_().projects.flatMap(project => (project.miaMessages || [])
    .filter(request => request.visitorReceipt?.firstAttemptAt > now - emailWindow &&
      request.callback.toLowerCase() === to.toLowerCase())
    .map(request => request.visitorReceipt.firstAttemptAt)).sort((a,b)=>a-b);
}

async function deliver({project,request,kind,config}, now) {
  const owner = findUser(project.userId);
  const receipt = kind === 'visitorReceipt';
  const alert = request[kind];
  const to = miaReceiptAddress(receipt ? request.callback : owner?.email);
  if (alert.attempts >= delayByAttempt.length || request.savedAt + maxAge <= now ||
      (!receipt && inboxStatus(request) !== 'new') || !owner || owner.access?.suspended ||
      owner.access?.sharesBlocked || !to) {
    alert.nextAt = null;
    persistNow();
    return;
  }

  const historyKey = receipt ? 'miaReceiptTimes' : 'miaAlertTimes';
  const recent = (owner[historyKey] || []).filter(time => time > now - emailWindow);
  if (recent.length >= 10) {
    alert.nextAt = recent[0] + emailWindow;
    persistNow();
    return;
  }
  if (receipt && !alert.firstAttemptAt) {
    const recipientTimes = recentReceipts(to,now);
    if (recipientTimes.length >= 3) {
      alert.nextAt = recipientTimes[0] + emailWindow;
      persistNow();
      return;
    }
    alert.firstAttemptAt = now;
  }

  // Persist the attempt before sending. Retries and restarts use the same provider key.
  owner[historyKey] = [...recent,now];
  alert.nextAt = now + delayByAttempt[alert.attempts++];
  persistNow();

  const mail = receipt ? miaVisitorEmail({...config,to,project,request})
    : miaOwnerEmail({...config,to,projectId:project.id,request});
  try {
    const response = await fetch('https://api.resend.com/emails',{
      method:'POST', redirect:'error', signal:AbortSignal.timeout(10_000),
      headers:{
        authorization:'Bearer '+config.key, 'content-type':'application/json',
        'Idempotency-Key':(receipt ? 'mia-visitor-receipt/' : 'mia-owner-request/')+project.id+'/'+request.id,
      },
      body:JSON.stringify(mail),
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
    // An email retry never changes the outcome of the saved request.
  }
}

export async function processMiaRequestEmails(now = Date.now()) {
  const config = mailConfig();
  if (!config || running) return;
  running = true;
  try {
    const pending = db_().projects.flatMap(project => (project.miaMessages || []).flatMap(request =>
      ['ownerAlert','visitorReceipt']
        .filter(kind => Number.isFinite(request[kind]?.nextAt) && request[kind].nextAt <= now)
        .map(kind => ({project,request,kind,config}))));
    pending.sort((a,b)=>a.request.savedAt-b.request.savedAt);
    for (const job of pending.slice(0,12)) {
      const current = job.project.miaMessages?.find(message => message.id === job.request.id);
      if (current && db_().projects.includes(job.project)) await deliver({...job,request:current},Date.now());
    }
  } finally {
    running = false;
  }
}

export function wakeMiaRequestEmails() {
  if (wakeup || !mailConfig()) return;
  wakeup = setTimeout(() => {
    wakeup=null;
    processMiaRequestEmails().catch(()=>console.warn('Mia request email queue could not be processed.'));
  },100);
  wakeup.unref();
}

export function startMiaRequestEmails() {
  if (!mailConfig()) return;
  setInterval(wakeMiaRequestEmails,20_000).unref();
  wakeMiaRequestEmails();
}
