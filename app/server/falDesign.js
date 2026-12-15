import {falCompletion, falStatus} from './fal.js';
import {studioModels} from '../shared/studioModels.js';

function reject(message) {
  throw Object.assign(new Error(message), {code: 'design_input'});
}
export function matchRoutes(models, endpoints) {
  return studioModels.map(({id, label, tag, family, format}) => {
    const model = models.find((m) => m.id === id);
    const route = endpoints.find((e) => e.model_id === id && e.tag === tag && e.status === 0);
    const supported =
      format &&
      (format === 'json_object' || route?.supported_parameters?.includes('structured_outputs')) &&
      ['response_format', 'max_tokens'].every((k) => route?.supported_parameters?.includes(k)) &&
      ['text', 'image'].every((k) => model?.architecture?.input_modalities?.includes(k)) &&
      model?.architecture?.output_modalities?.includes('text');
    return {
      id,
      label,
      family,
      tag,
      format,
      eligible: Boolean(supported),
      safetyRetention: route?.safety_retention ?? null,
    };
  });
}
let catalog;
async function listRoutes() {
  if (catalog?.until > Date.now()) return catalog.promise;
  const get = async (name) => {
    const response = await fetch('https://openrouter.ai/api/v1/' + name, {
      redirect: 'error',
      signal: AbortSignal.timeout(6500),
    });
    if (!response.ok) throw Error();
    const {data} = await response.json();
    if (!Array.isArray(data)) throw Error();
    return data;
  };
  const promise = Promise.all([get('models'), get('endpoints/zdr')])
    .then((data) => matchRoutes(...data))
    .catch(() => {
      catalog = null;
      reject('Could not confirm the model routing policy. Use local checks or try again later.');
    });
  catalog = {promise, until: Date.now() + 300000};
  return promise;
}
export async function falDesignStatus(userId) {
  if (!falStatus(userId).connected) return {connected: false, routes: []};
  try {
    return {connected: true, routes: await listRoutes()};
  } catch {
    return {connected: true, routes: [], unavailable: true};
  }
}
export async function requireFalRoute(userId, id) {
  if (!falStatus(userId).connected) reject('Connect fal under Keys to use this model.');
  const route = (await listRoutes()).find((r) => r.id === id && r.eligible);
  if (!route) reject('This fal model has no eligible route. Choose another model.');
  return route;
}
export function requestBody(route, {system, prompt, schema, images = [], maxTokens, role}) {
  if (!Number.isInteger(maxTokens) || maxTokens < 1 || maxTokens > 8000) reject('Invalid response budget.');
  if (
    images.length > 4 ||
    images.some((s) => typeof s !== 'string' || s.length > 3000000 || !/^\/9j\/[a-z0-9+/=]+$/i.test(s))
  )
    reject('Invalid screenshot evidence.');
  const promptSchema =
    schema && route.format === 'json_object'
      ? '\nMatch this JSON schema exactly. ' + JSON.stringify(schema)
      : '';
  return {
    model: route.id,
    stream: false,
    max_tokens: maxTokens,
    provider: {
      only: [route.tag],
      require_parameters: true,
      allow_fallbacks: false,
      data_collection: 'deny',
      zdr: true,
    },
    messages: [
      {role: 'system', content: system},
      {role: 'user', content: 'Return only a JSON object.\n' + prompt + promptSchema},
    ],
    ...(images.length ? {image_urls: images.map((s) => 'data:image/jpeg;base64,' + s)} : {}),
    response_format:
      schema && route.format !== 'json_object'
        ? {type: 'json_schema', json_schema: {strict: true, name: 'irie_' + role, schema}}
        : {type: 'json_object'},
  };
}
export function readResult(route, data) {
  const c = data?.choices?.[0];
  if (
    data?.error ||
    data?.model !== route.id ||
    data?.choices?.length !== 1 ||
    c?.error ||
    c?.finish_reason !== 'stop' ||
    c.message?.refusal ||
    c.message?.tool_calls ||
    typeof c.message?.content !== 'string' ||
    c.message.content.length > 65000
  )
    reject('The model changed, refused or returned an incomplete response. Your draft is unchanged.');
  let value;
  try {
    value = JSON.parse(c.message.content);
  } catch {
    reject('The model returned invalid JSON. Your draft is unchanged.');
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) reject('Invalid model response.');
  return value;
}
function accounting(data) {
  return Object.fromEntries(
    ['prompt_tokens', 'completion_tokens', 'total_tokens', 'cost'].map((key) => {
      const n = data?.usage?.[key];
      return [key, Number.isFinite(n) && n >= 0 ? n : null];
    })
  );
}
export async function falWebsite(userId, {model, system, prompt, images, maxTokens, signal}) {
  if (images?.length) reject('Choose the two-model review to share screenshots with fal.');
  const route = await requireFalRoute(userId, model.slice(4));
  const data = await falCompletion(userId, requestBody(route, {system, prompt, maxTokens}), signal);
  return {
    text: JSON.stringify(readResult(route, data)),
    model,
    provider: 'fal',
    providerLabel: 'fal',
    usage: accounting(data),
  };
}

