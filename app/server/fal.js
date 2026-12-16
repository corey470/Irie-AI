import { reserveFal } from './aiBudget.js';
import {readProtected, writeProtected} from './protectedData.js';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

const settings = path.resolve('data', 'fal-connections');
export const FAL_ASSETS = path.resolve('data', 'fal-assets');
export const FAL_ASSET_FILE = /^[0-9a-f-]{36}\.(?:jpg|png|webp|avif|gif|mp4|webm|glb)$/;
const pricingUrl = 'https://api.fal.ai/v1/models/pricing?endpoint_id=google%2Fnano-banana-3';
const queue = 'https://queue.fal.run';
const catalogCache = new Map();

const catalog = 'https://api.fal.ai/v1/models';
const endpointId = /^[a-z0-9][a-z0-9._-]*(?:\/[a-z0-9][a-z0-9._-]*)+$/i;

const fileFor = (userId) => path.join(settings, `${userId}.json`);
const fail = (status, message) => Object.assign(new Error(message), { status });

function keyFor(userId) {
  return readProtected(fileFor(userId), {})?.apiKey || '';
}

export function falStatus(userId) {
  return { connected: Boolean(keyFor(userId)) };
}

export function disconnectFal(userId) {
  const file = fileFor(userId);
  if (keyFor(userId)) fs.unlinkSync(file);
  return {connected:false};
}

