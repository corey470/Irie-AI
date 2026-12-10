import { randomUUID } from 'node:crypto';
import { normaliseStudio } from '../shared/websiteStudio.js';
import { calEventLink, liveMiaSlots, miaToday } from './miaCal.js';
import { getRetellSettings, retellCall } from './retell.js';
import { createProject, persist, projectById, projectsFor } from './store.js';
import { MIA_API, MIA_ORIGIN, miaAgent, miaResponseEngine, transportationMiaConfig } from './transportationMia.js';

const name = 'Juniper Studio';
const description = 'An independent design studio for brand identity and websites.';
const services = ['Brand identity', 'Website design', 'Project planning'];
const flowsInProgress = new Set();

function createDemo(userId) {
  const business = { name, city: '', phone: '', address: '', hours: '', description, services };
  const project = createProject(userId, { name, business, kind: 'both', industry: 'creative', step: 'built' });
  project.studio = normaliseStudio({ start: 'type', animation: 2 });
  project.websiteFacts = { ...business, approved: true, reviewedForWebsite: true };
  project.site = {
    animation: 2,
    brand: { name },
    meta: { title: name, description },
    design: {
      business, layout: 'type', edition: 'studio', palette: 'grove', type: 'serif',
      headline: 'Design for the business you’re building.',
      intro: 'Juniper is an independent design studio for brand identity and websites. Talk to Mia to find a time for a 15-minute project intro.',
    },
    sections: [
      { type: 'services', heading: 'How we can help' },
      { type: 'visit', heading: 'Start with a conversation', body: 'Ask Mia what’s open and pick a time. This fictional studio uses a real calendar for the demo.' },
    ],
  };
  project.miaPreview = { demo: 'juniper', sandboxNamespace: randomUUID() };
  return project;
}

function demoEngine(projectId) {
  const base = `/api/projects/${projectId}/mia`;
  return {
    ...miaResponseEngine,
    general_prompt: [
      'You are Mia, the voice receptionist for Juniper Studio, a fictional independent brand and website design business.',
      'You help callers schedule a 15-minute project intro on the studio calendar. Keep replies brief and conversational.',
      'The calendar mode is {{irie_calendar_mode}}. Live mode uses real Cal.com availability. In test mode, explain that times and confirmations use a sample calendar.',
      'Use Eastern Time. Today is {{irie_today}}. For an appointment request, call check_appointment_times. Pass an Eastern date as YYYY-MM-DD if they name a day, or omit it for the next openings. Offer up to three returned times.',
      'When the caller picks a time, call select_appointment_time with the exact start returned by the tool. In live mode, read back the selected time and tell them to enter their name and email and tap Confirm appointment on the page. Do not ask them to speak their contact details.',
      'If they say they submitted the form, call check_booking_status. Say confirmed only if the tool returns confirmed true. If host approval is pending, say the request was sent. If a time becomes unavailable, offer to check again.',
      'End the call if they say goodbye or ask to hang up.',
    ].join('\n'),
    begin_message: 'Hi, this is Mia with Juniper Studio. I can check times for a 15-minute project intro. What day works for you?',
    general_tools: miaResponseEngine.general_tools.map((tool) =>
      tool.type === 'custom' ? { ...tool, url: tool.url.replace(MIA_API, base) } : tool),
  };
}

export function addMiaCalendarDemoRoute(app, auth) {
  app.post('/api/mia-demo/juniper-studio', auth, async (req, res) => {
    const transportation = transportationMiaConfig();
    const ownerId = req.user.id;
    if (transportation?.ownerId !== ownerId || !transportation.voiceId) return res.sendStatus(404);
    if (!req.is('application/json')) return res.sendStatus(415);
    if (flowsInProgress.has(ownerId)) return res.status(409).json({ error: 'Juniper Studio is already being set up.' });

    const apiKey = getRetellSettings(ownerId)?.apiKey;
    if (!apiKey) return res.status(409).json({ error: 'Connect Retell in Irie AI first.' });

    let event;
    try { event = calEventLink(req.body?.calendarUrl); }
    catch { return res.status(400).json({ error: 'Use the link to a Cal.com event type.' }); }
    flowsInProgress.add(ownerId);
    try {
      const today = miaToday();
      const end = new Date(Date.parse(today) + 14 * 86_400_000).toISOString().slice(0, 10);
      const slots = await liveMiaSlots(event, today, end);
      if (!slots.length) return res.status(409).json({ error: 'This Cal.com event has no openings in the next two weeks.' });

      const project = projectsFor(ownerId).find((p) => p.miaPreview?.demo === 'juniper') || createDemo(ownerId);
      const settings = project.miaPreview;
      if (!settings.llmId) {
        const engine = await retellCall('/create-retell-llm', { method: 'POST', apiKey, timeout: 10_000, body: demoEngine(project.id) });
        if (!engine?.llm_id) throw new Error('Missing response engine.');
        settings.llmId = engine.llm_id;
        persist();
      }
      if (!settings.agentId) {
        const agent = await retellCall('/create-agent', {
          method: 'POST', apiKey, timeout: 10_000,
          body: { ...miaAgent(settings.llmId, transportation.voiceId), agent_name: 'Mia · Juniper Studio (preview)' },
        });
        if (!agent?.agent_id) throw new Error('Missing voice agent.');
        settings.agentId = agent.agent_id;
        persist();
      }
      if (!projectById(project.id)) return res.sendStatus(404);
      settings.calendarUrl = event.url;
      persist();
      res.set('Cache-Control', 'private, no-store').json({ projectId: project.id, previewUrl: `${MIA_ORIGIN}/draft/${project.id}` });
    } catch (error) {
      res.status(502).json({ error: 'Could not verify Cal.com or finish setting up Mia.', providerStatus: error.status || null });
    } finally {
      flowsInProgress.delete(ownerId);
    }
  });
}