export async function designTeam(
  userId,
  input,
  run,
  {resolve = requireFalRoute, send = falCompletion, checkpoint = () => {}} = {}
) {
  const autonomous = input.effort === 'autonomous';
  if (
    input.shareScreens !== true ||
    input.component !== 'page' ||
    input.program !== undefined ||
    (autonomous && (input.keepOpening !== false || input.target !== undefined)) ||
    !['explore', 'verify', 'autonomous'].includes(input.effort)
  )
    reject('Choose an effort and confirm screenshot sharing.');
  const verify = autonomous || input.effort === 'verify';
  const author = await resolve(userId, input.author);
  const judge = verify ? await resolve(userId, input.judge) : null;
  if (judge && judge.family === author.family)
    reject('Choose an independent reviewer from another model family.');
  run.modelCalls = [];
  run.budget = autonomous
    ? {calls: 9, images: 34, outputTokens: 14400}
    : {calls: verify ? 3 : 1, images: verify ? 10 : 2, outputTokens: verify ? 4800 : 2400};
  let rounds = 0,
    votes = 0;
  let closed = false,
    busy = false;
  return async ({role, images, prompt, system, schema, signal}) => {
    const n = run.modelCalls.length;
    if (closed) reject('Usage was not confirmed. Check fal before starting another review.');
    if (
      busy ||
      n >= run.budget.calls ||
      (autonomous
        ? !(role === 'author' ? rounds < 3 : role === 'judge' && rounds && votes < 2)
        : role !== (n ? 'judge' : 'author')) ||
      images?.length !== (n ? 4 : 2) ||
      !schema
    )
      reject('This review cannot make another model call.');
    signal?.throwIfAborted();
    const drafting = role === 'author';
    const route = drafting ? author : judge;
    const maxTokens = drafting ? 2400 : 1200;
    const body = requestBody(route, {role, images, prompt, system, schema, maxTokens});
    if (drafting) {
      rounds++;
      votes = 0;
    } else votes++;
    const entry = {
      ...(autonomous ? {round: rounds} : {}),
      role,
      model: route.id,
      route: route.tag,
      images: images.length,
      maxTokens,
      status: 'pending',
    };
    run.modelCalls.push(entry);
    run.visionCalls = n + 1;
    busy = true;
    const start = Date.now();
    try {
      checkpoint();
      const data = await send(userId, body, signal);
      entry.usage = accounting(data);
      signal?.throwIfAborted();
      const value = readResult(route, data);
      entry.status = 'received';
      if (Object.values(entry.usage).some((v) => v === null)) closed = true;
      return value;
    } catch (error) {
      entry.status = 'incomplete';
      closed = true;
      throw error;
    } finally {
      busy = false;
      entry.ms = Date.now() - start;
      checkpoint();
    }
  };
}
