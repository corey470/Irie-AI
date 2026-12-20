import { createHash, randomBytes } from 'node:crypto';
import path from 'node:path';
import { privateDraftPreview } from './privateDraftPreview.js';
import { readProtected, writeProtected } from './protectedData.js';
import { retellCall } from './retell.js';
import { isCallId, verifyBrowserToolToken } from './retellReception.js';
import { findUser, projectById } from './store.js';
import { estimateInstructions, estimateTools, privateEstimateRequests, runEstimateTool } from './privateEstimateRequests.js';

const store = path.resolve('data', 'private-draft-voice.json');
const day = 24 * 60 * 60_000;

function voiceFor(project) {
  if (!project || !privateDraftPreview(project)) return null;
  const config = readProtected(store, {})[project.id];
  return config?.ownerId === project.userId && config.agentId && config.apiKey ? config : null;
}

export function hasPrivateDraftVoice(project) {
  return Boolean(voiceFor(project));
}

export function installPrivateDraftVoice(app, auth) {
  const activeCalls = new Map();
  const draftApi = '/api/projects/:id/draft';

  app.get(draftApi + '/estimates', auth, (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    const project = projectById(req.params.id);
    if (project?.userId !== req.user.id || !voiceFor(project)) return res.sendStatus(404);
    return res.json({ requests: privateEstimateRequests(project).map(({ id, savedAt, details }) => ({ id, savedAt, details })) });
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
    return res.json(runEstimateTool(project, session, req.body));
  });

  app.post(draftApi + '/voice/call', auth, async (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    const project = projectById(req.params.id);
    const voice = project?.userId === req.user.id && voiceFor(project);
    if (!voice) return res.sendStatus(404);
    const origin = process.env.IRIE_PUBLIC_ORIGIN?.replace(/\/$/, '');
    if (!origin || req.get('origin') !== origin || !req.is('application/json') || req.body?.voiceConsent !== true) {
      return res.status(403).json({ error: 'Agree to the microphone notice to start a private call.' });
    }

    const configurations = readProtected(store, {});
    const now = Date.now();
    const starts = (voice.starts || []).filter(at => at > now - day);
    if (starts.length >= 8 || starts.some(at => at > now - 20_000)) {
      return res.status(429).json({ error: 'Wait 20 seconds between call starts. This private preview allows eight calls per day.' });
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
          retell_llm_dynamic_variables: { irie_estimate_token: toolToken, irie_estimate_instructions: estimateInstructions },
          agent_override: { agent: { data_storage_setting: 'basic_attributes_only' },
            retell_llm: { general_tools: estimateTools(toolUrl), ...(opening && { begin_message: opening }) } } },
      });
      if (!isCallId(result?.call_id) || !result.access_token || result.transport !== 'gateway') throw Error('Invalid Retell call');
      if (voiceFor(project)?.agentId !== voice.agentId) return res.sendStatus(409);
      activeCalls.set(result.call_id, { projectId: project.id, ownerId: project.userId, agentId: voice.agentId,
        digest: createHash('sha256').update(toolToken).digest('hex'), expires: now + 5 * 60_000 });
      return res.json({ callId: result.call_id, accessToken: result.access_token,
        transport: result.transport, iceServers: result.ice_servers });
    } catch {
      return res.status(502).json({ error: 'Mia’s private voice call could not connect. You can still use the text preview.' });
    }
  });
}
