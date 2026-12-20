import path from 'node:path';
import { privateDraftPreview } from './privateDraftPreview.js';
import { readProtected, writeProtected } from './protectedData.js';
import { retellCall } from './retell.js';
import { isCallId } from './retellReception.js';
import { projectById } from './store.js';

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
  app.post('/api/projects/:id/draft/voice/call', auth, async (req, res) => {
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

    try {
      const result = await retellCall('/v3/create-web-call', {
        method: 'POST', timeout: 10_000, apiKey: voice.apiKey,
        body: { agent_id: voice.agentId, agent_version: voice.agentVersion,
          agent_override: { agent: { data_storage_setting: 'basic_attributes_only' } } },
      });
      if (!isCallId(result?.call_id) || !result.access_token || result.transport !== 'gateway') throw Error('Invalid Retell call');
      if (voiceFor(project)?.agentId !== voice.agentId) return res.sendStatus(409);
      return res.json({ callId: result.call_id, accessToken: result.access_token,
        transport: result.transport, iceServers: result.ice_servers });
    } catch {
      return res.status(502).json({ error: 'Mia’s private voice call could not connect. You can still use the text preview.' });
    }
  });
}
