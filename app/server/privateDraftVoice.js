import { createHash, randomBytes } from 'node:crypto';
import path from 'node:path';
import { privateDraftPreview, sendPrivateDraftPreview } from './privateDraftPreview.js';
import { readProtected, writeProtected } from './protectedData.js';
import { retellCall } from './retell.js';
import { isCallId, verifyBrowserToolToken } from './retellReception.js';
import { findUser, projectById } from './store.js';
import { estimateInstructions, estimateTools, privateEstimateRequests, runEstimateTool } from './privateEstimateRequests.js';
import { createDraftInvite, draftInvite, inviteDetails, matchesInvite, reserveGuestCall, revokeDraftInvite } from './privateDraftInvites.js';

const store = path.resolve('data', 'private-draft-voice.json');
const day = 24 * 60 * 60_000;
const guestEstimateInstructions = estimateInstructions
  .replace('save this estimate request in your private preview', 'save this estimate request for the demo owner to review')
  .replace('in Estimate requests in their private preview', 'saved for the demo owner to review in IRiE AI');

function voiceFor(project) {
  if (!project || !privateDraftPreview(project)) return null;
  const config = readProtected(store, {})[project.id];
  return config?.ownerId === project.userId && config.agentId && config.apiKey ? config : null;
}

export function hasPrivateDraftVoice(project) {
  return Boolean(voiceFor(project));
}

const publicOrigin = () => process.env.IRIE_PUBLIC_ORIGIN?.replace(/\/$/, '');

function allowedInvite(project, voice) {
  if (!voice) return null;
  const owner = findUser(project.userId);
  return owner && !owner.access?.suspended && !owner.access?.sharesBlocked ? draftInvite(project, voice.agentId) : null;
}

