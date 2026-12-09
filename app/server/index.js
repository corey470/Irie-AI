import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import cookieParser from 'cookie-parser';
import {
  addEvent, createProject, createSession, createUser, db_, deleteUserTemplate, destroySession,
  findUserByEmail, hashPassword, id, persist, projectById, projectsFor, publicUser, saveUserTemplate,
  sessionUser, siteBySlug, spendCredits, templateById as userTemplateById, templatesFor,
  uniqueSlug, verifyPassword,
} from './store.js';
import { advance, greeting } from './chat.js';
import { buildAgent, buildSite, detectIndustry, slugify } from '../shared/generate.js';
import { exportSiteHtml } from '../shared/exportSite.js';
import { ANIMATION_LEVELS, TEMPLATES } from '../shared/templates.js';
import {
  PROVIDER_IDS,
  chat,
  chatJson,
  chatStream,
  clearUserSettings,
  listModelsDetailed,
  providerInfo,
  providerLabel,
  resolveConfig,
  setUserSettings,
} from './llm.js';
import {
  clearRetellSettings,
  deployAgent,
  retellStatus,
  setRetellSettings,
} from './retell.js';
import { detectConflicts, researchBusiness } from './research.js';
import { designTemplate } from './templateDesign.js';
import {
  normaliseTemplate,
  publicTemplate,
  validatePlan,
  validateTheme,
} from '../shared/templateSchema.js';
import {
  bookAppointment,
  calendarStatus,
  cancelAppointment,
  checkAvailability,
  clearCalendarSettings,
  getCalendarSettings,
  lookupAppointments,
  rescheduleAppointment,
  sandboxBookings,
  setCalendarSettings,
} from './calendar.js';
import {
  AGENT_NAMES,
  CAPABILITIES,
  INVITATION_FREQUENCIES,
  OUTCOMES,
  activationGate,
  agentConfigFor,
} from '../shared/agentConfig.js';
import { CALENDAR_PROVIDERS, CALENDAR_TOOLS, allowedTools } from '../shared/calendarConfig.js';
import {
  TTS_PROVIDERS,
  clearTtsSettings,
  discoverLocalServers,
  listVoices,
  setTtsSettings,
  synthesise,
  ttsStatus,
} from './tts.js';

const app = express();
const PORT = process.env.PORT || 4310;
const BUILD_COST = 10;

app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());

const COOKIE = 'irie_session';

function auth(req, res, next) {
  const user = sessionUser(req.cookies[COOKIE]);
  if (!user) return res.status(401).json({ error: 'unauthenticated' });
  req.user = user;
  next();
}

const ok = (res, data) => res.json(data);

app.post('/api/auth/signup', (req, res) => {
  const { email, password, name } = req.body || {};
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email.' });
  if (!password || String(password).length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  if (findUserByEmail(email)) return res.status(409).json({ error: 'That email already has an account.' });
  const user = createUser({ email, password, name });
  const token = createSession(user.id);
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 * 24 * 30 });
  addEvent(user.id, 'signup', { email: user.email });
  ok(res, { user: publicUser(user) });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const user = findUserByEmail(email || '');
  if (!user || !verifyPassword(password || '', user.password)) return res.status(401).json({ error: 'Wrong email or password.' });
  const token = createSession(user.id);
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 * 24 * 30 });
  ok(res, { user: publicUser(user) });
});

app.post('/api/auth/logout', (req, res) => {
  destroySession(req.cookies[COOKIE]);
  res.clearCookie(COOKIE);
  ok(res, { ok: true });
});

/**
 * Password reset without an email provider.
 *
 * The response is always the same so it cannot be used to discover which
 * addresses have accounts. In this self-hosted build the reset link is
 * written to the server log for the operator to pass on; a deployment with
 * an email provider sends the same link instead.
 */
app.post('/api/auth/forgot', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const user = findUserByEmail(email);
  let link = null;
  if (email && user) {
    const token = crypto.randomBytes(24).toString('base64url');
    user.resetToken = token;
    user.resetExpires = Date.now() + 60 * 60 * 1000;
    persist();
    const origin = `${req.protocol}://${req.get('host')}`;
    link = `${origin}/reset-password?token=${token}`;
    console.log(`[password reset] ${user.email}: ${link}`);
  }
  ok(res, { sent: true });
});

app.post('/api/auth/reset', (req, res) => {
  const { token, password } = req.body || {};
  if (!token || !String(token).trim()) return res.status(400).json({ error: 'That reset link is missing its token.' });
  if (!password || String(password).length < 8) {
    return res.status(400).json({ error: 'Use at least 8 characters.' });
  }
  const user = db_().users.find((u) => u.resetToken && u.resetToken === token);
  if (!user || !user.resetExpires || user.resetExpires < Date.now()) {
    return res.status(400).json({ error: 'That reset link has expired. Request a new one.' });
  }
  user.password = hashPassword(password);
  delete user.resetToken;
  delete user.resetExpires;
  db_().sessions = db_().sessions.filter((s) => s.userId !== user.id);
  persist();
  addEvent(user.id, 'reset-password', {});
  ok(res, { ok: true });
});

app.get('/api/session', (req, res) => {
  const user = sessionUser(req.cookies[COOKIE]);
  ok(res, { user: publicUser(user) });
});

app.post('/api/onboarding', auth, (req, res) => {
  const { favoriteModels = [], use = 'personal' } = req.body || {};
  req.user.favoriteModels = favoriteModels;
  req.user.use = use;
  req.user.onboarding = false;
  persist();
  ok(res, { user: publicUser(req.user) });
});

app.patch('/api/user', auth, (req, res) => {
  const { name, favoriteModels, theme } = req.body || {};
  if (name) req.user.name = String(name).slice(0, 80);
  if (Array.isArray(favoriteModels)) req.user.favoriteModels = favoriteModels;
  if (theme) req.user.theme = theme;
  persist();
  ok(res, { user: publicUser(req.user) });
});

app.get('/api/projects', auth, (req, res) => {
  ok(res, { projects: projectsFor(req.user.id).map(projectPublic) });
});

app.post('/api/projects', auth, (req, res) => {
  const { kind = 'agent', templateId = null, business = {}, industry = null, name } = req.body || {};
  const project = createProject(req.user.id, {
    kind, templateId, business, industry: industry || detectIndustry(name || business.name || ''),
    name: name || business.name || (kind === 'website' ? 'Untitled website' : 'Untitled agent'),
    step: 'start',
  });
  const opener = greeting(project);
  project.chat = [...opener];
  persist();
  ok(res, { project: projectPublic(project) });
});

app.get('/api/projects/:id', auth, (req, res) => {
  const p = projectById(req.params.id);
  if (!p || p.userId !== req.user.id) return res.status(404).json({ error: 'not found' });
  ok(res, { project: projectPublic(p) });
});

