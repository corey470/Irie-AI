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
        const vote = {
          phone: body.image_urls[0].endsWith(original) ? 'B' : 'A',
          desktop: 'tie',
          issue: 'none',
        };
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
  assert.deepEqual(
    eligible(endpoints).map((r) => r.id),
    [other.id, 'anthropic/claude-sonnet-5.5']
  );
  for (const endpoint of endpoints) endpoint.supported_parameters.push('structured_outputs');
  assert(!eligible(endpoints).some((r) => r.family === 'google' || r.id.includes('fable')));
  const config = {input: {judge: other.id}};
  const {run} = await trial(config);
  assert.equal(run.votes.length, 2);
  await assert.rejects(trial({...config, invalidVote: true}), /comparison was incomplete/);
});

const auto = {...input, effort: 'autonomous', keepOpening: false};
function manuscript(round = 1) {
  return {
    order: ['services', 'about', 'gallery', 'showcase'],
    paper: '#f7f6ea',
    ink: '#161611',
    accent: '#f05a23',
    font: 'modern',
    radius: 0,
    space: 24,
    gap: 18,
    focus: 50,
    horizon: 50,
    photoHeight: 40,
    fullWidth: 'hero',
    services: 'list',
    heroFit: 'cover',
    galleryFit: 'contain',
    sections: Object.fromEntries(
      Object.entries({
        hero: [
          'coverLeft(title,intro,actions,photo)',
          'row(42,pad(title,intro,actions),photo)',
          'stack(title,row(45,photo,ink(intro,actions)))',
        ][round - 1],
        services: 'row(35,title,stack(items))',
        about: 'frame(row(32,title,story))',
        gallery: 'stack(title,content)',
        showcase: 'stack(title,content)',
        footer: 'ink(row(54,stack(identity,note),stack(action,top)))',
      }).map(([key, layout]) => [key, {layout, size: key === 'hero' ? 64 : 40, weight: 500}])
    ),
  };
}

async function autonomousTrial({
  failAt,
  error,
  draft = manuscript,
  rating = {},
  decide = () => true,
  refine = 'less image crop',
  check = inspect,
  signal,
} = {}) {
  const site = starterExample('mono'),
    snapshot = structuredClone(site),
    sent = [],
    run = {};
  let round = 0;
  const vision = await designTeam('test', auto, run, {
    resolve,
    send: async (_, body) => {
      sent.push(body);
      if (sent.length === failAt) throw error;
      if (body.model === author.id) return reply(body.model, draft(++round));
      const isFirst = body.image_urls[0].endsWith('/9j/A' + round + '==');
      const choice = decide(round, sent.length) === isFirst ? 'A' : 'B';
      return reply(body.model, {
        desktop: choice,
        phone: choice,
        section: 'hero',
        blockedScreen: 'none',
        issue: 'none',
        refine,
        advice: 'Give the drawing more space.',
        ...(typeof rating === 'function' ? rating(round) : rating),
      });
    },
  });
  const view = async (s) =>
    (await check(s, round)).map((row) => {
      const jpeg = round ? '/9j/A' + round + '==' : original;
      return {...row, capture: {...row.capture, jpeg, sheet: jpeg}};
    });
  try {
    const result = await improvePage(site, auto, {run, vision, inspect: view, signal});
    return {result, run, sent, vision};
  } finally {
    assert.deepEqual(site, snapshot);
  }
}
test('autonomous mode compares each revision to the best, feeds back critique and enforces its budget', async () => {
  const {result, run, sent, vision} = await autonomousTrial();
  assert.equal(run.selectedPass, 2);
  assert.deepEqual(
    run.iterations.map((i) => i.baseline),
    [0, 1, 2]
  );
  assert.equal(run.budget.calls, sent.length);
  assert.equal(
    run.budget.images,
    sent.reduce((n, b) => n + b.image_urls.length, 0)
  );
  assert.equal(
    run.budget.outputTokens,
    sent.reduce((n, b) => n + b.max_tokens, 0)
  );
  assert.match(sent[3].messages[1].content, /less image crop/);
  assert.match(sent[3].messages[1].content, /Give the drawing more space/);
  assert(!JSON.stringify(run).includes('Give the drawing more space'));
  assert(result.candidate.design.components.hero.contain);
  assert.equal(sent[1].image_urls[0], sent[2].image_urls[2]);
  assert.equal(result.comparison.screens[0].before, original);
  assert.equal(result.comparison.screens[0].after, '/9j/A3==');
  assert.deepEqual(result.candidate.design.art.order, ['services', 'about', 'gallery', 'showcase']);
  assert(!JSON.stringify(run).includes('/9j/'));
  await assert.rejects(vision({role: 'author', images: Array(4).fill(original), schema: {}}));
});

