import { randomUUID } from 'node:crypto';
import { persistNow, projectById } from './store.js';
import { validReplyContact, visitorRequestLimits, visitorRequestTypes } from '../shared/visitorRequests.js';
import { miaReceiptAddress, miaReceiptBusiness, newMiaEmail, wakeMiaRequestEmails } from './miaRequestEmails.js';
import { inboxStatus, validInboxStatus, validMiaRequestId } from '../shared/miaInbox.js';
import { runReceptionTool } from './retellReception.js';

export const miaMessageActions = Object.freeze(['prepare_staff_message', 'save_staff_message']);
const inboxPageSize = 25;
const inboxCapacity = 250;

function writeInbox(project, inbox) {
  const previous = project.miaMessages;
  project.miaMessages = inbox;
  try { persistNow(); }
  catch (error) {
    project.miaMessages = previous;
    throw error;
  }
}

export function takeMiaMessage(project, session, action, call, args) {
  if (!project || !session.miaMessages || call.call_type !== 'web_call' || !miaMessageActions.includes(action))
    return { status: 'unavailable' };
  const { record, pending, test } = session.miaMessages;
  if (!record.message && (project.miaMessages || []).length >= inboxCapacity) return { status: 'inbox_full' };
  const outcome = runReceptionTool(record, pending, { name: action, call, args }, Date.now(), message => {
    const entry = { id: randomUUID(), test, status:'new', ...message };
    writeInbox(project, [entry, ...(project.miaMessages || [])]);
  });
  if (outcome.status === 'awaiting_confirmation') {
    const draft = pending.get(record.id);
    setTimeout(() => { if (pending.get(record.id) === draft) pending.delete(record.id); },
      Math.max(0, draft.expires - Date.now())).unref();
  }
  if (outcome.status === 'saved') record.message = true;
  return outcome;
}

export function canShareVisitorRequests(project) {
  return project?.kind === 'both' && project.status === 'draft' &&
    !project.site?.example && project.site?.generation?.model === 'GetDesign layout';
}

export function saveVisitorRequest(project, input, now = Date.now()) {
  if (input?.confirmed !== true) return 'confirmation_required';
  const { requestId, type } = input;
  if (!validMiaRequestId(requestId) ||
      typeof type !== 'string' || !Object.hasOwn(visitorRequestTypes, type)) return 'invalid_details';
  const fields = Object.fromEntries(Object.entries(visitorRequestLimits).map(([key, max]) => [
    key, typeof input[key] === 'string' && input[key].length <= max ? input[key].trim() : '',
  ]));
  if (!fields.name || !fields.text || !validReplyContact(fields.callback)) return 'invalid_details';

  const inbox = project.miaMessages || [];
  const existing = inbox.find(message => message.id === requestId && message.source === 'website-preview');
  if (existing) {
    return existing.type === type && Object.keys(fields).every(key => fields[key] === existing[key]) ? 'saved' : 'request_changed';
  }
  if (inbox.length >= inboxCapacity) return 'inbox_full';
  if (inbox.filter(message => message.source === 'website-preview' && message.savedAt > now - 10 * 60_000).length >= 20)
    return 'try_later';

  const entry = { id:requestId, source:'website-preview', type, status:'new', ...fields, savedAt:now, ownerAlert:newMiaEmail(now) };
  if (miaReceiptAddress(fields.callback)) entry.visitorReceipt={...newMiaEmail(now),business:miaReceiptBusiness(project)};
  writeInbox(project,[entry,...inbox]);
  wakeMiaRequestEmails();
  return 'saved';
}

function inboxMessage({ownerAlert,visitorReceipt,...message}) {
  return {...message,status:inboxStatus(message)};
}

export function addMiaMessageRoutes(app, auth) {
  const path = '/api/projects/:projectId/mia-messages';
  const owner = (req, res, next) => {
    const project = projectById(req.params.projectId);
    res.set('Cache-Control', 'private, no-store');
    if (project?.kind !== 'both' || project.userId !== req.user.id)
      return res.status(404).json({ error: 'Mia inbox not found.' });
    req.miaMessageProject = project;
    next();
  };
  app.get(path, auth, owner, (req, res) => {
    const inbox = req.miaMessageProject.miaMessages || [];
    const { before, status, request } = req.query;
    if (request !== undefined) {
      if (!validMiaRequestId(request)) return res.status(400).json({error:'Invalid request link.'});
      const message = inbox.find(entry => entry.id === request && entry.source === 'website-preview');
      return res.json({messages:message ? [inboxMessage(message)] : [],next:null,full:inbox.length>=inboxCapacity});
    }
    if (status !== undefined && !validInboxStatus(status))
      return res.status(400).json({ error:'Choose a valid inbox status.' });
    const matches = status ? inbox.filter(entry => inboxStatus(entry) === status) : inbox;
    const offset = before === undefined ? 0 : matches.findIndex(entry => entry.id === before) + 1;
    if (before !== undefined && !offset) return res.status(409).json({ error: 'The inbox changed. Refresh messages to continue.' });
    const messages = matches.slice(offset, offset + inboxPageSize).map(inboxMessage);
    res.json({ messages, next: offset + messages.length < matches.length ? messages.at(-1).id : null,
      full: inbox.length >= inboxCapacity });
  });
  app.patch(path, auth, owner, (req,res) => {
    if (!req.is('application/json')) return res.sendStatus(415);
    const {id,status,previousStatus} = req.body || {};
    if (typeof id !== 'string' || !validInboxStatus(status) || !validInboxStatus(previousStatus))
      return res.status(400).json({error:'Choose a valid inbox status.'});

    const project = req.miaMessageProject;
    const inbox = project.miaMessages || [];
    const index = inbox.findIndex(message => message.id === id);
    if (index < 0) return res.status(404).json({error:'Message not found.'});
    const current = inboxStatus(inbox[index]);
    if (current === status) return res.json({message:inboxMessage(inbox[index])});
    if (current !== previousStatus)
      return res.status(409).json({error:'This request changed. Refresh messages and try again.'});

    const message = {...inbox[index],status};
    const updated = inbox.slice();
    updated[index] = message;
    writeInbox(project,updated);
    return res.json({message:inboxMessage(message)});
  });
  app.delete(path, auth, owner, (req, res) => {
    if (!req.is('application/json')) return res.sendStatus(415);
    const project = req.miaMessageProject;
    const messages = project.miaMessages || [];
    const remaining = messages.filter(entry => entry.id !== req.body?.id);
    if (remaining.length < messages.length) writeInbox(project, remaining);
    res.json({ deleted: remaining.length < messages.length, full: remaining.length >= inboxCapacity });
  });
}
