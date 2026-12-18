import { randomUUID } from 'node:crypto';
import { persistNow, projectById } from './store.js';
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
    const entry = { id: randomUUID(), test, ...message };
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
    const before = req.query.before;
    const offset = before === undefined ? 0 : inbox.findIndex(entry => entry.id === before) + 1;
    if (before !== undefined && !offset) return res.status(409).json({ error: 'The inbox changed. Refresh messages to continue.' });
    const messages = inbox.slice(offset, offset + inboxPageSize);
    res.json({ messages, next: offset + messages.length < inbox.length ? messages.at(-1).id : null,
      full: inbox.length >= inboxCapacity });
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
