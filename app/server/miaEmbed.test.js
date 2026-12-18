import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import express from 'express';
import { parseBusinessHours } from '../shared/businessHours.js';
import { miaHistoryDatePresets, miaHistoryPresetDates } from '../shared/miaCallHistory.js';
import { getMiaWidgetSetup } from '../shared/miaWidget.js';

test('GetDesign widget setup is generated only for a private HTTPS Mia link', () => {
  const link = 'https://voice.example.test/mia/private/prj_123456789012';
  const widget = getMiaWidgetSetup(link);
  assert.match(widget.script, /src="https:\/\/voice\.example\.test\/mia-widget\.js" data-mia-project="prj_123456789012"/);
  assert.ok(widget.instructions.includes(link));
  assert.ok(widget.instructions.includes('Only people invited'));
  assert.equal(getMiaWidgetSetup(link + '?token=other'), null);
  assert.equal(getMiaWidgetSetup(link.replace('/private/', '/')), null);
  assert.equal(getMiaWidgetSetup(link.replace('https:', 'http:')), null);
});

test('Business hours preserve weekday, Saturday, and split shifts', () => {
  const hours = parseBusinessHours('Monday through Friday, 8 a.m. to 4 p.m. Mountain Time; Sat 9 am–noon, 1 pm–2 pm. Closed Sunday.');
  assert.deepEqual(hours, [[], ...Array.from({ length: 5 }, () => [[480, 960]]), [[540, 720], [780, 840]]]);
  assert.deepEqual(parseBusinessHours('Mon–Thu 8 am–5 pm and Friday 8 am–2 pm')[5], [[480, 840]]);
  assert.deepEqual(parseBusinessHours('Mon, Wed, Fri 09:00–16:00')[2], []);
  assert.equal(parseBusinessHours('Mon 8 am–noon, 11 am–3 pm'), null);
  assert.equal(parseBusinessHours('Open by appointment'), null);
  assert.equal(parseBusinessHours(''), null);
});

test('Call History presets count inclusive days in the business time zone', () => {
  const [week, rollingMonth, monthToDate] = miaHistoryDatePresets;
  const midnight = new Date('2026-01-01T01:00:00Z');
  assert.deepEqual(miaHistoryPresetDates(week, 'America/Los_Angeles', midnight), { from: '2025-12-25', to: '2025-12-31' });
  assert.deepEqual(miaHistoryPresetDates(rollingMonth, 'America/Los_Angeles', midnight), { from: '2025-12-02', to: '2025-12-31' });
  assert.deepEqual(miaHistoryPresetDates(monthToDate, 'America/Los_Angeles', midnight), { from: '2025-12-01', to: '2025-12-31' });
  assert.deepEqual(miaHistoryPresetDates(monthToDate, 'Asia/Tokyo', midnight), { from: '2026-01-01', to: '2026-01-01' });
  assert.deepEqual(miaHistoryPresetDates(week, 'America/New_York', new Date('2026-03-09T12:00:00Z')),
    { from: '2026-03-03', to: '2026-03-09' });
  assert.deepEqual(miaHistoryPresetDates(rollingMonth, 'America/New_York', new Date('2024-03-01T03:00:00Z')),
    { from: '2024-01-31', to: '2024-02-29' });
});

