import {isFalModel,studioModels} from '../shared/studioModels.js';
import {requireFalRoute,falWebsite} from './falDesign.js';
import { visionMessage } from './vision.js';
// Real LLM access.
//
// One interface, several providers. Nothing here fakes a response: if no
// provider is reachable the caller gets a typed failure with a reason, and
// the UI says so plainly.
//
//   ollama    — a local model server (http://127.0.0.1:11434)
//   openai    — any OpenAI-compatible /v1/chat/completions endpoint:
//               OpenAI, OpenRouter, Groq, Together, Fireworks, vLLM,
//               LM Studio, llama.cpp's server, and so on
//   anthropic — api.anthropic.com/v1/messages
//
// Configuration is resolved per user: their saved settings win, then the
// server's environment, then auto-detection of a local Ollama.

import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';

const DATA_DIR = path.join(process.cwd(), 'data');
const SETTINGS_FILE = path.join(DATA_DIR, 'llm-settings.json');

const DEFAULT_TIMEOUT_MS = 90_000;

// Resolutions and model lists are cached briefly: a local model server
// serialises requests, and the UI asks for the status on every page load.
const configCache = new Map();
const CONFIG_CACHE_MS = 60_000;
const modelCache = new Map();
const MODEL_CACHE_MS = 60_000;
const WEBSITE_MODEL_SETUP = 'Connect Claude or a compatible OpenAI or OpenRouter model for website builds.';
const claudeWebsiteModel = /^(?:anthropic\/)?claude-(?:opus|sonnet|fable)-[\d.]+(?:-[\d]+)?$/;

/* ------------------------------------------------------------------ */
/* Stored settings                                                     */
/* ------------------------------------------------------------------ */

function readSettings() {
  try {
    return JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8'));
  } catch {
    return {};
  }
}