async function request(url, key, input) {
  let response;
  try {
    response = await fetch(url, {
      method: input ? 'POST' : 'GET',
      headers: { ...(key ? { Authorization: `Key ${key}` } : {}), ...(input ? { 'Content-Type': 'application/json' } : {}) },
      body: input ? JSON.stringify(input) : undefined,
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw fail(502, 'Irie AI could not reach fal. Check the fal dashboard before retrying a generation.');
  }
  if (response.status === 401 || response.status === 403) throw fail(422, 'fal did not accept this key. Use an active key with the API preset.');
  if (response.status === 422 && input) throw fail(422, 'fal rejected these inputs. Check the model’s API reference and your settings.');
  if (response.status === 402) throw fail(402, 'fal requires credits to run this model.');
  if (!response.ok) throw fail(response.status === 429 ? 429 : 502, 'fal could not complete this request. Check your fal request history.');

  return response.json();
}

export async function connectFal(userId, value) {
  const key = typeof value === 'string' ? value.trim() : '';
  if (!/^(?:fal_sk_[\w-]{16,}|[\w-]{8,}:[\w-]{12,})$/.test(key) || key.length > 512) {
    throw fail(400, 'Enter a fal API key.');
  }
  const { prices } = await request(pricingUrl, key);
  if (!Array.isArray(prices)) throw fail(502, 'fal did not confirm this connection.');
  writeProtected(fileFor(userId), { apiKey: key });
  return falStatus(userId);
}

function requireKey(userId) {
  const key = keyFor(userId);
  if (!key) throw fail(409, 'Connect your fal API key before generating media.');
  return key;
}

function catalogModel({ endpoint_id: id, metadata: info }) {
  return { id, label: info?.display_name || id, category: info?.category || '', status: info?.status, description: info?.description || '' };
}

async function catalogResult(params) {
  const url = `${catalog}?${params}`;
  const now = Date.now();
  const cached = catalogCache.get(url);
  if (cached && cached.expires > now) return cached.result;
  catalogCache.delete(url);
  if (catalogCache.size >= 256) catalogCache.delete(catalogCache.keys().next().value);
  const result = request(url).catch((error) => {
    if (catalogCache.get(url)?.result === result) catalogCache.delete(url);
    throw error;
  });
  catalogCache.set(url, { result, expires: now + 120_000 });
  return result;
}

export async function listFalModels({ q, cursor, category, deprecated }) {
  const params = new URLSearchParams({ limit: '50' });
  if (deprecated !== '1') params.set('status', 'active');
  for (const [name, value] of Object.entries({ q, cursor, category })) {
    if (typeof value === 'string' && value.trim()) params.set(name, value.trim().slice(0, 1500));
  }
  const result = await catalogResult(params);
  return { models: result.models.map(catalogModel), cursor: result.next_cursor || null };
}

function resolveSchema(doc, schema) {
  const name = schema?.$ref?.match(/^#\/components\/schemas\/([^/]+)$/)?.[1];
  return name ? doc.components?.schemas?.[name] : schema;
}

export async function falModel(id) {
  if (typeof id !== 'string' || id.length > 240 || !endpointId.test(id)) throw fail(400, 'Choose a fal model.');
  const params = new URLSearchParams({ endpoint_id: id, expand: 'openapi-3.0' });
  const { models } = await catalogResult(params);
  const model = models.find((item) => item.endpoint_id === id);
  if (!model) throw fail(404, 'fal did not list that model.');
  const doc = model.openapi || {};
  const paths = doc.paths || {};
  const operation = paths[`/${id}`]?.post || Object.values(paths).find((route) => route.post)?.post;
  const input = operation?.requestBody?.content?.['application/json']?.schema;
  const schema = resolveSchema(doc, input);
  const fields = Object.entries(schema?.properties || {}).map(([name, property]) => {
    const resolved = resolveSchema(doc, property) || property;
    const choices = (resolved.anyOf || resolved.oneOf || []).map((option) => resolveSchema(doc, option)).filter((option) => option && option.type !== 'null');
    const type = resolved.type || (choices.length === 1 ? choices[0].type : null);
    const values = resolved.enum || (choices.length === 1 ? choices[0].enum : null);
    return { name, label: property.title || resolved.title || name, description: property.description || resolved.description,
      type, values, defaultValue: property.default, required: schema.required?.includes(name) || false };
  });
  const photoField = ['image_urls', 'image_url', 'start_image_url', 'first_frame_url', 'input_image_url'].find((name) => fields.some((field) => field.name === name));
  return { ...catalogModel(model), endpoint: id, fields, photoField };
}

export async function submitFal(userId, model, input) {
  const key = requireKey(userId);
  await reserveFal(userId, model.endpoint, input, key);
  const { request_id, status_url, response_url } = await request(`${queue}/${model.endpoint}`, key, input);
  if (typeof request_id !== 'string' || !/^[a-z0-9-]{16,64}$/i.test(request_id)) throw fail(502, 'fal did not return a request ID.');
  return {
    requestId: request_id,
    statusUrl: queueUrl(status_url, request_id, '/status'),
    responseUrl: queueUrl(response_url, request_id),
  };
}

function falFile(value) {
  try {
    const url = new URL(value);
    const falHost = url.hostname === 'fal.media' || url.hostname.endsWith('.fal.media');
    const ownBucket = url.hostname === 'storage.googleapis.com' && url.pathname.startsWith('/falserverless/');
    if (url.protocol === 'https:' && !url.username && !url.password && !url.port && (falHost || ownBucket)) return url;
  } catch { /* Only fal download URLs belong in result previews. */ }
  return null;
}

function resultFiles(value) {
  const files = new Map();
  function add(url, suppliedType) {
    const type = String(suppliedType || '').toLowerCase().split(';')[0];
    const ext = path.extname(url.pathname).toLowerCase();
    const kind = /^image\/(png|jpeg|webp|gif|avif)$/.test(type) || /\.(png|jpe?g|webp|gif|avif)$/.test(ext) ? 'image'
      : type.startsWith('video/') || /\.(mp4|webm|mov)$/.test(ext) ? 'video'
      : type === 'model/gltf-binary' || ext === '.glb' ? 'scene'
      : type.startsWith('audio/') || /\.(mp3|wav|ogg|flac|m4a)$/.test(ext) ? 'audio' : 'file';
    if (!files.has(url.href) || files.get(url.href).kind === 'file') files.set(url.href, { url: url.href, kind });
  }
  function visit(item, depth = 0) {
    if (files.size >= 24 || depth > 24 || !item) return;
    if (typeof item === 'string') {
      const url = item.startsWith('https://') && falFile(item);
      if (url) add(url);
      return;
    }
    if (typeof item !== 'object') return;
    const url = typeof item.url === 'string' && falFile(item.url);
    if (url) add(url, item.content_type);
    for (const child of Object.values(item)) visit(child, depth + 1);
  }
  visit(value);
  return [...files.values()];
}

function validateGlb(bytes) {
  try {
    if (bytes.length < 20 || bytes.toString('ascii', 0, 4) !== 'glTF' || bytes.readUInt32LE(4) !== 2 ||
        bytes.readUInt32LE(8) !== bytes.length || bytes.readUInt32LE(16) !== 0x4e4f534a) throw new Error();
    const end = 20 + bytes.readUInt32LE(12);
    if (end > bytes.length || end > 2_000_000) throw new Error();
    const doc = JSON.parse(bytes.toString('utf8', 20, end));
    if (!doc.scenes?.length || !doc.meshes?.length) throw new Error();
    for (const resource of [...(doc.buffers || []), ...(doc.images || [])]) {
      if (resource.uri && !/^data:/i.test(resource.uri)) throw new Error();
    }
  } catch { throw fail(502, 'fal did not return a usable, self-contained GLB scene.'); }
}

export async function saveFalMedia(value, kind) {
  const url = falFile(value);
  if (!url) throw fail(502, 'fal returned an unsupported media address.');
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(30000) });
  const types = kind === 'scene' ? { 'model/gltf-binary': 'glb', 'application/octet-stream': 'glb', 'application/gltf-buffer': 'glb' }
    : kind === 'video' ? { 'video/mp4': 'mp4', 'video/webm': 'webm' }
    : { 'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/avif': 'avif', 'image/gif': 'gif' };
  const type = response.headers.get('content-type')?.toLowerCase().split(';')[0];
  const ext = Object.hasOwn(types, type) ? types[type] : null;
  const limit = kind === 'video' ? 35_000_000 : kind === 'scene' ? 24_000_000 : 12_000_000;
  if (!response.ok || !ext || !response.body || Number(response.headers.get('content-length')) > limit) {
    await response.body?.cancel();
    throw fail(502, 'fal returned a file Irie AI could not use.');
  }
  const stream = response.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await stream.read();
      if (done) break;
      total += value.byteLength;
      if (total > limit) throw fail(502, 'The generated file is too large for Irie AI.');
      chunks.push(value);
    }
  } finally {
    await stream.cancel().catch(() => {});
  }
  if (!total) throw fail(502, 'fal returned an empty file.');
  const bytes = Buffer.concat(chunks);
  if (ext === 'glb') validateGlb(bytes);
  fs.mkdirSync(FAL_ASSETS, { recursive: true, mode: 0o700 });
  const name = `${randomUUID()}.${ext}`;
  fs.writeFileSync(path.join(FAL_ASSETS, name), bytes, { mode: 0o600, flag: 'wx' });
  return `/api/fal/assets/${name}`;
}