test('retain the earlier winner after a failed check and a split review, or stop at consensus', async () => {
  const check = async (site, n) =>
    (await inspect(site)).map((row) => ({...row, issues: n === 2 ? ['Missing target'] : []}));
  const {run, result, sent} = await autonomousTrial({check, decide: (n, count) => n !== 3 || count === 6});
  assert.equal(result.comparison.round, 1);
  assert.equal(run.selectedPass, 0);
  assert.equal(sent.length, 7);
  assert.match(sent[4].messages[1].content, /Missing target/);
  assert.match(run.iterations[2].problems[0], /image order/);
  assert.equal((await autonomousTrial({refine: 'none'})).sent.length, 3);
  await assert.rejects(autonomousTrial({decide: () => false}), /No round passed/);
});
test('invalid trees, unsupported fields, low contrast, repeated sections and incomplete masks fail closed', async () => {
  for (const change of [
    (p) => (p.sections.hero.layout = 'stack(title,actions,actions,photo)'),
    (p) => (p.sections.hero.layout = 'stack(title,intro,actions,photo); run()'),
    (p) => (p.sections.hero.layout = 'row(99,photo,stack(title,intro,actions))'),
    (p) => (p.sections.hero.extra = true),
    (p) => (p.order[1] = 'services'),
    (p) => (p.paper = '#111111'),
    (p) => (p.ink = '#000000;}'),
  ])
    await assert.rejects(
      autonomousTrial({
        draft: (n) => {
          const p = manuscript(n);
          change(p);
          return p;
        },
      }),
      /No round passed/
    );
  for (const patch of [{target: 'hero'}, {keepOpening: true}, {judge: author.id}, {shareScreens: false}])
    await assert.rejects(designTeam('test', {...auto, ...patch}, {}, {resolve}), {code: 'design_input'});
  await assert.rejects(
    autonomousTrial({
      check: async (s) => (await inspect(s)).map((r) => ({...r, capture: {...r.capture, maskVersion: 0}})),
    }),
    /screenshot worker/
  );
  await assert.rejects(autonomousTrial({signal: AbortSignal.abort()}), {name: 'AbortError'});
});

test('a material issue blocks a preference win and cannot be confused with an optional refinement', async () => {
  await assert.rejects(
    autonomousTrial({rating: {issue: 'hierarchy', blockedScreen: 'phone'}}),
    /No round passed/
  );
  await assert.rejects(
    autonomousTrial({rating: {issue: 'hierarchy', blockedScreen: 'none'}}),
    /inconsistent/
  );
  await assert.rejects(autonomousTrial({rating: {issue: 'none', blockedScreen: 'desktop'}}), /inconsistent/);
  await assert.rejects(autonomousTrial({rating: {desktop: 'tie', phone: 'tie'}}), /No round passed/);
});

test('an original opening keeps its bindings and theme, with reordered editable sections below', async () => {
  const {result, run} = await autonomousTrial({
    refine: 'none',
    draft: () => {
      const plan = manuscript();
      plan.sections.hero.layout = 'original';
      return plan;
    },
  });
  assert.equal(run.iterations[0].retainedOpening, true);
  assert(!result.candidate.design.components.hero);
  assert(!result.changes.some((c) => c.key === 'hero'));
  assert.match(reviewHtml(result.candidate), /data-opening="true"/);
  assert.deepEqual(result.candidate.design.art.order, ['services', 'about', 'gallery', 'showcase']);
});

