import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import cases from '../scripts/visualBriefs.json' with {type:'json'};
import {businessBrief} from '../shared/businessBrief.js';
import {suggestedPhotos} from '../shared/templatePhotos.js';
import {photos} from '../shared/photoLibrary.js';
import {SITE_STARTERS} from '../shared/websiteStudio.js';
import {editSite,editableSite} from '../shared/siteEdits.js';
import {designWebsite} from './websiteDesign.js';
import {templateIssues} from './templateQuality.js';
import {reviewPage,reviewHtml} from './pageCapture.js';
import {verifySource} from './verifySource.js';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {Showcase} from '../shared/projectShowcase.js';
import {getPresentation} from '../shared/sitePresentation.js';
import {reviewWebsiteFacts} from './websiteFacts.js';
import {previewProfile,reply,canBook} from '../shared/rehearsal.js';
import {hasRideJourney,rideBooking,rideEstimateRules} from '../shared/rideJourneyData.js';
import {rideEstimate} from '../shared/rideJourneyRuntime.js';
import {DesignedPage} from '../shared/designedPage.js';

const build=(start,input)=>designWebsite('test',input,{
  model:'irie-template',start,animation:1,useTemplatePhoto:true,templateArt:true
});
const expected={
  'open-road':'kayak sandbar snorkel paddleSunset dawn','signal-bloom':'vinyl needle press sleeves',
  launch:'bikeCoast cargoBike handlebar basket bikeLane',cover:'winterCabin snowshoes sauna stars',
  feature:'bouquet florist',type:'press book',auralink:'repair',bistro:'pastryCase guava coconut empanadas',
  crosshaven:'accounts',encore:'brass drum trumpet',essence:'shellfish oysters lobster chowder',
  fizz:'bottles ginger hibiscus limeBottle',folio:'elopement family wedding',hously:'tools faucet heater pipes',
  hugo:'pediatric parent',katachi:'salonRoom curls braids salon',mono:'home courtyard plan coast model elevation',
  nexus:'pads ring gloves',optimus:'swatches stationery lobby map',spacex:'satellite radar earth orbit',
  stillness:'reformer yoga mat pilates',stillpoint:'kilnShelf mugs porcelain lamp',
  terra:'dunes cleanup oysterReef turtle seagrass marsh'
};

test('production review briefs preserve the guide, services, images and editable export',async()=>{
  assert.deepEqual(cases.map(c=>c.id),SITE_STARTERS.map(s=>s.id));
  const treatments = new Set();
  for(const {id,name,brief,city} of cases){
    const facts={name,city,...businessBrief(brief)};
    assert.equal(facts.services.length,3,id);
    const site=await build(id,facts);
    assert.deepEqual(templateIssues(site,id,facts),[],id);
    const work=site.sections.find(s=>s.type==='showcase');
    assert.notEqual(work.heading,'Planning your next step',id);
    const interactive=renderToStaticMarkup(createElement(Showcase,{section:work,mia:'Mia'}));
    assert.match(interactive,/data-mia-(?:topic|shortlist)/,id);
    assert.doesNotMatch(renderToStaticMarkup(createElement(Showcase,{section:work})),/data-mia-/,id);
    const selected=suggestedPhotos(id,facts);
    assert.deepEqual(selected,expected[id].split(' ').map(key=>photos[key]),id);
    const updated=editSite(site,editableSite(site));
    const html=reviewHtml(updated);
    treatments.add(getPresentation(updated).key);
    assert.doesNotMatch(html,/class="ir-presentation"/,id);
    assert.match(html,/class="work"[^>]+data-editorial="true"/,id);
    for(const path of selected)assert(html.includes(fs.readFileSync(new URL('../public'+path,import.meta.url)).toString('base64')),id+' '+path);
    await verifySource(reviewPage(updated),html);
  }
  assert.equal(treatments.size,3);
});

test('painting briefs use room color concepts in the hero and their corresponding scenes',async()=>{
  const facts={name:'Painting QA',description:'Interior home painting and room repainting in Central Florida.',
    services:['Interior painting','Wall repainting'],city:'New Smyrna Beach'};
  const site=await build('bistro',facts);
  assert.equal(site.design.business.photo,photos.paintedLiving);
  const rooms=site.sections.find(s=>s.type==='showcase');
  assert.equal(rooms.items.find(item=>item.name==='Kitchen')?.image,photos.paintedKitchen);
  assert.equal(rooms.items.find(item=>item.name==='Bedroom')?.image,photos.paintedBedroom);
  assert.deepEqual(templateIssues(site,'bistro',facts),[]);
});

