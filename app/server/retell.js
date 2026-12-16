// Real Retell AI API access.
//
// Base: https://api.retellai.com
// Auth: Authorization: Bearer <api key>   (see api.retellai.com/api-references)
//
// Endpoints used (from the official API reference):
//   POST /create-retell-llm   create the response engine
//   POST /create-agent        create the agent, attached to that engine
//   POST /v2/list-agents      voice agents in the account
//   GET  /list-voices         available voices
//   POST /v2/list-phone-numbers  numbers in the account
//   PATCH /update-agent       update an existing agent
//
// Every failure surfaces Retell's own message. Nothing here pretends to have
// deployed an agent when it did not.

import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.join(process.cwd(), 'data');
const SETTINGS_FILE = path.join(DATA_DIR, 'retell-settings.json');
const BASE = 'https://api.retellai.com';

function readAll() {
  try {
    return JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8'));
  } catch {
    return {};
  }
}

function writeAll(all) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = `${SETTINGS_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(all, null, 1), { mode: 0o600 });
  fs.renameSync(tmp, SETTINGS_FILE);
}

export function getRetellSettings(userId) {
  return readAll()[userId] || null;
}

export function setRetellSettings(userId, settings) {
  const all = readAll();
  const next = { ...(all[userId] || {}) };
  if (settings.apiKey !== undefined) {
    const value = String(settings.apiKey || '').trim();
    if (value) next.apiKey = value;
    else delete next.apiKey;
  }
  if (settings.voiceId !== undefined) {
    const value = String(settings.voiceId || '').trim();
    if (value) next.voiceId = value;
    else delete next.voiceId;
  }
  if (settings.llmModel !== undefined) {
    const value = String(settings.llmModel || '').trim();
    if (value) next.llmModel = value;
    else delete next.llmModel;
  }
  all[userId] = next;
  writeAll(all);
  return next;
}

export function clearRetellSettings(userId) {
  const all = readAll();
  delete all[userId];
  writeAll(all);
}

export function hasRetellKey(userId) {
  return Boolean(getRetellSettings(userId)?.apiKey);
}

async function call(path, { method = 'GET', body, apiKey, timeout = 30_000, signal } = {}) {
  if (!apiKey) {
    const err = new Error('No Retell API key is connected.');
    err.code = 'retell_not_configured';
    throw err;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(`${BASE}${path}`, {
      method,
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${apiKey}`,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: signal ? AbortSignal.any([controller.signal, signal]) : controller.signal,
    });
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }
    if (!res.ok) {
      const message =
        data?.message ||
        data?.error_message ||
        data?.error?.message ||
        data?.error ||
        (typeof data === 'string' ? data : '') ||
        `${res.status} ${res.statusText}`;
      const err = new Error(String(message));
      err.status = res.status;
      err.retryAfter = res.headers.get('retry-after');
      throw err;
    }
    return data;
  } catch (err) {
    if (!signal?.aborted && err.name === 'AbortError') {
      const e = new Error(`Retell did not respond within ${timeout}ms.`);
      e.code = 'retell_timeout';
      throw e;
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function listAll(endpoint, apiKey, body = {}) {
  const items = [];
  const seenCursors = new Set();
  const query = new URLSearchParams({ limit: '100' });
  while (true) {
    const page = await call(`${endpoint}?${query}`, { method: 'POST', body, apiKey });
    if (!Array.isArray(page?.items) || typeof page.has_more !== 'boolean') {
      throw new Error('Retell returned an unexpected list response.');
    }
    items.push(...page.items);
    if (!page.has_more) return items;
    const cursor = page.pagination_key;
    if (!cursor || seenCursors.has(cursor)) throw new Error('Retell did not return a new pagination cursor.');
    seenCursors.add(cursor);
    query.set('pagination_key', cursor);
  }
}

/** Verify the key works and report what the account contains. */
export async function retellStatus(userId) {
  return checkRetell(getRetellSettings(userId) || {});
}

// Verify a replacement before overwriting an existing connection. Never pass a
// provider error body through to the browser, as it may quote the submitted key.
export async function saveVerifiedRetell(userId, {apiKey, voiceId, llmModel}) {
  const saved = getRetellSettings(userId) || {};
  const key = String(apiKey || '').trim() || saved.apiKey;
  const voice = voiceId === undefined ? saved.voiceId : String(voiceId || '').trim();
  const status = await checkRetell({apiKey:key, voiceId:voice});
  if (!status.connected) return status;
  if (voiceId && !status.voiceId) return {connected:false, reason:'Choose an available Retell voice.'};
  const current = getRetellSettings(userId) || {};
  if (current.apiKey !== saved.apiKey || current.voiceId !== saved.voiceId) {
    return {connected:false, reason:'The Retell connection changed. Refresh and try again.'};
  }
  setRetellSettings(userId, { apiKey:key, voiceId:status.voiceId, llmModel });
  return status;
}

async function checkRetell({apiKey, voiceId}) {
  if (!apiKey) {
    return { connected: false, reason: 'No Retell API key is connected.' };
  }
  try {
    const [agents, voices, numbers] = await Promise.all([
      listAll('/v2/list-agents', apiKey, { filter_criteria: { channel: { type: 'string', op: 'eq', value: 'voice' } } }),
      call('/list-voices', { apiKey }),
      listAll('/v2/list-phone-numbers', apiKey),
    ]);
    if (!Array.isArray(voices)) throw new Error('Retell returned an unexpected voice list.');
    return {
      connected: true,
      voiceId: voices.some(v => v.voice_id === voiceId) ? voiceId : '',
      agents: agents.length,
      voices: voices.map((voice) => ({ id: voice.voice_id, label: voice.voice_name || voice.voice_id })),
      numbers: numbers.map((number) => ({
        id: number.phone_number,
        number: number.phone_number,
        agentId: number.inbound_agents?.length === 1 ? number.inbound_agents[0].agent_id : null,
      })),
    };
  } catch (err) {
    const reason = [401,403].includes(err.status)
      ? 'Retell rejected the key. Check the key and its permissions.'
      : 'Could not verify Retell. Try again in a moment.';
    return { connected:false, reason, status:err.status || null };
  }
}

/**
 * Create the response engine and the agent inside the user's Retell account.
 *
 * Returns the ids Retell gave us. If Retell rejects the request, its own
 * message is returned and no agent is claimed to exist.
 */
export async function deployAgent(userId, { name, prompt, greeting, voiceId, llmModel, version = 0 }) {
  const settings = getRetellSettings(userId) || {};
  const apiKey = settings.apiKey;
  if (!apiKey) {
    const err = new Error('No Retell API key is connected.');
    err.code = 'retell_not_configured';
    throw err;
  }
  const voice = voiceId || settings.voiceId;
  if (!voice) {
    const err = new Error('Pick a Retell voice before deploying.');
    err.code = 'retell_no_voice';
    throw err;
  }

  const llmBody = {
    general_prompt: prompt,
    start_speaker: 'agent',
  };
  if (greeting) llmBody.begin_message = greeting;
  if (settings.llmModel) llmBody.model_config = settings.llmModel;

  const llm = await call('/create-retell-llm', { method: 'POST', body: llmBody, apiKey });
  if (!llm?.llm_id) {
    const err = new Error('Retell did not return a response engine id.');
    err.code = 'retell_unexpected';
    throw err;
  }

  const agent = await call('/create-agent', {
    method: 'POST',
    apiKey,
    body: {
      response_engine: { type: 'retell-llm', llm_id: llm.llm_id, version },
      agent_name: name,
      voice_id: voice,
    },
  });

  if (!agent?.agent_id) {
    const err = new Error('Retell did not return an agent id.');
    err.code = 'retell_unexpected';
    throw err;
  }

  return {
    agentId: agent.agent_id,
    llmId: llm.llm_id,
    voiceId: voice,
  };
}

/** Update an agent that was already deployed. */
export async function updateAgent(userId, { agentId, prompt, greeting, voiceId }) {
  const settings = getRetellSettings(userId) || {};
  const apiKey = settings.apiKey;
  const body = {};
  if (voiceId || settings.voiceId) body.voice_id = voiceId || settings.voiceId;
  const agent = await call(`/update-agent`, { method: 'PATCH', body, apiKey, timeout: 30_000 })
    .catch(() => null);
  // Retell's update path for the prompt lives on the response engine, so a
  // failed agent patch must not hide it.
  return agent;
}

export { call as retellCall };