test('repair an off-screen action locally and verify it again before voting', async () => {
  let renders = 0;
  const check = async (site) => {
    const rows = await inspect(site);
    if (++renders === 2) rows[1].capture.actionBottom = 946;
    return rows;
  };
  const {result, run, sent} = await autonomousTrial({refine: 'none', check});
  assert.equal(renders, 3);
  assert.equal(run.iterations[0].localRepair, 'action');
  assert.equal(result.candidate.design.components.hero.size, 56);
  assert.equal(sent.length, 3);
  await assert.rejects(
    autonomousTrial({
      check: async (s) =>
        (await inspect(s)).map((r) => ({
          ...r,
          capture: {
            ...r.capture,
            actionBottom: s.design.components ? 1020 : 300,
          },
        })),
    }),
    /No round passed/
  );
});

test('a fal balance interruption can preserve only a fully reviewed earlier round', async () => {
  const error = Object.assign(new Error('Check your fal credit balance.'), {
    code: 'review_failed',
    falBalance: true,
  });
  for (const failAt of [1, 2, 3])
    await assert.rejects(autonomousTrial({failAt, error}), /fal credit balance/);
  for (const failAt of [4, 5, 6]) {
    const {run, result, sent} = await autonomousTrial({failAt, error});
    assert.equal(sent.length, failAt);
    assert.equal(run.modelCalls.at(-1).status, 'incomplete');
    assert.equal(run.selectedPass, 0);
    assert.equal(run.iterations[0].votes.length, 2);
    assert.equal(result.comparison.round, 1);
    assert.match(result.comparison.observation, /fal ran out of credits/);
  }
  await assert.rejects(autonomousTrial({failAt: 5, error: new Error('timeout')}), /timeout/);
});

test('two rejected openings and a repeated plan prompt a fresh comparison with the catalog opening', async () => {
  const {run, result} = await autonomousTrial({
    draft: () => manuscript(2),
    rating: (n) => (n < 3 ? {issue: 'action', blockedScreen: 'both'} : {}),
  });
  assert.equal(run.iterations[2].localRepair, 'repeated opening');
  assert.equal(run.iterations[2].votes.length, 2);
  assert.equal(result.comparison.round, 3);
  assert.equal(result.candidate.design.components.hero, undefined);
});

test('the author can recompose existing artwork and still requires both votes', async () => {
  const {result, run, sent} = await autonomousTrial({
    refine: 'none',
    draft: () => {
      const plan = manuscript();
      plan.sections.hero.layout = 'remix';
      return plan;
    },
  });
  assert.match(sent[0].messages[1].content, /startingPoint/);
  const payloads = sent.map((s) => JSON.parse(s.messages[1].content.split('\n')[1]));
  assert.deepEqual(payloads[0].criteria, payloads[1].criteria);
  assert.deepEqual(payloads[1].criteria, payloads[2].criteria);
  assert.match(payloads[1].criteria.join(' '), /full plan legible/);
  assert(!payloads[1].startingPoint);
  assert.equal(run.iterations[0].votes.length, 2);
  assert.equal(run.iterations[0].remixedOpening, true);
  assert.equal(result.candidate.design.art.remix, true);
  assert.match(reviewHtml(result.candidate), /concept mono remix/);
  assert.equal(result.changes.find((c) => c.key === 'hero').to, 'Artwork rearranged');
});

test('a repeated weak section is regrouped before the next independent review', async () => {
  const {result, run} = await autonomousTrial({
    refine: 'none',
    draft: () => manuscript(1),
    rating: (n) => (n === 1 ? {issue: 'hierarchy', section: 'services', blockedScreen: 'phone'} : {}),
  });
  assert.equal(run.iterations[1].regrouped, 'services');
  assert.equal(run.iterations[1].votes.length, 2);
  assert.equal(result.comparison.round, 2);
  assert.equal(result.candidate.design.components.services.tree.style.split, undefined);
  assert.match(result.changes.find((c) => c.key === 'services').to, /stack/);
});