test('identify the trade across layouts and reject guide drift before saving',async()=>{
  const facts={name:'North',...businessBrief('We fix sinks in older buildings. Our services include drain cleaning, leak repairs and water heaters.')};
  assert.deepEqual(facts.services,['drain cleaning','leak repairs','water heaters']);
  const page=await build('bistro',facts);
  assert.equal(page.design.business.photo,photos.tools);
  assert.deepEqual(templateIssues(page,'bistro',facts),[]);
  page.sections.find(s=>s.type==='showcase').items[0].image=photos.burger;
  assert(templateIssues(page,'bistro',facts).includes('Wrong guide photo'));
  page.design.secondary={destination:page.design.destination};
  assert(templateIssues(page,'bistro',facts).includes('Duplicate action'));
});
test('specific products require evidence and exclusions take precedence',()=>{
  const choose=description=>suggestedPhotos('fizz',{name:'Local',...businessBrief(description)});
  assert(!choose('We make ginger kombucha in glass bottles. No hibiscus tea.').includes(photos.hibiscus));
  assert(!choose('We make porcelain plates. We do not sell lamps.').includes(photos.lamp));
  assert(!choose('We offer drain cleaning and repairs.').includes(photos.dental));
  assert(!choose('We offer boxing classes.').includes(photos.linen));
});

test('site film changes carry into the export and can be hidden without exposing removed sections',async()=>{
  const site = await build('feature',{name:'Juniper Home',description:'Interior painting',services:['Repainting']});
  const edit = editableSite(site);
  edit.presentation = {kit:'studio',video:'https://example.com/demo.mp4'};
  const withVideo = editSite(site,edit);
  assert.equal(getPresentation(withVideo).video,edit.presentation.video);
  assert.match(reviewHtml(withVideo),/<video[^>]+src="https:\/\/example.com\/demo.mp4"/);
  assert.throws(()=>editSite(site,{...edit,presentation:{kit:'studio',video:'javascript:demo.mp4'}}),/HTTPS/);
  const hidden=editSite(site,{...edit,presentation:{kit:'off'}});
  assert.doesNotMatch(reviewHtml(hidden),/class="ir-presentation"/);
});

test('courier, ceramics and estate firms receive distinct GetDesign references and introductions',async()=>{
  const examples=[
    ['launch','dispatch','From pickup to drop-off','Cargo bike courier for downtown deliveries.', ['Document delivery','Retail parcel pickup','Cargo bike routes']],
    ['stillpoint','ceramics','From the kiln','A porcelain studio with a kiln room.', ['Porcelain dinnerware','Glaze workshops','Hand-thrown mugs']],
    ['crosshaven','estate','Start with a question','An estate planning law practice for families.', ['Wills and trusts','Estate plan reviews','Probate guidance']],
  ];
  for(const [starter,id,title,description,services] of examples){
    const site=await build(starter,{name:'Private QA',description,services});
    assert.equal(getPresentation(site).plan.id,id);
    const html=reviewHtml(site);
    assert.equal(getPresentation(site).plan.title,title);
    assert.doesNotMatch(html,/class="ir-presentation"/);
    assert.match(html,new RegExp(services[1]));
    if(id==='dispatch'){
      assert.match(html,/Plan a pickup/);
      assert.doesNotMatch(html,/Explore the range/);
    }
  }
});

test('unfamiliar subjects get a relevant cover and visitor action within their chosen layout',async()=>{
  const briefs=[
    ['open-road','Evening bat walks','A wildlife tour company observing bats near the river.',['Bat walks','Private tours'],'batWalk','Explore the walks'],
    ['signal-bloom','Tube radio restoration','We restore old valve radios.',['Tube radio restoration','Receiver diagnostics'],'radioBench','See restoration services'],
    ['bistro','Silver Spoon','A neighborhood dumpling kitchen.',['Potato pierogi','Mushroom pierogi'],'pierogiPlate','See the pierogi menu'],
    ['cover','Guesthouse','A historic guesthouse.',['Guest room stays','Weekend stays'],'guestRoom','Explore the guesthouse'],
    ['feature','Hearth studio','We build custom fireplaces.',['Custom fireplace design','Stone surround installation'],'fireplace','Explore fireplaces'],
  ];
  for(const [starter,name,description,services,photo,action] of briefs) {
    const site=await build(starter,{name,description,services});
    assert.equal(site.design.business.photo,photos[photo],starter);
    assert.equal(site.design.action,action,starter);
    assert.deepEqual(templateIssues(site,starter,{name,description,services}),[],starter);
  }
});

