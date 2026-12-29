import { editableSite, editSite } from '../shared/siteEdits.js';
import { emptyBrandBoard } from '../shared/brandBoard.js';

// A revision keeps only the prior photo slots affected by this edit. Entry source
// indexes also need their original context when items move or are removed.
export function contentRevision(site, next) {
  const undo = {};
  if (site.design.heroSample !== next.design.heroSample) undo.heroSample=site.design.heroSample ?? null;
  if (site.design.roadPhotos!==next.design.roadPhotos) undo.landscapes=site.design.roadPhotos || null;
  for (const key of ['photo','chapter']) {
    if (site.design.business?.[key] !== next.design.business?.[key]) undo[key] = site.design.business?.[key] ?? null;
  }
  if (site.media?.image !== next.media?.image) undo.image = site.media?.image;
  for (const [i,section] of site.sections.entries()) {
    const updated = next.sections[i];
    if (section.type==='gallery' && section.photos !== updated.photos) undo.gallery = section.photos;
    if (section.type==='showcase' && (section.photo !== updated.photo ||
        section.items.length!==updated.items.length || section.items.some((item,j) =>
          item.image!==updated.items[j].image || item.mark!==updated.items[j].mark))) {
      undo.showcase = {items:section.items,photo:section.photo};
    }
  }
  return {content:editableSite(site),undo};
}

export function restoreContent(site, history, revision) {
  let current=site;
  for (const entry of history) {
    const undo=entry.undo || {};
    const business={...current.design.business};
    for(const key of ['photo','chapter']) if (key in undo) {
      if (undo[key]===null) delete business[key];
      else business[key]=undo[key];
    }
    current={...current,design:{...current.design,business,...('landscapes' in undo ? {roadPhotos:undo.landscapes} : {}),
      ...('heroSample' in undo ? {heroSample:undo.heroSample} : {})},
      ...(undo.image ? {media:{...current.media,image:undo.image}} : {}),
      sections:current.sections.map(s=>{
        if(s.type==='gallery' && undo.gallery) return {...s,photos:undo.gallery};
        if(s.type==='showcase' && undo.showcase) return {...s,items:undo.showcase.items,photo:undo.showcase.photo};
        return s;
      })};
    if(entry.id===revision) return editSite(current,{brandBoard:emptyBrandBoard,...entry.content});
  }
  throw Error('This version is no longer available.');
}