app.patch('/api/projects/:id', auth, (req, res) => {
  const p = projectById(req.params.id);
  if (!p || p.userId !== req.user.id) return res.status(404).json({ error: 'not found' });
  const { name, business, tone, templateId, status, animation } = req.body || {};
  if (name !== undefined) p.name = String(name).slice(0, 120);
  if (business) p.business = { ...p.business, ...business };
  if (tone) p.tone = tone;
  if (templateId) p.templateId = templateId;
  if (animation !== undefined) {
    const level = Number(animation);
    if (ANIMATION_LEVELS.some((l) => l.level === level)) p.animation = level;
  }
  if (status === 'draft') p.status = 'draft';
  p.updatedAt = new Date().toISOString();
  persist();
  ok(res, { project: projectPublic(p) });
});

app.delete('/api/projects/:id', auth, (req, res) => {
  const p = projectById(req.params.id);
  if (!p || p.userId !== req.user.id) return res.status(404).json({ error: 'not found' });
  db_.projects = db_.projects.filter((x) => x.id !== p.id);
  persist();
  ok(res, { ok: true });
});

/**
 * Read a freeform sentence for business facts.
 *
 * The state machine handles the structured steps; the model reads the parts
 * it cannot — "we're a dental practice on 5th street, open nine to five" —
 * and fills the profile in. If no model is connected this quietly does
 * nothing and the deterministic parser carries on alone.
 */
async function readFacts(userId, text, project) {
  const system = [
    'You read a business description and pull out facts for a website and phone agent.',
    'Return only JSON. Use null for anything not stated — never guess, never fill in a default.',
    'Use null for any field that is already present in "Known so far".',
    'Fields: name (the business name only — never include the street address), address (the street',
    'address if one was given), city, phone, hoursText (opening hours as written),',
    'industry (one of: dental, salon, law, medspa, restaurant, vet, hvac, gym, photographer,',
    'nonprofit, consultant), description (one sentence in the business own words),',
    'services (array of service names the business actually offers).',
  ].join(' ');

  const prompt = [
    `Known so far: ${JSON.stringify(project.business || {})}`,
    `Message: ${text}`,
    'JSON:',
  ].join('\n');

  const { data } = await chatJson(userId, { system, prompt, temperature: 0 });
  return data && typeof data === 'object' ? data : null;
}

const FACT_FIELDS = ['name', 'address', 'city', 'phone', 'hoursText', 'industry', 'description'];

// The model is good at facts but sloppy about where a street address belongs.
// Split it off the name here rather than hoping the model gets it right.
function splitAddress(name) {
  const onMatch = name.match(/^(.{2,60}?)\s+(?:on|at)\s+(\d+.{2,60})$/i);
  if (onMatch) return { name: onMatch[1].trim(), address: onMatch[2].trim() };
  const commaMatch = name.match(/^(.{2,60}?),\s*(\d+.{2,60})$/);
  if (commaMatch) return { name: commaMatch[1].trim(), address: commaMatch[2].trim() };
  return { name, address: null };
}

function mergeFacts(business, facts) {
  if (!facts) return [];
  const applied = [];
  for (const field of FACT_FIELDS) {
    const value = facts[field];
    if (typeof value !== 'string' || !value.trim()) continue;
    const clean = value.trim().slice(0, field === 'name' ? 60 : 120);
    if (business[field] === clean) continue;
    business[field] = clean;
    applied.push(field);
  }
  if (applied.includes('name') && !business.address) {
    const split = splitAddress(business.name);
    if (split.address) {
      business.name = split.name;
      business.address = split.address;
      applied.push('address');
    }
  }
  if (Array.isArray(facts.services) && !business.services?.length) {
    const services = facts.services
      .map((s) => (typeof s === 'string' ? s.trim() : ''))
      .filter(Boolean)
      .slice(0, 8);
    if (services.length) {
      business.services = services;
      applied.push('services');
    }
  }
  return applied;
}

app.post('/api/projects/:id/chat', auth, async (req, res) => {
  const p = projectById(req.params.id);
  if (!p || p.userId !== req.user.id) return res.status(404).json({ error: 'not found' });
  const text = String(req.body?.text || '').slice(0, 2000);

  // A chip selection is already understood; only freeform prose needs reading.
  let read = null;
  if (text.length > 20) {
    try {
      read = await readFacts(req.user.id, text, p);
    } catch {
      read = null;
    }
  }
  if (text) p.chat.push({ id: id('m'), role: 'user', content: text, at: new Date().toISOString() });
  const replies = advance(p, text);
  // Merge last: the model's reading of the sentence is often cleaner than the
  // regex parser's, so it gets the final say on the fields it actually filled.
  const applied = mergeFacts(p.business || {}, read);
  p.chat.push(...replies);
  p.updatedAt = new Date().toISOString();
  persist();
  ok(res, { project: projectPublic(p), replies, understood: applied });
});

app.post('/api/projects/:id/build', auth, (req, res) => {
  const p = projectById(req.params.id);
  if (!p || p.userId !== req.user.id) return res.status(404).json({ error: 'not found' });
  if (!p.business?.name) return res.status(400).json({ error: 'Add a business name first.' });
  const baseCost = p.site || p.agent ? 5 : BUILD_COST;
  const level = ANIMATION_LEVELS.find((l) => l.level === (p.animation || 2));
  const cost = Math.max(1, Math.round(baseCost * (level?.credits || 1)));
  if (!spendCredits(req.user, cost, `build:${p.id}`)) {
    return res.status(402).json({ error: 'Out of credits. Pick a plan to keep building.', code: 'credits' });
  }
  const industry = p.business.industry || p.industry || detectIndustry(p.business.name) || 'consultant';
  p.business.industry = industry;
  p.templateId = p.templateId || 'auralink';
  if (p.kind === 'website' || p.kind === 'both') {
    // A saved template carries its own theme and section plan.
    const custom = p.templateId ? userTemplateById(req.user.id, p.templateId) : null;
    p.site = buildSite({
      business: p.business,
      templateId: p.templateId,
      tone: p.tone,
      animation: p.animation || 2,
      theme: custom?.theme || null,
      plan: custom?.plan || null,
    });
  }
  if (p.kind === 'agent' || p.kind === 'both') {
    p.agent = buildAgent({
      business: p.business,
      industry,
      jobs: p.business.jobs,
      integrations: { appointments: integrationName(p.business.appointments), crm: integrationName(p.business.crm) },
      tone: p.tone,
      voice: p.business.voice,
      model: p.business.model,
    });
  }
  p.step = 'built';
  p.updatedAt = new Date().toISOString();
  addEvent(req.user.id, 'build', { project: p.id, kind: p.kind, template: p.templateId });
  persist();
  ok(res, { project: projectPublic(p), credits: req.user.credits });
});

