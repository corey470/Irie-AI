import test from 'node:test';
import assert from 'node:assert/strict';
import {designTeam, matchRoutes, readResult, requestBody} from './falDesign.js';
import {studioModels} from '../shared/studioModels.js';
import {improvePage} from './pageDesign.js';
import {starterExample} from '../shared/websiteStudio.js';
import {reviewHtml} from './pageCapture.js';
import {canResume} from './designJobs.js';

const [author, other] = studioModels;
const judge = studioModels.find((m) => m.id === 'anthropic/claude-opus-4.6');
const input = {
  reviewer: 'fal',
  component: 'page',
  effort: 'verify',
  shareScreens: true,
  author: author.id,
  judge: judge.id,
};
const resolve = async (_, id) => studioModels.find((m) => m.id === id);
const usage = {prompt_tokens: 100, completion_tokens: 10, total_tokens: 110, cost: 0.005};
const reply = (model, value) => ({
  model,
  choices: [{finish_reason: 'stop', message: {content: JSON.stringify(value)}}],
  usage,
});
const fill = (s) =>
  s.enum ? s.enum[0] : Object.fromEntries(Object.entries(s.properties).map(([k, v]) => [k, fill(v)]));
const original = '/9j/AQ==';
const inspect = async (site) =>
  [1440, 390].map((width, i) => {
    const jpeg = site.design.components ? '/9j/Ag==' : original;
    return {
      width,
      height: i ? 844 : 900,
      issues: [],
      visual: {verified: []},
      capture: {
        height: 2050,
        pieces: ['hero', 'steps', 'services', 'footer'],
        maskVersion: 1,
        anchors: 4,
        unavailable: 0,
        actionBottom: 300,
        images: 2,
        measured: 5,
        motion: {visible: true},
        jpeg,
        sheet: jpeg,
        placement: 'text',
      },
    };
  });

test('eligible model must match the exact provider, schema, vision and retention policy', () => {
  const model = {
    id: author.id,
    architecture: {input_modalities: ['image', 'text'], output_modalities: ['text']},
  };
  const endpoint = {
    model_id: author.id,
    tag: author.tag,
    status: 0,
    supported_parameters: ['response_format', 'structured_outputs', 'max_tokens'],
  };
  const eligible = (m, e) =>
    matchRoutes([m], [e])
      .filter((r) => r.eligible)
      .map((r) => r.id);
  assert.deepEqual(eligible(model, endpoint), [author.id]);
  assert.deepEqual(eligible(model, {...endpoint, tag: 'other'}), []);
  assert.deepEqual(eligible(model, {...endpoint, status: 1}), []);
  assert.deepEqual(eligible(model, {...endpoint, supported_parameters: ['response_format']}), []);
  assert.deepEqual(eligible({...model, architecture: {}}, endpoint), []);
  const body = requestBody(author, {maxTokens: 800, system: 'JSON', prompt: 'Page'});
  assert.deepEqual(body.provider.only, [author.tag]);
  assert(body.provider.zdr && body.provider.require_parameters && !body.provider.allow_fallbacks);
  assert.equal(body.provider.data_collection, 'deny');
  assert.equal(body.image_urls, undefined);
  assert.throws(() => requestBody(author, {maxTokens: 100, images: ['https://example.test']}));
  for (const response of [
    reply(other.id, {}),
    {model: author.id, choices: []},
    {model: author.id, choices: [{finish_reason: 'length', message: {content: '{}'}}]},
    {model: author.id, choices: [{finish_reason: 'stop', message: {refusal: 'no', content: '{}'}}]},
  ])
    assert.throws(() => readResult(author, response));
});