function writeSettings(all) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = `${SETTINGS_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(all, null, 1), { mode: 0o600 });
  fs.renameSync(tmp, SETTINGS_FILE);
}

export function getUserSettings(userId) {
  return readSettings()[userId] || null;
}

export function setUserSettings(userId, settings) {
  configCache?.delete(userId);
  const all = readSettings();
  const next = { ...(all[userId] || {}) };

  for (const key of ['provider', 'baseUrl', 'model']) {
    if (settings[key] !== undefined) {
      const value = String(settings[key] || '').trim();
      if (value) next[key] = value;
      else delete next[key];
    }
  }
  if (settings.apiKey !== undefined) {
    const value = String(settings.apiKey || '').trim();
    if (value) next.apiKey = value;
    else delete next.apiKey;
  }
  if (settings.enabled !== undefined) next.enabled = Boolean(settings.enabled);

  all[userId] = next;
  writeSettings(all);
  return next;
}

export function clearUserSettings(userId) {
  configCache?.delete(userId);
  const all = readSettings();
  delete all[userId];
  writeSettings(all);
}

/* ------------------------------------------------------------------ */
/* Resolution                                                          */
/* ------------------------------------------------------------------ */

const cleanBase = (url, fallback) => String(url || '').trim().replace(/\/+$/, '') || fallback;

function envConfig() {
  const provider = String(process.env.LLM_PROVIDER || '').trim().toLowerCase();
  const baseUrl = cleanBase(process.env.LLM_BASE_URL, '');
  const apiKey = String(process.env.LLM_API_KEY || '').trim();
  const model = String(process.env.LLM_MODEL || '').trim();
  if (!provider && !baseUrl && !apiKey) return null;
  return {
    provider: provider || (baseUrl.includes('11434') ? 'ollama' : 'openai'),
    baseUrl,
    apiKey,
    model,
    enabled: true,
    source: 'environment',
  };
}

/**
 * Work out which provider to use for a user.
 * Never throws: returns `{ ok:false, reason }` when nothing is usable.
 */
export async function resolveConfig(userId) {
  const cached = configCache.get(userId);
  if (cached && cached.ok && Date.now() - cached.at < CONFIG_CACHE_MS) return cached.config;

  const config = await resolveConfigUncached(userId);
  const current = configCache.get(userId);
  if (current && current !== cached) return current.config;
  if (config.ok) configCache.set(userId, { at: Date.now(), config });
  else if (cached && cached.ok) {
    // The probe just failed — most likely the model server is busy. Keep the
    // last known-good configuration rather than reporting a false negative.
    return cached.config;
  }
  return config;
}

async function resolveConfigUncached(userId) {
  const saved = userId ? getUserSettings(userId) : null;
  const env = envConfig();

  const candidates = [];
  if (saved && saved.enabled !== false) {
    // A provider the user chose is authoritative. If it is broken, say so —
    // silently falling back to a different model would be confusing and
    // would hide a bad API key.
    candidates.push({ ...saved, source: 'account', authoritative: true });
  } else if (env) {
    candidates.push(env);
  }

  if (process.env.IRIE_HOSTED_PREVIEW !== '1') {
    candidates.push({
      provider: 'ollama',
      baseUrl: cleanBase(process.env.OLLAMA_HOST, 'http://127.0.0.1:11434'),
      apiKey: '',
      model: process.env.OLLAMA_MODEL || '',
      enabled: true,
      source: 'detected',
    });
  }

  const tried = [];
  for (const config of candidates) {
    const provider = PROVIDERS[config.provider];
    if (!provider) {
      tried.push(`${config.provider}: unknown provider`);
      continue;
    }
    try {
      // A key that cannot make a call is not "connected". Some providers
      // (OpenRouter) publish their model list without authentication, so
      // listing models alone would prove nothing.
      if (provider.verifyKey && config.apiKey) await provider.verifyKey(config);
      const models = await listModelsCached(provider, config);
      const model = config.model && models.includes(config.model) ? config.model : models[0];
      if (!model) {
        tried.push(`${config.provider}: no models available`);
        continue;
      }
      return {
        ok: true,
        provider: config.provider,
        providerLabel: provider.label,
        baseUrl: provider.baseUrl(config),
        model,
        models,
        source: config.source,
        apiKey: config.apiKey || '',
        hasApiKey: Boolean(config.apiKey),
      };
    } catch (err) {
      tried.push(`${config.provider}: ${err.message}`);
      if (config.authoritative) {
        return {
          ok: false,
          reason: `${provider.label} is set but not working: ${err.message}`,
          detail: tried.join(' · '),
          tried,
          provider: config.provider,
        };
      }
    }
  }

  return {
    ok: false,
    reason: 'No language model is connected.',
    detail: tried.join(' · '),
    tried,
  };
}

/* ------------------------------------------------------------------ */
/* Model-list cache                                                    */
/* ------------------------------------------------------------------ */

// Listing models is a network round-trip that the status endpoint hits on
// every page load. A local model server serialises requests, so this is
// cached briefly to keep the UI responsive.
async function listModelsCached(provider, config) {
  const credential = createHash('sha256').update(config.apiKey || '').digest('hex');
  const key = `${provider.id}:${provider.baseUrl(config)}:${credential}`;
  const hit = modelCache.get(key);
  if (hit && Date.now() - hit.at < MODEL_CACHE_MS) return hit.models;
  const models = await provider.listModels(config);
  modelCache.set(key, { at: Date.now(), models });
  return models;
}

/* ------------------------------------------------------------------ */
/* HTTP helpers                                                        */
/* ------------------------------------------------------------------ */

async function fetchJson(url, { method = 'GET', body, headers = {}, timeout = DEFAULT_TIMEOUT_MS, signal } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(url, {
      method,
      headers: { 'content-type': 'application/json', ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: signal ? AbortSignal.any([controller.signal, signal]) : controller.signal,
    });
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      throw new Error(`${res.status} ${res.statusText}: ${text.slice(0, 160)}`);
    }
    if (!res.ok) {
      const message =
        data?.error?.message ||
        data?.message ||
        (typeof data === 'string' ? data : '') ||
        `${res.status} ${res.statusText}`;
      throw Object.assign(new Error(message), { status: res.status });
    }
    return data;
  } catch (err) {
    if (signal?.aborted) throw err;
    if (err.name === 'AbortError') throw new Error(`Timed out after ${timeout}ms`);
    throw err;
  }
}

/* ------------------------------------------------------------------ */
/* Providers                                                           */
/* ------------------------------------------------------------------ */

const ollama = {
  id: 'ollama',
  label: 'Ollama (local)',
  blurb: 'A model running on this machine. Nothing leaves the computer.',
  defaultBaseUrl: 'http://127.0.0.1:11434',
  needsKey: false,
  baseUrl: (c) => cleanBase(c.baseUrl, 'http://127.0.0.1:11434'),
  async listModels(c) {
    const data = await fetchJson(`${ollama.baseUrl(c)}/api/tags`, { timeout: 12000 });
    const models = (data.models || []).map((m) => ({
      name: m.name,
      tools: (m.capabilities || []).includes('tools'),
      size: m.details?.parameter_size || '',
    }));
    // Tool-capable models first, then the largest — the strongest default.
    const rank = (m) => {
      const n = parseInt(String(m.size).replace(/[^0-9.]/g, ''), 10);
      return (m.tools ? 1000 : 0) + (Number.isFinite(n) ? n : 0);
    };
    return models.sort((a, b) => rank(b) - rank(a)).map((m) => m.name);
  },
  async stream(
    c,
    { system, messages, model, temperature = 0.4, maxTokens = 400, signal, tools },
    onDelta,
    onToolCall
  ) {
    return streamRequest(
      `${ollama.baseUrl(c)}/api/chat`,
      {
        method: 'POST',
        provider: 'ollama',
        signal,
        headers: c.apiKey ? { authorization: `Bearer ${c.apiKey}` } : {},
        body: {
          model,
          stream: true,
          messages: [
            ...(system ? [{ role: 'system', content: system }] : []),
            ...messages,
          ],
          options: { temperature, num_predict: maxTokens },
          ...(tools?.length ? { tools } : {}),
        },
      },
      onDelta,
      onToolCall
    );
  },

  async chat(c, { system, messages, model, temperature = 0.4, maxTokens = 400 }) {
    const payload = {
      model,
      stream: false,
      messages: [
        ...(system ? [{ role: 'system', content: system }] : []),
        ...messages,
      ],
      options: { temperature, num_predict: maxTokens },
    };
    const data = await fetchJson(`${ollama.baseUrl(c)}/api/chat`, {
      method: 'POST',
      body: payload,
      headers: c.apiKey ? { authorization: `Bearer ${c.apiKey}` } : {},
    });
    const text = (data.message?.content || '').trim();
    if (!text) throw new Error('The model returned an empty reply.');
    return { text, usage: { ...(data.eval_count ? { output_tokens: data.eval_count } : {}) } };
  },
};

const openai = {
  id: 'openai',
  label: 'OpenAI-compatible',
  blurb:
    'OpenAI itself, or any endpoint that speaks /v1/chat/completions — OpenRouter, Groq, Together, Fireworks, vLLM, LM Studio, llama.cpp.',
  defaultBaseUrl: 'https://api.openai.com/v1',
  needsKey: true,
  baseUrl: (c) => cleanBase(c.baseUrl, 'https://api.openai.com/v1'),
  async listModels(c) {
    const data = await fetchJson(`${openai.baseUrl(c)}/models`, {
      headers: c.apiKey ? { authorization: `Bearer ${c.apiKey}` } : {},
      timeout: 15_000,
    });
    return (data.data || []).map((m) => m.id).sort();
  },
  async stream(
    c,
    { system, messages, model, temperature = 0.4, maxTokens = 400, signal, tools },
    onDelta,
    onToolCall
  ) {
    return streamRequest(
      `${openai.baseUrl(c)}/chat/completions`,
      {
        method: 'POST',
        provider: 'openai',
        signal,
        headers: c.apiKey ? { authorization: `Bearer ${c.apiKey}` } : {},
        body: {
          model,
          stream: true,
          messages: [
            ...(system ? [{ role: 'system', content: system }] : []),
            ...messages,
          ],
          temperature,
          max_tokens: maxTokens,
          ...(tools?.length ? { tools } : {}),
        },
      },
      onDelta,
      onToolCall
    );
  },

  async chat(c, { system, messages, model, temperature = 0.4, maxTokens = 400 }) {
    const payload = {
      model,
      messages: [
        ...(system ? [{ role: 'system', content: system }] : []),
        ...messages,
      ],
      temperature,
      max_tokens: maxTokens,
    };
    const data = await fetchJson(`${openai.baseUrl(c)}/chat/completions`, {
      method: 'POST',
      body: payload,
      headers: c.apiKey ? { authorization: `Bearer ${c.apiKey}` } : {},
    });
    const text = (data.choices?.[0]?.message?.content || '').trim();
    if (!text) throw new Error('The model returned an empty reply.');
    return { text, usage: data.usage || {} };
  },
};


const openrouter = {
  id: 'openrouter',
  label: 'OpenRouter',
  blurb:
    'One key, every model — paid or free. OpenRouter routes to hundreds of models behind one API.',
  defaultBaseUrl: 'https://openrouter.ai/api/v1',
  needsKey: true,
  baseUrl: (c) => cleanBase(c.baseUrl, 'https://openrouter.ai/api/v1'),
  headers: (c) => ({
    // OpenRouter uses these for attribution on the dashboard.
    'HTTP-Referer': c.referer || 'https://irie.ai',
    'X-Title': c.title || 'Irie AI',
  }),
  /**
   * OpenRouter's model list is public, so listing models does not prove the
   * key is good. Check the key itself, or the app would claim to be
   * connected with a key that cannot make a single call.
   */
  async verifyKey(c) {
    if (!c.apiKey) {
      const err = new Error('No OpenRouter API key is connected.');
      err.code = 'openrouter_no_key';
      throw err;
    }
    const data = await fetchJson(`${openrouter.baseUrl(c)}/key`, {
      headers: { ...openrouter.headers(c), authorization: `Bearer ${c.apiKey}` },
      timeout: 15_000,
    });
    return data || {};
  },

  async listModels(c) {
    const data = await fetchJson(`${openrouter.baseUrl(c)}/models${c.apiKey && openrouter.baseUrl(c) === openrouter.defaultBaseUrl ? '/user' : ''}`, {
      headers: { ...openrouter.headers(c), ...(c.apiKey ? { authorization: `Bearer ${c.apiKey}` } : {}) },
      timeout: 20_000,
    });
    return (data.data || []).map((m) => m.id);
  },
  async listModelsDetailed(c) {
    const data = await fetchJson(`${openrouter.baseUrl(c)}/models`, {
      headers: { ...openrouter.headers(c), ...(c.apiKey ? { authorization: `Bearer ${c.apiKey}` } : {}) },
      timeout: 20_000,
    });
    return (data.data || []).map((m) => {
      const prompt = Number(m.pricing?.prompt || 0);
      const completion = Number(m.pricing?.completion || 0);
      // Only these are genuinely free. A model with no token price is often
      // not priced per token at all (an image or audio model), not free.
      const free = m.id.endsWith(':free') || m.id === 'openrouter/free';
      // OpenRouter prices are per token; show the blended per-million figure.
      const perMillion = (prompt + completion) / 2;
      let price = '—';
      if (free) price = 'Free';
      else if (perMillion >= 0.1) price = `$${perMillion.toFixed(2)}/M`;
      else if (perMillion >= 0.01) price = `$${perMillion.toFixed(3)}/M`;
      else if (perMillion > 0) price = '<$0.01/M';
      return {
        id: m.id,
        label: m.name || m.id,
        free,
        price,
        context: m.context_length || null,
        tools: (m.supported_parameters || []).includes('tools'),
      };
    });
  },
  async chat(c, { system, messages, model, temperature = 0.4, maxTokens = 400 }) {
    const data = await fetchJson(`${openrouter.baseUrl(c)}/chat/completions`, {
      method: 'POST',
      body: {
        model,
        messages: [
          ...(system ? [{ role: 'system', content: system }] : []),
          ...messages,
        ],
        temperature,
        max_tokens: maxTokens,
      },
      headers: { ...openrouter.headers(c), ...(c.apiKey ? { authorization: `Bearer ${c.apiKey}` } : {}) },
    });
    const text = (data.choices?.[0]?.message?.content || '').trim();
    if (!text) throw new Error('The model returned an empty reply.');
    return { text, usage: data.usage || {} };
  },
  async stream(c, { system, messages, model, temperature = 0.4, maxTokens = 400, signal }, onDelta) {
    return streamRequest(
      `${openrouter.baseUrl(c)}/chat/completions`,
      {
        method: 'POST',
        provider: 'openai',
        signal,
        headers: { ...openrouter.headers(c), ...(c.apiKey ? { authorization: `Bearer ${c.apiKey}` } : {}) },
        body: {
          model,
          stream: true,
          messages: [
            ...(system ? [{ role: 'system', content: system }] : []),
            ...messages,
          ],
          temperature,
          max_tokens: maxTokens,
        },
      },
      onDelta
    );
  },
};

const anthropic = {
  id: 'anthropic',
  label: 'Anthropic',
  blurb: 'Claude models, through the Messages API.',
  defaultBaseUrl: 'https://api.anthropic.com/v1',
  needsKey: true,
  baseUrl: (c) => cleanBase(c.baseUrl, 'https://api.anthropic.com/v1'),
  async listModels(c) {
    const data = await fetchJson(`${anthropic.baseUrl(c)}/models`, {
      headers: {
        'x-api-key': c.apiKey,
        'anthropic-version': '2023-06-01',
      },
      timeout: 15_000,
    });
    return (data.data || []).map((m) => m.id).sort();
  },
  async stream(
    c,
    { system, messages, model, temperature = 0.4, maxTokens = 400, signal, tools },
    onDelta,
    onToolCall
  ) {
    const turns = messages.length ? messages : [{ role: 'user', content: 'Hello.' }];
    return streamRequest(
      `${anthropic.baseUrl(c)}/messages`,
      {
        method: 'POST',
        provider: 'anthropic',
        signal,
        headers: { 'x-api-key': c.apiKey, 'anthropic-version': '2023-06-01' },
        body: {
          model,
          system: system || undefined,
          stream: true,
          messages: turns.map((m) => ({
            role: m.role === 'assistant' ? 'assistant' : 'user',
            content: m.content,
          })),
          temperature,
          max_tokens: maxTokens,
          ...(tools?.length
            ? {
                tools: tools.map((t) => ({
                  name: t.function.name,
                  description: t.function.description,
                  input_schema: t.function.parameters,
                })),
              }
            : {}),
        },
      },
      onDelta,
      onToolCall
    );
  },

  async chat(c, { system, messages, model, temperature = 0.4, maxTokens = 400, signal }) {
    // Anthropic takes the system prompt separately and requires the first
    // user turn to exist.
    const turns = messages.length ? messages : [{ role: 'user', content: 'Hello.' }];
    const data = await fetchJson(`${anthropic.baseUrl(c)}/messages`, {
      method: 'POST',
      signal,
      body: {
        model,
        system: system || undefined,
        messages: turns.map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content })),
        temperature,
        max_tokens: maxTokens,
      },
      headers: {
        'x-api-key': c.apiKey,
        'anthropic-version': '2023-06-01',
      },
    });
    const text = (data.content || [])
      .filter((block) => block.type === 'text')
      .map((block) => block.text)
      .join('')
      .trim();
    if (!text) throw new Error('The model returned an empty reply.');
    return { text, model: data.model, usage: data.usage || {} };
  },
};

const PROVIDERS = { ollama, openrouter, openai, anthropic };

export const PROVIDER_IDS = Object.keys(PROVIDERS);
export const providerLabel = (id) => PROVIDERS[id]?.label || id;
export const providerInfo = (id) =>
  PROVIDERS[id]
    ? {
        id,
        label: PROVIDERS[id].label,
        blurb: PROVIDERS[id].blurb,
        defaultBaseUrl: PROVIDERS[id].defaultBaseUrl,
        needsKey: PROVIDERS[id].needsKey,
      }
    : null;

/**
 * The catalogue for one provider, with whatever detail it offers.
 * Providers without pricing (Ollama, plain OpenAI) return a bare list.
 */
export async function listModelsDetailed(userId, { provider, baseUrl, apiKey } = {}) {
  const name = provider || 'ollama';
  const impl = PROVIDERS[name];
  if (!impl) throw new Error(`Unknown provider "${name}".`);

  const config = {
    provider: name,
    baseUrl: baseUrl || impl.defaultBaseUrl,
    apiKey: apiKey || getUserSettings(userId)?.apiKey || '',
  };

  if (impl.listModelsDetailed) {
    const models = await impl.listModelsDetailed(config);
    // Free models first — they are the reason to reach for OpenRouter.
    return models.sort((a, b) => {
      if (a.free !== b.free) return a.free ? -1 : 1;
      return String(a.label).localeCompare(String(b.label));
    });
  }

  const ids = await impl.listModels(config);
  return ids.map((id) => ({ id, label: id, free: null, price: null, context: null }));
}


/* ------------------------------------------------------------------ */
/* Streaming                                                           */
/* ------------------------------------------------------------------ */

/**
 * Read a response body as text chunks, splitting into complete lines.
 * Handles both Server-Sent Events ("data: ...\n\n") and the
 * newline-delimited JSON Ollama returns.
 */
async function* lines(body) {
  const decoder = new TextDecoder();
  let buffer = '';
  for await (const chunk of body) {
    buffer += decoder.decode(chunk, { stream: true });
    let nl;
    while ((nl = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, nl).replace(/\r$/, '');
      buffer = buffer.slice(nl + 1);
      if (line) yield line;
    }
  }
  if (buffer.trim()) yield buffer.replace(/\r$/, '');
}

/** Pull the text delta out of one streamed chunk, whatever the provider. */
function deltaFrom(provider, data) {
  if (provider === 'ollama') return data?.message?.content || '';
  if (provider === 'openai') return data?.choices?.[0]?.delta?.content || '';
  if (provider === 'anthropic') {
    if (data?.type === 'content_block_delta') return data.delta?.text || '';
    return '';
  }
  return '';
}

/** Pull a tool call out of one streamed chunk, whatever the provider. */
function toolCallsFrom(provider, data) {
  if (provider === 'ollama') {
    const calls = data?.message?.tool_calls;
    if (!Array.isArray(calls)) return [];
    return calls.map((c) => ({
      id: c?.id || `call_${c?.function?.name || 'tool'}`,
      name: c?.function?.name,
      // Ollama sends arguments as an object; OpenAI sends a JSON string.
      arguments:
        typeof c?.function?.arguments === 'string'
          ? c.function.arguments
          : c?.function?.arguments
            ? JSON.stringify(c.function.arguments)
            : '',
    }));
  }
  if (provider === 'openai') {
    const calls = data?.choices?.[0]?.delta?.tool_calls;
    if (!Array.isArray(calls)) return [];
    return calls.map((c) => ({
      id: c?.id,
      name: c?.function?.name,
      arguments: c?.function?.arguments,
    }));
  }
  if (provider === 'anthropic') {
    if (data?.type === 'content_block_start' && data.content_block?.type === 'tool_use') {
      return [{ id: data.id, name: data.content_block.name, arguments: '' }];
    }
    if (data?.type === 'content_block_delta' && data.delta?.type === 'input_json_delta') {
      return [{ id: data.id, name: null, arguments: data.delta.partial_json || '' }];
    }
    return [];
  }
  return [];
}

async function streamRequest(
  url,
  { method = 'POST', body, headers = {}, provider, signal },
  onDelta,
  onToolCall
) {
  const res = await fetch(url, {
    method,
    headers: { 'content-type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  });

  if (signal?.aborted) {
    const err = new Error('The request was cancelled.');
    err.code = 'llm_cancelled';
    throw err;
  }

  if (!res.ok) {
    const text = await res.text();
    let message = `${res.status} ${res.statusText}`;
    try {
      const data = JSON.parse(text);
      message = data?.error?.message || data?.message || message;
    } catch {
      if (text) message = text.slice(0, 200);
    }
    throw new Error(message);
  }

  let full = '';
  // Tool calls arrive in fragments; they are gathered and handed over at the
  // end of the stream.
  const toolCalls = new Map();

  for await (const line of lines(res.body)) {
    if (line.startsWith('data:')) {
      const payload = line.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;
      let data;
      try {
        data = JSON.parse(payload);
      } catch {
        continue;
      }
      const text = deltaFrom(provider, data);
      if (text) {
        full += text;
        onDelta?.(text);
      }
      for (const call of toolCallsFrom(provider, data)) {
        if (!call) continue;
        const key = call.id || call.name || 'tool';
        const existing = toolCalls.get(key) || { id: key, name: '', arguments: '' };
        if (call.name) existing.name = call.name;
        if (call.arguments) existing.arguments += call.arguments;
        toolCalls.set(key, existing);
      }
    } else if (line.startsWith('{')) {
      // Ollama sends one JSON object per line.
      let data;
      try {
        data = JSON.parse(line);
      } catch {
        continue;
      }
      const text = deltaFrom(provider, data);
      if (text) {
        full += text;
        onDelta?.(text);
      }
      for (const call of toolCallsFrom(provider, data)) {
        if (!call) continue;
        const key = call.id || call.name || 'tool';
        const existing = toolCalls.get(key) || { id: key, name: '', arguments: '' };
        if (call.name) existing.name = call.name;
        if (call.arguments) existing.arguments += call.arguments;
        toolCalls.set(key, existing);
      }
    }
  }

  // Arguments arrive as a JSON string; callers want an object.
  const calls = [...toolCalls.values()]
    .filter((c) => c.name)
    .map((c) => {
      let args = {};
      if (c.arguments && typeof c.arguments === 'string') {
        try {
          args = JSON.parse(c.arguments);
        } catch {
          args = {};
        }
      } else if (c.arguments && typeof c.arguments === 'object') {
        args = c.arguments;
      }
      return { id: c.id, name: c.name, arguments: args };
    });
  if (calls.length && onToolCall) {
    for (const call of calls) onToolCall(call);
  }
  return { text: full, toolCalls: calls };
}

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

/**
 * One completion. Throws a typed Error when no model is connected so the
 * caller can report it honestly rather than substituting a canned reply.
 */
export async function chat(userId, { system, messages, model, strictModel, temperature, maxTokens } = {}) {
  const config = await resolveConfig(userId);
  if (!config.ok) {
    const err = new Error(config.reason);
    err.code = 'llm_not_configured';
    err.detail = config.detail;
    throw err;
  }
  if (strictModel && model && !config.models.includes(model)) {
    throw Object.assign(new Error('The selected model is no longer available from the connected provider.'), { code: 'model_unavailable' });
  }
  const selectedModel = model && config.models.includes(model) ? model : config.model;
  const provider = PROVIDERS[config.provider];
  const result = await provider.chat(config, {
    system,
    messages: messages || [],
    model: selectedModel,
    temperature,
    maxTokens,
  });
  return { ...result, provider: config.provider, providerLabel: config.providerLabel, model: selectedModel };
}

function websiteModels(config) {
  if (!config.ok || !config.hasApiKey) return [];
  const selected = [];
  if (['openrouter', 'anthropic'].includes(config.provider)) {
    for (const id of config.models.filter(id => claudeWebsiteModel.test(id)).sort().reverse().slice(0, 12)) {
      const [, family, version] = id.match(/claude-(opus|sonnet|fable)-([\d.]+)/);
      selected.push({ id, label: `Claude ${family[0].toUpperCase() + family.slice(1)} ${version}` });
    }
  }
  for(const route of studioModels){
    if(config.provider!=='openrouter' && !(config.provider==='openai' && route.family==='openai'))continue;
    const id=config.provider==='openai'?route.id.slice(7):route.id;
    if(config.models.includes(id) && !selected.some(item=>item.id===id))selected.push({id,label:route.label});
  }
  // Preserve the earlier default for existing Sol connections.
  const sol=selected.findIndex(m=>m.id.endsWith('gpt-6.2-sol'));
  if(sol>0 && !selected[0].id.includes('claude-'))selected.unshift(...selected.splice(sol,1));
  return selected;
}

function publicWebsiteModels(config) {
  const models = websiteModels(config);
  return {
    connected: models.length > 0,
    providerLabel: models.length ? config.providerLabel : null,
    model: models.find(({ id }) => id === config.model)?.id || models[0]?.id || null,
    models,
    reason: models.length ? null : WEBSITE_MODEL_SETUP,
  };
}

export async function websiteModelStatus(userId) {
  return publicWebsiteModels(await resolveConfig(userId));
}

export async function connectWebsiteModel(userId, value) {
  const apiKey = typeof value === 'string' ? value.trim() : '';
  if (!/^sk-(?:or-)?[a-z0-9_-]{8,512}$/i.test(apiKey)) {
    throw Object.assign(new Error('Paste an Anthropic, OpenAI or OpenRouter API key.'), { status: 400 });
  }

  const provider = apiKey.startsWith('sk-or-') ? openrouter : apiKey.startsWith('sk-ant-') ? anthropic : openai;
  const connection = { provider: provider.id, baseUrl: provider.defaultBaseUrl, apiKey, enabled: true };
  let models;
  try {
    if (provider.verifyKey) await provider.verifyKey(connection);
    models = await provider.listModels(connection);
  } catch (error) {
    const rejected = [401, 403].includes(error.status);
    const message = rejected
      ? 'The provider rejected this key. Check that it is active and can list models.'
      : 'The provider could not verify the key right now. Try again.';
    throw Object.assign(new Error(message), { status: rejected ? 422 : 502 });
  }
  const config = {
    ...connection, ok: true, providerLabel: provider === openai ? 'OpenAI' : provider.label,
    models, source: 'account', hasApiKey: true,
  };
  const model = websiteModels(config)[0]?.id;
  if (!model) throw Object.assign(new Error('This key does not have access to a supported website build model.'), { status: 422 });
  config.model = model;
  setUserSettings(userId, { ...connection, model });
  configCache.set(userId, { at: Date.now(), config });
  return publicWebsiteModels(config);
}

export async function requireWebsiteModel(userId, model) {
  if(isFalModel(model)){
    await requireFalRoute(userId,model.slice(4));
    return {provider:'fal',providerLabel:'fal'};
  }
  const config = await resolveConfig(userId);
  const models = websiteModels(config);
  if (!models.length) throw Object.assign(new Error(WEBSITE_MODEL_SETUP), { code: 'llm_not_configured' });
  if (!models.some(({ id }) => id === model)) {
    throw Object.assign(new Error('Choose an available build model for this website.'), { code: 'model_unavailable' });
  }
  return config;
}

async function chatWebsite(userId, { system, prompt, model, effort, maxTokens, signal, images }) {
  if(isFalModel(model))return falWebsite(userId,{system,prompt,model,maxTokens,signal,images});
  const config = await requireWebsiteModel(userId, model);
  signal?.throwIfAborted();
  const input = visionMessage(config.provider,`Return a JSON object for this request.\n\n${prompt}`,images);
  if (config.provider === 'anthropic') {
    const result = await anthropic.chat(config, { system, messages: [{ role: 'user', content: input }], model, maxTokens, signal });
    if (result.model !== model && !result.model?.startsWith(`${model}-`)) throw new Error('The provider did not confirm the selected build model.');
    return { ...result, model, provider: config.provider, providerLabel: config.providerLabel };
  }
  const router = config.provider === 'openrouter';
  const headers = { authorization: `Bearer ${config.apiKey}` };
  const data = router
    ? await fetchJson(`${config.baseUrl}/chat/completions`, {
        method: 'POST',
        signal,
        headers: { ...openrouter.headers(config), ...headers },
        body: {
          model,
          messages: [{ role: 'system', content: system }, { role: 'user', content: input }],
          max_tokens: maxTokens,
          ...(claudeWebsiteModel.test(model) ? {} : {
            reasoning: { effort },
            response_format: { type: 'json_object' },
            provider: { require_parameters: true },
          }),
        },
      })
    : await fetchJson(`${config.baseUrl}/responses`, {
        method: 'POST',
        signal,
        headers,
        body: {
          model, instructions: system, input, store: false,
          max_output_tokens: maxTokens,
          reasoning: { effort },
          text: { format: { type: 'json_object' } },
        },
      });

  const reported = String(data?.model || '').replace(/^openai\//, '');
  const expected = model.replace(/^openai\//, '');
  const alias = reported.startsWith(`${expected}-`) && /^\d{4}-\d{2}-\d{2}$/.test(reported.slice(expected.length + 1));
  if (reported !== expected && !alias) throw new Error('The provider did not confirm the selected build model.');

  const text = router
    ? data.choices?.[0]?.message?.content
    : data.output?.filter(({ type }) => type === 'message')
        .flatMap(({ content }) => content || []).filter(({ type }) => type === 'output_text')
        .map(({ text }) => text).join('');
  if (typeof text !== 'string' || !text.trim()) throw new Error('The build model returned an empty reply.');
  return { text, model, provider: config.provider, providerLabel: config.providerLabel, usage: data.usage || {} };
}

/**
 * A streamed completion. `onDelta` receives each piece of text as it is
 * produced, so the caller can show the reply as it is written.
 */
export async function chatStream(
  userId,
  { system, messages, model, temperature, maxTokens, onDelta, signal, tools, onToolCall } = {}
) {
  const config = await resolveConfig(userId);
  if (!config.ok) {
    const err = new Error(config.reason);
    err.code = 'llm_not_configured';
    err.detail = config.detail;
    throw err;
  }
  const provider = PROVIDERS[config.provider];
  const result = await provider.stream(
    config,
    {
      system,
      messages: messages || [],
      model: model && config.models.includes(model) ? model : config.model,
      temperature,
      maxTokens,
      signal,
      tools,
    },
    onDelta,
    onToolCall
  );
  const clean = (result?.text || '').trim();
  if (!clean && !(result?.toolCalls || []).length) {
    throw new Error('The model returned an empty reply.');
  }
  return {
    text: clean,
    toolCalls: result?.toolCalls || [],
    provider: config.provider,
    providerLabel: config.providerLabel,
    model: config.model,
  };
}

/**
 * A completion constrained to JSON. Used by the builder chat to read facts
 * out of a freeform sentence.
 */
export async function chatJson(userId, { system, prompt, model, strictModel, temperature = 0, maxTokens = 900, websiteEffort, signal, images } = {}) {
  const raw = websiteEffort
    ? await chatWebsite(userId, { system, prompt, model, maxTokens, effort: websiteEffort, signal, images })
    : await chat(userId, { system, messages: [{ role: 'user', content: prompt }], model, strictModel, temperature, maxTokens });
  const text = raw.text.trim();
  const body = extractJson(text);
  if (!body) throw new Error('The model did not return JSON.');
  let data;
  try {
    data = JSON.parse(body);
  } catch (err) {
    throw new Error(`The model returned JSON that could not be read: ${err.message}`);
  }
  return { data, ...raw };
}

/**
 * Find a JSON object in a model reply.
 *
 * Models wrap JSON in prose, fences, or both. This walks the string keeping
 * a brace count so it finds the whole object rather than the first `}`.
 */
function extractJson(text) {
  const candidates = [];
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenced) candidates.push(fenced[1]);

  for (const source of [text, ...candidates]) {
    const start = source.indexOf('{');
    if (start < 0) continue;
    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let i = start; i < source.length; i++) {
      const ch = source[i];
      if (escaped) {
        escaped = false;
        continue;
      }
      if (ch === '\\') {
        escaped = true;
        continue;
      }
      if (ch === '"') {
        inString = !inString;
        continue;
      }
      if (inString) continue;
      if (ch === '{') depth += 1;
      else if (ch === '}') {
        depth -= 1;
        if (depth === 0) {
          const candidate = source.slice(start, i + 1);
          try {
            JSON.parse(candidate);
            return candidate;
          } catch {
            /* try the next candidate */
          }
        }
      }
    }
  }
  return null;
}