test('start from scratch composes distinct GetDesign drafts with no paid model', async () => {
  const cases = [
    ['Ochre & Tide', 'A studio making wheel-thrown stoneware. The site should feel warm and tactile.',
      ['Beginner pottery workshops', 'Custom dinnerware'], 'stillpoint', 'ceramics', 'studio', photos.porcelain],
    ['Brush & Fern', 'Interior home painting and room repainting.',
      ['Room repainting', 'Cabinet painting'], 'katachi', 'spaces', 'studio', photos.paintedLiving],
    ['Radio Orchard', 'Vintage tube radio restoration.',
      ['Tube radio restoration', 'Dial repair'], 'feature', 'workshop', 'proof', photos.radioBench],
    ['Grove Ledger', 'Accounting and bookkeeping for local companies.',
      ['Monthly bookkeeping', 'Payroll reconciliation'], 'crosshaven', 'advisory', 'brief', photos.accounts],
    ['Tern Stock', 'An equipment rental business.',
      ['Rent packing dollies and ramps'], 'type', 'proof', 'proof', undefined],
  ];
  for (const [name, description, services, layout, reference, effect, photo] of cases) {
    const input = {name, description, services, city:'St. Augustine'};
    const site = await designWebsite('test', input, {start:'original', model:'irie-template', animation:2});
    assert.equal(site.example, undefined, name);
    assert.equal(site.generation.provider, 'irie', name);
    assert.equal(site.generation.layout, layout, name);
    assert.equal(site.design.presentation.reference, reference, name);
    assert.equal(getPresentation(site).key, effect, name);
    assert.equal(site.design.business.photo ?? undefined, photo, name);
    assert.deepEqual(templateIssues(site, layout, {...input,description:site.design.business.description}), [], name);
    const html = reviewHtml(editSite(site,editableSite(site)));
    assert.match(html, /data-composition="[^"]+"/, name);
    assert.doesNotMatch(html,/class="ir-presentation"/,name);
    assert.doesNotMatch(html, /should feel warm and tactile/, name);
  }
});

test('start from scratch preserves approved photos and skips sample artwork when custom media exists', async () => {
  const input = {name:'Ochre & Tide',description:'A pottery studio.',services:['Stoneware']};
  const photo = 'https://example.com/our-stoneware.webp';
  const options = {start:'original', model:'irie-template', animation:3};
  const approved = await designWebsite('test', {...input,photo,photoApproved:true}, options);
  assert.equal(approved.design.business.photo, photo);
  assert.notEqual(approved.design.templateArt,true);
  const custom = await designWebsite('test', input, {...options,hasCustomMedia:true});
  assert.equal(custom.design.business.photo,null);
  assert.notEqual(custom.design.templateArt,true);
});

test('scratch layouts give specific visitor tasks their own guide and chapter pictures', async () => {
  const cases = [
    ['cover', 'bat-watch', 'field-guide', 'Before the bats emerge', 'A company offering guided bat walks at dusk.',
      ['Twilight bat walks', 'Bat detector walks'], photos.batWalk, photos.batDetector],
    ['launch', 'dispatch', 'job-board', 'From pickup to drop-off', 'A cargo bike courier serving downtown.',
      ['Downtown document delivery', 'Retail parcel pickup'], photos.cargoBike, photos.cargoParcels],
    ['essence', 'pierogi', 'counter-menu', 'From the pierogi kitchen', 'A small kitchen making potato and sour cherry pierogi.',
      ['Potato pierogi', 'Sour cherry pierogi'], photos.pierogiPlate, photos.cherryPierogi],
    ['stillness', 'mediation', 'conversation', 'Before the first conversation', 'A family mediation practice.',
      ['Family mediation', 'Co-parent planning'], photos.mediationTable, photos.documents],
  ];
  for (const [layout, plan, composition, title, description, services, cover, scene] of cases) {
    const facts = {name:'Sample business', description, services};
    const site = await designWebsite('test', facts, {start:'original', model:'irie-template', animation:2});
    assert.equal(site.generation.layout, layout);
    assert.equal(getPresentation(site).plan.id, plan);
    assert.equal(getPresentation(site).plan.title, title);
    assert.equal(site.design.business.photo, cover);
    assert.deepEqual(templateIssues(site, layout, facts), []);
    const html = reviewHtml(site);
    assert(html.includes('data-composition="'+composition+'"'), plan);
    assert.doesNotMatch(html, /class="ir-presentation"/);
    assert(html.includes(fs.readFileSync(new URL('../public'+scene,import.meta.url)).toString('base64')), plan);
    await verifySource(reviewPage(site),html);
  }
});

