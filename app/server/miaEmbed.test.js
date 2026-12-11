import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import express from 'express';

test('Mia voice links isolate business facts, call sessions, and calendars', async (t) => {
  const originalDirectory = process.cwd();
  const scratch = await mkdtemp(join(tmpdir(), 'irie-mia-embed-'));
  process.chdir(scratch);
  const publicOrigin = process.env.IRIE_PUBLIC_ORIGIN;
  process.env.IRIE_PUBLIC_ORIGIN = 'https://voice.example.test';
  const request = globalThis.fetch;
  t.after(async () => {
    globalThis.fetch = request;
    if (publicOrigin === undefined) delete process.env.IRIE_PUBLIC_ORIGIN;
    else process.env.IRIE_PUBLIC_ORIGIN = publicOrigin;
    process.chdir(originalDirectory);
    await new Promise((resolve) => setTimeout(resolve, 40));
    await rm(scratch, { recursive: true, force: true });
  });

  const [{ addTransportationMiaRoutes }, { createProject }, { setRetellSettings }] = await Promise.all([
    import('./transportationMia.js'), import('./store.js'), import('./retell.js'),
  ]);
  const { addGetDesignProjectRoutes } = await import('./getDesignProjects.js');
  const first = createProject('owner-a', { kind: 'both', name: 'Oak Dental' });
  const second = createProject('owner-b', { kind: 'both', name: 'Harbor Studio' });
  for (const project of [first, second]) {
    project.websiteFacts = { name: project.name, approved: true, reviewedForWebsite: true, reviewedJobId: null };
    setRetellSettings(project.userId, { apiKey: 'fake-provider-key', voiceId: 'test-voice' });
  }

  const prompts = [];
  const calls = new Map();
  const bookings = [];
  const liveTime = new Date(Date.now() + 3 * 86_400_000).toISOString();
  const secondLiveTime = new Date(Date.now() + 5 * 86_400_000).toISOString();
  let engines = 0;
  let agents = 0;
  globalThis.fetch = async (input, options) => {
    const url = new URL(input);
    const body = options?.body ? JSON.parse(options.body) : null;
    if (url.hostname === 'api.retellai.com') {
      if (url.pathname === '/create-retell-llm' || url.pathname.startsWith('/update-retell-llm/')) {
        prompts.push(body);
        return Response.json({ llm_id: url.pathname.startsWith('/update') ? url.pathname.split('/').pop() : `engine-${++engines}` });
      }
      if (url.pathname === '/create-agent') return Response.json({ agent_id: `agent-${++agents}` });
      if (url.pathname === '/v3/create-web-call') {
        const callId = `call-${calls.size + 1}`;
        calls.set(callId, body);
        return Response.json({ access_token: 'fake-call-token', call_id: callId, transport: 'gateway' });
      }
    }
    if (url.hostname === 'api.cal.com' && url.pathname === '/v2/slots') {
      const owner = url.searchParams.get('username');
      const calendar = {
        oak: { timeZone: 'America/Chicago', event: 'visit', start: liveTime },
        harbor: { timeZone: 'Europe/London', event: 'intro', start: secondLiveTime },
      }[owner];
      assert.ok(calendar);
      assert.equal(url.searchParams.get('timeZone'), calendar.timeZone);
      assert.equal(url.searchParams.get('eventTypeSlug'), calendar.event);
      return Response.json({ status: 'success', data: { slots: [{ start: calendar.start }] } });
    }
    if (url.hostname === 'api.cal.com' && url.pathname === '/v2/bookings') {
      bookings.push(body);
      return Response.json({ status: 'success', data: { uid: 'test-live-booking', start: body.start, status: 'accepted' } });
    }
    assert.fail(`Unexpected provider request: ${url.hostname}${url.pathname}`);
  };

  const app = express();
  app.use(express.json());
  const auth = (req, res, next) => {
    const id = req.get('x-test-owner');
    if (!id) return res.sendStatus(401);
    req.user = { id };
    next();
  };
  addTransportationMiaRoutes(app, auth);
  addGetDesignProjectRoutes(app, auth, ({ id, status, getDesign, websiteFacts }) => ({
    id, status, templateUrl: getDesign.templateUrl, websiteFacts,
  }));
  app.get('/mia/:projectId/:embedToken', (_req, res) => res.send('Mia page'));
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const http = async (path, method = 'GET', body, headers = {}) => {
    const res = await request(`http://127.0.0.1:${server.address().port}${path}`, {
      method, body: body ? JSON.stringify(body) : undefined, headers: { 'Content-Type': 'application/json', ...headers },
    });
    return { status: res.status, headers: res.headers, data: res.headers.get('Content-Type')?.includes('application/json') ? await res.json() : await res.text() };
  };
  const ownerPath = (p) => `/api/projects/${p.id}/mia-embed`;
  const a = { 'x-test-owner': first.userId };
  const b = { 'x-test-owner': second.userId };
  const configure = { timeZone: 'America/Chicago', siteOrigin: 'https://clinic.example.test', calendarUrl: 'https://cal.com/oak/visit' };
  assert.equal((await http(ownerPath(first), 'PUT', configure, b)).status, 404);
  const firstDraft = await http(ownerPath(first), 'PUT', configure, a);
  const secondDraft = await http(ownerPath(second), 'PUT', {
    timeZone: 'Europe/London', calendarUrl: 'https://cal.com/harbor/intro', liveEnabled: true,
  }, b);
  assert.equal(firstDraft.status, 200);
  assert.equal(secondDraft.status, 200);
  assert.match(prompts[0].general_prompt, /Oak Dental/);
  assert.doesNotMatch(prompts[0].general_prompt, /Harbor Studio|Irie Transportation/);
  assert.match(prompts[1].general_prompt, /Harbor Studio/);
  assert.match(prompts[1].general_prompt, /Europe\/London/);
  const firstPage = new URL(firstDraft.data.link).pathname;
  const firstApi = `/api/mia/embed${firstPage.slice(4)}`;
  const secondApi = `/api/mia/embed${new URL(secondDraft.data.link).pathname.slice(4)}`;
  assert.equal((await http(firstPage)).headers.get('Content-Security-Policy'), 'frame-ancestors https://clinic.example.test');
  assert.equal((await http(firstApi)).data.calendarUrl, '');
  assert.equal((await http(`${firstApi}/call`, 'POST', { live: true })).status, 409);

  const sampleCall = (await http(`${firstApi}/call`, 'POST', {})).data.callId;
  const tool = (project, callId, action, args = {}) => {
    const callOptions = calls.get(callId);
    return http(`/api/mia/agents/${project.id}/tools/${action}`, 'POST', {
      call: { call_id: callId, agent_id: callOptions.agent_id }, args,
    }, { Authorization: `Bearer ${callOptions.retell_llm_dynamic_variables.irie_test_tool_token}` });
  };
  assert.equal((await tool(second, sampleCall, 'times')).status, 401);
  assert.equal((await http(`${secondApi}/booking/${sampleCall}`)).data.booking, null);
  const sampleSlots = (await tool(first, sampleCall, 'times')).data.slots;
  assert.ok(sampleSlots.length);
  assert.equal((await tool(first, sampleCall, 'book', { start: sampleSlots[0].start })).data.booking.test, true);
  assert.equal(bookings.length, 0);

  const enabled = await http(ownerPath(first), 'PUT', { ...configure, liveEnabled: true }, a);
  assert.equal(enabled.data.link, firstDraft.data.link);
  assert.equal(agents, 2);
  assert.equal((await tool(first, sampleCall, 'times')).status, 401);
  const liveCall = (await http(`${firstApi}/call`, 'POST', { live: true })).data.callId;
  const shown = (await tool(first, liveCall, 'times')).data.slots[0].start;
  assert.equal((await tool(first, liveCall, 'book', { start: shown })).data.status, 'needs_confirmation');
  assert.equal(bookings.length, 0);
  const details = { start: shown, name: 'Test Visitor', email: 'visitor@example.test' };
  const firstBooking = await http(`${firstApi}/booking/${liveCall}`, 'POST', details);
  const repeated = await http(`${firstApi}/booking/${liveCall}`, 'POST', details);
  assert.equal(firstBooking.data.booking.status, 'confirmed');
  assert.equal(repeated.data.booking.id, firstBooking.data.booking.id);
  assert.equal(bookings.length, 1);
  assert.equal(bookings[0].username, 'oak');
  assert.equal(bookings[0].attendee.timeZone, 'America/Chicago');
  const secondCall = (await http(`${secondApi}/call`, 'POST', { live: true })).data.callId;
  assert.equal((await tool(second, secondCall, 'times')).data.slots[0].start, secondLiveTime);
  assert.equal((await tool(first, secondCall, 'times')).status, 401);

  first.websiteFacts.hoursText = 'Weekdays 9–5';
  assert.equal((await http(firstApi)).status, 404);
  assert.equal((await http(ownerPath(first), 'GET', null, a)).data.needsRefresh, true);
  assert.equal((await http(ownerPath(first), 'PUT', configure, a)).status, 200);
  assert.match(prompts.at(-1).general_prompt, /Weekdays 9–5/);
  assert.equal((await http(ownerPath(first), 'DELETE', null, a)).data.ready, false);
  assert.equal((await http(firstPage)).status, 404);
  assert.equal((await http(firstApi)).status, 404);
  assert.equal((await http(secondApi)).data.businessName, 'Harbor Studio');

  const privateDraft = await http(ownerPath(second), 'PUT', { timeZone: 'Europe/London', ownerOnly: true }, b);
  const privatePage = new URL(privateDraft.data.link).pathname;
  const privateApi = `/api${privatePage}`;
  assert.equal(privatePage, `/mia/private/${second.id}`);
  assert.equal(privateDraft.data.iframe, '');
  assert.equal((await http(secondApi)).status, 404);
  assert.equal((await http(privateApi)).status, 401);
  assert.equal((await http(`${privateApi}/call`, 'POST', {}, a)).status, 404);
  assert.equal((await http(privateApi, 'GET', undefined, b)).data.businessName, 'Harbor Studio');
  const privateDocument = await http(privatePage);
  assert.equal(privateDocument.status, 200);
  assert.equal(privateDocument.headers.get('Content-Security-Policy'), "frame-ancestors 'none'");
  assert.equal((await http(`${privateApi}/call`, 'POST', { live: true }, b)).status, 409);
  assert.ok((await http(`${privateApi}/call`, 'POST', {}, b)).data.callId);

  const draftPath = '/api/projects/getdesign';
  const form = {
    requestId: randomUUID(),
    templateUrl: 'https://getdesign.md/website-templates/cleaning-service-website-template?ref=catalog',
    timeZone: 'America/Phoenix',
    business: { name: 'Juniper Cleaning', services: ['Move-out cleaning'], hoursText: 'Weekdays 8–4' },
  };
  assert.equal((await http(draftPath, 'POST', form)).status, 401);
  assert.equal((await http(draftPath, 'POST', { ...form, templateUrl: 'https://getdesign.md.example.test/website-templates/cleaning' }, a)).status, 400);
  assert.equal((await http(draftPath, 'POST', { ...form, timeZone: 'Wrong/Zone' }, a)).status, 400);
  const created = await http(draftPath, 'POST', form, a);
  assert.equal(created.status, 201);
  const wizard = created.data.project;
  assert.equal(wizard.status, 'draft');
  assert.equal(wizard.templateUrl, form.templateUrl.split('?')[0]);
  assert.equal(wizard.websiteFacts.approved, true);
  const retry = await http(draftPath, 'POST', form, a);
  assert.equal(retry.status, 200);
  assert.equal(retry.data.project.id, wizard.id);
  const another = await http(draftPath, 'POST', {
    ...form, requestId: randomUUID(), business: { name: 'Acacia Cleaning', services: ['Office cleaning'] },
  }, a);
  assert.equal(another.status, 201);
  const anotherProject = another.data.project;
  const edit = `/api/projects/${wizard.id}/getdesign`;
  assert.equal((await http(edit, 'PUT', form, b)).status, 404);
  const wizardSetup = await http(ownerPath(wizard), 'PUT', {
    ...configure, liveEnabled: true, ownerOnly: false,
  }, a);
  const anotherSetup = await http(ownerPath(anotherProject), 'PUT', {}, a);
  assert.equal(wizardSetup.status, 200);
  assert.equal(anotherSetup.status, 200);
  assert.equal(wizardSetup.data.ownerOnly, true);
  assert.equal(wizardSetup.data.liveEnabled, false);
  assert.equal(wizardSetup.data.calendarUrl, '');
  assert.match(prompts.at(-2).general_prompt, /Juniper Cleaning[\s\S]*America\/Phoenix/);
  assert.match(prompts.at(-1).general_prompt, /Acacia Cleaning/);
  const wizardApi = `/api${new URL(wizardSetup.data.link).pathname}`;
  const anotherApi = `/api${new URL(anotherSetup.data.link).pathname}`;
  assert.equal((await http(wizardApi)).status, 401);
  assert.equal((await http(wizardApi, 'GET', undefined, b)).status, 404);
  assert.equal((await http(`${wizardApi}/call`, 'POST', { live: true }, a)).status, 409);
  const wizardCall = (await http(`${wizardApi}/call`, 'POST', {}, a)).data.callId;
  const anotherCall = (await http(`${anotherApi}/call`, 'POST', {}, a)).data.callId;
  const slot = (await tool(wizard, wizardCall, 'times')).data.slots[0].start;
  assert.equal((await tool(wizard, wizardCall, 'book', { start: slot })).data.booking.test, true);
  assert.equal((await tool(anotherProject, anotherCall, 'times')).data.slots[0].start, slot);
  assert.equal((await http(`${anotherApi}/booking/${wizardCall}`, 'GET', undefined, a)).data.booking, null);
  assert.equal((await http(edit, 'PUT', { ...form, timeZone: 'America/Denver' }, a)).status, 200);
  assert.equal((await http(wizardApi, 'GET', undefined, a)).status, 404);
  assert.equal((await http(ownerPath(wizard), 'PUT', {}, a)).data.link, wizardSetup.data.link);
  assert.match(prompts.at(-1).general_prompt, /America\/Denver/);
});
