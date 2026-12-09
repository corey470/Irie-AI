// Server-side speech.
//
// Two providers, both real REST APIs:
//
//   elevenlabs      api.elevenlabs.io — the cloud behind Voice Studio
//   openai          any /v1/audio/speech endpoint, including a local
//                   VoiceStudio server (it speaks the OpenAI protocol)
//
// When neither is configured, the browser speaks the reply itself using the
// Web Speech API. That is a real fallback, not a pretend one — and if the
// browser cannot speak either, the reply is still shown as text.
//
// Nothing here invents audio. If a provider fails, the failure is reported.

import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.join(process.cwd(), 'data');
const SETTINGS_FILE = path.join(DATA_DIR, 'tts-settings.json');

export const TTS_PROVIDERS = [
  {
    id: 'local',
    label: 'Local speech server',
    blurb:
      'An open-source server on this machine that speaks the OpenAI audio protocol — VoiceStudio, or anything else like it. Nothing leaves the computer.',
    needsKey: false,
    defaultBaseUrl: 'http://127.0.0.1:3900',
  },
  {
    id: 'openai',
    label: 'OpenAI-compatible speech',
    blurb: 'Any /v1/audio/speech endpoint, local or hosted.',
    needsKey: false,
    defaultBaseUrl: 'http://127.0.0.1:3900',
  },
  {
    id: 'elevenlabs',
    label: 'ElevenLabs (cloud)',
    blurb: 'The hosted service. Needs an ElevenLabs API key and sends the text off the machine.',
    needsKey: true,
    defaultBaseUrl: 'https://api.elevenlabs.io',
  },
];

/**
 * Ports where an open-source speech server is commonly found.
 *
 * VoiceStudio is one of them. Anything speaking /v1/audio/voices will do.
 */
export const LOCAL_SPEECH_PORTS = [3900, 5000, 8000, 8080, 11434, 3000, 5001];

/**
 * Find a local speech server.
 *
 * Probes the usual ports and reports what actually answers, so the settings
 * page can offer a real choice instead of a URL to guess at.
 */
export async function discoverLocalServers({ timeout = 900 } = {}) {
  const found = [];
  await Promise.all(
    LOCAL_SPEECH_PORTS.map(async (port) => {
      const base = `http://127.0.0.1:${port}`;
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeout);
        const res = await fetch(`${base}/v1/audio/voices`, { signal: controller.signal });
        clearTimeout(timer);
        if (!res.ok) return;
        const data = await res.json();
        const voices = Array.isArray(data?.voices) ? data.voices.length : 0;
        if (!voices) return;
        const health = await fetch(`${base}/health`).catch(() => null);
        const info = health?.ok ? await health.json().catch(() => null) : null;
        found.push({
          baseUrl: base,
          port,
          voices,
          product: info?.product || null,
          version: info?.version || null,
        });
      } catch {
        /* not there */
      }
    })
  );
  return found.sort((a, b) => a.port - b.port);
}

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

export function getTtsSettings(userId) {
  return readSettings()[userId] || null;
}