test('the conversation layout gives each approved offering a Mia question', async () => {
  const site = await designWebsite('test', {
    name:'Sample', description:'A family mediation practice.', services:['Family mediation','Online mediation'],
  }, {start:'original', model:'irie-template', animation:2});
  const markup = renderToStaticMarkup(createElement(DesignedPage,{site,mia:'Mia'}));
  assert.match(markup, /data-mia-topic="Family mediation"/);
  assert.match(markup, /data-mia-topic="Online mediation"/);
  const edit = editableSite(site);
  edit.sections.find(section=>section.type==='services').hidden = true;
  edit.destination = 'auto';
  edit.presentation = {kit:'auto',video:'https://example.com/demo.mp4'};
  const edited = editSite(site,edit);
  const html = renderToStaticMarkup(createElement(DesignedPage,{site:edited,mia:'Mia'}));
  assert.doesNotMatch(html, /data-mia-topic="Family mediation"/);
  assert.match(html, /<video[^>]+src="https:\/\/example.com\/demo.mp4"/);
});

test('niche briefs keep the selected template and ground the guide in the business', async () => {
  const briefs = [
    ['open-road','Urban walking tours about historic alleys and old market buildings.',
      ['Storefront history walks','Market district walking tours'],'Walking tours','Plan your walking route',photos.darkWave],
    ['essence','A frozen pop cart offers melon, pineapple and strawberry.',
      ['Watermelon pops','Pineapple pops','Strawberry pops'],'Pop flavors','Choose a pop',photos.melonPop],
    ['fizz','A neighborhood refill shop sells laundry concentrate and soap.',
      ['Laundry concentrate refills','Dish soap refills','Hand wash refills'],'Refill counter','Plan your refill',undefined],
    ['mono','A tool library lends equipment for home repair.',
      ['Hand tool rentals','Tool orientation sessions','Equipment returns'],'Tool lending','Borrow and return a tool',undefined],
    ['optimus','A recording studio works on narrated books for independent authors.',
      ['Audiobook narration','Spoken-word editing'],'Audiobook services','From manuscript to master',photos.microphone],
  ];
  for (const [starter,description,services,heading,guide,photo] of briefs) {
    const facts={name:'Sample business',description,services};
    const site=await build(starter,facts);
    assert.equal(site.design.business.photo ?? undefined,photo,starter);
    assert.equal(site.sections.find(section=>section.type==='services').heading,heading,starter);
    assert.equal(site.sections.find(section=>section.type==='showcase').heading,guide,starter);
    const html=reviewHtml(site);
    assert.match(html, /class="work"[^>]+data-still="true"/);
    if(starter==='open-road') {
      assert.match(html,/<ol class="road-overview"/);
      assert.match(html,/href="#road-option-1"/);
      assert.doesNotMatch(html,/<figure class="road-photo"/);
    }
  }
});