function integrationName(idOrName) {
  if (!idOrName) return null;
  const map = {
    square: 'Square', calendly: 'Calendly', acuity: 'Acuity Scheduling', 'google-calendar': 'Google Calendar',
    'cal-com': 'Cal.com', setmore: 'Setmore', simplybook: 'SimplyBook.me', 'housecall-pro': 'Housecall Pro',
    gohighlevel: 'GoHighLevel', 'google-sheets': 'Google Sheets', pipedrive: 'Pipedrive', hubspot: 'HubSpot',
    salesforce: 'Salesforce', zoho: 'Zoho CRM', dynamics: 'Microsoft Dynamics 365', zendesk: 'Zendesk',
  };
  return map[idOrName] || idOrName;
}

app.post('/api/projects/:id/publish', auth, (req, res) => {
  const p = projectById(req.params.id);
  if (!p || p.userId !== req.user.id) return res.status(404).json({ error: 'not found' });
  if (!p.site && !p.agent) return res.status(400).json({ error: 'Build it first.' });
  if (req.user.plan === 'free') {
    return res.status(402).json({ error: 'Publishing needs a plan. Plans start at $20 a month.', code: 'plan' });
  }
  p.slug = p.slug || uniqueSlug(slugify(p.business.name || p.name));
  p.status = 'published';
  p.publishedAt = new Date().toISOString();
  p.updatedAt = p.publishedAt;
  addEvent(req.user.id, 'publish', { project: p.id, slug: p.slug });
  persist();
  // The URL a site is actually reachable at. There is no made-up domain:
  // it is the origin the request came in on.
  const origin = `${req.protocol}://${req.get('host')}`;
  ok(res, { project: projectPublic(p), url: `${origin}/s/${p.slug}` });
});

app.post('/api/projects/:id/unpublish', auth, (req, res) => {
  const p = projectById(req.params.id);
  if (!p || p.userId !== req.user.id) return res.status(404).json({ error: 'not found' });
  p.status = 'draft';
  persist();
  ok(res, { project: projectPublic(p) });
});

/**
 * Share a draft with a client before it is published. Returns the token URL;
 * calling it again reuses the same link so a sent link never changes.
 */
app.post('/api/projects/:id/share', auth, (req, res) => {
  const p = projectById(req.params.id);
  if (!p || p.userId !== req.user.id) return res.status(404).json({ error: 'not found' });
  if (!p.site && !p.agent) return res.status(400).json({ error: 'Build it first.' });
  if (!p.shareToken) p.shareToken = crypto.randomBytes(18).toString('base64url');
  p.sharedAt = new Date().toISOString();
  persist();
  const origin = `${req.protocol}://${req.get('host')}`;
  ok(res, { share: { token: p.shareToken, url: `${origin}/preview/${p.shareToken}`, createdAt: p.sharedAt } });
});

app.delete('/api/projects/:id/share', auth, (req, res) => {
  const p = projectById(req.params.id);
  if (!p || p.userId !== req.user.id) return res.status(404).json({ error: 'not found' });
  p.shareToken = null;
  p.sharedAt = null;
  persist();
  ok(res, { share: null });
});

/**
 * Duplicate a project as a starting point for the next client. The copy is a
 * full project: same business, template, site and agent, with a new id and a
 * draft status. Nothing is shared between the two afterwards.
 */
app.post('/api/projects/:id/duplicate', auth, (req, res) => {
  const src = projectById(req.params.id);
  if (!src || src.userId !== req.user.id) return res.status(404).json({ error: 'not found' });
  const copy = createProject(req.user.id, {
    kind: src.kind,
    name: `${src.name} (copy)`,
    templateId: src.templateId,
    industry: src.industry,
    business: structuredClone(src.business || {}),
    tone: src.tone,
    step: src.step,
    chat: structuredClone(src.chat || []),
  });
  copy.site = src.site ? structuredClone(src.site) : null;
  copy.agent = src.agent ? structuredClone(src.agent) : null;
  copy.facts = src.facts ? structuredClone(src.facts) : null;
  copy.animation = src.animation || 2;
  copy.updatedAt = new Date().toISOString();
  addEvent(req.user.id, 'duplicate', { from: src.id, project: copy.id });
  persist();
  ok(res, { project: projectPublic(copy) });
});

app.post('/api/plan', auth, (req, res) => {
  const { plan } = req.body || {};
  req.user.plan = ['free', 'starter', 'plus', 'pro'].includes(plan) ? plan : 'free';
  // Included credits are granted once per plan on this local build. Real
  // billing renews them from a Stripe webhook; without a provider, granting
  // on every switch would let anyone farm credits by toggling plans.
  const grants = { starter: 400, plus: 1000, pro: 3000 };
  if (grants[plan] && !req.user[`granted_${plan}`]) {
    req.user.credits += grants[plan];
    req.user[`granted_${plan}`] = new Date().toISOString();
  }
  addEvent(req.user.id, 'plan', { plan: req.user.plan });
  persist();
  ok(res, { user: publicUser(req.user) });
});

app.get('/api/usage', auth, (req, res) => {
  const events = db_().events.filter((e) => e.userId === req.user.id);
  const projects = projectsFor(req.user.id);
  ok(res, {
    credits: req.user.credits,
    plan: req.user.plan,
    totals: {
      projects: projects.length,
      published: projects.filter((p) => p.status === 'published').length,
      builds: events.filter((e) => e.kind === 'build').length,
      minutes: events.filter((e) => e.kind === 'build').length * 3,
    },
    events: events.slice(-40).reverse(),
  });
});

app.get('/api/projects/:id/export', auth, (req, res) => {
  const p = projectById(req.params.id);
  if (!p || p.userId !== req.user.id) return res.status(404).json({ error: 'not found' });
  if (!p.site) return res.status(400).json({ error: 'This project has no website yet.' });
  const html = exportSiteHtml(p.site);
  const filename = `${slugify(p.business.name || p.name || 'site')}.html`;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(html);
});

app.get('/api/templates', (req, res) => ok(res, { templates: TEMPLATES }));

app.get('/api/sites/:slug', (req, res) => {
  const p = siteBySlug(req.params.slug);
  if (!p) return res.status(404).json({ error: 'not found' });
  if (!p.site && !p.agent) return res.status(404).json({ error: 'not a site' });
  ok(res, {
    site: p.site || null,
    agent: p.agent
      ? {
          name: p.agent.name,
          persona: p.agent.persona,
          greeting: p.agent.greeting,
          faqs: p.agent.faqs,
          recordsCalls: Boolean(p.agent.recordsCalls),
        }
      : null,
    project: { id: p.id, name: p.name, slug: p.slug, templateId: p.templateId, kind: p.kind },
  });
});


/**
 * A shared preview is a project shown to someone who is not signed in.
 * The token is the credential: it can be revoked, it is not the slug of a
 * published site, and it stops working the moment sharing is turned off.
 */
