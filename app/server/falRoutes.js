import { randomUUID } from 'node:crypto';
import { persist, projectById } from './store.js';
import { checkFal, connectFal, disconnectFal, falModel, falStatus, FAL_ASSETS, FAL_ASSET_FILE, listFalModels, saveFalMedia, submitFal } from './fal.js';

const inFlight = new Set();
const running = (job) => ['queued', 'running'].includes(job?.state);
const connection = '/api/fal/connection';
const projectMedia = '/api/projects/:id/media';
const send = (res, error) => res.status(error.status || 502).json({
  error: error.status ? error.message : 'Irie AI could not complete the fal request.',
});

function approvedPhoto(project) {
  const facts = project.kind === 'both' ? project.websiteFacts : project.facts;
  return facts?.photoApproved ? facts.photo : null;
}

function mediaState(project) {
  const { requestId, endpoint, statusUrl, responseUrl, ...job } = project.mediaJob || {};
  return { job: job.id ? job : null, hasPhoto: Boolean(approvedPhoto(project)), selected: project.siteMedia || null, artDirection: project.site?.design?.artDirection || null };
}

export function addFalRoutes(app, auth, projectPublic) {
  app.get(connection, auth, (req, res) => {
    res.set('Cache-Control', 'no-store').json(falStatus(req.user.id));
  });
  app.delete(connection, auth, (req, res) => {
    res.set('Cache-Control','no-store').json(disconnectFal(req.user.id));
  });
  app.put(connection, auth, async (req, res) => {
    try { res.set('Cache-Control', 'no-store').json(await connectFal(req.user.id, req.body?.apiKey)); }
    catch (error) { send(res, error); }
  });
  app.get('/api/fal/models', auth, async (req, res) => {
    try { res.json(await listFalModels(req.query)); }
    catch (error) { send(res, error); }
  });
  app.get('/api/fal/model', auth, async (req, res) => {
    try { res.json(await falModel(req.query.id)); }
    catch (error) { send(res, error); }
  });
  app.get('/api/fal/assets/:name', (req, res) => {
    if (!FAL_ASSET_FILE.test(req.params.name)) return res.sendStatus(404);
    res.sendFile(req.params.name, {
      root: FAL_ASSETS, maxAge: '1y', immutable: true, headers: {
        'X-Content-Type-Options': 'nosniff',
        ...(req.params.name.endsWith('.glb') ? { 'Content-Type': 'model/gltf-binary' } : {}),
      },
    }, (error) => { if (error && !res.headersSent) res.sendStatus(404); });
  });

  function website(req, res, next) {
    const project = projectById(req.params.id);
    if (!project || project.userId !== req.user.id || !['website', 'both'].includes(project.kind)) {
      return res.status(404).json({ error: 'Website project not found.' });
    }
    req.mediaProject = project;
    res.set('Cache-Control', 'no-store');
    next();
  }

  app.get(projectMedia, auth, website, async (req, res) => {
    const p = req.mediaProject;
    const job = p.mediaJob;
    if (!inFlight.has(p.id) && job?.state === 'submitting') {
      Object.assign(job, { state: 'failed', error: 'Irie AI restarted during submission. Check fal request history before running it again.' });
      persist();
    }
    if (running(job) && !inFlight.has(p.id)) {
      inFlight.add(p.id);
      try {
        Object.assign(job, await checkFal(req.user.id, job), { pollErrors: 0 });
      } catch (error) {
        job.pollErrors = (job.pollErrors || 0) + 1;
        if (job.pollErrors >= 3 || error.status === 422 || error.status === 409) Object.assign(job, {
          state: 'failed', error: error.status ? error.message : 'Could not retrieve the result. Check fal request history.',
        });
      } finally {
        inFlight.delete(p.id);
        persist();
      }
    }
    res.json(mediaState(p));
  });

  app.post(projectMedia, auth, website, async (req, res) => {
    const p = req.mediaProject;
    if (inFlight.has(p.id) || running(p.mediaJob)) return res.status(409).json({ error: 'Wait for the current fal run to finish.' });
    if (!falStatus(req.user.id).connected) return res.status(409).json({ error: 'Connect your fal API key before running a model.' });
    const { id, input, usePhoto } = req.body || {};
    if (!input || typeof input !== 'object' || Array.isArray(input)) return res.status(400).json({ error: 'Enter a JSON object with the model inputs.' });
    inFlight.add(p.id);
    try {
      const model = await falModel(id);
      if (usePhoto === true || req.body?.reference === 'hero') {
        const image = p.siteMedia?.image;
        const photo = req.body?.reference === 'hero'
          ? image && new URL(image, process.env.IRIE_PUBLIC_ORIGIN || `${req.protocol}://${req.get('host')}`).href
          : approvedPhoto(p);
        if (!photo || !model.photoField) return res.status(400).json({ error: 'Approve a business photo that this model can use.' });
        input[model.photoField] = model.photoField === 'image_urls' ? [photo] : photo;
      }
      const job = { id: randomUUID(), model: model.id, label: model.label, endpoint: model.endpoint, state: 'submitting' };
      p.mediaJob = job;
      persist();
      try {
        Object.assign(job, await submitFal(req.user.id, model, input), { state: 'queued' });
      } catch (error) {
        Object.assign(job, { state: 'failed', error: error.status ? error.message : 'Check fal request history before running again.' });
        throw error;
      } finally {
        persist();
      }
      res.status(202).json(mediaState(p));
    } catch (error) { send(res, error); }
    finally { inFlight.delete(p.id); }
  });

  app.delete(projectMedia, auth, website, (req, res) => {
    const p = req.mediaProject;
    const kind = req.body?.kind;
    if (!['image', 'video', 'scene'].includes(kind)) return res.status(400).json({ error: 'Pick a media type to remove.' });
    if (inFlight.has(p.id)) return res.status(409).json({ error: 'Wait for the current fal action to finish.' });
    if (p.siteMedia?.[kind]) {
      const media = { ...p.siteMedia };
      delete media[kind];
      p.siteMedia = Object.keys(media).length ? media : null;
      if (p.site?.design) {
        if (p.status === 'published' && p.publishedSite === undefined) p.publishedSite = p.site;
        p.site = { ...p.site, media: p.siteMedia };
      }
      p.updatedAt = new Date().toISOString();
      persist();
    }
    res.json({ project: projectPublic(p), ...mediaState(p) });
  });

  app.put(projectMedia, auth, website, async (req, res) => {
    const p = req.mediaProject;
    if (inFlight.has(p.id)) return res.status(409).json({ error: 'Wait for the current fal action to finish.' });
    const { jobId, index } = req.body || {};
    const job = p.mediaJob;
    const file = Number.isInteger(index) && job?.id === jobId && job.state === 'ready' && job.files[index];
    if (!file || !['image', 'video', 'scene'].includes(file.kind)) return res.status(400).json({ error: 'Choose an image, video or GLB from your latest result.' });
    inFlight.add(p.id);
    try {
      const src = await saveFalMedia(file.url, file.kind);
      p.siteMedia = { ...p.siteMedia, [file.kind]: src };
      if (p.site?.design) {
        if (p.status === 'published' && p.publishedSite === undefined) p.publishedSite = p.site;
        p.site = { ...p.site, media: p.siteMedia };
      }
      p.updatedAt = new Date().toISOString();
      persist();
      res.json({ project: projectPublic(p), ...mediaState(p) });
    } catch (error) { send(res, error); }
    finally { inFlight.delete(p.id); }
  });
}
