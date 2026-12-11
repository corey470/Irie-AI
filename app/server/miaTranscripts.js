import { createHmac, timingSafeEqual } from 'node:crypto';
import express from 'express';
import { getRetellSettings } from './retell.js';
import { db_, persist, projectById } from './store.js';

const webhook = '/api/mia/transcripts/:projectId/retell';
const retentionMs = 7 * 24 * 60 * 60 * 1000;
const webhookWindowMs = 5 * 60 * 1000;
const maxTranscripts = 20;

export const canSaveMiaTranscript = (settings) => Boolean(settings?.ownerOnly && !settings.liveEnabled);

function recent(project) {
  return (project.miaTranscripts || []).filter((call) => call.startedAt > Date.now() - retentionMs);
}

export function expectMiaTranscript(project, callId, agentId) {
  project.miaTranscripts = [{ callId, agentId, startedAt: Date.now(), text: '' }, ...recent(project)].slice(0, maxTranscripts);
  persist();
}

export function miaTranscriptOverride(projectId, settings) {
  return {
    agent: {
      webhook_url: settings.serviceOrigin + webhook.replace(':projectId', encodeURIComponent(projectId)),
      webhook_events: ['call_ended'],
      data_storage_setting: 'basic_attributes_only',
    },
    retell_llm: {
      begin_message: 'Hi, I’m Mia, the AI receptionist for ' + settings.businessName
        + '. You chose to save a text transcript of this practice call. How can I help?',
    },
  };
}

function verifies(body, signature, key) {
  const [, timestamp, digest] = signature?.match(/^v=(\d{13}),d=([a-f\d]{64})$/i) || [];
  if (!key || !Buffer.isBuffer(body) || !timestamp || Math.abs(Date.now() - Number(timestamp)) > webhookWindowMs) return false;
  const expected = createHmac('sha256', key).update(body).update(timestamp).digest();
  return timingSafeEqual(expected, Buffer.from(digest, 'hex'));
}

export function addMiaTranscriptRoutes(app, auth) {
  app.post(webhook, express.raw({ type: 'application/json', limit: '2mb' }), (req, res) => {
    const project = projectById(req.params.projectId);
    if (!canSaveMiaTranscript(project?.miaEmbed)) return res.sendStatus(404);
    const key = getRetellSettings(project.userId)?.apiKey;
    if (!verifies(req.body, req.get('x-retell-signature'), key)) return res.sendStatus(401);
    let event;
    try { event = JSON.parse(req.body.toString('utf8')); }
    catch { return res.sendStatus(400); }
    const call = event?.call;
    if (event?.event === 'call_ended' && call?.call_type === 'web_call' && typeof call.transcript === 'string') {
      const record = recent(project).find(({ callId, agentId }) => callId === call.call_id && agentId === call.agent_id);
      if (record && !record.text) {
        record.text = call.transcript.trim().slice(0, 48_000);
        persist();
      }
    }
    return res.sendStatus(204);
  });

  app.get('/api/mia/private/:projectId/transcripts', auth, (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    const project = projectById(req.params.projectId);
    if (!canSaveMiaTranscript(project?.miaEmbed) || project.userId !== req.user.id) return res.sendStatus(404);
    return res.json({ transcripts: recent(project).filter(({ text }) => text).map(({ callId, startedAt, text }) => ({ callId, startedAt, text })) });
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