app.get('/api/preview/:token', (req, res) => {
  const p = db_().projects.find((x) => x.shareToken && x.shareToken === req.params.token);
  if (!p) return res.status(404).json({ error: 'This preview link is no longer active.' });
  if (!p.site && !p.agent) return res.status(404).json({ error: 'This project has not been built yet.' });
  ok(res, {
    site: p.site || null,
    agent: p.agent
      ? {
          name: p.agent.name,
          persona: p.agent.persona,
          greeting: p.agent.greeting,
          faqs: p.agent.faqs,
        }
      : null,
    project: { name: p.name, kind: p.kind, templateId: p.templateId, business: p.business },
  });
});

/* ---------------------------------------------------------------- */
/* Research, facts review and agent configuration                     */
/* ---------------------------------------------------------------- */

/**
 * Research a business from its website.
 *
 * Produces a facts packet — a proposal for a human to review. It is not
 * trusted until someone approves it.
 */
app.post('/api/projects/:id/research', auth, async (req, res) => {
  const p = projectById(req.params.id);
  if (!p || p.userId !== req.user.id) return res.status(404).json({ error: 'not found' });
  const url = String(req.body?.url || '').trim();
  if (!url) return res.status(400).json({ error: 'Give the business website address.' });

  // Research takes a while, so it runs in the background and the builder
  // polls. The endpoint returns as soon as the job is accepted.
  if (p.researchJob && p.researchJob.state === 'running') {
    ok(res, { pending: true, job: p.researchJob });
    return;
  }

  const job = {
    id: id('job'),
    url,
    startedAt: new Date().toISOString(),
    state: 'running',
  };
  p.researchJob = job;
  p.updatedAt = job.startedAt;
  persist();
  ok(res, { pending: true, job });

  // Kick the work off after the response is sent.
  setImmediate(async () => {
    const projectId = req.params.id;
    try {
      const facts = await researchBusiness(req.user.id, url);
      const current = projectById(projectId);
      if (!current) return;
      facts.conflicts = detectConflicts(facts, { ...current, business: current.business || {} });
      current.facts = facts;
      // New facts are a proposal again — the review gate reopens.
      if (current.agent) {
        current.agent.activation = { ...(current.agent.activation || {}), factsApproved: false };
      }
      current.researchJob = { ...job, state: 'done', finishedAt: new Date().toISOString() };
      current.updatedAt = new Date().toISOString();
      persist();
    } catch (err) {
      const current = projectById(projectId);
      if (!current) return;
      current.researchJob = { ...job, state: 'failed', error: err.message };
      persist();
    }
  });
});

/** Edit and approve the facts packet. */
app.patch('/api/projects/:id/facts', auth, (req, res) => {
  const p = projectById(req.params.id);
  if (!p || p.userId !== req.user.id) return res.status(404).json({ error: 'not found' });
  const facts = p.facts || {};
  const editable = ['name', 'city', 'address', 'phone', 'hoursText', 'description', 'industry'];
  for (const field of editable) {
    if (req.body?.[field] !== undefined) facts[field] = req.body[field];
  }
  if (Array.isArray(req.body?.services)) facts.services = req.body.services;
  if (Array.isArray(req.body?.staff)) facts.staff = req.body.staff;
  if (Array.isArray(req.body?.unconfirmed)) facts.unconfirmed = req.body.unconfirmed;

  // Conflicts are recomputed from the edited facts, so correcting the hours
  // in the form actually clears the conflict it raised.
  facts.conflicts = (facts.conflicts || []).filter(
    (c) => c.field !== req.body?.resolvedConflict
  );

  // Resolving a conflict means taking the researched value as the truth and
  // putting it into the project. This is the "Fix Mia's hours" action: the
  // human looked at both values and chose one.
  const FIELD_TO_BUSINESS = {
    hours: 'hoursText',
    phone: 'phone',
    name: 'name',
    industry: 'industry',
    address: 'address',
    city: 'city',
  };
  if (req.body?.resolvedConflict) {
    const target = FIELD_TO_BUSINESS[req.body.resolvedConflict];
    if (target && facts[target]) p.business = { ...p.business, [target]: facts[target] };
    facts.resolved = { ...(facts.resolved || {}), [req.body.resolvedConflict]: true };
  }

  facts.conflicts = detectConflicts(facts, { ...p, business: p.business || {} });

  if (req.body?.approve === true) {
    // A conflict has to be looked at and fixed first. Approving does not
    // wave it through — the researched value and the current one are both
    // real, and only a person can say which is right.
    if ((facts.conflicts || []).length) {
      return res.status(409).json({
        error: 'Resolve the conflicts before approving.',
        code: 'facts_conflict',
        conflicts: facts.conflicts,
      });
    }
    // Approved facts become what the site and the agent use.
    p.business = {
      ...p.business,
      name: facts.name || p.business.name,
      city: facts.city || p.business.city,
      address: facts.address || p.business.address,
      phone: facts.phone || p.business.phone,
      hoursText: facts.hoursText || p.business.hoursText,
      description: facts.description || p.business.description,
      industry: facts.industry || p.business.industry,
      services: facts.services?.length ? facts.services : p.business.services,
    };
    facts.approved = true;
    facts.approvedAt = new Date().toISOString();
    if (p.agent) {
      p.agent.activation = {
        ...(p.agent.activation || {}),
        factsApproved: true,
        approvedAt: facts.approvedAt,
      };
    }
  }
  p.facts = facts;
  p.updatedAt = new Date().toISOString();
  persist();
  ok(res, { facts, project: projectPublic(p) });
});

/** Agent settings: name, outcome, capabilities, invitation policy. */
app.patch('/api/projects/:id/agent', auth, (req, res) => {
  const p = projectById(req.params.id);
  if (!p || p.userId !== req.user.id) return res.status(404).json({ error: 'not found' });
  if (!p.agent) return res.status(400).json({ error: 'Build the receptionist first.' });

  const next = agentConfigFor(p.agent);
  const body = req.body || {};

  if (body.name !== undefined) next.name = String(body.name).slice(0, 30);
  if (body.outcome !== undefined) {
    const outcome = OUTCOMES.find((o) => o.id === body.outcome);
    if (!outcome) return res.status(400).json({ error: 'Unknown outcome.' });
    next.outcome = outcome.id;
    next.capabilities = outcome.capabilities;
  }
  if (Array.isArray(body.capabilities)) {
    next.capabilities = body.capabilities.filter((c) => CAPABILITIES[c]);
  }
  if (body.invitation) {
    if (body.invitation.enabled !== undefined) next.invitation.enabled = Boolean(body.invitation.enabled);
    if (body.invitation.dismissed !== undefined) next.invitation.dismissed = Boolean(body.invitation.dismissed);
    if (body.invitation.promptsShown !== undefined) {
      next.invitation.promptsShown = Math.max(0, Number(body.invitation.promptsShown) || 0);
    }
    if (body.invitation.frequency !== undefined) {
      const freq = INVITATION_FREQUENCIES.find((f) => f.id === body.invitation.frequency);
      if (freq) next.invitation.frequency = freq.id;
    }
  }
  if (body.liveActionsApproved !== undefined) {
    next.activation.liveActionsApproved = Boolean(body.liveActionsApproved);
  }
  if (body.recordsCalls !== undefined) {
    next.recordsCalls = Boolean(body.recordsCalls);
  }

  // Turning the agent on needs reviewed facts and no unresolved conflicts.
  const gate = activationGate(next, p.facts);
  if (next.invitation.enabled && !gate.allowed) {
    return res.status(409).json({ error: gate.reasons.join(' '), code: 'activation_blocked', reasons: gate.reasons });
  }

  p.agent = { ...p.agent, ...next };
  p.updatedAt = new Date().toISOString();
  persist();
  ok(res, { project: projectPublic(p), gate });
});

