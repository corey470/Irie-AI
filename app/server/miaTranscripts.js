import { db_, persist, projectById } from './store.js';

export const miaTranscriptRetention = { days: 7, limit: 20 };
const retentionMs = miaTranscriptRetention.days * 24 * 60 * 60 * 1000;
const maxTextLength = 48_000;

export const canSaveMiaTranscript = (settings) => Boolean(settings?.ownerOnly && !settings.liveEnabled);

function recent(project) {
  return (project.miaTranscripts || []).filter((call) => call.startedAt > Date.now() - retentionMs);
}

export function savedMiaTranscripts(project) {
  return recent(project).filter(({ text }) => text);
}

export function miaTranscriptOverride(settings) {
  return {
    agent: { data_storage_setting: 'basic_attributes_only' },
    retell_llm: {
      begin_message: 'Hi, I’m Mia, the AI receptionist for ' + settings.businessName
        + '. You chose to save a text transcript of this practice call. How can I help?',
    },
  };
}

export function captureMiaTranscript(project, callId, agentId, apiKey, callDuration) {
  const startedAt = Date.now();
  const turns = new Map();
  const url = 'wss://api.retellai.com/v2/monitor-call/' + encodeURIComponent(callId);
  let socket, retry;
  let finished = false;
  let attempts = 0;
  const deadline = setTimeout(finish, callDuration + 30_000);
  deadline.unref();

  function finish() {
    if (finished) return;
    finished = true;
    clearTimeout(retry);
    clearTimeout(deadline);
    if (socket && socket.readyState < WebSocket.CLOSING) socket.close();
    if (!turns.size || projectById(project.id) !== project || !canSaveMiaTranscript(project.miaEmbed)
      || project.miaEmbed.agentId !== agentId) return;
    const text = [...turns.values()].sort((a, b) => a.time_sec - b.time_sec)
      .map(({ role, content }) => `${role === 'agent' ? 'Mia' : 'Caller'}: ${content}`)
      .join('\n').slice(0, maxTextLength);
    project.miaTranscripts = [{ callId, startedAt, text }, ...savedMiaTranscripts(project)]
      .sort((a, b) => b.startedAt - a.startedAt).slice(0, miaTranscriptRetention.limit);
    persist();
  }

  function connect() {
    // The provider accepts the server key as a WebSocket subprotocol. The browser receives only its call token.
    try { socket = new WebSocket(url, ['bearer', apiKey]); }
    catch { finish(); return; }
    socket.addEventListener('message', ({ data }) => {
      if (finished || typeof data !== 'string') return;
      let frame;
      try { frame = JSON.parse(data); } catch { return; }
      if (frame?.type === 'call_ended') { finish(); return; }
      if (!['transcript_snapshot', 'transcript_updated'].includes(frame?.type) || !Array.isArray(frame.transcripts)) return;
      attempts = 0;
      for (const turn of frame.transcripts) {
        if (typeof turn?.id === 'string' && (turn.role === 'agent' || turn.role === 'user')
          && typeof turn.content === 'string' && turn.content.trim()) {
          turns.set(turn.id, { role: turn.role, time_sec: Number(turn.time_sec) || 0, content: turn.content.trim().slice(0, maxTextLength) });
        }
      }
    });
    socket.addEventListener('close', ({ code }) => {
      if (finished) return;
      if (code !== 1000 && (code < 4000 || code === 4004) && attempts < 8) {
        retry = setTimeout(connect, Math.min(10_000, 500 * 2 ** attempts++));
        retry.unref();
      } else finish();
    });
  }

  connect();
}

export function addMiaTranscriptRoutes(app, auth) {
  app.get('/api/mia/private/:projectId/transcripts', auth, (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    const project = projectById(req.params.projectId);
    if (!canSaveMiaTranscript(project?.miaEmbed) || project.userId !== req.user.id) return res.sendStatus(404);
    return res.json({ transcripts: savedMiaTranscripts(project).map(({ callId, startedAt, text }) => ({ callId, startedAt, text })) });
  });

  const prune = () => {
    let changed = false;
    for (const project of db_().projects) {
      if (!project.miaTranscripts?.length) continue;
      const live = recent(project);
      if (live.length === project.miaTranscripts.length) continue;
      project.miaTranscripts = live;
      changed = true;
    }
    if (changed) persist();
  };
  prune();
  const timer = setInterval(prune, 3600_000);
  timer.unref();
}
