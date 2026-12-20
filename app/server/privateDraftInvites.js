import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import path from 'node:path';
import { readProtected, writeProtected } from './protectedData.js';

const store = path.resolve('data', 'private-draft-invites.json');
const validity = 7 * 24 * 60 * 60_000;
const callLimit = 5;

const digest = token => createHash('sha256').update(token).digest();

export function draftInvite(project, agentId) {
  const invite = readProtected(store, {})[project.id];
  return invite?.ownerId === project.userId && invite.agentId === agentId && invite.expiresAt > Date.now() ? invite : null;
}

export function matchesInvite(invite, token) {
  return Boolean(invite && typeof token === 'string' && /^[\w-]{43}$/.test(token) &&
    timingSafeEqual(digest(invite.token), digest(token)));
}

export function inviteDetails(project, invite, origin) {
  return invite ? { url: `${origin}/private-preview/${project.id}#${invite.token}`,
    expiresAt: invite.expiresAt, callsRemaining: callLimit - invite.callsStarted } : null;
}

export function createDraftInvite(project, agentId) {
  const all = readProtected(store, {});
  const invite = { id: randomUUID(), token: randomBytes(32).toString('base64url'), ownerId: project.userId,
    agentId, expiresAt: Date.now() + validity, callsStarted: 0 };
  all[project.id] = invite;
  writeProtected(store, all);
  return invite;
}

export function revokeDraftInvite(project) {
  const all = readProtected(store, {});
  if (all[project.id]?.ownerId !== project.userId) return;
  delete all[project.id];
  writeProtected(store, all);
}

export function reserveGuestCall(project, invite) {
  const all = readProtected(store, {});
  const current = all[project.id];
  if (current?.token !== invite.token || current.expiresAt <= Date.now() || current.callsStarted >= callLimit) return false;
  all[project.id] = { ...current, callsStarted: current.callsStarted + 1 };
  writeProtected(store, all);
  return true;
}