/** Mark a visitor's invitation as dismissed, so it is not shown again. */
app.post('/api/projects/:id/agent/dismiss', (req, res) => {
  const p = projectById(req.params.id);
  if (!p || !p.agent) return res.status(404).json({ error: 'not found' });
  p.agent.invitation = {
    ...(p.agent.invitation || {}),
    dismissed: true,
  };
  p.updatedAt = new Date().toISOString();
  persist();
  ok(res, { dismissed: true });
});

/** The invitation prompt shown to a visitor. */
app.get('/api/projects/:id/invitation', (req, res) => {
  const p = projectById(req.params.id);
  if (!p || !p.agent) return res.status(404).json({ error: 'not found' });
  const cfg = agentConfigFor(p.agent);
  const gate = activationGate(cfg, p.facts);
  const invitation = cfg.invitation || {};
  ok(res, {
    enabled: Boolean(invitation.enabled) && !invitation.dismissed && gate.allowed,
    dismissed: Boolean(invitation.dismissed),
    name: cfg.name,
    outcome: cfg.outcome,
    promptsShown: invitation.promptsShown || 0,
    schedule: (INVITATION_FREQUENCIES.find((f) => f.id === cfg.invitation?.frequency) || INVITATION_FREQUENCIES[1]),
    blocked: !gate.allowed,
    reasons: gate.reasons,
    business: p.business?.name || null,
    // The non-voice route is always available, whatever the agent does.
    alternatives: {
      phone: p.business?.phone || null,
      book: '#contact',
    },
  });
});

/** Record that an invitation was shown, so the schedule can be respected. */
app.post('/api/projects/:id/invitation/shown', (req, res) => {
  const p = projectById(req.params.id);
  if (!p || !p.agent) return res.status(404).json({ error: 'not found' });
  const cfg = agentConfigFor(p.agent);
  cfg.invitation.promptsShown = (cfg.invitation.promptsShown || 0) + 1;
  p.agent = { ...p.agent, ...cfg };
  persist();
  ok(res, { promptsShown: cfg.invitation.promptsShown });
});


/* ---------------------------------------------------------------- */
/* Calendar                                                           */
/* ---------------------------------------------------------------- */

app.get('/api/calendar/providers', (req, res) => ok(res, { providers: CALENDAR_PROVIDERS }));

app.get('/api/calendar/status', auth, (req, res) => {
  const status = calendarStatus(req.user.id);
  ok(res, { ...status, bookings: status.provider === 'sandbox' ? sandboxBookings(req.user.id) : [] });
});

app.put('/api/calendar/settings', auth, (req, res) => {
  const { provider, apiKey, eventTypeId, approved } = req.body || {};
  setCalendarSettings(req.user.id, { provider, apiKey, eventTypeId, approved });
  ok(res, { ...calendarStatus(req.user.id) });
});

app.delete('/api/calendar/settings', auth, (req, res) => {
  clearCalendarSettings(req.user.id);
  ok(res, { ...calendarStatus(req.user.id) });
});

/**
 * A test booking, run against the sandbox calendar.
 *
 * This is how the booking flow is verified before a live calendar is
 * connected. The event is marked as a test and never touches a real diary.
 */
app.post('/api/calendar/test-booking', auth, async (req, res) => {
  const { date, time, name } = req.body || {};
  const day = date || new Date().toISOString().slice(0, 10);
  try {
    const availability = await checkAvailability(req.user.id, { date: day });
    const slot = time || availability.slots[0];
    if (!slot) {
      return res.status(409).json({
        error: 'There are no free slots on that day.',
        code: 'calendar_no_slots',
        availability,
      });
    }
    const result = await bookAppointment(req.user.id, {
      name: name || 'Test Visitor',
      email: 'test@example.com',
      start: slot,
      notes: 'Test booking from Irie AI.',
    });
    ok(res, { ...result, availability });
  } catch (err) {
    res.status(502).json({ error: err.message, code: err.code || 'calendar_error' });
  }
});


/* ---------------------------------------------------------------- */
/* Speech                                                             */
/* ---------------------------------------------------------------- */

app.get('/api/tts/status', auth, (req, res) => ok(res, ttsStatus(req.user.id)));

app.put('/api/tts/settings', auth, (req, res) => {
  const { provider, baseUrl, apiKey, voice, model } = req.body || {};
  if (provider && !TTS_PROVIDERS.some((p) => p.id === provider)) {
    return res.status(400).json({ error: `Unknown speech provider "${provider}".` });
  }
  setTtsSettings(req.user.id, { provider, baseUrl, apiKey, voice, model });
  ok(res, ttsStatus(req.user.id));
});

app.delete('/api/tts/settings', auth, (req, res) => {
  clearTtsSettings(req.user.id);
  ok(res, ttsStatus(req.user.id));
});