test('Mia voice links isolate business facts, call sessions, and calendars', async (t) => {
  const originalDirectory = process.cwd();
  const scratch = await mkdtemp(join(tmpdir(), 'irie-mia-embed-'));
  process.env.IRIE_DATA_KEY = randomBytes(32).toString('base64');
  process.chdir(scratch);
  const publicOrigin = process.env.IRIE_PUBLIC_ORIGIN;
  process.env.IRIE_PUBLIC_ORIGIN = 'https://voice.example.test';
  const request = globalThis.fetch;
  const originalWebSocket = globalThis.WebSocket;
  const monitors = [];
  globalThis.WebSocket = class extends EventTarget {
    static CLOSING = 2;
    readyState = 1;
    constructor(url, protocols) {
      super();
      this.url = url;
      this.protocols = protocols;
      monitors.push(this);
    }
    close() { this.readyState = 3; }
  };
  t.after(async () => {
    globalThis.fetch = request;
    globalThis.WebSocket = originalWebSocket;
    if (publicOrigin === undefined) delete process.env.IRIE_PUBLIC_ORIGIN;
    else process.env.IRIE_PUBLIC_ORIGIN = publicOrigin;
    process.chdir(originalDirectory);
    await new Promise((resolve) => setTimeout(resolve, 40));
    await rm(scratch, { recursive: true, force: true });
  });

  const [{ addTransportationMiaRoutes }, { createProject, projectById }, { setRetellSettings }] = await Promise.all([
    import('./transportationMia.js'), import('./store.js'), import('./retell.js'),
  ]);
  const { addOperatorBusinessRoutes } = await import('./operatorBusinesses.js');
  const { addGetDesignProjectRoutes } = await import('./getDesignProjects.js');
  const { addMiaTranscriptRoutes } = await import('./miaTranscripts.js');
  const { addMiaCallHistoryRoutes } = await import('./miaCallHistory.js');
  const { bookAppointment, checkAvailability } = await import('./calendar.js');
  const dst = { sandboxNamespace: randomUUID(), sandboxTimeZone: 'America/Denver', sandboxHours: parseBusinessHours('Sun 1 am to 4 am') };
  const springSlots = (await checkAvailability('owner-a', { ...dst, date: '2026-03-08' })).slots;
  assert.deepEqual(springSlots, ['2026-03-08T08:00:00.000Z', '2026-03-08T09:00:00.000Z', '2026-03-08T09:30:00.000Z']);
  const first = createProject('owner-a', { kind: 'both', name: 'Oak Dental' });
  const second = createProject('owner-b', { kind: 'both', name: 'Harbor Studio' });
  for (const project of [first, second]) {
    project.websiteFacts = { name: project.name, hoursText: 'Daily 8 am to 4 pm', approved: true, reviewedForWebsite: true, reviewedJobId: null };
    setRetellSettings(project.userId, { apiKey: 'fake-provider-key', voiceId: 'test-voice' });
  }
  // Older manual approvals have no research job and omit the revision field.
  delete second.websiteFacts.reviewedJobId;

  const prompts = [];
  const calls = new Map();
  const bookings = [];
  const liveTime = new Date(Date.now() + 3 * 86_400_000).toISOString();
  const secondLiveTime = new Date(Date.now() + 5 * 86_400_000).toISOString();
  let engines = 0;
  let agents = 0;
  let callHistoryFixture;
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
      if (url.pathname === '/v3/list-calls') return callHistoryFixture(body, options);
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
  const auth = (req, res, next) => {
    const id = req.get('x-test-owner');
    if (!id) return res.sendStatus(401);
    req.user = { id };
    next();
  };
  addMiaTranscriptRoutes(app, auth);
  addMiaCallHistoryRoutes(app, auth);
  app.use(express.json());
  addTransportationMiaRoutes(app, auth);
  addOperatorBusinessRoutes(app, auth);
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
  const configure = { timeZone: 'America/Chicago', siteOrigin: 'https://clinic.example.test', calendarUrl: 'https://cal.com/oak/visit', takeMessages: true };
  assert.equal((await http(ownerPath(first), 'PUT', configure, b)).status, 404);
  const firstDraft = await http(ownerPath(first), 'PUT', configure, a);
  const secondDraft = await http(ownerPath(second), 'PUT', {
    timeZone: 'Europe/London', calendarUrl: 'https://cal.com/harbor/intro', liveEnabled: true,
  }, b);
  assert.equal(firstDraft.status, 200);
  assert.equal(secondDraft.status, 200);
  assert.match(prompts[0].general_prompt, /Oak Dental/);
  assert.doesNotMatch(prompts[0].general_prompt, /Harbor Studio|Irie Transportation/);
  assert.match(prompts[0].general_prompt, /wait for a separate affirmative reply/);
  assert.equal(prompts[0].general_tools.find(tool => tool.name === 'save_staff_message').url,
    `https://voice.example.test/api/mia/agents/${first.id}/tools/save_staff_message`);
  assert.equal(prompts[0].general_tools.some(tool => tool.type === 'transfer_call'), false);
  assert.match(prompts[1].general_prompt, /Harbor Studio/);
  assert.match(prompts[1].general_prompt, /Europe\/London/);
  const firstPage = new URL(firstDraft.data.link).pathname;
  const firstApi = `/api/mia/embed${firstPage.slice(4)}`;
  const secondApi = `/api/mia/embed${new URL(secondDraft.data.link).pathname.slice(4)}`;
  assert.equal((await http(firstPage)).headers.get('Content-Security-Policy'), 'frame-ancestors https://clinic.example.test');
  assert.equal((await http(firstApi)).data.calendarUrl, '');
  assert.equal((await http(`${firstApi}/call`, 'POST', { live: true })).status, 409);

  const sampleCall = (await http(`${firstApi}/call`, 'POST', {})).data.callId;
  const tool = (project, callId, action, args = {}, turns = []) => {
    const callOptions = calls.get(callId);
    return http(`/api/mia/agents/${project.id}/tools/${action}`, 'POST', {
      call: { call_id: callId, agent_id: callOptions.agent_id, call_type: 'web_call', transcript_object: turns }, args,
    }, { Authorization: `Bearer ${callOptions.retell_llm_dynamic_variables.irie_test_tool_token}` });
  };
  assert.equal((await tool(second, sampleCall, 'times')).status, 401);
  assert.equal((await http(`${secondApi}/booking/${sampleCall}`)).data.booking, null);
  const sampleSlots = (await tool(first, sampleCall, 'times')).data.slots;
  assert.ok(sampleSlots.length);
  assert.equal((await tool(first, sampleCall, 'book', { start: sampleSlots[0].start })).data.booking.test, true);
  assert.equal(bookings.length, 0);
  const inbox = (project) => `/api/projects/${project.id}/mia-messages`;
  const messageArgs = { name: 'Taylor QA', callback: 'taylor@example.test', message: 'Fictional follow-up request.' };
  const initial = [{ role: 'user', content: 'I would like to leave a fictional message.' }];
  assert.equal((await tool(first, sampleCall, 'prepare_staff_message', messageArgs, initial)).status, 404);
  assert.equal((await http(firstApi)).data.takeMessages, true);
  const messageCall = (await http(`${firstApi}/call`, 'POST', { messageNotice: true })).data.callId;
  assert.equal((await tool(second, messageCall, 'prepare_staff_message', messageArgs, initial)).status, 401);
  assert.equal((await http(inbox(first))).status, 401);
  assert.equal((await http(inbox(first), 'GET', undefined, b)).status, 404);
  const draft = (await tool(first, messageCall, 'prepare_staff_message', messageArgs, initial)).data;
  assert.equal(draft.status, 'awaiting_confirmation');
  assert.deepEqual((await http(inbox(first), 'GET', undefined, a)).data.messages, []);
  const confirmation = { confirmation_id: draft.confirmation_id, confirmed: true };
  assert.equal((await tool(first, messageCall, 'save_staff_message', confirmation, initial)).data.status, 'confirmation_required');
  const yes = [...initial, { role: 'user', content: 'Yes, please save it.' }];
  assert.equal((await tool(first, messageCall, 'save_staff_message', confirmation, yes)).data.status, 'saved');
  assert.equal((await tool(first, messageCall, 'save_staff_message', confirmation, yes)).data.status, 'saved');
  const messages = (await http(inbox(first), 'GET', undefined, a)).data.messages;
  assert.equal(messages.length, 1);
  assert.equal(messages[0].text, messageArgs.message);
  assert.equal(messages[0].test, false);
  assert.equal(messages[0].transcript, undefined);
  assert.equal((await readFile(join(scratch, 'data/db.json'))).includes(messageArgs.message), false);
  assert.equal((await http(inbox(first), 'DELETE', { id: messages[0].id }, b)).status, 404);
  assert.equal((await http(inbox(first), 'DELETE', { id: messages[0].id }, a)).data.deleted, true);
  assert.equal((await tool(first, messageCall, 'save_staff_message', confirmation, yes)).data.status, 'saved');
  assert.deepEqual((await http(inbox(first), 'GET', undefined, a)).data.messages, []);
  first.miaMessages = Array.from({ length: 27 }, (_, position) => ({
    id: randomUUID(), name: 'Practice sender', text: `Practice message ${position}`, savedAt: Date.now() - position, test: true,
  }));
  const recent = (await http(inbox(first), 'GET', undefined, a)).data;
  assert.equal(recent.messages.length, 25);
  const older = (await http(inbox(first) + '?before=' + recent.next, 'GET', undefined, a)).data;
  assert.deepEqual(older.messages.map(message => message.id), first.miaMessages.slice(25).map(message => message.id));
  assert.equal(older.next, null);
  first.miaMessages = Array.from({ length: 250 }, (_, i) => ({
    id: randomUUID(), name: 'Practice sender', text: `Practice message ${i}`, savedAt: Date.now() - i, test: true,
  }));
  const fullCall = (await http(`${firstApi}/call`, 'POST', { messageNotice: true })).data.callId;
  assert.equal((await tool(first, fullCall, 'prepare_staff_message', messageArgs, initial)).data.status, 'inbox_full');
  assert.equal((await http(inbox(first), 'GET', undefined, a)).data.full, true);
  assert.equal(first.miaMessages.at(-1).text, 'Practice message 249');
  first.miaMessages = [];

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
    business: { name: 'Juniper Cleaning', services: ['Move-out cleaning'], hoursText: 'Weekdays 8–4',
      pricingNotes: 'Quotes follow an in-home walkthrough.' },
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
    ...form, requestId: randomUUID(), business: { name: 'Acacia Cleaning', services: ['Office cleaning'], hoursText: 'Weekdays 8 am–12 pm; Saturdays by request' },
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
  assert.match(prompts.at(-2).general_prompt, /Quotes follow an in-home walkthrough/);
  assert.match(prompts.at(-1).general_prompt, /Acacia Cleaning/);
  const wizardApi = `/api${new URL(wizardSetup.data.link).pathname}`;
  const anotherApi = `/api${new URL(anotherSetup.data.link).pathname}`;
  assert.equal((await http(wizardApi)).status, 401);
  assert.equal((await http(wizardApi, 'GET', undefined, b)).status, 404);
  assert.equal((await http(`${wizardApi}/call`, 'POST', { live: true }, a)).status, 409);
  const wizardCall = (await http(`${wizardApi}/call`, 'POST', {}, a)).data.callId;
  assert.equal(calls.get(wizardCall).agent_override.agent.data_storage_setting,'basic_attributes_only');
  assert.match(calls.get(wizardCall).agent_override.retell_llm.begin_message,/AI receptionist for Juniper Cleaning/);
  const recorded = (await http(`${wizardApi}/call`, 'POST', { saveTranscript: true }, a)).data.callId;
  const callOverride = calls.get(recorded).agent_override;
  assert.equal(callOverride.agent.data_storage_setting, 'basic_attributes_only');
  assert.match(callOverride.retell_llm.begin_message, /save a text transcript/);
  assert.equal(monitors.length, 1);
  assert.equal(monitors[0].url, 'wss://api.retellai.com/v2/monitor-call/' + recorded);
  assert.deepEqual(monitors[0].protocols, ['bearer', 'fake-provider-key']);
  const frame = (value) => monitors[0].dispatchEvent(new MessageEvent('message', { data: JSON.stringify(value) }));
  frame({ type: 'transcript_snapshot', transcripts: [
    { id: 'greeting', time_sec: 0, role: 'agent', content: 'Hi, I’m Mia.' },
    { id: 'pricing', time_sec: 2, role: 'user', content: 'Can I ask' },
    { id: 'tool', time_sec: 1, role: 'tool_call', content: 'Do not include tool data.' },
  ] });
  frame({ type: 'transcript_updated', transcripts: [
    { id: 'pricing', time_sec: 2, role: 'user', content: 'Can I ask about prices?' },
    { id: 'unverified', time_sec: 3, role: 'agent', content: 'Your appointment is booked.' },
  ] });
  frame({ type: 'call_ended' });
  const history = `${wizardApi}/transcripts`;
  assert.equal((await http(history)).status, 401);
  assert.equal((await http(history, 'GET', undefined, b)).status, 404);
  const savedTranscripts = (await http(history, 'GET', undefined, a)).data.transcripts;
  assert.equal(savedTranscripts.length, 1);
  assert.equal(savedTranscripts[0].callId, recorded);
  assert.equal(savedTranscripts[0].text, 'Mia: Hi, I’m Mia.\nCaller: Can I ask about prices?\nMia: Your appointment is booked.');
  assert.deepEqual(Object.keys(savedTranscripts[0]).sort(), ['callId', 'startedAt', 'text']);
  const callHistory = '/api/mia/call-history';
  const wizardHistory = callHistory + '/' + wizard.id;
  const overviewPath = wizardHistory + '/overview';
  const csvHistory = wizardHistory + '/export';
  const wizardTranscript = wizardHistory + '/transcripts/' + recorded;
  const anotherHistory = callHistory + '/' + anotherProject.id;
  const wizardAgentId = calls.get(recorded).agent_id;
  const siblingAgentId = projectById(anotherProject.id).miaEmbed.agentId;
  const item = { agent_id: wizardAgentId, call_type: 'web_call', call_status: 'ended', duration_ms: 39_000 };
  const now = Date.now();
  callHistoryFixture = (body) => {
    if (body.filter_criteria.agent[0]?.agent_id === siblingAgentId) return Response.json({ items: [], has_more: false });
    assert.deepEqual(body.filter_criteria, { agent: [{ agent_id: wizardAgentId }] });
    assert.equal(body.sort_order, 'descending');
    assert.ok([25, 250].includes(body.limit));
    if (body.pagination_key === 'page-two') return Response.json({
      items: [
        { ...item, start_timestamp: now - 40_000, call_id: wizardCall },
        { ...item, start_timestamp: now - 60_000, call_id: 'older-call' },
      ], has_more: false,
    });
    return Response.json({
      items: [
        { ...item, call_id: recorded, start_timestamp: now, access_token: 'provider-token', transcript: 'Provider text' },
        { ...item, call_id: wizardCall, start_timestamp: now - 40_000, recording_url: 'https://example.test/recording' },
        { ...item, call_id: 'wrong-agent', agent_id: 'other-agent' },
      ], has_more: true, pagination_key: 'page-two',
    });
  };
  const anonymous = await http(callHistory);
  assert.equal(anonymous.status, 401);
  assert.match(anonymous.headers.get('Cache-Control'), /private, no-store/);
  const businesses = (await http(callHistory, 'GET', undefined, a)).data.businesses;
  assert.deepEqual(businesses.map(({ id }) => id), [anotherProject.id, wizard.id]);
  assert.deepEqual((await http(callHistory, 'GET', undefined, b)).data.businesses.map(({ id }) => id), [second.id]);
  assert.equal((await http(wizardHistory, 'GET', undefined, b)).status, 404);
  assert.equal((await http(wizardTranscript)).status, 401);
  assert.equal((await http(wizardTranscript + '?download=1', 'GET', undefined, b)).status, 404);
  assert.equal((await http(anotherHistory + '/transcripts/' + recorded, 'GET', undefined, a)).status, 404);
  const listed = await http(wizardHistory, 'GET', undefined, a);
  assert.deepEqual(listed.data, {
    calls: [
      { id: recorded, startedAt: savedTranscripts[0].startedAt, status: 'ended', durationMs: 39_000, hasTranscript: true,
        summary: { request: 'Can I ask about prices?', bookingStatus: 'not_booked', appointmentTime: null } },
      { id: wizardCall, startedAt: now - 40_000, status: 'ended', durationMs: 39_000, hasTranscript: false },
    ],
    nextCursor: 'page-two', providerUnavailable: false,
  });
  assert.equal((await http(wizardHistory + '?cursor=page-two', 'GET', undefined, a)).data.calls[1].id, 'older-call');
  assert.equal((await http(wizardHistory + '?cursor=a&cursor=b', 'GET', undefined, a)).status, 400);
  const download = await http(wizardTranscript + '?download=1', 'GET', undefined, a);
  assert.equal(download.status, 200);
  assert.match(download.headers.get('Content-Disposition'), /^attachment; filename="juniper-cleaning-.*\.txt"$/);
  assert.match(download.headers.get('Content-Type'), /^text\/plain/);
  assert.equal(download.data, savedTranscripts[0].text);
  assert.equal((await http(wizardTranscript, 'GET', undefined, a)).data.text, savedTranscripts[0].text);
  assert.equal((await http(csvHistory)).status, 401);
  assert.equal((await http(csvHistory, 'GET', undefined, b)).status, 404);
  assert.equal((await http(csvHistory + '?appointment=unknown', 'GET', undefined, a)).status, 400);
  assert.equal((await http(csvHistory + '?appointment=booked&appointment=all', 'GET', undefined, a)).status, 400);
  const csvHeader = 'Call date (UTC),Summary,Booking outcome';
  const csv = await http(csvHistory, 'GET', undefined, a);
  assert.equal(csv.status, 200);
  assert.match(csv.headers.get('Content-Disposition'), /^attachment; filename="juniper-cleaning-call-history\.csv"$/);
  assert.match(csv.headers.get('Content-Type'), /^text\/csv/);
  assert.match(csv.headers.get('Cache-Control'), /^private, no-store$/);
  assert.equal(csv.headers.get('X-Content-Type-Options'), 'nosniff');
  assert.deepEqual(csv.data.trim().split('\r\n'), [
    csvHeader,
    `"${new Date(savedTranscripts[0].startedAt).toISOString()}","Can I ask about prices?","No appointment confirmed"`,
    `"${new Date(now - 40_000).toISOString()}","","Booking wasn’t tracked for this call"`,
    `"${new Date(now - 60_000).toISOString()}","","Booking wasn’t tracked for this call"`,
  ]);
  const noBookingCsv = await http(csvHistory + '?appointment=not_booked', 'GET', undefined, a);
  assert.deepEqual(noBookingCsv.data.trim().split('\r\n'), csv.data.trim().split('\r\n').slice(0, 2));
  assert.equal((await http(anotherHistory + '/export', 'GET', undefined, a)).data.trim(), csvHeader);
  assert.equal((await http(overviewPath)).status, 401);
  assert.equal((await http(overviewPath, 'GET', undefined, b)).status, 404);
  const overview = await http(overviewPath + '?appointment=booked', 'GET', undefined, a);
  assert.match(overview.headers.get('Cache-Control'), /^private, no-store$/);
  const { trend, ...totals } = overview.data;
  assert.deepEqual(totals, { totalCalls: 3, bookedAppointments: 0, trackedCalls: 1 });
  assert.equal(trend.periods.reduce((sum, period) => sum + period.calls, 0), 3);
  assert.equal(trend.undatedCalls, 0);
  const siblingOverview = await http(anotherHistory + '/overview', 'GET', undefined, a);
  assert.deepEqual(siblingOverview.data, {
    totalCalls: 0, bookedAppointments: 0, trackedCalls: 0, trend: { daysPerPeriod: 1, periods: [], undatedCalls: 0 },
  });
  callHistoryFixture = () => new Response('', { status: 503 });
  const fallback = (await http(wizardHistory, 'GET', undefined, a)).data;
  assert.ok(fallback.providerUnavailable && fallback.calls[0].hasTranscript);
  assert.deepEqual((await http(overviewPath, 'GET', undefined, a)).data,
    { totalCalls: null, bookedAppointments: 0, trackedCalls: 1, trend: null });
  assert.equal((await http(csvHistory, 'GET', undefined, a)).status, 502);
  assert.match((await http(csvHistory + '?appointment=not_booked', 'GET', undefined, a)).data, /Can I ask about prices/);
  projectById(wizard.id).miaTranscripts.push({
    callId: 'legacy-call', startedAt: now - 60_000,
    text: 'Caller: Hello. How much does 2.5 hours of cleaning cost?\nMia: Your appointment is booked.',
  });
  const legacy = (await http(wizardHistory, 'GET', undefined, a)).data.calls.find((call) => call.id === 'legacy-call');
  assert.deepEqual(legacy.summary, {
    request: 'How much does 2.5 hours of cleaning cost?', bookingStatus: 'unknown', appointmentTime: null,
  });
  projectById(wizard.id).miaTranscripts.push({ callId: 'expired', startedAt: now - 8 * 86_400_000, text: 'Expired.' });
  assert.equal((await http(wizardHistory + '/transcripts/expired?download=1', 'GET', undefined, a)).status, 404);
  const anotherCall = (await http(`${anotherApi}/call`, 'POST', {}, a)).data.callId;
  const offered = (await tool(wizard, wizardCall, 'times')).data.slots;
  assert.ok(offered.length);
  assert.ok(offered.every(({ display }) => !/Saturday|Sunday/.test(display)));
  assert.match(offered[0].display, /8:00 AM/);
  const slot = offered[0].start;
  const nextSaturday = new Date();
  nextSaturday.setUTCDate(nextSaturday.getUTCDate() + (6 - nextSaturday.getUTCDay() || 7));
  const saturday = nextSaturday.toISOString().slice(0, 10);
  assert.deepEqual((await tool(wizard, wizardCall, 'times', { date: saturday })).data.slots, []);
  assert.equal((await tool(wizard, wizardCall, 'book', { start: saturday + 'T17:00:00.000Z' })).data.confirmed, false);
  await assert.rejects(bookAppointment('owner-a', {
    sandboxNamespace: randomUUID(), sandboxTimeZone: 'America/Phoenix', sandboxHours: parseBusinessHours('Weekdays 8 am–4 pm'),
    start: saturday + 'T17:00:00.000Z',
  }), { code: 'calendar_conflict' });
  assert.equal((await tool(wizard, wizardCall, 'book', { start: slot })).data.booking.test, true);
  const lateOptions = (await tool(wizard, recorded, 'times')).data.slots;
  const lateBooking = (await tool(wizard, recorded, 'book', { start: lateOptions[0].start })).data;
  assert.ok(lateBooking.confirmed && lateBooking.booking.test);
  const late = (await http(wizardHistory, 'GET', undefined, a)).data.calls.find((call) => call.id === recorded);
  assert.deepEqual(late.summary, {
    request: 'Can I ask about prices?', bookingStatus: 'booked', appointmentTime: lateBooking.booking.display,
  });
  const earlyCall = (await http(`${wizardApi}/call`, 'POST', { saveTranscript: true }, a)).data.callId;
  const earlyOptions = (await tool(wizard, earlyCall, 'times')).data.slots;
  const earlyBooking = (await tool(wizard, earlyCall, 'book', { start: earlyOptions[0].start })).data;
  assert.ok(earlyBooking.confirmed && earlyBooking.booking.test);
  const earlyFrame = (value) => monitors[1].dispatchEvent(new MessageEvent('message', { data: JSON.stringify(value) }));
  earlyFrame({ type: 'transcript_snapshot', transcripts: [
    { id: 'request', time_sec: 1, role: 'user', content: 'Hi, I’d like to book a move-out clean.' },
    { id: 'accepted', time_sec: 2, role: 'user', content: 'Yes.' },
  ] });
  earlyFrame({ type: 'call_ended' });
  const early = (await http(wizardHistory, 'GET', undefined, a)).data.calls.find((call) => call.id === earlyCall);
  assert.deepEqual(early.summary, {
    request: 'I’d like to book a move-out clean.', bookingStatus: 'booked', appointmentTime: earlyBooking.booking.display,
  });
  projectById(wizard.id).miaTranscripts.push({
    callId: 'unsafe-summary', startedAt: now - 20_000, text: 'Caller: =42, "quoted"?',
    appointment: earlyBooking.booking.display,
  });
  const bookedCsv = await http(csvHistory + '?appointment=booked', 'GET', undefined, a);
  assert.equal(bookedCsv.status, 200);
  assert.match(bookedCsv.data, /"'=42, ""quoted""\?","Test appointment booked"/);
  assert.match(bookedCsv.data, /I’d like to book a move-out clean/);
  assert.doesNotMatch(bookedCsv.data, /No appointment confirmed|Booking wasn’t tracked|Expired/);

  const dayMs = 86_400_000;
  const phoenixDay = new Date(now - 2 * dayMs).toISOString().slice(0, 10);
  const previousDay = new Date(now - 3 * dayMs).toISOString().slice(0, 10);
  const phoenixMidnight = Date.parse(phoenixDay + 'T07:00:00Z');
  projectById(wizard.id).miaTranscripts.push(
    { callId: 'start-booked', startedAt: phoenixMidnight, text: 'Caller: Can I book the first visit?', appointment: 'Monday morning' },
    { callId: 'end-unbooked', startedAt: phoenixMidnight + dayMs - 1, text: 'Caller: What does the visit cost?', appointment: null },
    { callId: 'next-day', startedAt: phoenixMidnight + dayMs, text: 'Caller: Is there a Tuesday opening?', appointment: 'Tuesday morning' },
    { callId: 'prior-day', startedAt: phoenixMidnight - 1, text: 'Caller: When do you open?', appointment: null },
  );
  const dateQuery = 'from=' + phoenixDay + '&to=' + phoenixDay;
  callHistoryFixture = (body) => {
    const midnight = phoenixMidnight - 7 * 3600_000;
    const lower = body.filter_criteria.start_timestamp.value[0];
    const periodStart = lower === midnight - 2 * dayMs ? midnight - dayMs : midnight;
    assert.deepEqual(body.filter_criteria.start_timestamp, {
      type: 'range', op: 'bt', value: [periodStart - dayMs, periodStart + 2 * dayMs],
    });
    return Response.json({ items: [
      { ...item, call_id: 'end-unbooked', start_timestamp: phoenixMidnight + dayMs + 2000 },
      { ...item, call_id: 'prior-day', start_timestamp: phoenixMidnight - 1 },
      { ...item, call_id: 'no-time' },
    ], has_more: false });
  };
  const dateList = (await http(wizardHistory + '?' + dateQuery, 'GET', undefined, a)).data.calls;
  assert.deepEqual(dateList.map(({ id }) => id), ['end-unbooked', 'start-booked']);
  const dateOverview = await http(overviewPath + '?' + dateQuery, 'GET', undefined, a);
  assert.deepEqual(dateOverview.data, {
    totalCalls: 2, bookedAppointments: 1, trackedCalls: 2,
    previous: {
      from: previousDay, to: previousDay, totalCalls: 1, bookedAppointments: 0, trackedCalls: 1,
      trend: { daysPerPeriod: 1, periods: [{ start: previousDay, end: previousDay, calls: 1, booked: 0 }], undatedCalls: 0 },
    },
    trend: { daysPerPeriod: 1, periods: [{ start: phoenixDay, end: phoenixDay, calls: 2, booked: 1 }], undatedCalls: 0 },
  });
  assert.equal((await http(overviewPath + '?' + dateQuery)).status, 401);
  assert.equal((await http(overviewPath + '?' + dateQuery, 'GET', undefined, b)).status, 404);
  const getCsv = (outcome) => http(csvHistory + '?' + dateQuery + '&appointment=' + outcome, 'GET', undefined, a);
  assert.deepEqual((await getCsv('all')).data.trim().split('\r\n'), [
    csvHeader,
    `"${new Date(dateList[0].startedAt).toISOString()}","What does the visit cost?","No appointment confirmed"`,
    `"${new Date(dateList[1].startedAt).toISOString()}","Can I book the first visit?","Test appointment booked"`,
  ]);
  const datedBooking = await getCsv('booked');
  assert.match(datedBooking.headers.get('Content-Disposition'), /-booked-from-\d{4}-\d{2}-\d{2}-through-\d{4}-\d{2}-\d{2}\.csv/);
  assert.match(datedBooking.data, /Can I book the first visit/);
  assert.doesNotMatch(datedBooking.data, /visit cost|Tuesday opening/);
  const datedUnbooked = await getCsv('not_booked');
  assert.match(datedUnbooked.data, /What does the visit cost/);
  assert.doesNotMatch(datedUnbooked.data, /first visit|Tuesday opening/);
  assert.equal((await http(wizardHistory + '?to=2026-02-30', 'GET', undefined, a)).status, 400);
  assert.equal((await http(csvHistory + '?from=2026-04-02&to=2026-04-01', 'GET', undefined, a)).status, 400);
  assert.equal((await http(csvHistory + '?' + dateQuery, 'GET', undefined, b)).status, 404);

  const londonHistory = callHistory + '/' + second.id;
  const londonAgent = projectById(second.id).miaEmbed.agentId;
  const londonItem = { ...item, agent_id: londonAgent };
  const change = '2026-03-29';
  const londonAfter = { ...londonItem, call_id: 'after-change', start_timestamp: Date.parse('2026-03-29T23:00:00Z') };
  const londonBefore = { ...londonItem, call_id: 'before-change', start_timestamp: Date.parse('2026-03-28T23:59:59.999Z') };
  const londonStart = { ...londonItem, call_id: 'start-change', start_timestamp: Date.parse('2026-03-29T00:00:00Z') };
  const londonEnd = { ...londonItem, call_id: 'end-change', start_timestamp: Date.parse('2026-03-29T22:59:59.999Z') };
  callHistoryFixture = (body) => {
    if (body.pagination_key === 'london-next') return Response.json({ items: [londonEnd, londonStart, londonBefore], has_more: false });
    return Response.json({ items: [londonAfter], has_more: true, pagination_key: 'london-next' });
  };
  const dstRange = '?from=' + change + '&to=' + change;
  const londonDate = await http(londonHistory + dstRange, 'GET', undefined, b);
  assert.deepEqual(londonDate.data.calls.map(({ id }) => id), ['end-change', 'start-change']);
  assert.equal(londonDate.data.nextCursor, null);
  const londonOverview = await http(londonHistory + '/overview' + dstRange, 'GET', undefined, b);
  assert.deepEqual(londonOverview.data, {
    totalCalls: 2, bookedAppointments: 0, trackedCalls: 0,
    previous: {
      from: '2026-03-28', to: '2026-03-28', totalCalls: 1, bookedAppointments: 0, trackedCalls: 0,
      trend: { daysPerPeriod: 1, periods: [{ start: '2026-03-28', end: '2026-03-28', calls: 1, booked: null }], undatedCalls: 0 },
    },
    trend: { daysPerPeriod: 1, periods: [{ start: change, end: change, calls: 2, booked: null }], undatedCalls: 0 },
  });
  const londonSpan = await http(londonHistory + '/overview?from=2026-03-27&to=2026-03-30', 'GET', undefined, b);
  const { trend: emptyPriorChart, ...emptyPriorTotals } = londonSpan.data.previous;
  assert.deepEqual(emptyPriorTotals, { from: '2026-03-23', to: '2026-03-26', totalCalls: 0, bookedAppointments: 0, trackedCalls: 0 });
  assert.deepEqual(emptyPriorChart.periods.map(({ start, end, calls, booked }) => [start, end, calls, booked]),
    ['2026-03-23', '2026-03-24', '2026-03-25', '2026-03-26'].map(day => [day, day, 0, 0]));
  assert.deepEqual(londonSpan.data.trend.periods.map(({ calls, booked }) => [calls, booked]), [[0, 0], [1, null], [2, null], [1, null]]);
  const londonLong = await http(londonHistory + '/overview?from=2026-01-01&to=2026-06-30', 'GET', undefined, b);
  const longerTrend = londonLong.data.trend;
  assert.equal(longerTrend.daysPerPeriod, 14);
  assert.equal(longerTrend.periods[0].start, '2026-01-01');
  assert.equal(longerTrend.periods.at(-1).end, '2026-06-30');
  assert.equal(longerTrend.periods.reduce((sum, period) => sum + period.calls, 0), 4);
  const longerPriorTrend = londonLong.data.previous.trend;
  assert.equal(longerPriorTrend.daysPerPeriod, longerTrend.daysPerPeriod);
  assert.equal(longerPriorTrend.periods.length, longerTrend.periods.length);
  assert.equal(longerPriorTrend.periods[0].start, londonLong.data.previous.from);
  assert.equal(longerPriorTrend.periods.at(-1).end, '2025-12-31');
  const londonCsv = await http(londonHistory + '/export' + dstRange, 'GET', undefined, b);
  assert.equal(londonCsv.data.trim().split('\r\n').length, 3);
  const londonSingleBound = await http(londonHistory + '/overview?to=' + change, 'GET', undefined, b);
  assert.equal(londonSingleBound.data.previous, undefined);
  const normalLondonHistory = callHistoryFixture;
  callHistoryFixture = (body) => body.filter_criteria.start_timestamp.value[0] === Date.parse('2026-03-27T00:00:00Z')
    ? new Response('', { status: 503 }) : normalLondonHistory(body);
  const priorUnavailable = await http(londonHistory + '/overview' + dstRange, 'GET', undefined, b);
  assert.equal(priorUnavailable.data.totalCalls, 2);
  assert.equal(priorUnavailable.data.previous.totalCalls, null);
  assert.equal(priorUnavailable.data.previous.trend, null);
  assert.equal(priorUnavailable.data.trend.periods[0].calls, 2);

  let previousReads = 0;
  callHistoryFixture = (body) => {
    if (body.filter_criteria.start_timestamp.value[0] === Date.parse('2026-03-27T00:00:00Z')
      && !body.pagination_key && ++previousReads === 1) {
      return new Response('', { status: 429, headers: { 'Retry-After': '0' } });
    }
    return normalLondonHistory(body);
  };
  const recoveredOverview = await http(londonHistory + '/overview' + dstRange, 'GET', undefined, b);
  assert.equal(previousReads, 2);
  assert.deepEqual(recoveredOverview.data, londonOverview.data);

  const requestEvents = new EventTarget();
  const testTimeout = AbortSignal.timeout(3000);
  const started = once(requestEvents, 'started', { signal: testTimeout });
  const cancelled = once(requestEvents, 'cancelled', { signal: testTimeout });
  let providerReads = 0, providerCancellations = 0;
  callHistoryFixture = (_body, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener('abort', () => {
      if (++providerCancellations === 2) requestEvents.dispatchEvent(new Event('cancelled'));
      reject(signal.reason);
    }, { once: true });
    if (++providerReads === 2) requestEvents.dispatchEvent(new Event('started'));
  });
  const oldRange = new AbortController();
  const abandoned = assert.rejects(request(`http://127.0.0.1:${server.address().port}${londonHistory}/overview${dstRange}`, {
    headers: b, signal: AbortSignal.any([oldRange.signal, testTimeout]),
  }), { name: 'AbortError' });
  await started;
  oldRange.abort();
  await Promise.all([cancelled, abandoned]);
  assert.equal(providerReads, 2);
  callHistoryFixture = normalLondonHistory;
  const untilChange = await http(londonHistory + '?to=' + change, 'GET', undefined, b);
  assert.deepEqual(untilChange.data.calls.map(({ id }) => id), ['end-change', 'start-change', 'before-change']);
  const fromChange = await http(londonHistory + '?from=' + change, 'GET', undefined, b);
  assert.equal(fromChange.data.calls[0].id, 'after-change');
  const ambiguousHours = (await tool(anotherProject, anotherCall, 'times')).data;
  assert.deepEqual(ambiguousHours.slots, []);
  assert.match(ambiguousHours.error, /hours are confirmed/);
  assert.equal((await http(`/api/projects/${anotherProject.id}/getdesign`, 'PUT', {
    ...form, business: { name: 'Acacia Cleaning', hoursText: 'Weekdays 10:30 am–11:30 am; Sat 9 am–10 am' },
  }, a)).status, 200);
  assert.equal((await http(ownerPath(anotherProject), 'PUT', {}, a)).status, 200);
  const freshCall = (await http(`${anotherApi}/call`, 'POST', {}, a)).data.callId;
  const slotDate = slot.slice(0, 10);
  const acaciaSlots = (await tool(anotherProject, freshCall, 'times', { date: slotDate })).data.slots;
  assert.equal(acaciaSlots.length, 2);
  assert.match(acaciaSlots[0].display, /10:30 AM/);
  assert.match(acaciaSlots[1].display, /11:00 AM/);
  assert.equal((await http(`${anotherApi}/booking/${wizardCall}`, 'GET', undefined, a)).data.booking, null);
  assert.equal((await http(edit, 'PUT', { ...form, timeZone: 'America/Denver' }, a)).status, 200);
  assert.equal((await http(wizardApi, 'GET', undefined, a)).status, 404);
  assert.equal((await http(ownerPath(wizard), 'PUT', {}, a)).data.link, wizardSetup.data.link);
  assert.match(prompts.at(-1).general_prompt, /America\/Denver/);
  const operator = '/api/operator/businesses';
  const incoming = { name: 'Oak Studio', website: 'oak.example.test', notes: 'Private outreach notes' };
  assert.equal((await http(operator, 'GET')).status, 401);
  const registered = (await http(operator, 'POST', incoming, a)).data.business;
  const record = operator + '/' + registered.id;
  assert.equal((await http(operator, 'POST', incoming, a)).data.business.id, registered.id);
  assert.equal((await http(record, 'GET', null, b)).status, 404);
  assert.equal((await http(record, 'PATCH', { followUp: '2027-02-30' }, a)).status, 400);
  assert.equal((await http(record, 'PATCH', { followUp: '2027-02-24' }, a)).data.business.followUp, '2027-02-24');
  const operatorForm = {
    requestId: randomUUID(), templateUrl: 'https://getdesign.md/website-templates/consulting-firm-website-template',
    businessId: registered.id, timeZone: 'America/Chicago',
    business: { name: 'Oak Studio', services: ['Project consultation'], hoursText: 'Daily 8 am–4 pm' },
  };
  assert.equal((await http('/api/projects/getdesign', 'POST', operatorForm, b)).status, 404);
  const clientProject = (await http('/api/projects/getdesign', 'POST', operatorForm, a)).data.project;
  assert.equal((await http('/api/projects/getdesign', 'POST', { ...operatorForm, requestId: randomUUID() }, a)).data.project.id, clientProject.id);
  assert.equal((await http(ownerPath(clientProject), 'PUT', {}, a)).status, 200);
  assert.match(prompts.at(-1).general_prompt, /Oak Studio/);
  const build = { files: [{ name: 'index.html', data: Buffer.from('<h1>Oak Studio</h1>').toString('base64') }] };
  assert.equal((await http(record + '/build', 'PUT', { files: [{ ...build.files[0], name: '../index.html' }] }, a)).status, 400);
  assert.equal((await http(record + '/build', 'PUT', build, a)).data.business.stage, 'draft-ready');
  const privatePreview = '/api/operator/preview/' + registered.id;
  assert.equal((await http(privatePreview)).status, 401);
  assert.equal((await http(privatePreview, 'GET', null, b)).status, 404);
  const draftSite = (await http(privatePreview, 'GET', null, a)).data.site;
  assert.match((await http(draftSite)).data, /Oak Studio/);
  const { share } = (await http(record + '/share', 'POST', {}, a)).data.business;
  const shared = '/api/operator/preview/' + share.path.split('/').at(-1);
  const preview = (await http(shared)).data;
  assert.equal(preview.name, 'Oak Studio');
  assert.equal(Object.hasOwn(preview, 'notes'), false);
  const rendered = await http(preview.site);
  assert.match(rendered.data, /Oak Studio/);
  assert.match(rendered.headers.get('Content-Security-Policy'), /sandbox allow-scripts/);
  assert.equal((await http(preview.mia + '/call', 'POST', { live: true })).status, 409);
  const operatorCall = (await http(preview.mia + '/call', 'POST', {})).data.callId;
  const available = await tool(clientProject, operatorCall, 'times');
  assert.equal(available.data.test, true);
  assert.ok(available.data.slots.length);
  const testBooking = await tool(clientProject, operatorCall, 'book', { start: available.data.slots[0].start });
  assert.equal(testBooking.data.booking.test, true);
  assert.equal((await http(preview.mia + '/booking/' + operatorCall)).data.booking.test, true);
  const launched = await http(record + '/live', 'POST', { calendarUrl: 'https://cal.com/oak/visit' }, a);
  assert.equal(launched.status, 200);
  assert.equal(launched.data.business.stage, 'client-live');
  const live = (await http('/api/operator/live-site/' + launched.data.business.live.path.split('/').at(-1))).data;
  assert.equal(live.calendarUrl, 'https://cal.com/oak/visit');
  const clientCall = (await http(live.mia + '/call', 'POST', { live: true })).data.callId;
  assert.equal((await tool(clientProject, clientCall, 'times')).data.slots[0].start, liveTime);
  assert.equal((await http(preview.mia + '/booking/' + clientCall)).data.booking, null);
  await http(record + '/share', 'DELETE', null, a);
  assert.equal((await http(shared)).status, 404);
  assert.equal((await http(preview.site)).status, 404);
  assert.equal((await tool(clientProject, operatorCall, 'times')).status, 401);
  assert.equal((await http(live.site)).status, 200);
  await http(record + '/live', 'DELETE', null, a);
  assert.equal((await http(live.site)).status, 404);

  const jackie = (await http(operator, 'POST', {
    name: 'Corner Bistro', website: 'https://meetjackie-ai-production.up.railway.app/', notes: 'Private restaurant notes',
  }, a)).data.business;
  const restaurant = operator + '/' + jackie.id;
  assert.equal(jackie.jackiePractice, true);
  assert.equal(jackie.project, null);
  assert.equal((await http(restaurant + '/build', 'PUT', build, b)).status, 404);
  assert.equal((await http(restaurant + '/build', 'PUT', build, a)).status, 200);
  assert.equal((await http('/api/operator/preview/' + jackie.id)).status, 401);
  const issuedAt = Date.now();
  const restaurantShare = (await http(restaurant + '/share', 'POST', {}, a)).data.business.share;
  const expiresAt = Date.parse(restaurantShare.expiresAt);
  assert.ok(expiresAt >= issuedAt + 7 * 86400000 && expiresAt <= Date.now() + 7 * 86400000);
  const restaurantPreview = '/api/operator/preview/' + restaurantShare.path.split('/').at(-1);
  const restaurantPage = (await http(restaurantPreview)).data;
  assert.equal(restaurantPage.jackie, 'https://meetjackie-ai-production.up.railway.app/book-demo/');
  assert.equal(Object.hasOwn(restaurantPage, 'notes'), false);
  assert.equal(Object.hasOwn(restaurantPage, 'mia'), false);
  assert.equal((await http(restaurantPage.site)).status, 200);
  assert.equal((await http(restaurantPreview + '/mia/call', 'POST', {})).status, 404);
  assert.equal((await http(restaurant + '/live', 'POST', {}, a)).status, 409);
  await http(restaurant + '/share', 'DELETE', null, a);
  assert.equal((await http(restaurantPreview)).status, 404);
  assert.equal((await http(restaurantPage.site)).status, 404);
});
