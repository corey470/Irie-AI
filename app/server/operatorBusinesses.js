import { randomBytes } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { researchBusiness } from './research.js';
import { businessWebsiteUrl } from './publicSite.js';
import { calEventLink, liveMiaSlots, miaToday } from './miaCal.js';
import { miaEmbedConfig } from './miaEmbed.js';
import { db_, id, persist, projectById, projectsFor } from './store.js';

const root = path.resolve('data', 'operator-sites');
const businessPattern = /^biz_[\w-]{12}$/;
const tokenPattern = /^[\w-]{43}$/;
const stages = ['prospect', 'draft-ready', 'demo-sent', 'client-live'];
const extensions = new Set('html css js mjs json webp png jpg jpeg svg gif ico avif woff woff2 ttf mp4 webm mp3 wav txt'.split(' '));
const maxBytes = 15 * 1024 * 1024;
const jackieOrigin = 'https://meetjackie-ai-production.up.railway.app';
const noStore = { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex, nofollow' };
const sandboxPolicy = [
  'sandbox allow-scripts', "default-src 'none'", "script-src 'self' 'unsafe-inline' blob:",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' https: data: blob:", "media-src 'self' https: data: blob:", "connect-src 'none'",
  "frame-ancestors 'self'", "base-uri 'self'", "form-action 'none'",
].join('; ');

const records = () => db_().operatorBusinesses;
const clean = (value, max = 240) => typeof value === 'string' ? value.trim().slice(0, max) : '';
function siteUrl(value) {
  const url = businessWebsiteUrl(clean(value, 600));
  if (!url.hostname.includes('.') || url.hostname.endsWith('.local')) throw new Error('Enter a public business website.');
  url.search = '';
  return url.href;
}

function fields(input, previous) {
  const value = { ...previous };
  for (const [key, max] of Object.entries({ name: 240, contact: 240, email: 254, notes: 4000, niche: 120 })) {
    if (Object.hasOwn(input, key)) value[key] = clean(input[key], max);
  }
  if (Object.hasOwn(input, 'website')) value.website = siteUrl(input.website);
  if (Object.hasOwn(input, 'liveUrl')) value.liveUrl = input.liveUrl ? siteUrl(input.liveUrl) : '';
  if (Object.hasOwn(input, 'followUp')) {
    const date = clean(input.followUp, 10);
    if (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date)) throw new Error('Enter a valid follow-up date.');
    value.followUp = date;
  }
  if (Object.hasOwn(input, 'stage')) {
    if (!stages.includes(input.stage)) throw new Error('Choose a valid stage.');
    value.stage = input.stage;
  }
  if (!value.name || !value.website) throw new Error('Enter a business name and website.');
  if (value.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email)) throw new Error('Enter a valid contact email.');
  if (value.stage === 'client-live' && !value.liveUrl) throw new Error('Add the client’s live website first.');
  return value;
}

function linkedProject(business) {
  const project = projectById(business.projectId);
  return project?.userId === business.userId && project.getDesign ? project : null;
}

function jackiePracticeLink(business) {
  return business.website === jackieOrigin + '/' ? jackieOrigin + '/book-demo/' : '';
}

function prospectVoice(business) {
  const jackie = jackiePracticeLink(business);
  if (jackie) return { jackie, revision: 'jackie-practice' };
  const project = linkedProject(business);
  const mia = project && miaEmbedConfig(project.id);
  return mia?.ownerOnly && !mia.liveEnabled && mia.businessHours
    ? { project, mia, revision: mia.revision }
    : null;
}
export function ownedOperatorBusiness(userId, businessId) {
  return records().find(business => business.id === businessId && business.userId === userId) || null;
}
export function businessForProject(project) {
  return records().find(business => business.userId === project.userId && business.projectId === project.id) || null;
}
export function activeOperatorShare(token) {
  if (!tokenPattern.test(token || '')) return null;
  const business = records().find(item => item.share?.token === token);
  if (!business || business.share.expires <= Date.now() || !business.build) return null;
  const voice = prospectVoice(business);
  if (!voice || business.share.miaRevision !== voice.revision || business.share.buildId !== business.build.id) return null;
  return { business, ...voice };
}

export function activeOperatorLive(slug) {
  if (!/^live_[\w-]{12}$/.test(slug || '')) return null;
  const business = records().find(item => item.live?.id === slug);
  const project = business && linkedProject(business);
  const mia = project && miaEmbedConfig(project.id);
  if (!mia?.ownerOnly || !business.live?.build || !business.live.calendarUrl) return null;
  return { business, project, mia: { ...mia, liveEnabled: true, calendarUrl: business.live.calendarUrl } };
}