export function installPrivateDraftVoice(app, auth) {
  const activeCalls = new Map();
  const draftApi = '/api/projects/:id/draft';
  const guestApi = '/api/guest-preview/:id';
  const cookie = 'irie_private_preview';

  app.use(guestApi, (_, res, next) => {
    res.set({ 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex, nofollow, noarchive' });
    next();
  });

  function guestAccess(req, token = req.cookies[cookie]) {
    const project = projectById(req.params.id);
    const voice = voiceFor(project);
    const invite = allowedInvite(project, voice);
    return matchesInvite(invite, token) ? { project, voice, invite } : null;
  }

  app.all(draftApi + '/invite', auth, (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    const project = projectById(req.params.id);
    if (project?.userId !== req.user.id) return res.sendStatus(404);
    const origin = publicOrigin();
    if (!['GET', 'HEAD', 'POST', 'DELETE'].includes(req.method)) return res.sendStatus(405);
    if (req.method !== 'GET' && req.method !== 'HEAD' && (!origin || origin !== req.get('origin'))) return res.sendStatus(403);
    if (req.method === 'DELETE') {
      revokeDraftInvite(project);
      return res.sendStatus(204);
    }
    const voice = voiceFor(project);
    if (!origin || !voice || req.user.access?.sharesBlocked) return res.sendStatus(404);
    const existing = allowedInvite(project, voice);
    const invite = existing || (req.method === 'POST' ? createDraftInvite(project, voice.agentId) : null);
    return res.json({ invite: inviteDetails(project, invite, origin) });
  });

  app.post(guestApi + '/session', (req, res) => {
    const origin = publicOrigin();
    if (!origin || req.get('origin') !== origin || !req.is('application/json')) return res.sendStatus(403);
    if (typeof req.body?.token !== 'string') return res.sendStatus(404);
    const access = guestAccess(req, req.body.token);
    if (!access) return res.sendStatus(404);
    const { project, invite } = access;
    res.cookie(cookie, invite.token, { httpOnly: true, secure: origin.startsWith('https:'), sameSite: 'strict',
      path: '/api/guest-preview/' + project.id + '/', expires: new Date(invite.expiresAt) });
    return res.json({ name: project.name });
  });

  app.get(guestApi + '/session', (req, res) => {
    const access = guestAccess(req);
    return access ? res.json({ name: access.project.name }) : res.sendStatus(404);
  });

  app.get(guestApi + '/html', (req, res) => {
    const access = guestAccess(req);
    return access ? sendPrivateDraftPreview(access.project, res) : res.sendStatus(404);
  });

  app.get(draftApi + '/estimates', auth, (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    const project = projectById(req.params.id);
    if (project?.userId !== req.user.id || !voiceFor(project)) return res.sendStatus(404);
    return res.json({ requests: privateEstimateRequests(project).map(({ id, savedAt, details, source }) => ({ id, savedAt, details, ...(source && { source }) })) });
  });

  app.post(draftApi + '/voice/estimate-tool', (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    const token = /^Bearer ([\w-]{43})$/.exec(req.get('authorization') || '')?.[1];
    const call = req.body?.call;
    const session = isCallId(call?.call_id) ? activeCalls.get(call.call_id) : null;
    if (!session || session.expires <= Date.now() || !verifyBrowserToolToken(token, session.digest)) return res.sendStatus(401);
    const project = projectById(req.params.id);
    if (session.projectId !== project?.id || session.ownerId !== project.userId ||
        session.agentId !== call.agent_id || call.call_type !== 'web_call' ||
        voiceFor(project)?.agentId !== session.agentId || findUser(project.userId)?.access?.suspended) return res.sendStatus(404);
    if (session.inviteId && allowedInvite(project, voiceFor(project))?.id !== session.inviteId) return res.sendStatus(404);
    return res.json(runEstimateTool(project, session, req.body));
  });

  app.post(draftApi + '/voice/call', auth, (req, res) => {
    const project = projectById(req.params.id);
    const voice = project?.userId === req.user.id && voiceFor(project);
    if (!voice) return res.sendStatus(404);
    return startCall(req, res, { project, voice });
  });

  app.post(guestApi + '/voice/call', (req, res) => {
    const access = guestAccess(req);
    if (!access) return res.sendStatus(404);
    return startCall(req, res, access);
  });

  async function startCall(req, res, { project, voice, invite }) {
    res.set('Cache-Control', 'private, no-store');
    const origin = publicOrigin();
    if (!origin || req.get('origin') !== origin || !req.is('application/json') || req.body?.voiceConsent !== true) {
      return res.status(403).json({ error: 'Agree to the microphone notice to start a private call.' });
    }

    const configurations = readProtected(store, {});
    const now = Date.now();
    const starts = (voice.starts || []).filter(at => at > now - day);
    if (starts.length >= 8 || starts.some(at => at > now - 20_000)) {
      return res.status(429).json({ error: 'Wait 20 seconds between call starts. This private preview allows eight calls per day.' });
    }
    if (invite && !reserveGuestCall(project, invite)) {
      return res.status(429).json({ error: 'This guest link has used its five voice calls.' });
    }
    configurations[project.id] = { ...voice, starts: [...starts, now] };
    writeProtected(store, configurations);

    const toolToken = randomBytes(32).toString('base64url');
    for (const [id, session] of activeCalls) if (session.expires <= now) activeCalls.delete(id);
    const toolUrl = `${origin}/api/projects/${project.id}/draft/voice/estimate-tool`;
    const opening = req.body.topic === 'estimate'
      ? 'Hi, I’m Mia, your AI receptionist. Let’s plan your practice estimate. What rooms and surfaces would you like painted?'
      : req.body.topic === 'color' ? 'Hi, I’m Mia, your AI receptionist. What colors are you thinking about for your space?' : undefined;
    try {
      const result = await retellCall('/v3/create-web-call', {
        method: 'POST', timeout: 10_000, apiKey: voice.apiKey,
        body: { agent_id: voice.agentId, agent_version: voice.agentVersion,
          retell_llm_dynamic_variables: { irie_estimate_token: toolToken, irie_estimate_instructions: invite ? guestEstimateInstructions : estimateInstructions },
          agent_override: { agent: { data_storage_setting: 'basic_attributes_only' },
            retell_llm: { general_tools: estimateTools(toolUrl), ...(opening && { begin_message: opening }) } } },
      });
      if (!isCallId(result?.call_id) || !result.access_token || result.transport !== 'gateway') throw Error('Invalid Retell call');
      if (voiceFor(project)?.agentId !== voice.agentId ||
          (invite && !matchesInvite(allowedInvite(project, voice), invite.token))) return res.sendStatus(409);
      activeCalls.set(result.call_id, { projectId: project.id, ownerId: project.userId, agentId: voice.agentId,
        digest: createHash('sha256').update(toolToken).digest('hex'), inviteId: invite?.id, expires: now + 5 * 60_000 });
      return res.json({ callId: result.call_id, accessToken: result.access_token,
        transport: result.transport, iceServers: result.ice_servers });
    } catch {
      return res.status(502).json({ error: 'Mia’s voice call couldn’t connect. Try again in a moment.' });
    }
  }
}
