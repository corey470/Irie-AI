import {buildAgent, detectIndustry} from '../shared/generate.js';

// Derive Mia's knowledge from the rendered revision. Research for the next
// build may already be in progress when this page is edited or published.
export function syncWebsiteAgent(project) {
  const page = project.site?.design?.business;
  if (project.kind !== 'both' || !page || project.site.example) return;
  const {name, city, address, phone, description, hours, services} = page;
  const industry = page.industry || detectIndustry(name);
  const hidden = project.site.sections?.some(s => s.type === 'services' && s.hidden);
  const business = {name, city, address, phone, description, industry,
    hoursText:hours || '', services:hidden ? [] : (services || [])};
  const old = project.agent || {};
  const previousName = project.business?.name;
  const setup = project.agentSetup || {};
  const persona = old.name && old.name!==previousName ? old.name : old.persona || setup.name || 'Mia';
  const agent = buildAgent({business, industry, agent:{...setup,...old,name:persona},
    voice:old.voice || setup.voice, model:old.model || setup.model, tone:old.tone,
    integrations:old.integrations, jobs:old.jobs});
  const transfer = old.functions?.transfer;
  const number = transfer?.number && transfer.number !== project.business?.phone ? transfer.number : phone;
  const functions = {...agent.functions,...old.functions, transfer:{
    ...agent.functions.transfer,...transfer, number:number || '', enabled:Boolean(number && (transfer?.enabled ?? true))}};
  project.business = business;
  project.agent = {...old,...agent, functions, faqs:[], greeting:agent.introduction,
    recordsCalls:Boolean(old.recordsCalls), activation:{...agent.activation, factsApproved:true}};
  if (old.name && old.name !== previousName)
    project.agent.name = old.name;
}

export function freezePublication(p, {websiteOnly = false, miaRevision = null} = {}) {
  syncWebsiteAgent(p);
  p.publishedSite = structuredClone(p.site || null);
  p.publishedIdentity = structuredClone({
    agent:websiteOnly ? null : p.agent || null, business:p.business, name:p.site?.design?.business?.name || p.name,
    kind:miaRevision ? 'both' : websiteOnly ? 'website' : p.kind, templateId:p.templateId,
    ...(miaRevision ? {miaRevision} : {}),
    facts:{approved:Boolean(p.facts?.approved),conflicts:p.facts?.conflicts?.map(()=>true) || []},
  });
}

export function publishedView(p) {
  if (!p?.publishedIdentity) return null;
  return {id:p.id, userId:p.userId, slug:p.slug, site:p.publishedSite, ...p.publishedIdentity};
}
