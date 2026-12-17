import {businessBrief} from '../shared/businessBrief.js';
import {templateSubject} from '../shared/templateSubject.js';
import {libraryPaths,photos} from '../shared/photoLibrary.js';
import {starterShowcase} from '../shared/showcaseExamples.js';
import {usesEntryImages} from '../shared/pageOutline.js';

// Verify the composed draft, including media roles, before the build can be
// charged. User edits and customer-owned photos need no library approval.
export function templateIssues(site,start,facts) {
  const design=site.design;
  if(!design?.templateArt || site.media)return [];
  const work=site.sections.find(s=>s.type==='showcase');
  const menu=site.sections.find(s=>s.type==='services');
  const gallery=site.sections.find(s=>s.type==='gallery')?.photos || [];
  const {topic,guide,subject,unmatched}=templateSubject(facts,businessBrief(facts.description || ''));
  const issues=new Set();
  if(!work || work.mode!==starterShowcase(start).mode || work.items.length!==topic[4].length)
    return ['Missing template interaction'];
  if((menu && menu.heading!==topic[1]) || work.heading!==topic[3])issues.add('Wrong business guide');
  if(design.secondary && design.destination && design.secondary.destination===design.destination)
    issues.add('Duplicate action');
  const hero=design.business.photo;
  const cards=work.items.map(item=>item.image);
  const media=[hero,design.business.chapter,work.photo,...cards,...gallery,...(design.roadPhotos || [])].filter(Boolean);
  if(media.some(src=>!libraryPaths.has(src)))issues.add('Unrecognized template photo');
  if(new Set(gallery).size!==gallery.length)issues.add('Duplicate gallery photo');
  if(/\bglass bottles?\b/i.test(subject) &&
     media.some(src=>[photos.lemon,photos.ruby,photos.orange,photos.cans].includes(src)))
    issues.add('Wrong drink packaging');
  if(unmatched && media.some(src=>src!==photos.darkWave))issues.add('Off-topic template photo');
  if(guide){
    const allowed=new Set([guide.hero || 'darkWave',guide.chapter,guide.check,...guide.gallery,
      ...topic[4].map(row=>row[3])].map(key=>photos[key]));
    if(media.some(src=>!allowed.has(src)))
      issues.add('Off-topic template photo');
    const folioCover=start==='folio' && guide.contextual && !topic[4].some(row=>row[3]===guide.hero);
    if(guide.hero && (folioCover || !['type','nexus','folio'].includes(start)) && hero!==photos[guide.hero])
      issues.add('Missing subject cover');
    if(start==='launch' && guide.chapter && design.business.chapter!==photos[guide.chapter])
      issues.add('Missing chapter photo');
    if(usesEntryImages(work.mode))work.items.forEach((item,i)=>{
      const [name,,,key]=topic[4][i];
      const reserved=guide.contextual && (photos[key]===hero || photos[key]===design.business.chapter);
      if(item.name!==name || item.image!==(reserved?undefined:photos[key]))issues.add('Wrong guide photo');
    });
  }
  return [...issues];
}
