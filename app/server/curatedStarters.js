import {SITE_STARTERS, starterExample} from '../shared/websiteStudio.js';
import {allBindings} from '../shared/components.js';
import {specialDesign} from '../shared/specialDesign.js';
import {localComposition} from './studioDirections.js';
import {buildPage} from './pageDesign.js';
import {nativeOptions} from './designAlternatives.js';

// Replay the approved local option. Rendering a gallery card never starts a
// review, opens a browser, or contacts a model. Existing projects are not read.
async function prepare(id) {
  return composeStarter(starterExample(id));
}

export async function composeStarter(site) {
  if (specialDesign(site)) return buildPage(site, nativeOptions().one);
  const {plan, spec} = localComposition(site, allBindings(site), false, false, false);
  return buildPage(site, plan, undefined, null, spec.keepOpening, spec);
}

const catalog = new Map(await Promise.all(SITE_STARTERS.map(async ({id}) => [id, await prepare(id)])));

export function curatedStarter(id) {
  return catalog.has(id) ? structuredClone(catalog.get(id)) : null;
}