test('consent, role separation, no replay, no unaccounted follow-up', async () => {
  for (const patch of [
    {shareScreens: false},
    {judge: author.id},
    {component: 'hero'},
    {effort: 'unlimited'},
    {program: 'anything'},
  ]) {
    await assert.rejects(designTeam('test', {...input, ...patch}, {}, {resolve}), {code: 'design_input'});
  }
  assert(
    !canResume({
      updatedAt: 1,
      designJob: {revision: 1, attempt: 1, runId: 'run', input},
      designRun: {id: 'run', state: 'running'},
    })
  );
  let calls = 0;
  const send = async () => {
    calls++;
    return {...reply(author.id, {}), usage: null};
  };
  const run = {};
  const vision = await designTeam('test', input, run, {resolve, send});
  await vision({role: 'author', images: [original, original], schema: {}});
  await assert.rejects(
    vision({role: 'judge', images: Array(4).fill(original), schema: {}}),
    /Usage was not confirmed/
  );
  assert.equal(calls, 1);
  assert.equal(run.modelCalls[0].usage.cost, null);
  const abort = AbortSignal.abort();
  const stopped = await designTeam('test', input, {}, {resolve, send});
  await assert.rejects(stopped({role: 'author', images: [original, original], schema: {}, signal: abort}), {
    name: 'AbortError',
  });
  assert.equal(calls, 1);
});

async function trial(options = {}) {
  const site = starterExample('stillness'),
    snapshot = structuredClone(site);
  const run = {},
    sent = [];
  const config = {...input, ...options.input};
  const vision = await designTeam('test', config, run, {
    resolve,
    send: async (user, body) => {
      assert.equal(user, 'test');
      sent.push(body);
      if (body.model === other.id) {
        assert.deepEqual(body.response_format, {type: 'json_object'});
        assert.match(body.messages[1].content, /"additionalProperties":false/);
        const vote = {phone: body.image_urls[0].endsWith(original) ? 'B' : 'A', desktop: 'tie', issue: 'none'};
        if (options.invalidVote) vote.extra = true;
        return reply(body.model, vote);
      }
      const {name, schema, strict} = body.response_format.json_schema;
      assert(strict);
      if (name === 'irie_author') {
        const value = fill(schema);
        if (options.invalid) value.one.code = 'untrusted';
        return reply(body.model, value);
      }
      const biased = options.biased;
      const letter = biased ? 'A' : body.image_urls[0].endsWith(original) ? 'B' : 'A';
      return reply(body.model, {phone: letter, desktop: 'tie', issue: 'none'});
    },
  });
  try {
    const result = await improvePage(site, config, {inspect: options.inspect || inspect, vision, run});
    assert(!JSON.stringify(run).includes('/9j/'));
    return {result, run, sent, vision};
  } finally {
    assert.deepEqual(site, snapshot);
  }
}

test('two typed designs compile, compare in opposite orders and consume exactly the agreed budget', async () => {
  const {result, run, sent, vision} = await trial();
  assert.deepEqual(
    sent.map((r) => r.image_urls.length),
    [2, 4, 4]
  );
  assert.deepEqual(
    sent.map((r) => r.model),
    [author.id, judge.id, judge.id]
  );
  assert.equal(sent[1].image_urls[0], sent[2].image_urls[2]);
  assert.notEqual(sent[1].image_urls[0], sent[2].image_urls[0]);
  assert.equal(
    sent.reduce((n, r) => n + r.max_tokens, 0),
    4800
  );
  assert(run.modelCalls.every((c) => c.usage.cost === usage.cost));
  assert.equal(run.votes[0].phone, 'option');
  assert(run.iterations[run.selectedPass].selected);
  assert.equal(result.comparison.screens.length, 2);
  assert(result.comparison.corrections.length);
  await assert.rejects(vision({role: 'judge', images: Array(4).fill(original), schema: {}}));
});
test('a letter-biased reviewer and unexpected executable fields both stop the proposal', async () => {
  await assert.rejects(trial({biased: true}), /Reversing/);
  await assert.rejects(trial({invalid: true}), /unsupported design/);
});
test('one-call exploration preserves scope and returns the winning checks when the last option fails', async () => {
  let passes = 0;
  const {result, sent, run} = await trial({
    input: {target: 'about', effort: 'explore'},
    inspect: async (s) => {
      const screens = await inspect(s);
      if (++passes > 2) screens[1].issues.push('Overflow');
      return screens;
    },
  });
  assert.equal(sent.length, 1);
  assert.equal(run.selectedPass, 0);
  assert(run.passes.at(-1)[1].issues.length > 0);
  assert.deepEqual(Object.keys(result.candidate.design.components), ['about']);
});
test('missing masks, excessive crops and lost links cannot reach the critic', async () => {
  await assert.rejects(
    trial({
      inspect: async (s) => {
        const rows = await inspect(s);
        delete rows[0].capture.maskVersion;
        return rows;
      },
    }),
    /screenshot worker/
  );
  for (const field of ['crop', 'anchors']) {
    await assert.rejects(
      trial({
        inspect: async (s) => {
          const rows = await inspect(s);
          rows[0].capture.crop = 2;
          if (s.design.components) rows[0].capture[field] = field === 'crop' ? 60 : 0;
          return rows;
        },
      }),
      /Neither design passed/
    );
  }
});
test('catalog revisions preserve saved designs and omit hidden gallery and service controls', () => {
  for (const id of ['mono', 'spacex', 'optimus', 'stillness', 'katachi', 'terra']) {
    const site = starterExample(id);
    assert.match(reviewHtml(site), /data-opening="true"/);
    site.sections = site.sections.filter((s) => !['gallery', 'services'].includes(s.type));
    assert.doesNotMatch(reviewHtml(site), /href="#(?:offering-1|gallery|services)"/);
    site.design.catalogVersion = 2;
    assert.doesNotMatch(reviewHtml(site), /data-opening="true"/);
  }
});