function queueUrl(value, requestId, suffix = '') {
  if (typeof value !== 'string' || !value.startsWith(`${queue}/`)) return null;
  const path = value.slice(queue.length + 1);
  const tail = `/requests/${requestId}${suffix}`;
  if (!path.endsWith(tail)) return null;
  const model = path.slice(0, -tail.length);
  return endpointId.test(model) ? value : null;
}

export async function checkFal(userId, job) {
  const route = `${queue}/${job.endpoint.split('/').slice(0, 2).join('/')}/requests/${job.requestId}`;
  const key = requireKey(userId);
  const result = await request(queueUrl(job.statusUrl, job.requestId, '/status') || `${route}/status`, key);
  if (result.status === 'IN_QUEUE') return { state: 'queued' };
  if (result.status === 'IN_PROGRESS') return { state: 'running' };
  if (result.error) throw fail(422, 'fal could not run this model. Check its request history for the provider error.');
  if (result.status !== 'COMPLETED') throw fail(502, 'fal reported an unexpected request status.');
  const output = await request(queueUrl(result.response_url, job.requestId) || queueUrl(job.responseUrl, job.requestId) || route, key);
  const files = resultFiles(output);
  const metadata = JSON.stringify(output, (_, value) => typeof value === 'string' && value.length > 12_000
    ? value.slice(0, 12_000) + '…' : value, 2).slice(0, 60_000);
  return { state: 'ready', files, metadata };
}

// Keep the per-account credential inside this module. Never forward it to a
// model URL or callback supplied by the client. A timeout is not safe to retry.
export async function falCompletion(userId,body,signal) {
  const key=keyFor(userId);
  const failReview=message=>Object.assign(new Error(message),{code:'review_failed'});
  if(!key)throw failReview('Connect fal under Keys before running a design model.');
  const endpoint='openrouter/router/openai/v1/chat/completions';
  const reconcile=await reserveFal(userId,endpoint,body,key,signal);
  const deadline=AbortSignal.timeout(105000);
  let response;
  try {
    response=await fetch('https://fal.run/'+endpoint,{
      method:'POST',redirect:'error',signal:signal?AbortSignal.any([signal,deadline]):deadline,
      headers:{Authorization:'Key '+key,'Content-Type':'application/json','X-Fal-Store-IO':'0'},
      body:JSON.stringify(body),
    });
    if(response.ok){
      const result=await response.json();
      reconcile(result?.usage?.cost);
      return result;
    }
  } catch {
    signal?.throwIfAborted();
    throw failReview('The fal request did not finish. Check fal usage before trying again.');
  }
  // Treat an explicit balance refusal separately from permission failures.
  // Never forward provider error bodies to a draft or the activity log.
  if(response.status===402 || (response.status===403 && /\bbalance\b|insufficient credits/i.test(await response.text().catch(()=>'')))) {
    signal?.throwIfAborted();
    throw Object.assign(failReview('Check your fal credit balance.'),{falBalance:true});
  }
  throw failReview(
    [401,403].includes(response.status)?'Check your fal connection and model access under Keys.':
    'The selected fal route could not complete this request. No alternate provider was used.');
}