/** Look for an open-source speech server running on this machine. */
app.get('/api/tts/discover', auth, async (req, res) => {
  try {
    const servers = await discoverLocalServers();
    ok(res, { servers });
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

app.get('/api/tts/voices', auth, async (req, res) => {
  try {
    const voices = await listVoices(req.user.id);
    ok(res, { voices });
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

/** Synthesise a line and return the audio. */
app.post('/api/tts/speak', auth, async (req, res) => {
  const { text, voice } = req.body || {};
  try {
    const result = await synthesise(req.user.id, { text, voice });
    res.setHeader('Content-Type', result.contentType);
    res.setHeader('Cache-Control', 'no-store');
    res.send(result.audio);
  } catch (err) {
    res.status(err.code === 'tts_not_configured' ? 409 : 502).json({
      error: err.message,
      code: err.code || 'tts_error',
    });
  }
});


/* ---------------------------------------------------------------- */
/* Template designer                                                 */
/* ---------------------------------------------------------------- */

app.get('/api/templates/mine', auth, (req, res) => {
  ok(res, { templates: templatesFor(req.user.id).map(publicTemplate) });
});

/**
 * Design a template from a description.
 *
 * The result is a proposal: it is validated, but it is not saved until
 * somebody says so.
 */
app.post('/api/templates/design', auth, async (req, res) => {
  const description = String(req.body?.description || '').trim();
  try {
    const design = await designTemplate(req.user.id, description, {
      sample: req.body?.sample || null,
    });
    ok(res, { design });
  } catch (err) {
    res.status(err.code === 'template_no_description' ? 400 : 502).json({
      error: err.message,
      code: err.code || 'template_design_failed',
    });
  }
});

/**
 * Render a template against a real business, so the preview is the same
 * generator the published site uses.
 */
app.post('/api/templates/preview', auth, (req, res) => {
  const theme = validateTheme(req.body?.theme);
  const plan = validatePlan(req.body?.plan);
  const business = {
    name: req.body?.name || 'Bright Smile Dental',
    city: req.body?.city || 'Denver',
    phone: req.body?.phone || '(303) 555-0144',
    hoursText: req.body?.hoursText || 'Mon–Fri 8–5',
    industry: req.body?.industry || 'dental',
    description: req.body?.description || 'A family dental practice in Denver.',
    services: req.body?.services || undefined,
  };
  const site = buildSite({
    business,
    templateId: 'auralink',
    theme,
    plan,
    animation: Number(req.body?.animation) || 2,
  });
  ok(res, { site, theme, plan });
});

app.post('/api/templates', auth, (req, res) => {
  const template = normaliseTemplate(req.body || {}, { userId: req.user.id });
  if (!template.label.trim()) return res.status(400).json({ error: 'Give the template a name.' });
  const saved = saveUserTemplate(req.user.id, template);
  ok(res, { template: publicTemplate(saved) });
});

app.delete('/api/templates/:id', auth, (req, res) => {
  const removed = deleteUserTemplate(req.user.id, req.params.id);
  if (!removed) return res.status(404).json({ error: 'not found' });
  ok(res, { deleted: true });
});

app.get('/api/health', (req, res) => ok(res, { ok: true, version: '1.0.0' }));

/* ---------------------------------------------------------------- */
/* Language model                                                     */
/* ---------------------------------------------------------------- */

app.get('/api/llm/providers', (req, res) => {
  ok(res, { providers: PROVIDER_IDS.map((id) => providerInfo(id)) });
});

/**
 * The model catalogue for a provider. OpenRouter returns hundreds of models
 * with pricing, so the settings page can show which are free.
 */
app.get('/api/llm/models', auth, async (req, res) => {
  const provider = String(req.query.provider || 'ollama');
  try {
    const models = await listModelsDetailed(req.user.id, {
      provider,
      baseUrl: req.query.baseUrl,
      apiKey: req.query.apiKey,
    });
    ok(res, { provider, count: models.length, models });
  } catch (err) {
    res.status(502).json({ error: err.message, provider });
  }
});

app.get('/api/llm/status', auth, async (req, res) => {
  const config = await resolveConfig(req.user.id);
  if (!config.ok) {
    return ok(res, {
      connected: false,
      reason: config.reason,
      detail: config.detail,
      providers: PROVIDER_IDS.map((id) => ({ id, label: providerLabel(id) })),
    });
  }
  ok(res, {
    connected: true,
    provider: config.provider,
    providerLabel: config.providerLabel,
    model: config.model,
    models: config.models,
    source: config.source,
    hasApiKey: config.hasApiKey,
  });
});

app.put('/api/llm/settings', auth, async (req, res) => {
  const { provider, baseUrl, apiKey, model, enabled } = req.body || {};
  if (provider && !PROVIDER_IDS.includes(provider)) {
    return res.status(400).json({ error: `Unknown provider "${provider}".` });
  }
  setUserSettings(req.user.id, { provider, baseUrl, apiKey, model, enabled });
  const config = await resolveConfig(req.user.id);
  if (!config.ok) {
    return res.status(200).json({
      saved: true,
      connected: false,
      reason: config.reason,
      detail: config.detail,
    });
  }
  ok(res, {
    saved: true,
    connected: true,
    provider: config.provider,
    providerLabel: config.providerLabel,
    model: config.model,
    models: config.models,
  });
});

app.delete('/api/llm/settings', auth, (req, res) => {
  clearUserSettings(req.user.id);
  ok(res, { cleared: true });
});

app.post('/api/llm/test', auth, async (req, res) => {
  try {
    const result = await chat(req.user.id, {
      messages: [{ role: 'user', content: 'Reply with the single word: connected.' }],
      maxTokens: 12,
    });
    ok(res, { ok: true, reply: result.text, provider: result.provider, model: result.model });
  } catch (err) {
    res.status(err.code === 'llm_not_configured' ? 409 : 502).json({
      ok: false,
      error: err.message,
      code: err.code || 'llm_error',
      detail: err.detail,
    });
  }
});

/**
 * Deploy the built agent into the user's own Retell account.
 *
 * This calls Retell's real API. If no key is connected, or Retell rejects
 * the request, the response says exactly that — the agent is never reported
 * as deployed when it is not.
 */
app.post('/api/projects/:id/deploy', auth, async (req, res) => {
  const p = projectById(req.params.id);
  if (!p || p.userId !== req.user.id) return res.status(404).json({ error: 'not found' });
  if (!p.agent) return res.status(400).json({ error: 'Build the receptionist first.' });

  try {
    const result = await deployAgent(req.user.id, {
      name: `${p.business?.name || p.name} — Receptionist`,
      prompt: p.agent.prompt,
      greeting: p.agent.greeting,
      voiceId: req.body?.voiceId,
    });
    p.retell = { ...(p.retell || {}), ...result, deployedAt: new Date().toISOString() };
    p.updatedAt = new Date().toISOString();
    persist();
    ok(res, { deployed: true, ...result });
  } catch (err) {
    res.status(err.code === 'retell_not_configured' || err.code === 'retell_no_voice' ? 409 : 502).json({
      deployed: false,
      error: err.message,
      code: err.code || 'retell_error',
      status: err.status || null,
    });
  }
});

app.get('/api/retell/status', auth, async (req, res) => {
  const status = await retellStatus(req.user.id);
  ok(res, status);
});

app.put('/api/retell/settings', auth, (req, res) => {
  const { apiKey, voiceId, llmModel } = req.body || {};
  setRetellSettings(req.user.id, { apiKey, voiceId, llmModel });
  ok(res, { saved: true });
});

app.delete('/api/retell/settings', auth, (req, res) => {
  clearRetellSettings(req.user.id);
  ok(res, { cleared: true });
});

/**
 * The system message and history for a receptionist.
 *
 * Shared by the owner's preview route and the public site route, so a
 * visitor gets exactly the same agent.
 */
function agentContext(p, history = [], opts = {}) {
  const ctx = opts;
  const business = p.business || {};
  const agent = p.agent;

  // What the agent knows, stated as facts. Anything not here it should not claim.
  const services = (business.services || []).map((s) => (typeof s === 'string' ? s : s.name));
  const prices = (business.services || [])
    .map((s) => (typeof s === 'string' ? null : s.price))
    .filter(Boolean);

  // The industry pack ships default opening hours in its FAQ. Once a business
  // records its own hours, those defaults are stale — drop them so the agent
  // never quotes two different answers.
  const hoursClaim =
    /\b(open|opening|close|closing|hours?|am|pm)\b|\d{1,2}\s*[:.]\s*\d{2}|\b(mon|tue|wed|thu|fri|sat|sun)[a-z]*\b[^.?]*\bto\b[^.?]*\b\d{1,2}\b/i;
  const usableFaqs = business.hoursText
    ? (agent.faqs || []).filter((f) => !hoursClaim.test(f.a))
    : agent.faqs || [];

  const facts = [
    `Business name: ${business.name || 'the business'}`,
    business.city ? `City: ${business.city}` : null,
    business.phone ? `Phone: ${business.phone}` : null,
    agent.label ? `Kind of business: ${agent.label}` : null,
    services.length ? `Services offered: ${services.join(', ')}` : null,
    prices.length ? `Prices on file: ${prices.join(', ')}` : 'Prices on file: none recorded',
    agent.functions?.appointments?.provider
      ? `Bookings are handled through ${agent.functions.appointments.provider}`
      : 'Booking system: not connected',
    agent.functions?.message?.provider
      ? `Messages and call logs go to ${agent.functions.message.provider}`
      : 'Message destination: not connected',
    usableFaqs.length
      ? `Known questions and answers:\n${usableFaqs.map((f) => `Q: ${f.q}\nA: ${f.a}`).join('\n')}`
      : null,
    // Last, so it wins: the business's own recorded hours override anything
    // a default answer above might say.
    business.hoursText
      ? `Opening hours — AUTHORITATIVE, use these and ignore any other hours mentioned above: ${business.hoursText}`
      : null,
  ]
    .filter(Boolean)
    .join('\n');

  const system = [
    `# You are the front desk for ${business.name || 'the business'}.`,
    'You are answering a live phone call. Speak in short spoken sentences — no lists, no markdown, no emoji.',
    '',
    '# Hard rules',
    '1. You are the front desk. Do not give yourself a name, a personality, or a backstory.',
    ctx.hasCalendar
      ? '2. To talk about times, use the availability tool and the booking tool. Only offer a time the tool has confirmed, and only say a booking is confirmed once the booking tool has confirmed it.'
      : '2. You cannot see a calendar and you cannot check availability. NEVER say you have openings, are free, or can book a specific time. Say you will check and have someone call back.',
    '3. Every price, hour, service and policy you state must appear in the facts below. If a fact is',
    '   missing, you do not know it. Then reply with exactly this, and nothing more:',
    '   "I don\'t have that information. Can I take your name and number and have someone call you back?"',
    '4. Keep replies under about 35 words unless the caller asks for detail.',
    '5. Ask for the caller\'s name and number only when you are about to book, take a message,',
    '   or hand the call on — not for a plain factual question.',
    '6. Use the tools you were given for anything involving the calendar. Never say a booking is',
    '   confirmed unless the tool confirmed it. If a tool fails, say you could not complete it and',
    '   offer to take a message instead.',
    '',
    '# Facts about this business',
    facts || '(none recorded yet)',
  ].join('\n');

  const turns = [
    ...history
      .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && m.content)
      .slice(-12)
      .map((m) => ({ role: m.role, content: String(m.content).slice(0, 2000) })),
  ];

  return { system, turns, agent, business };
}

/** A simple per-caller rate limit, so one visitor cannot drain the owner's credits. */
const talkBuckets = new Map();
function talkAllowed(key, limit = 20, windowMs = 60_000) {
  const now = Date.now();
  const bucket = talkBuckets.get(key);
  if (!bucket || now - bucket.start > windowMs) {
    talkBuckets.set(key, { start: now, count: 1 });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= limit;
}

/**
 * Talk to a published site's receptionist.
 *
 * Public, because a visitor on the client's site has no account. Scoped to
 * one published project and rate limited, so it cannot be used to drain the
 * owner's credits.
 */
app.post('/api/sites/:slug/talk', async (req, res) => {
  const p = siteBySlug(req.params.slug);
  if (!p || !p.agent) return res.status(404).json({ error: 'not found' });

  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  if (!talkAllowed(`${p.id}:${ip}`)) {
    return res.status(429).json({
      error: 'Too many messages. Please wait a moment.',
      code: 'rate_limited',
    });
  }

  const { message, history = [] } = req.body || {};
  const text = String(message || '').slice(0, 2000).trim();
  if (!text) return res.status(400).json({ error: 'Say something first.' });

  // The agent may only call the calendar tools its capabilities allow, and
  // only through a connection the business has approved.
  const agentCfg = agentConfigFor(p.agent);
  const cal = calendarStatus(p.userId);
  const tools = allowedTools({
    capabilities: agentCfg.capabilities,
    connected: cal.connected,
    liveApproved: cal.canWrite,
  });

  const { system, turns } = agentContext(p, history, { hasCalendar: tools.length > 0 });
  turns.push({ role: 'user', content: text });

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  // If the visitor closes the tab, stop the model. Otherwise we keep
  // generating a reply nobody will read, and the owner pays for it.
  const abort = new AbortController();
  // Only the response signals a real disconnect: `req` emits 'close' as soon
  // as its body has been read, which would abort every stream immediately.
  res.on('close', () => abort.abort());

  const send = (event, data) => {
    if (abort.signal.aborted) return;
    res.write(`data: ${JSON.stringify({ type: event, ...data })}\n\n`);
  };

  try {
    let result = await chatStream(p.userId, {
      system,
      messages: turns,
      temperature: 0.3,
      signal: abort.signal,
      tools,
      onDelta: (delta) => send('delta', { text: delta }),
    });

    // Tool loop: let the model act, then let it answer with what happened.
    let round = 0;
    const usedTools = [];
    while ((result.toolCalls || []).length && round < 3) {
      round += 1;
      const toolMessages = [...turns];
      for (const call of result.toolCalls) {
        const outcome = await runCalendarTool(p.userId, call);
        usedTools.push({ name: call.name, ok: outcome.ok, error: outcome.error || null });
        send('tool', {
          name: call.name,
          ok: outcome.ok,
          detail: outcome.detail || null,
          args: call.arguments || {},
        });
        toolMessages.push({ role: 'assistant', content: `Called ${call.name}.` });
        toolMessages.push({
          role: 'user',
          content: `Tool ${call.name} returned: ${JSON.stringify(outcome.result ?? outcome.error)}`,
        });
      }
      result = await chatStream(p.userId, {
        system,
        messages: toolMessages,
        temperature: 0.3,
        signal: abort.signal,
        tools,
        onDelta: (delta) => send('delta', { text: delta }),
      });
    }

    send('done', {
      reply: result.text,
      provider: result.provider,
      providerLabel: result.providerLabel,
      model: result.model,
      tools: usedTools,
    });
  } catch (err) {
    if (err.code !== 'llm_cancelled') {
      send('error', {
        error: err.message,
        code: err.code || 'llm_error',
        detail: err.detail,
      });
    }
  }
  res.end();
});

/**
 * Run one calendar tool on the agent's behalf.
 *
 * The tool has to be one we know and one the project's capabilities allow.
 * A failure is reported as a failure — the caller decides what to say.
 */
async function runCalendarTool(userId, call) {
  const name = call?.name;
  const args = call?.arguments || {};

  if (!Object.keys(CALENDAR_TOOLS).includes(name)) {
    return { ok: false, error: `Unknown tool "${name}".` };
  }
  try {
    switch (name) {
      case 'check_availability': {
        const result = await checkAvailability(userId, { date: args.date });
        return {
          ok: true,
          result: { slots: result.slots, source: result.source },
          detail: `${result.slots.length} free slot(s)`,
        };
      }
      case 'book_appointment': {
        const result = await bookAppointment(userId, {
          name: args.name,
          email: args.email,
          phone: args.phone,
          start: args.start,
          notes: args.notes,
        });
        return {
          ok: true,
          result: { confirmed: result.confirmed, booking: result.booking },
          detail: `booked ${result.booking?.start || args.start}`,
        };
      }
      case 'lookup_appointment': {
        const result = await lookupAppointments(userId, { email: args.email });
        return { ok: true, result: { bookings: result.bookings }, detail: `${result.bookings.length} found` };
      }
      case 'reschedule_appointment': {
        const result = await rescheduleAppointment(userId, { id: args.id, start: args.start });
        return { ok: true, result: { confirmed: result.confirmed, booking: result.booking } };
      }
      case 'cancel_appointment': {
        const result = await cancelAppointment(userId, { id: args.id, reason: args.reason });
        return { ok: true, result: { confirmed: result.confirmed, booking: result.booking } };
      }
      default:
        return { ok: false, error: `Tool "${name}" is not supported.` };
    }
  } catch (err) {
    return { ok: false, error: err.message, code: err.code || 'calendar_error' };
  }
}

/**
 * A real conversation with a built receptionist.
 *
 * The agent's own system prompt is the system message, so the model answers
 * as that business. Facts the agent should know come from the agent config —
 * never invented by the server.
 */
app.post('/api/projects/:id/talk', auth, async (req, res) => {
  const p = projectById(req.params.id);
  if (!p || p.userId !== req.user.id) return res.status(404).json({ error: 'not found' });
  if (!p.agent) return res.status(400).json({ error: 'This project has no receptionist yet.' });

  const { message, history = [], model } = req.body || {};
  const text = String(message || '').slice(0, 2000).trim();
  if (!text) return res.status(400).json({ error: 'Say something first.' });

  const { system, turns } = agentContext(p, history);
  turns.push({ role: 'user', content: text });

  try {
    // Stream the reply as the model writes it, so the caller sees the
    // answer appear rather than waiting for a finished block.
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const abort = new AbortController();
    // Only the response signals a real disconnect: `req` emits 'close' as soon
    // as its body has been read, which would abort every stream immediately.
    res.on('close', () => abort.abort());

    const send = (event, data) => {
      if (abort.signal.aborted) return;
      res.write(`data: ${JSON.stringify({ type: event, ...data })}\n\n`);
    };

    try {
      // The agent may only call the calendar tools its capabilities allow,
      // and only through a connection the business has approved.
      const agentCfg = agentConfigFor(p.agent);
      const cal = calendarStatus(p.userId);
      const tools = allowedTools({
        capabilities: agentCfg.capabilities,
        connected: cal.connected,
        liveApproved: cal.canWrite,
      });

      let result = await chatStream(req.user.id, {
        system,
        messages: turns,
        model,
        temperature: 0.3,
        signal: abort.signal,
        tools,
        onDelta: (text) => send('delta', { text }),
      });

      // Tool loop: let the model act, then let it answer with what happened.
      let round = 0;
      const usedTools = [];
      if (process.env.TENDER_DEBUG) {
        console.log('[talk] tools offered:', tools.map((t) => t.function.name).join(', ') || 'none');
        console.log('[talk] first tool calls:', JSON.stringify(result.toolCalls || []));
      }
      while ((result.toolCalls || []).length && round < 3) {
        round += 1;
        const toolMessages = [...turns];
        for (const call of result.toolCalls) {
          const outcome = await runCalendarTool(req.user.id, call);
          usedTools.push({ name: call.name, ok: outcome.ok, error: outcome.error || null });
          send('tool', {
          name: call.name,
          ok: outcome.ok,
          detail: outcome.detail || null,
          args: call.arguments || {},
        });
          toolMessages.push({ role: 'assistant', content: `Called ${call.name}.` });
          toolMessages.push({
            role: 'user',
            content: `Tool ${call.name} returned: ${JSON.stringify(outcome.result ?? outcome.error)}`,
          });
        }
        result = await chatStream(req.user.id, {
          system,
          messages: toolMessages,
          model,
          temperature: 0.3,
          signal: abort.signal,
          tools,
          onDelta: (text) => send('delta', { text }),
        });
      }

      send('done', {
        reply: result.text,
        provider: result.provider,
        providerLabel: result.providerLabel,
        model: result.model,
        tools: usedTools,
      });
    } catch (err) {
      if (err.code !== 'llm_cancelled') {
        send('error', {
          error: err.message,
          code: err.code || 'llm_error',
          detail: err.detail,
        });
      }
    }
    res.end();
  } catch (err) {
    res.status(err.code === 'llm_not_configured' ? 409 : 502).json({
      error: err.message,
      code: err.code || 'llm_error',
      detail: err.detail,
    });
  }
});

function projectPublic(p) {
  return {
    id: p.id, kind: p.kind, name: p.name, templateId: p.templateId, industry: p.industry,
    business: p.business, tone: p.tone, status: p.status, slug: p.slug, site: p.site, agent: p.agent,
    chat: p.chat, step: p.step, createdAt: p.createdAt, updatedAt: p.updatedAt, publishedAt: p.publishedAt || null,
    retell: p.retell || null,
    facts: p.facts || null,
    researchJob: p.researchJob || null,
    animation: p.animation || 2,
  };
}

const dist = path.join(process.cwd(), 'dist');
app.use(express.static(dist, { index: false }));
app.get(/^\/(s|share)\//, (req, res) => res.sendFile(path.join(dist, 'index.html')));
app.get(/.*/, (req, res) => {
  const index = path.join(dist, 'index.html');
  if (fs.existsSync(index)) return res.sendFile(index);
  res.status(200).send('Irie AI API running. Start Vite on 5173 for the app.');
});

app.listen(PORT, () => {
  console.log(`Irie AI server on http://127.0.0.1:${PORT}`);
});
