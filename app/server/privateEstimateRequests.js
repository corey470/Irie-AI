import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { estimateFields } from '../shared/estimateRequest.js';
import { readProtected, writeProtected } from './protectedData.js';
import { callerReplies } from './retellReception.js';

const store = path.resolve('data', 'private-estimate-requests.json');

export const estimateInstructions = [
  'When the caller asks for an estimate, collect the rooms and surfaces to be painted and ask about repairs, colors and timing. Carry forward details they already gave. Do not request personal contact information.',
  'Call prepare_estimate_request with only the project details they gave. Read back the returned details and ask, “Should I save this estimate request in your private preview?” Wait for a separate yes.',
  'After the next caller response explicitly approves saving those details, call save_estimate_request with that confirmation ID. If they ask you to repeat, read back the same pending details and ask again. If they change anything, prepare and review the revised request.',
  'Only when the tool returns saved, tell the caller the request is in Estimate requests in their private preview. It is a rehearsal. Say the request stays in the preview. Never tell them it was delivered to the business.',
].join(' ');

export function estimateTools(url) {
  const tool = (name, description, properties, required) => ({
    type: 'custom', name, description, method: 'POST', url, timeout_ms: 6500,
    headers: { Authorization: 'Bearer {{irie_estimate_token}}' },
    parameters: { type: 'object', properties, required },
  });
  return [
    tool('prepare_estimate_request',
      'Prepare the project details the caller gave, then read back the tool result. Ask whether to save in their private preview and wait for a new reply.',
      Object.fromEntries(Object.entries(estimateFields).map(([key, label]) => [key, {
        type: 'string', description: label + ' stated by the caller. Omit unknown details.',
      }])), ['rooms', 'surfaces']),
    tool('save_estimate_request',
      'Save only after the caller clearly says yes to saving the exact reviewed request in a separate spoken turn. Call prepare again if anything changes.',
      { confirmation_id: { type: 'string' }, confirmed: { type: 'boolean' } }, ['confirmation_id', 'confirmed']),
    { type: 'end_call', name: 'end_call', description: 'Say goodbye and end when the caller asks to hang up.' },
  ];
}

export function privateEstimateRequests(project) {
  const entry = readProtected(store, {})[project.id];
  return entry?.ownerId === project.userId ? entry.records : [];
}

export function removePrivateEstimateRequests(project) {
  const entries = readProtected(store, {});
  if (entries[project.id]?.ownerId !== project.userId) return;
  delete entries[project.id];
  writeProtected(store, entries);
}

function confirmedReply(text) {
  return /^(?:yes\b|yeah\b|yep\b|please (?:do|save)\b|save it\b|go ahead\b|that sounds (?:right|good)\b)/i.test(text) &&
    !/\b(?:no|but|except|instead|change|wait|don.t|do not|cancel|stop)\b/i.test(text);
}

function askedToRepeat(text) {
  return /\b(?:repeat|read (?:it|that|the (?:details|estimate|summary|request)) back|say (?:that|it) again)\b/i.test(text) &&
    !/\b(?:but|except|instead|change|update|add|remove|don.t|do not|cancel|stop)\b/i.test(text);
}

function requestedPermission(call) {
  const spoken = call.transcript_object.filter(turn =>
    ['user', 'agent'].includes(turn.role) && typeof turn.content === 'string' && turn.content.trim());
  const [review, response] = spoken.slice(-2);
  return response?.role === 'user' && review?.role === 'agent' &&
    /\b(?:should|shall|may|can|would you like|do you want)\b[^?.!]*\bsave\b/i.test(review.content);
}

export function runEstimateTool(project, session, { name, args, call }, now = Date.now()) {
  if (!['prepare_estimate_request', 'save_estimate_request'].includes(name)) return { status: 'unavailable' };

  const records = privateEstimateRequests(project);
  const existing = records.find(row => row.callId === call.call_id);
  if (existing) return { status: 'saved', request_id: existing.id };

  const replies = callerReplies(call);
  if (name === 'prepare_estimate_request') {
    const details = Object.fromEntries(Object.keys(estimateFields).flatMap(key => {
      const value = args?.[key];
      const clean = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
      return clean ? [[key, clean]] : [];
    }));
    if (!replies.length || !details.rooms || !details.surfaces ||
        Object.values(details).some(value => value.length > 350)) return { status: 'invalid_details' };

    session.estimate = { id: randomUUID(), details, turns: replies.length, expires: now + 90_000 };
    return { status: 'awaiting_confirmation', confirmation_id: session.estimate.id, details };
  }

  const pending = session.estimate;
  const followup = pending ? replies.slice(pending.turns) : [];
  if (!pending || pending.id !== args?.confirmation_id || pending.expires <= now ||
      args.confirmed !== true || !confirmedReply(followup.at(-1) || '') ||
      !followup.slice(0, -1).every(askedToRepeat) || !requestedPermission(call)) {
    return { status: 'confirmation_required', instruction: 'Read back the prepared request and ask if you should save it. Prepare a fresh request if any details changed.' };
  }

  if (records.length >= 250) return { status: 'inbox_full' };
  const id = randomUUID();
  const entries = readProtected(store, {});
  entries[project.id] = { ownerId: project.userId,
    records: [{ id, callId: call.call_id, savedAt: now, details: pending.details,
      ...(session.inviteId && { source: 'guest' }) }, ...records] };
  writeProtected(store, entries);
  delete session.estimate;
  return { status: 'saved', request_id: id };
}