test('scratch layouts use the approved niche guide to choose the composition and media', async () => {
  const cases = [
    ['Small-group historic walking tours through the old rail district.',
      ['Depot history walk', 'Brick Storefront Walk'], 'field-guide', 'Plan your walking route', null],
    ['A pedal-powered paleta cart serving small-batch fruit pops in Richmond.',
      ['Watermelon lime pops: a bright tart finish.', 'Pineapple ginger pops: a sharp ginger bite.', 'Strawberry basil pops'],
      'counter-menu', 'Choose a pop', photos.melonPop, photos.pineapplePop, photos.berryPop],
    ['Document transcription for maritime museums and family collections.',
      ['Harbor log transcription: searchable transcripts of handwritten daily logs.', 'Index of vessel names'],
      'workflow', 'Prepare a batch for transcription', photos.documents],
    ['An upholstery repair workshop for family furniture.',
      ['Seat webbing repair', 'Upholstery seam repair', 'Chair reupholstery'],
      'job-board', 'Prepare a piece for repair', photos.fabric],
    ['Astronomy club.',
      ['Telescope sessions', 'Constellation walks'], 'field-guide', 'Prepare for a night under the sky', photos.stars],
    ['A neighborhood refill shop.',
      ['Laundry concentrate refills', 'Dish soap refills'], 'counter-menu', 'Plan your refill', null],
    ['A tool library.',
      ['Hand tool rentals', 'Tool orientation'], 'job-board', 'Borrow and return a tool', null],
    ['A studio for narrated books.',
      ['Audiobook narration', 'Spoken-word editing'], 'workflow', 'From manuscript to master', photos.microphone],
    ['A shoe repair counter.',
      ['Boot resoling', 'Heel replacements'], 'job-board', 'Before you bring a pair in', null],
    ['Heat pump installations.',
      ['Heat pump installation', 'Site assessment'], 'job-board', 'Plan a home assessment', null],
  ];
  for (const [description,services,composition,title,cover,...pictures] of cases) {
    const facts={name:'Sample business',description,services};
    const site=await designWebsite('test',facts,{start:'original',model:'irie-template',animation:2});
    const work=site.sections.find(section=>section.type==='showcase');
    assert.equal(work.heading,title);
    assert.equal(site.design.business.photo,cover);
    assert.deepEqual(templateIssues(site,site.generation.layout,facts),[]);
    const html=renderToStaticMarkup(createElement(DesignedPage,{site,mia:'Mia'}));
    assert(html.includes('data-composition="'+composition+'"'),description);
    for (const picture of pictures) assert(html.includes(picture),description);
    if (composition==='counter-menu' && pictures.length) {
      assert.match(html,/data-mia-topic="Pineapple ginger pops"/);
      assert.match(html,/Pineapple ginger pops<\/figcaption>/);
    }
  }
});

test('scratch builds carry approved FAQs and process into the site and Mia', async () => {
  const facts=reviewWebsiteFacts({
    name:'Moth & Ink',description:'We repair and conserve rare books.',services:['Rare book conservation'],
    customerProcess:'Send photos | Include the cover and any loose pages.',
    customerQuestions:'Can I bring a damaged book? | Yes. Send photos before taking it in.',
  });
  const site=await designWebsite('test',facts,{start:'original',model:'irie-template',animation:2,booking:'https://book.example.com/'});
  assert.deepEqual(site.sections.find(s=>s.type==='steps').items,facts.customerProcess);
  assert.deepEqual(site.sections.find(s=>s.type==='faq').items,facts.customerQuestions);
  const profile=previewProfile({name:'Mia',role:'receptionist',appointments:'book'},site);
  assert.match(reply(profile,'Can I bring a damaged book?'),/Send photos/);
  assert.equal(profile.nextStep.destination.href,'https://book.example.com/');
  assert.match(reply(profile,'How do I book?'),/Continue on the business website/);
  const withoutLink=previewProfile(profile,{...site,booking:''});
  assert.match(reply(withoutLink,'How do I book?'),/Open the checklist/);
  assert(!canBook(withoutLink));
  assert(!canBook(profile));
});

test('the approved transport draft uses working ride tools and a canonical handoff', async () => {
  const input={name:'Irie Transportation',description:'Scheduled airport and cruise rides.',services:['Airport transfers','Hourly rides']};
  const site=await designWebsite('test',input,{start:'original',model:'irie-template',animation:2,booking:rideBooking});
  const legacy={...site,booking:'',design:{...site.design,destination:'link',link:rideBooking}};
  assert(hasRideJourney(legacy));
  assert.match(reviewHtml(legacy),/id="estimate"/);
  const plan=reviewPage(site);
  const html=reviewHtml(site);
  assert.match(html,/id="routes"/);
  assert.match(html,/id="fleet"/);
  assert.match(html,/id="estimate"/);
  assert.match(html,/id="reviews"/);
  assert.match(html,/data-estimate-total/);
  assert.match(html,/data:image\/webp;base64/);
  await verifySource(plan,html);
  const profile=previewProfile({name:'Mia',role:'receptionist',appointments:'book'},site);
  assert.equal(profile.bookingLink,rideBooking);
  assert.match(reply(profile,'Tell me about booking'),/Open Book Irie Rides/);
  assert.match(reply(profile,'Tell me about Kia Carnival'),/families/);
  assert(!canBook(profile));
  assert(!hasRideJourney({...site,booking:'https://other.example.com/'}));
  assert(!hasRideJourney({...site,design:{...site.design,business:{...site.design.business,name:'Other car service'}}}));
  assert.equal(rideEstimate({route:'SFB',direction:'return'},rideEstimateRules),110);
  assert.equal(rideEstimate({route:'hourly',hours:4},rideEstimateRules),400);
  assert.equal(rideEstimate({route:'PCV'},rideEstimateRules),null);
});
