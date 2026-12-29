import test from 'node:test';
import assert from 'node:assert/strict';
import {businessBrief} from '../shared/businessBrief.js';
import {readFileSync} from 'node:fs';
import {photos,libraryPaths} from '../shared/photoLibrary.js';
import {suggestedPhotos} from '../shared/templatePhotos.js';
import {briefs} from '../scripts/customerBriefs.mjs';
import {SITE_STARTERS,starterExample} from '../shared/websiteStudio.js';
import {editableSite,editSite,visibleSite} from '../shared/siteEdits.js';
import {designWebsite} from './websiteDesign.js';
import {verifySource} from './verifySource.js';
import {reviewPage,reviewHtml} from './pageCapture.js';
import {reviewWebsiteFacts} from './websiteFacts.js';
import { cleanBrandBoard } from '../shared/brandBoard.js';
import { templateIssues } from './templateQuality.js';

const build=(start,input,opts={})=>designWebsite('qa',input,{
  model:'irie-template',start,animation:1,useTemplatePhoto:true,templateArt:true,...opts
});
test('an interior painting brief uses painting art and carries an editable brand board into the export',async()=>{
  const facts=reviewWebsiteFacts({name:'DezzyRae’s',city:'New Smyrna Beach and Central Florida',
    description:'We offer interior home painting.',services:['Interior home painting']});
  const brandBoard=cleanBrandBoard({primary:'#A52132',secondary:'#F4D6D5',direction:'Private painting mood and reference'});
  assert.throws(()=>cleanBrandBoard({primary:'#fff; color:red'}),/six-digit/);
  for(const {id} of SITE_STARTERS){
    const site=await build(id,facts,{brandBoard});
    assert.equal(site.sections.find(s=>s.type==='services').heading,'Painting services',id);
    assert.deepEqual(templateIssues(site,id,facts),[],id);
    assert.deepEqual(site.design.brandBoard,brandBoard,id);
    const html=reviewHtml(site);
    assert.match(html,/#a52132/);
    assert.doesNotMatch(html,/Private painting mood and reference/);
    if(id==='bistro'){
      assert.equal(site.design.business.photo,photos.interiorPaint);
      assert.match(html,/Illustrative sample · interior painting/);
      assert.doesNotMatch(html,/Design services/);
      const edited=editSite(site,{...editableSite(site),brandBoard:{primary:'#803753'}});
      assert.match(reviewHtml(edited),/#803753/);
      assert.equal(visibleSite(site).design.brandBoard.direction,undefined);
      await verifySource(reviewPage(site),html);
    }
  }
});
test('a business description retains the full story and separates what is offered',async()=>{
  const [name,raw]=briefs.bistro;
  const parsed=businessBrief(raw);
  assert.equal(parsed.description,raw);
  assert.deepEqual(parsed.services,['citrus ricotta pancakes','smoked mushroom toast','fresh grapefruit soda']);
  const site=await build('bistro',reviewWebsiteFacts({...parsed,name}));
  assert.equal(site.design.headline,'Weekend brunch');
  assert.equal(site.sections.find(s=>s.type==='about').body,raw);
  assert.equal(site.design.destination,'services');
  assert.equal(site.design.serviceDetails.length,3);
});
test('lists, single offerings, negations, ambiguous prose and explicit descriptions',async()=>{
  for(const [text,expected] of [
    ['Mowing, Mulching, and edging',['Mowing','Mulching','edging']],
    ['Haircuts\nHaircuts\nColor',['Haircuts','Color']],
    ['We serve fish and chips and lemonade.',['fish and chips','lemonade']],
    ['We help small businesses with bookkeeping and payroll.',['bookkeeping','payroll']],
    ['We provide car detailing, waxing and polishing for local families. We do not offer repairs.',['car detailing','waxing','polishing']],
    ['We don’t sell subscriptions.',[]],
    ['A small shop in St. Petersburg, FL. Our cats supervise the window display.',[]],
    ['Haircuts: wash and dry\nColor: a single shade',['Haircuts: wash and dry','Color: a single shade']],
  ])assert.deepEqual(businessBrief(text).services,expected,text);
  const simple=await build('folio',{name:'Allison',description:'I work from a tiny room above a bookshop.'});
  assert(!simple.sections.some(s=>s.type==='services'));
  assert(simple.sections.some(s=>s.type==='about'));
  const menu=await build('bistro',{name:'Kitchen',services:['Tacos: beans and salsa','Soup — squash']});
  assert.deepEqual(menu.design.serviceDetails,[{name:'Tacos',detail:'beans and salsa'},{name:'Soup',detail:'squash'}]);
});
test('all 23 quick builds preserve the gallery interaction, edited content and approved assets only',async()=>{
  assert.equal(SITE_STARTERS.length,23);
  for(const {id} of SITE_STARTERS){
    const [name,text]=briefs[id];
    const input=reviewWebsiteFacts({name,...businessBrief(text)});
    assert.equal(input.services.length,3,id);
    const page=await build(id,input);
    const sample=starterExample(id);
    const chapter=s=>s.sections.find(b=>b.type==='showcase');
    const work=chapter(page);
    assert(!page.example && work && work.mode===chapter(sample).mode,id);
    assert.equal(work.guide,chapter(sample).guide,id);
    const picked=[...new Set([page.design.business.photo,page.design.business.chapter,work.photo,
      ...work.items.map(item=>item.image),...(page.sections.find(s=>s.type==='gallery')?.photos || [])].filter(Boolean))];
    assert.deepEqual(picked,suggestedPhotos(id,input),id);
    assert.deepEqual(picked,expected[id].split(' ').filter(Boolean).map(k=>photos[k]),id);
    assert(!page.sections.some(s=>['pricing','reviews'].includes(s.type)),id);
    const change=editableSite(page);
    change.sections.find(s=>s.type==='services').items[0].name='New offering';
    const edited=editSite(page,change);
    const html=reviewHtml(edited);
    await verifySource(reviewPage(edited),html);
    assert(html.includes('New offering') && html.includes(name),id);
    assert(!html.includes(chapter(sample).items[0].story) && !html.includes('Fictional template example'),id);
    assert(!/<img[^>]*src="\//.test(html),id);
    for(const src of picked) {
      assert(libraryPaths.has(src));
      const bytes=readFileSync(new URL('../public'+src,import.meta.url));
      assert(html.includes(bytes.toString('base64')),id+' missing '+src);
    }
  }
});
test('customer-approved photos take precedence and never mix with template project media',async()=>{
  const image='https://example.org/approved.jpg';
  const site=await build('bistro',{name:'Violet',photo:image,photoApproved:true,services:['Pasta']});
  assert.equal(site.design.business.photo,image);
  assert(!site.sections.some(s=>s.type==='gallery' || s.items?.some(i=>i.image)));
  assert(!site.design.templateArt);
});

// Ordered cover, chapter, guide and gallery subjects for the 23 independent
// briefs. Type and Nexus deliberately have no photo slots in their layouts.
const expected={
  'open-road':'road cabin stars','signal-bloom':'lens strap filters',
  launch:'launch hangar earth satellite rocket orbit trail',cover:'lodge cabin boat stars woods bench',
  feature:'dental shades',type:'',auralink:'wave',bistro:'pancakes toast brunch grapefruit cafe citrus',
  crosshaven:'office',encore:'piano',essence:'beets restaurant greens glasses carrots sorbet',
  fizz:'cans lemon ruby orange',folio:'swatches illustration book',hously:'home courtyard plan coast model elevation',
  hugo:'pets kitten',katachi:'table armchair oak shelf patchwork sofa fabric',mono:'plan elevation section facade entry model',
  nexus:'',optimus:'laptop microphone calendar',spacex:'satellite earth hangar rocket orbit trail',
  stillness:'yoga water bench leaf linen meadow river',stillpoint:'room lounge library oak fabric chair',
  terra:'mountains river canopy moss woods leaf',
};

test('layout changes never introduce a sample industry, including in authored layouts',async()=>{
  for(const {id} of SITE_STARTERS){
    const page=await build(id,{name:'Sunrise',...businessBrief(briefs.bistro[1])});
    const html=reviewHtml(page);
    const work=page.sections.find(s=>s.type==='showcase');
    if(work.items.some(i=>i.image))assert.equal(work.items.at(-1).image,photos.grapefruit,id);
    const permitted=new Set(expected.bistro.split(' ').map(k=>readFileSync(new URL('../public'+photos[k],import.meta.url)).toString('base64')));
    for(const [,data] of html.matchAll(/<img[^>]*src="data:image\/(?:webp|jpeg);base64,([^"]+)"/g))
      assert(permitted.has(data),'unrelated image in '+id);
    assert(!/<img[^>]*src="\//.test(html),id);
  }
});
test('corrected lists, negative statements, new subjects, no matches and photo opt-out',async()=>{
  const facts={name:'Cafe',description:'A bistro serving burgers, fries and soda.',services:['Pancakes','Mushroom toast','Grapefruit soda']};
  assert.equal(suggestedPhotos('bistro',facts)[0],photos.pancakes);
  assert.equal(suggestedPhotos('bistro',{services:['Citrus ricotta pancakes','Fresh grapefruit soda']})[0],photos.pancakes);
  assert.equal(suggestedPhotos('hugo',{description:'A wellness clinic for veterinary care.'})[0],photos.pets);
  assert(!suggestedPhotos('bistro',facts).includes(photos.burger));
  const burger=await build('terra',{name:'Counter',services:['Smash burgers','Hand-cut fries','Vanilla shakes']});
  assert.equal(burger.design.business.photo,photos.burger);
  assert.deepEqual(burger.sections.find(s=>s.type==='showcase').items.map(i=>i.image),[photos.fries,photos.sliders,photos.shake]);
  assert.equal(suggestedPhotos('bistro',{description:'No burgers. A veterinary clinic for kittens.'})[0],photos.kitten);
  assert.equal(suggestedPhotos('bistro',{description:'A dentist providing whitening.'})[0],photos.dental);
  assert.deepEqual(suggestedPhotos('bistro',{name:'Oak',services:['Clock repairs']}),[]);
  assert.deepEqual(suggestedPhotos('open-road',{services:['Clock repairs']}),[photos.darkWave]);
  const off=await build('bistro',facts,{useTemplatePhoto:false});
  assert(!off.design.business.photo && !off.design.templateArt);
});
