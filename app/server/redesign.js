import { createHash } from 'node:crypto';
import { invalid, readBrief, choices, directionOptions, labels } from '../shared/artDirection.js';

export async function planDirection(site, input, generate) {
  const brief = typeof input.brief === 'string' ? input.brief.trim() : '';
  if (!brief || brief.length > 600) invalid('Add a design request of up to 600 characters.');
  const available = directionOptions(site);
  const before = site.design.direction || {};
  let patch;
  if (input.model !== undefined) {
    if (typeof input.model !== 'string' || !input.model.trim() || input.model.length > 160) invalid('Choose a connected model.');
    const options = Object.fromEntries(Object.entries(available).map(([key,values])=>[key,Object.keys(values)]));
    const {data} = await generate({
      model:input.model, maxTokens:350, websiteEffort:'high',
      system:'Select the smallest visual changes that satisfy this brief. Return a flat JSON object using only the allowed keys and values. Omit unrequested keys. Return {} for an unsupported task. Center hides the hero image. Never return text, code or links.',
      prompt:JSON.stringify({ options, current:before, template:site.design.catalog, brief }),
    });
    patch = data;
  } else patch = readBrief(brief);
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) invalid('The design plan needs a supported visual change.');
  const direction = {...before};
  const changes = [];
  for (const [key,value] of Object.entries(patch)) {
    if (!Object.hasOwn(available,key) || typeof value !== 'string' || !Object.hasOwn(available[key],value)) {
      invalid('That change is unavailable. Check the visible sections and hero photo.');
    }
    if (before[key] === value) continue;
    changes.push({key,label:labels[key],from:choices[key][before[key]] || 'Template',to:choices[key][value]});
    direction[key] = value;
  }
  if (!changes.length) invalid('Choose a different hero, palette, heading style or services layout.');
  if (patch.hero && patch.hero !== 'cover') delete direction.shade;
  return {direction,changes};
}

// Keep only verified visual overrides. The original business and content stay in the draft.
export function compose(site, overrides) {
  return {...site,design:{...site.design,...overrides}};
}
export const fingerprint = site => createHash('sha256').update(JSON.stringify(site)).digest('hex');
export function currentProposal(p) {
  const item = p.proposal;
  return item && item.revision === p.updatedAt && item.base === fingerprint(p.site) ? item : null;
}
