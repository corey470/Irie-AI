import test from 'node:test';
import assert from 'node:assert/strict';
import cases from '../scripts/businessFitBriefs.json' with {type:'json'};
import {businessBrief} from '../shared/businessBrief.js';
import {suggestedPhotos} from '../shared/templatePhotos.js';
import {photos} from '../shared/photoLibrary.js';
import {SITE_STARTERS} from '../shared/websiteStudio.js';
import {designWebsite} from './websiteDesign.js';
import {templateCopy} from './templateChapters.js';
import {templateIssues} from './templateQuality.js';

const expected={
  'open-road':['Rides and lessons','trailRide desertRide saddle desertDusk'],
  'signal-bloom':['Scent collection','perfume scentNotes incense vials'],
  launch:['Marine equipment','outboard marineCell dockMotor motorCharge motorDemo'],
  cover:['Gatherings','glasshouse ceremonyGarden reception venueTour'],
  feature:['Grooming services','groomVan dogBath'],
  type:['Shows and workshops','comedy micNight theaterSeats'],
  auralink:['Language services','interpreter documents headsets'],
  bistro:['Street food','tacoVan tacos quesadilla tamarind'],
  crosshaven:['Estate planning','estate'],
  encore:['Shows and workshops','puppets puppetStage puppetShop'],
  essence:['Coffee selection','roaster beans coldBrew latte'],
  fizz:['Pop flavors','popCart melonPop pineapplePop berryPop'],
  folio:['Tattoo options','tattooPoppies tattooFern tattooStudio tattooInk'],
  hously:['Pool services','pool poolWater poolPump poolGate'],
  hugo:['Eye care','optometry optical'],
  katachi:['Leather goods','leather wallet belt duffel'],
  mono:['Stair projects','oakStair stairPlan rail underStair'],
  nexus:['Court options','badminton badmintonHall shuttle'],
  optimus:['Tour features','museum museumAudio museumMap museumCaptions'],
  spacex:['Inspection services','roofDrone roof roofHeat documents'],
  stillness:['Massage sessions','massageTable massage massageOil massageRoom'],
  stillpoint:['Glasswork','glassArch glassLight leadGlass glassTools'],
  terra:['Hive projects','hive swarm bees pollinators'],
};
const build=(start,facts)=>designWebsite('test',facts,{
  model:'irie-template',start,animation:1,useTemplatePhoto:true,templateArt:true
});

test('all new business briefs keep their own offerings, showcase and photo order',async()=>{
  assert.deepEqual(cases.map(c=>c.id),SITE_STARTERS.map(s=>s.id));
  for(const {id,name,brief,city} of cases){
    const facts={name,city,...businessBrief(brief)};
    assert.equal(facts.services.length,3,id);
    for(const item of facts.services)assert(brief.includes(item),item);
    const [heading,keys]=expected[id];
    assert.equal(templateCopy(facts).heading,heading,id);
    assert.deepEqual(suggestedPhotos(id,facts),keys.split(' ').map(k=>photos[k]),id);
    const site=await build(id,facts);
    assert.deepEqual(templateIssues(site,id,facts),[],id);
    assert.equal(site.sections.find(s=>s.type==='services')?.heading,heading,id);
  }
});

test('do not mistake a client, a venue, or the equipment for the trade',()=>{
  for(const [brief,heading] of [
    ['We repair espresso machines for coffee shops.','Services'],
    ['I restore antique clocks for hotels.','Services'],
    ['We offer software for tattoo studios.','Features'],
    ['We provide bookkeeping for independent coffee roasters.','Accounting services'],
    ['Camera rentals for events','Rentals'],
    ['We rent pottery wheels for events.','Rentals'],
    ['We host kite festivals.','Events'],
    ['I run a violin studio. Lessons for beginners.','Learning options'],
    ['Welding classes at our studio','Learning options'],
    ['We offer mobile dog grooming, nail clips and haircuts.','Grooming services'],
    ['We offer pool maintenance. No photography.','Pool services'],
    ['Volunteers needed for a community garden.','Programs'],
    ['We host magic shows.','Events'],
    ['We offer ear fitting appointments.','Appointments'],
  ])assert.equal(templateCopy({name:'Example',...businessBrief(brief)}).heading,heading,brief);
  assert.deepEqual(businessBrief('I run a violin studio. Lessons for beginners.').services,[]);
  assert.deepEqual(businessBrief('We rent out looms, spindles and spinning wheels.').services,
    ['looms','spindles','spinning wheels']);
});

test('no unrelated stock for a new product sharing a section name',async()=>{
  const facts={name:'Chair Studio',...businessBrief('We make custom kites. Products: box kites, deltas and stunt kites.')};
  assert.equal(templateCopy(facts).topic[3],'Choose a piece');
  assert.deepEqual(suggestedPhotos('bistro',facts),[]);
  const site=await build('bistro',facts);
  site.design.business.photo=photos.chair;
  assert(templateIssues(site,'bistro',facts).includes('Off-topic template photo'));
  const scents=suggestedPhotos('bistro',businessBrief('We sell perfume. No incense or sample sets.'));
  assert(!scents.includes(photos.incense)&&!scents.includes(photos.vials));
  const rides=suggestedPhotos('bistro',businessBrief('We offer forest trail rides.'));
  assert(rides.includes(photos.forestRide)&&!rides.includes(photos.desertRide));
});

test('new drafts surface key offerings and use artwork that matches the section',async()=>{
  const {orderedSections}=await import('../shared/pageOutline.js');
  const {reviewHtml}=await import('./pageCapture.js');
  for(const id of ['type','crosshaven','folio','nexus','optimus']){
    const {name,city,brief}=cases.find(item=>item.id===id);
    const facts={name,city,...businessBrief(brief)};
    const site=await build(id,facts);
    const order=orderedSections(site.design,site.sections).map(s=>s.type);
    if(id==='type'||id==='crosshaven')assert.equal(order[0],'services');
    if(id==='nexus'){
      assert.deepEqual(order.slice(0,2),['services','gallery']);
      assert(!reviewHtml(site).includes('class="release-track"'));
    }
    if(id==='folio'){
      assert.equal(site.design.business.photo,photos.tattooPoppies);
      site.design.business.photo=null;
      assert(templateIssues(site,id,facts).includes('Missing subject cover'));
    }
    if(id==='optimus'){
      const card=site.sections.find(s=>s.type==='showcase').items.find(item=>item.name==='Read');
      assert.equal(card.image,photos.museumCaptions);
    }
  }
  const choose=description=>suggestedPhotos('folio',businessBrief(description));
  assert(!choose('We offer geometric tattoos.').includes(photos.tattooPoppies));
  assert(!choose('Our museum tours use audio guides.').includes(photos.museumCaptions));
});
