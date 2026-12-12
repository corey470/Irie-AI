import { ownedOperatorBusiness } from './operatorBusinesses.js';
import { getDesignTemplateUrl } from '../shared/getDesignTemplates.js';
import { normaliseStudio } from '../shared/websiteStudio.js';
import { normaliseMiaTimeZone } from './miaCal.js';
import { createProject, persist, projectById, projectsFor } from './store.js';
import { reviewWebsiteFacts } from './websiteFacts.js';

function setupInput(input) {
  const templateUrl = getDesignTemplateUrl(input?.templateUrl);
  if (!templateUrl) throw new Error('Choose a template or paste its GetDesign template page URL.');
  const facts = reviewWebsiteFacts(input?.business);
  if (!facts.name) throw new Error('Enter the business name.');
  const pricingNotes = input?.business?.pricingNotes;
  if (typeof pricingNotes === 'string' && pricingNotes.trim()) facts.pricingNotes = pricingNotes.trim().slice(0, 600);
  return { templateUrl, facts, timeZone: normaliseMiaTimeZone(input?.timeZone) };
}

function saveSetup(project, { templateUrl, facts, timeZone }, requestId) {
  project.getDesign = { templateUrl, timeZone, requestId };
  project.websiteFacts = facts;
  project.name = facts.name;
  project.business = { ...project.business, name: facts.name, city: facts.city };
  project.updatedAt = new Date().toISOString();
  persist();
}

export function addGetDesignProjectRoutes(app, auth, projectPublic) {
  app.post('/api/projects/getdesign', auth, (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    const { requestId, businessId } = req.body || {};
    const business = businessId ? ownedOperatorBusiness(req.user.id, businessId) : null;
    if (businessId && !business) return res.status(404).json({ error: 'Business not found.' });
    if (business?.projectId) {
      const linked = projectById(business.projectId);
      if (linked?.getDesign && linked.userId === req.user.id) return res.json({ project: projectPublic(linked) });
    }
    if (typeof requestId !== 'string' || !/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(requestId)) {
      return res.status(400).json({ error: 'Reload the setup page and try again.' });
    }
    let input;
    try { input = setupInput(req.body); }
    catch (error) { return res.status(400).json({ error: error.message }); }

    const existing = !business && projectsFor(req.user.id).find((item) => item.getDesign?.requestId === requestId);
    const project = existing || createProject(req.user.id, { name: input.facts.name, kind: 'both' });
    if (!existing) project.studio = normaliseStudio({ source: business?.website || '' });
    if (business) business.projectId = project.id;
    saveSetup(project, input, requestId);
    return res.status(existing ? 200 : 201).json({ project: projectPublic(project) });
  });

  app.put('/api/projects/:id/getdesign', auth, (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    const project = projectById(req.params.id);
    if (!project?.getDesign || project.userId !== req.user.id) {
      return res.status(404).json({ error: 'GetDesign setup not found.' });
    }
    let input;
    try { input = setupInput(req.body); }
    catch (error) { return res.status(400).json({ error: error.message }); }
    saveSetup(project, input, project.getDesign.requestId);
    return res.json({ project: projectPublic(project) });
  });
}