test('verified native pages permit style only, never replacement programs', async () => {
  const site = starterExample('open-road'),
    run = {};
  const vision = await designTeam('test', input, run, {
    resolve,
    send: async (user, body) => {
      const {schema, name} = body.response_format.json_schema;
      assert(!JSON.stringify(schema).includes('"code"'));
      if (name === 'irie_author') {
        const pair = fill(schema);
        assert(!pair.one.sections);
        return reply(body.model, pair);
      }
      const winner = body.image_urls[0].endsWith(original) ? 'B' : 'A';
      return reply(body.model, {phone: winner, desktop: winner, issue: 'none'});
    },
  });
  const {candidate, comparison} = await improvePage(
    site,
    {...input, target: 'body'},
    {
      vision,
      run,
      inspect: (s) => inspect({design: {components: s.design.special}}),
    }
  );
  assert.deepEqual(Object.keys(candidate.design.special), ['body']);
  assert.equal(comparison.program, undefined);
  assert.equal(candidate.design.sourceTemplate, site.design.sourceTemplate);
});

test('retaining a template opening excludes hero and theme from the model schema and candidate overrides', async () => {
  const {result, sent} = await trial({input: {keepOpening: true}});
  const spec = sent[0].response_format.json_schema.schema.properties.one.properties;
  assert(!spec.sections.properties.hero && !spec.palette && !spec.font);
  assert(!result.candidate.design.components.hero);
  assert.match(reviewHtml(result.candidate), /data-opening="true"/);
});

test('Bedrock JSON requires local validation and unavailable fal routes stay disabled', async () => {
  const models = studioModels.map(({id}) => ({
    id,
    architecture: {input_modalities: ['text', 'image'], output_modalities: ['text']},
  }));
  const endpoints = studioModels.map(({id, tag}) => ({
    model_id: id,
    tag,
    status: 0,
    supported_parameters: ['max_tokens', 'response_format'],
  }));
  const eligible = (items) => matchRoutes(models, items).filter((r) => r.eligible);
  assert.deepEqual(eligible(endpoints).map((r) => r.id), [other.id, 'anthropic/claude-sonnet-5.5']);
  for (const endpoint of endpoints) endpoint.supported_parameters.push('structured_outputs');
  assert(!eligible(endpoints).some((r) => r.family === 'google' || r.id.includes('fable')));
  const config = {input: {judge: other.id}};
  const {run} = await trial(config);
  assert.equal(run.votes.length, 2);
  await assert.rejects(trial({...config, invalidVote: true}), /comparison was incomplete/);
});
