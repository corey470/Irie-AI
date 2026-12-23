import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {Showcase,SHOWCASE_CSS} from '../projectShowcase.js';
import {usesCatalogGuide} from '../getDesignBuildPlan.js';
import {showcaseMedia} from '../showcaseExamples.js';

export {SHOWCASE_CSS};
export function showcaseSection(site,assetUrl,mia) {
  const work=site.sections.find(s=>s.type==='showcase' && !s.hidden);
  if (!work) return null;
  const items=work.items.map(item=>({...item,image:site.example && showcaseMedia.has(item.image)
    ? assetUrl(item.image.split('/').pop()) : item.image}));
  return {...work,html:renderToStaticMarkup(createElement(Showcase,{section:{...work,items},mia,editorial:usesCatalogGuide(site),still:Number(site.animation)===1}))};
}