function profile(business) {
  const project = linkedProject(business);
  const active = activeOperatorShare(business.share?.token);
  return {
    id: business.id, name: business.name, website: business.website, niche: business.niche || '',
    contact: business.contact || '', email: business.email || '', notes: business.notes || '',
    followUp: business.followUp || '', stage: business.stage, liveUrl: business.liveUrl || '',
    live: business.live && { path: '/client-site/' + business.live.id, calendarUrl: business.live.calendarUrl },
    project: project && { id: project.id, name: project.name },
    build: business.build && { uploadedAt: business.build.uploadedAt, fileCount: business.build.fileCount },
    share: active && { path: '/client-preview/' + business.share.token, expiresAt: new Date(business.share.expires).toISOString() },
    research: business.research?.website === business.website ? business.research : null,
    miaReady: Boolean(project && miaEmbedConfig(project.id)?.businessHours),
    jackiePractice: Boolean(jackiePracticeLink(business)),
  };
}

function fileName(name) {
  return typeof name === 'string' && name.length <= 240 &&
    name.split('/').every(part => /^[a-z\d_][a-z\d_.-]*$/i.test(part)) &&
    extensions.has(name.split('.').pop().toLowerCase());
}

function bundle(input) {
  if (!Array.isArray(input) || input.length < 1 || input.length > 350) throw new Error('Choose a built site folder with up to 350 files.');
  const files = new Map();
  let size = 0;
  for (const file of input) {
    const { name, data } = file || {};
    if (!fileName(name) || files.has(name) || typeof data !== 'string' ||
        !/^[A-Za-z0-9+/]*={0,2}$/.test(data) || data.length % 4) throw new Error('The build contains an unsupported file.');
    const bytes = Buffer.from(data, 'base64');
    size += bytes.length;
    if (size > maxBytes) throw new Error('The built site must be 15 MB or smaller.');
    files.set(name, bytes);
  }
  if (!files.get('index.html')?.length) throw new Error('Choose the built folder that contains index.html.');
  for (const name of files.keys()) {
    const parts = name.split('/');
    parts.pop();
    while (parts.length) {
      if (files.has(parts.join('/'))) throw new Error('The build contains conflicting file paths.');
      parts.pop();
    }
  }
  return files;
}

function discardBuild(business, build) {
  // Leave the previous files in place until the new pointers have flushed.
  setTimeout(() => {
    if (build.id === business.build?.id || build.id === business.live?.build?.id) return;
    fs.rm(path.join(root, business.id, build.id), { recursive: true, force: true }).catch(() => {});
  }, 1500).unref();
}

const edit = (req, res, next) => {
  res.set(noStore);
  const business = ownedOperatorBusiness(req.user.id, req.params.id);
  if (!business) return res.status(404).json({ error: 'Business not found.' });
  req.operatorBusiness = business;
  next();
};

