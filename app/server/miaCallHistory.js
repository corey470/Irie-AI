import { getRetellSettings, retellCall } from './retell.js';
import { canSaveMiaTranscript, miaTranscriptRetention, savedMiaTranscripts, summarizeMiaTranscript } from './miaTranscripts.js';
import { projectById, projectsFor } from './store.js';

const base = '/api/mia/call-history';
const callIdPattern = /^[\w-]{1,100}$/;
const pageSize = 25;
const cursorLimit = 2048;
const knownStatuses = new Set(['registered', 'ongoing', 'ended', 'error', 'not_connected']);

function hasHistory(project) {
  return Boolean(project?.miaEmbed?.agentId && canSaveMiaTranscript(project.miaEmbed));
}

function businessName(project) {
  return project.websiteFacts?.name || project.name;
}

function noStore(_req, res, next) {
  res.set('Cache-Control', 'private, no-store');
  next();
}

function timestamp(value) {
  return Number.isSafeInteger(value) && value > 0 && value <= 8.64e15 ? value : null;
}

export function addMiaCallHistoryRoutes(app, auth) {
  const owned = (req, res, next) => {
    const project = projectById(req.params.projectId);
    if (!hasHistory(project) || project.userId !== req.user.id) return res.sendStatus(404);
    req.miaHistoryProject = project;
    next();
  };

  app.get(base, noStore, auth, (req, res) => {
    const businesses = projectsFor(req.user.id).filter(hasHistory).map((project) => ({
      id: project.id, name: businessName(project), timeZone: project.miaEmbed.timeZone,
    })).sort((a, b) => a.name.localeCompare(b.name));
    return res.json({ businesses, retention: miaTranscriptRetention });
  });

  app.get(base + '/:projectId', noStore, auth, owned, async (req, res) => {
    const project = req.miaHistoryProject;
    const agentId = project.miaEmbed.agentId;
    const cursor = req.query.cursor;
    if (cursor !== undefined && (typeof cursor !== 'string' || !cursor.length || cursor.length > cursorLimit)) {
      return res.status(400).json({ error: 'Invalid call history page.' });
    }
    let items = [], nextCursor = null, providerUnavailable = false;
    try {
      const result = await retellCall('/v3/list-calls', {
        method: 'POST', timeout: 8000, apiKey: getRetellSettings(req.user.id)?.apiKey,
        body: {
          filter_criteria: { agent: [{ agent_id: agentId }] },
          sort_order: 'descending', limit: pageSize,
          ...(cursor ? { pagination_key: cursor } : {}),
        },
      });
      if (!Array.isArray(result?.items)) throw new Error('Invalid call history response.');
      items = result.items;
      const next = result.pagination_key;
      if (result.has_more && typeof next === 'string' && next.length && next.length <= cursorLimit && next !== cursor) nextCursor = next;
    } catch {
      providerUnavailable = true;
    }

    // The owner or agent can change while the provider request is in flight.
    if (projectById(project.id) !== project || project.userId !== req.user.id
      || !hasHistory(project) || project.miaEmbed.agentId !== agentId) return res.sendStatus(404);
    const saved = new Map(savedMiaTranscripts(project).map((record) => [record.callId, record]));
    const calls = new Map();
    for (const call of items) {
      if (call?.agent_id !== agentId || call.call_type !== 'web_call'
        || typeof call.call_id !== 'string' || !callIdPattern.test(call.call_id)) continue;
      calls.set(call.call_id, {
        id: call.call_id, startedAt: timestamp(call.start_timestamp) ?? timestamp(saved.get(call.call_id)?.startedAt),
        durationMs: Number.isFinite(call.duration_ms) && call.duration_ms >= 0 ? call.duration_ms : null,
        status: knownStatuses.has(call.call_status) ? call.call_status : null,
        hasTranscript: saved.has(call.call_id),
      });
    }
    if (!cursor) {
      for (const { callId, startedAt } of saved.values()) {
        if (!calls.has(callId)) calls.set(callId, {
          id: callId, startedAt: timestamp(startedAt), durationMs: null, status: null, hasTranscript: true,
        });
      }
    }
    const history = [...calls.values()].sort((a, b) => b.startedAt - a.startedAt).map((call) =>
      call.hasTranscript ? { ...call, summary: summarizeMiaTranscript(saved.get(call.id)) } : call);
    return res.json({ calls: history, nextCursor, providerUnavailable });
  });

  app.get(base + '/:projectId/transcripts/:callId', noStore, auth, owned, (req, res) => {
    const project = req.miaHistoryProject;
    const callId = req.params.callId;
    if (!callIdPattern.test(callId)) return res.sendStatus(404);
    const record = savedMiaTranscripts(project).find((item) => item.callId === callId);
    if (!record || !timestamp(record.startedAt)) return res.sendStatus(404);
    const { startedAt, text } = record;
    if (req.query.download === '1') {
      const name = businessName(project).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'mia';
      const date = new Date(startedAt).toISOString().slice(0, 10);
      res.attachment(name + '-' + date + '-' + callId.slice(-8) + '.txt');
      res.set('X-Content-Type-Options', 'nosniff');
      return res.type('text/plain').send(text);
    }
    return res.json({ startedAt, text });
  });
}