export function setTtsSettings(userId, settings) {
  const all = readSettings();
  const next = { ...(all[userId] || {}) };
  for (const key of ['provider', 'baseUrl', 'voice', 'model']) {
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
  all[userId] = next;
  writeSettings(all);
  return next;
}

export function clearTtsSettings(userId) {
  const all = readSettings();
  delete all[userId];
  writeSettings(all);
}

export function ttsStatus(userId) {
  const settings = getTtsSettings(userId);
  if (!settings?.provider) {
    return {
      connected: false,
      reason: 'No server voice is connected. The browser will speak the replies.',
      providers: TTS_PROVIDERS,
    };
  }
  return {
    connected: true,
    provider: settings.provider,
    baseUrl: settings.baseUrl || null,
    voice: settings.voice || null,
    model: settings.model || null,
    hasApiKey: Boolean(settings.apiKey),
    providers: TTS_PROVIDERS,
  };
}

/** The voices a provider offers, if it can be asked. */
export async function listVoices(userId) {
  const settings = getTtsSettings(userId);
  if (!settings?.provider) return [];

  const base = (settings.baseUrl || '').replace(/\/+$/, '');

  if (settings.provider === 'elevenlabs') {
    const res = await fetch(`${base || 'https://api.elevenlabs.io'}/v1/voices`, {
      headers: { 'xi-api-key': settings.apiKey || '' },
    });
    if (!res.ok) throw new Error(await readError(res));
    const data = await res.json();
    return (data.voices || []).map((v) => ({ id: v.voice_id, label: v.name, preview: v.preview_url || null }));
  }

  if (settings.provider === 'local' || settings.provider === 'openai') {
    const res = await fetch(`${base}/v1/audio/voices`, {
      headers: settings.apiKey ? { authorization: `Bearer ${settings.apiKey}` } : {},
    });
    if (!res.ok) throw new Error(await readError(res));
    const data = await res.json();
    const list = Array.isArray(data) ? data : data.voices || data.data || [];
    return list.map((v) => ({ id: v.id || v.voice_id || v.name, label: v.name || v.label || v.id, preview: v.preview_url || null }));
  }

  return [];
}

async function readError(res) {
  const text = await res.text();
  try {
    const data = JSON.parse(text);
    return data?.error?.message || data?.message || `${res.status} ${res.statusText}`;
  } catch {
    return text.slice(0, 200) || `${res.status} ${res.statusText}`;
  }
}

/**
 * Synthesise speech.
 *
 * Returns `{ audio: Buffer, format, contentType }`. Throws with the
 * provider's own message when it fails.
 */
export async function synthesise(userId, { text, voice, model } = {}) {
  const settings = getTtsSettings(userId);
  if (!settings?.provider) {
    const err = new Error('No server voice is connected.');
    err.code = 'tts_not_configured';
    throw err;
  }
  const body = String(text || '').slice(0, 4000).trim();
  if (!body) {
    const err = new Error('Nothing to say.');
    err.code = 'tts_empty';
    throw err;
  }

  const base = (settings.baseUrl || '').replace(/\/+$/, '');
  const useVoice = voice || settings.voice;
  const useModel = model || settings.model;

  if (settings.provider === 'elevenlabs') {
    const voiceId = useVoice || '21m00Tcm4TlvDq8ikWAM'; // ElevenLabs' default voice
    const res = await fetch(`${base || 'https://api.elevenlabs.io'}/v1/text-to-speech/${encodeURIComponent(voiceId)}`, {
      method: 'POST',
      headers: {
        'xi-api-key': settings.apiKey || '',
        'content-type': 'application/json',
        accept: 'audio/mpeg',
      },
      body: JSON.stringify({
        text: body,
        model_id: useModel || 'eleven_multilingual_v2',
        voice_settings: { stability: 0.5, similarity_boost: 0.75 },
      }),
    });
    if (!res.ok) throw new Error(await readError(res));
    const audio = Buffer.from(await res.arrayBuffer());
    return { audio, format: 'mp3', contentType: 'audio/mpeg' };
  }

  if (settings.provider === 'local' || settings.provider === 'openai') {
    const res = await fetch(`${base}/v1/audio/speech`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(settings.apiKey ? { authorization: `Bearer ${settings.apiKey}` } : {}),
      },
      body: JSON.stringify({
        model: useModel || 'omnivoice',
        input: body,
        voice: useVoice || 'default',
        response_format: 'mp3',
      }),
    });
    if (!res.ok) throw new Error(await readError(res));
    const audio = Buffer.from(await res.arrayBuffer());
    return { audio, format: 'mp3', contentType: 'audio/mpeg' };
  }

  const err = new Error(`Unknown speech provider "${settings.provider}".`);
  err.code = 'tts_unknown_provider';
  throw err;
}
