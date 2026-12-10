import fs from 'node:fs';
import path from 'node:path';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { bookAppointment, checkAvailability } from './calendar.js';
import { getRetellSettings, retellCall } from './retell.js';

export const miaConfigPath = path.resolve('data', 'transportation-mia.json');
export const MIA_API = '/api/transportation-mia';
export const MIA_ORIGIN = 'https://stage-irie-ai.coreysteward.com';
const timeZone = 'America/New_York';
const namespacePattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const dateFormat = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
const slotFormat = new Intl.DateTimeFormat('en-US', {
  timeZone, weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
});
const callDuration = 180_000;
const sessions = new Map();
let attempts = [];
let starting = false;

function config() {
  try { return JSON.parse(fs.readFileSync(miaConfigPath, 'utf8')); }
  catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

export const miaAgentName = 'Mia · Irie Transportation (test preview)';

export const miaResponseEngine = {
  general_prompt: [
    'You are Mia, the voice receptionist in the private Irie Transportation website test.',
    'Irie Transportation offers private rides from New Smyrna Beach and nearby communities, including airport transfers to Orlando International, Orlando Sanford, and Daytona Beach, plus cruise transfers to Port Canaveral and rides for events.',
    'Speak naturally and keep replies brief. Do not quote fares or claim live ride availability.',
    'You can schedule one test appointment per call. This is a sample scheduling conversation and never a ride reservation. Do not ask for names, addresses, phone numbers, emails, or payment details.',
    'Interpret dates in Eastern Time. The current local date is {{irie_today}}. For any booking request, use check_test_times. If the caller did not specify a date, omit date to get the next available options. Offer at most three returned options, using the displayed Eastern time.',
    'After the caller explicitly confirms a specific time, use book_test_time with the exact ISO start returned by check_test_times. Only confirm when the tool returns confirmed true. Read back the Eastern time and say it is a test appointment.',
    'If a time is unavailable, offer other times. End the call when they say goodbye or ask to hang up.',
  ].join('\n'),
  begin_message: 'Hi, this is Mia with Irie Transportation. This is a test call. I can help you try booking a sample appointment. What day works for you?',
  start_speaker: 'agent',
  model_config: { type: 'cascading', primary: { model: 'gpt-5-mini' }, temperature: 0.2 },
  general_tools: [
    {
      type: 'custom', name: 'check_test_times', description: 'Check open sample appointment times. Pass a local date if the caller gives one.',
      url: `${MIA_ORIGIN}${MIA_API}/tools/times`, method: 'POST', timeout_ms: 5000,
      headers: { Authorization: 'Bearer {{irie_test_tool_token}}' },
      parameters: { type: 'object', properties: { date: { type: 'string', description: 'Optional Eastern Time date as YYYY-MM-DD.' } } },
    },
    {
      type: 'custom', name: 'book_test_time', description: 'Confirm one sample appointment after the caller explicitly agrees to an offered time.',
      url: `${MIA_ORIGIN}${MIA_API}/tools/book`, method: 'POST', timeout_ms: 5000,
      headers: { Authorization: 'Bearer {{irie_test_tool_token}}' },
      parameters: { type: 'object', properties: { start: { type: 'string', description: 'Exact ISO timestamp returned by check_test_times.' } }, required: ['start'] },
    },
    { type: 'end_call', name: 'end_call', description: 'End the test call when the caller asks to hang up or says goodbye.' },
  ],
};

export function miaAgent(llmId, voiceId) {
  return {
    agent_name: miaAgentName,
    response_engine: { type: 'retell-llm', llm_id: llmId, version: 0 },
    voice_id: voiceId,
    max_call_duration_ms: callDuration,
    end_call_after_silence_ms: 30_000,
    data_storage_setting: 'basic_attributes_only',
  };
}

function testDates() {
  const today = dateFormat.format(new Date());
  const base = Date.parse(`${today}T00:00:00Z`);
  return Array.from({ length: 7 }, (_, index) => new Date(base + (index + 1) * 86_400_000).toISOString().slice(0, 10));
}

function tokenMatches(authorization, token) {
  const actual = Buffer.from(authorization || '');
  const expected = Buffer.from(`Bearer ${token}`);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function addTransportationMiaRoutes(app, auth) {
  const owned = (req, res, next) => {
    res.set('Cache-Control', 'private, no-store');
    const settings = config();
    if (!settings?.agentId || req.user.id !== settings.ownerId) {
      return res.status(404).json({ error: 'This preview is available to the Irie Transportation account.' });
    }
    req.mia = settings;
    next();
  };

  app.get(MIA_API, auth, owned, (req, res) => res.json({ ready: true }));

  app.get(`${MIA_API}/website`, auth, owned, (req, res) => {
    const file = path.resolve('dist', 'irie-transportation-preview.html');
    const html = fs.readFileSync(file, 'utf8')
      .replace(/href="https:\/\/(?:www\.)?irietransportation\.com\/book\.html"/g, 'href="#mia-test-call" data-mia-booking');
    const bridge = `<script>
      document.querySelectorAll('[data-mia-booking]').forEach(link => {
        link.textContent = 'Try a test appointment';
        link.addEventListener('click', event => {
          event.preventDefault();
          parent.postMessage('irie-open-mia', location.origin);
        });
      });
    </script>`;
    res.type('html').send(html.replace('</body>', bridge + '</body>'));
  });

  app.post(`${MIA_API}/call`, auth, owned, async (req, res) => {
    if (!req.is('application/json')) return res.status(415).json({ error: 'Send a JSON request.' });
    const apiKey = getRetellSettings(req.user.id)?.apiKey;
    if (!apiKey) return res.status(409).json({ error: 'Reconnect Retell in Irie AI settings.' });
    const now = Date.now();
    for (const [id, session] of sessions) {
      if (session.expires <= now) sessions.delete(id);
    }
    attempts = attempts.filter((time) => time > now - 30 * 60_000);
    if (starting || attempts.length >= 8) return res.status(429).json({ error: 'Please wait before starting another test call.' });
    starting = true;
    attempts.push(now);
    const token = randomBytes(32).toString('base64url');
    try {
      const result = await retellCall('/v3/create-web-call', {
        method: 'POST', apiKey, timeout: 10_000,
        body: { agent_id: req.mia.agentId, agent_version: 'latest',
          retell_llm_dynamic_variables: { irie_today: dateFormat.format(new Date()), irie_test_tool_token: token } },
      });
      if (!result?.access_token || !result.call_id || result.transport !== 'gateway') throw new Error('Invalid web call response.');
      sessions.set(result.call_id, { token, expires: Date.now() + 15 * 60_000, offered: new Set(), toolCount: 0 });
      res.json({ accessToken: result.access_token, callId: result.call_id, transport: result.transport, iceServers: result.ice_servers });
    } catch (error) {
      res.status(502).json({ error: error.status === 401 || error.status === 403
        ? 'Retell did not authorize this test call. Check the API key in settings.'
        : 'Retell could not start this test call. Please try again.' });
    } finally { starting = false; }
  });

  app.get(`${MIA_API}/booking/:callId`, auth, owned, (req, res) => {
    res.json({ booking: sessions.get(req.params.callId)?.booking || null });
  });

  app.post(`${MIA_API}/tools/:action`, async (req, res) => {
    const settings = config();
    const call = req.body?.call;
    const session = sessions.get(call?.call_id);
    if (!settings?.agentId || !namespacePattern.test(settings.sandboxNamespace) || !session || session.expires <= Date.now()
      || call.agent_id !== settings.agentId || !tokenMatches(req.get('authorization'), session.token)) {
      return res.sendStatus(401);
    }
    res.set('Cache-Control', 'no-store');
    if (++session.toolCount > 20) return res.status(429).json({ error: 'This call reached its test calendar limit.' });
    const { ownerId, sandboxNamespace } = settings;
    const args = req.body.args || {};
    try {
      if (req.params.action === 'times') {
        const availableDays = testDates();
        const dates = args.date ? availableDays.filter((date) => date === args.date) : availableDays;
        const availability = await Promise.all(dates.map((date) => checkAvailability(ownerId, { date, sandboxNamespace })));
        const slots = availability.flatMap(({ slots }) => slots).slice(0, 8)
          .map((start) => ({ start, display: slotFormat.format(new Date(start)) }));
        slots.forEach(({ start }) => session.offered.add(start));
        return res.json({ test: true, slots, availableDates: availableDays, timeZone });
      }
      if (req.params.action !== 'book') return res.sendStatus(404);
      if (session.booking) return res.json({ test: true, confirmed: true, booking: session.booking });
      if (!session.offered.has(args.start) || !testDates().includes(args.start.slice(0, 10))) {
        return res.json({ confirmed: false, error: 'Choose an available time returned by check_test_times.' });
      }
      if (session.bookingPending) return res.json({ confirmed: false, error: 'The test calendar is still confirming this time.' });
      session.bookingPending = true;
      try {
        const result = await bookAppointment(ownerId, { sandboxNamespace, start: args.start, name: 'Mia preview visitor' });
        const { id, start } = result.booking;
        session.booking = { id, start, display: slotFormat.format(new Date(start)) };
        return res.json({ test: true, confirmed: true, booking: session.booking });
      } finally { session.bookingPending = false; }
    } catch (error) {
      const conflict = error.code === 'calendar_conflict';
      return res.json({ confirmed: false, error: conflict ? 'That time is no longer available.' : 'The test calendar could not complete the request.' });
    }
  });
}