export function addOperatorBusinessRoutes(app, auth) {
  const api = '/api/operator/businesses';
  const uploading = new Set();
  const researching = new Set();
  const draftTickets = new Map();
  app.get(api, auth, (req, res) => {
    res.set(noStore);
    const businesses = records().filter(item => item.userId === req.user.id).map(profile);
    const projects = projectsFor(req.user.id).filter(project => project.getDesign && !businessForProject(project))
      .map(project => ({ id: project.id, name: project.name }));
    res.json({ businesses, projects });
  });

  app.post(api, auth, (req, res) => {
    res.set(noStore);
    try {
      const input = req.body || {};
      const value = fields(input, { stage: 'prospect' });
      const duplicate = records().find(item => item.userId === req.user.id && item.website === value.website);
      if (duplicate) return res.json({ business: profile(duplicate) });
      const business = { ...value, stage: 'prospect', id: id('biz'), userId: req.user.id, projectId: null, build: null, share: null };
      records().unshift(business);
      persist();
      return res.status(201).json({ business: profile(business) });
    } catch (error) { return res.status(400).json({ error: error.message }); }
  });

  app.get(api + '/:id', auth, edit, (req, res) => res.json({ business: profile(req.operatorBusiness) }));

  app.post(api + '/:id/research', auth, edit, async (req, res) => {
    const business = req.operatorBusiness;
    if (researching.has(business.userId)) return res.status(409).json({ error: 'Wait for the current website import to finish.' });
    const website = business.website;
    researching.add(business.userId);
    try {
      const { name, city, address, phone, hoursText, description, services } = await researchBusiness(business.userId, website);
      if (business.website !== website) return res.status(409).json({ error: 'The website changed. Import details again.' });
      business.research = { website, facts: { name, city, address, phone, hoursText, description, services } };
      persist();
      return res.json({ business: profile(business) });
    } catch (error) {
      return res.status(502).json({ error: error.code === 'llm_not_configured' ? 'Connect a model in Keys to import business details.' : 'Could not read the website. Try again or enter the details yourself.' });
    } finally { researching.delete(business.userId); }
  });

  app.patch(api + '/:id', auth, edit, (req, res) => {
    try {
      const business = req.operatorBusiness;
      const input = req.body || {};
      const next = fields(input, business);
      if (next.website !== business.website && business.projectId) {
        return res.status(409).json({ error: 'The source website is tied to this Mia project. Add a separate business for a different website.' });
      }
      if (records().some(item => item !== business && item.userId === business.userId && item.website === next.website)) {
        return res.status(409).json({ error: 'You already saved a business with that website.' });
      }
      if (Object.hasOwn(input, 'projectId')) {
        const project = projectById(input.projectId);
        if (!project?.getDesign || project.userId !== business.userId) return res.status(404).json({ error: 'Project not found.' });
        if ((businessForProject(project) && businessForProject(project) !== business) ||
            (business.projectId && business.projectId !== project.id)) {
          return res.status(409).json({ error: 'The Mia project is already linked.' });
        }
        next.projectId = project.id;
      }
      if (business.live && next.stage !== 'client-live') {
        return res.status(409).json({ error: 'Take the hosted client website offline before changing its stage.' });
      }
      Object.assign(business, next);
      persist();
      return res.json({ business: profile(business) });
    } catch (error) { return res.status(400).json({ error: error.message }); }
  });

  app.put(api + '/:id/build', auth, edit, async (req, res) => {
    const business = req.operatorBusiness;
    if (!linkedProject(business) && !jackiePracticeLink(business)) {
      return res.status(409).json({ error: 'Set up the business’s GetDesign project first.' });
    }
    if (uploading.has(business.id)) return res.status(409).json({ error: 'Wait for the current upload to finish.' });
    let files;
    try { files = bundle(req.body?.files); }
    catch (error) { return res.status(400).json({ error: error.message }); }
    const buildId = id('web');
    const dir = path.join(root, business.id, buildId);
    const previous = business.build;
    uploading.add(business.id);
    try {
      for (const [name, bytes] of files) {
        const filename = path.join(dir, name);
        await fs.mkdir(path.dirname(filename), { recursive: true });
        await fs.writeFile(filename, bytes, { flag: 'wx' });
      }
      business.build = { id: buildId, uploadedAt: new Date().toISOString(), fileCount: files.size };
      business.share = null;
      if (business.stage !== 'client-live') business.stage = 'draft-ready';
      persist();
      if (previous && previous.id !== business.live?.build?.id) discardBuild(business, previous);
      return res.json({ business: profile(business) });
    } catch {
      await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
      return res.status(500).json({ error: 'Could not save the built website. Try the upload again.' });
    } finally { uploading.delete(business.id); }
  });

  app.post(api + '/:id/share', auth, edit, (req, res) => {
    const business = req.operatorBusiness;
    const voice = prospectVoice(business);
    if (!business.build || !voice) {
      return res.status(409).json({ error: 'Upload the site and set up Mia with reviewed business hours first.' });
    }
    if (!activeOperatorShare(business.share?.token)) {
      business.share = { token: randomBytes(32).toString('base64url'), expires: Date.now() + 7 * 86400000,
        buildId: business.build.id, miaRevision: voice.revision };
      persist();
    }
    return res.json({ business: profile(business) });
  });

  app.delete(api + '/:id/share', auth, edit, (req, res) => {
    const business = req.operatorBusiness;
    business.share = null;
    persist();
    res.json({ business: profile(business) });
  });

  app.post(api + '/:id/live', auth, edit, async (req, res) => {
    const business = req.operatorBusiness;
    if (jackiePracticeLink(business)) return res.status(409).json({ error: 'Jackie’s practice site is preview-only.' });
    const project = linkedProject(business);
    const build = business.build;
    const previousLive = business.live;
    const mia = project && miaEmbedConfig(project.id);
    if (!build || !mia?.ownerOnly) return res.status(409).json({ error: 'Upload the approved site and complete Mia setup first.' });
    let event;
    try { event = calEventLink(req.body?.calendarUrl); }
    catch (error) { return res.status(400).json({ error: error.message }); }
    if (!event) return res.status(400).json({ error: 'Enter the client’s Cal.com event link.' });
    try {
      const from = miaToday(mia.timeZone);
      const to = new Date(Date.parse(from) + 14 * 86_400_000).toISOString().slice(0, 10);
      await liveMiaSlots(event, from, to, mia.timeZone);
    } catch { return res.status(502).json({ error: 'Could not verify the Cal.com event. Check the booking link and try again.' }); }
    if (business.build !== build || business.live !== previousLive || miaEmbedConfig(project.id)?.revision !== mia.revision) {
      return res.status(409).json({ error: 'The site or Mia setup changed. Review it and try again.' });
    }
    business.live = { id: business.live?.id || id('live'), build, calendarUrl: event.url };
    business.liveUrl = new URL('/client-site/' + business.live.id, mia.serviceOrigin).href;
    business.stage = 'client-live';
    persist();
    if (previousLive && previousLive.build.id !== build.id) discardBuild(business, previousLive.build);
    return res.json({ business: profile(business) });
  });

  app.delete(api + '/:id/live', auth, edit, (req, res) => {
    const business = req.operatorBusiness;
    if (business.live) {
      const previous = business.live.build;
      business.live = null;
      business.liveUrl = '';
      business.stage = 'draft-ready';
      persist();
      if (previous.id !== business.build?.id) discardBuild(business, previous);
    }
    res.json({ business: profile(business) });
  });

  function sendSite(res, business, name, build = business?.build) {
    res.set(noStore);
    if (!build || !fileName(name)) return res.sendStatus(404);
    res.set({ 'Content-Security-Policy': sandboxPolicy, 'X-Content-Type-Options': 'nosniff',
      'Cross-Origin-Resource-Policy': 'cross-origin', 'Access-Control-Allow-Origin': 'null' });
    return res.sendFile(name, { root: path.join(root, business.id, build.id), dotfiles: 'deny', cacheControl: false },
      error => { if (error && !res.headersSent) res.sendStatus(error.status === 404 ? 404 : 500); });
  }

  app.get('/api/operator/live-files/:slug/*', (req, res) => {
    const access = activeOperatorLive(req.params.slug);
    sendSite(res, access?.business, req.params[0] || 'index.html', access?.business.live.build);
  });
  app.get('/api/operator/live-site/:slug', (req, res) => {
    res.set(noStore);
    const access = activeOperatorLive(req.params.slug);
    if (!access) return res.status(404).json({ error: 'This site is unavailable.' });
    res.json({ name: access.project.name, site: '/api/operator/live-files/' + req.params.slug + '/',
      mia: '/api/operator/live-site/' + req.params.slug + '/mia', calendarUrl: access.mia.calendarUrl });
  });
  app.get('/api/operator/site/:token/*', (req, res) => {
    const access = activeOperatorShare(req.params.token);
    sendSite(res, access?.business, req.params[0] || 'index.html');
  });
  app.get('/api/operator/draft/:ticket/*', (req, res) => {
    const ticket = draftTickets.get(req.params.ticket);
    const business = ticket?.expires > Date.now() && ownedOperatorBusiness(ticket.userId, ticket.businessId);
    sendSite(res, business?.build?.id === ticket?.buildId ? business : null, req.params[0] || 'index.html');
  });
  app.get('/api/operator/preview/:key', (req, res, next) => {
    res.set(noStore);
    const access = activeOperatorShare(req.params.key);
    if (access) return res.json({
      name: access.project?.name || access.business.name,
      site: '/api/operator/site/' + req.params.key + '/',
      ...(access.jackie ? { jackie: access.jackie } : { mia: '/api/operator/preview/' + req.params.key + '/mia' }),
    });
    if (!businessPattern.test(req.params.key)) return res.status(404).json({ error: 'This preview link is unavailable or expired.' });
    return auth(req, res, next);
  }, (req, res) => {
    const business = ownedOperatorBusiness(req.user.id, req.params.key);
    const project = business && linkedProject(business);
    const jackie = business && jackiePracticeLink(business);
    if (!business?.build || (!project && !jackie)) return res.status(404).json({ error: 'This preview is unavailable.' });
    const now = Date.now();
    for (const [token, ticket] of draftTickets) if (ticket.expires <= now) draftTickets.delete(token);
    const ticket = randomBytes(32).toString('base64url');
    draftTickets.set(ticket, { expires: now + 15 * 60000, userId: req.user.id, businessId: business.id, buildId: business.build.id });
    res.json({
      name: project?.name || business.name,
      site: '/api/operator/draft/' + ticket + '/',
      ...(jackie ? { jackie } : { mia: miaEmbedConfig(project.id) ? '/api/mia/private/' + project.id : '' }),
    });
  });
}
