import { editorialTemplates } from './catalogOpenings.js';
import { TEMPLATES } from './templates.js';
import { siteImagesFor } from './siteImages.js';

// Demo content lives only in example drafts. A client build uses approved facts.
const examples = {
  auralink: ['Relay', 'Your team’s questions, answered.', 'Search project files and shared notes from one place.', 'File search|Team spaces|Integrations', 'split'],
  bistro: ['Hot Plate', 'Fresh off the griddle.', 'A neighborhood counter for smashed burgers and hand-cut fries.', 'House smash|Mushroom melt|Crispy fries', 'split'],
  crosshaven: ['North Point', 'A longer view of growth.', 'Advisory for founders preparing to sell or expand.', 'Strategy|Succession|Acquisitions', 'type'],
  encore: ['Elena Park', 'At the piano.', 'A new recital program of nocturnes and études.', 'Recitals|Chamber music|Master classes', 'type'],
  essence: ['Linden', 'An evening at Linden.', 'A seasonal tasting menu built around the day’s harvest.', 'Tasting menu|Wine pairings|Private dining', 'cover'],
  fizz: ['Pulse', 'Bright citrus. Cold cans.', 'Sparkling fruit drinks with a sharp finish.', 'Lemon lime|Ruby grapefruit|Blood orange', 'split'],
  folio: ['Jo Lane', 'Ink, paper & pixels.', 'I’m Jo, an independent designer of books, brands and digital products.', 'Identity|Editorial design|Art direction', 'type'],
  hously: ['East House', 'New life for old homes.', 'A residential design studio for renovations and small additions.', 'Planning|Interiors|Construction drawings', 'type'],
  hugo: ['Willow Vet', 'Care for your companions.', 'Routine visits and preventive care for cats and dogs.', 'Wellness visits|Vaccinations|Nutrition', 'type'],
  katachi: ['Forma', 'A quieter room.', 'Furniture in natural materials for living and working.', 'Seating|Tables|Storage', 'cover'],
  mono: ['Mono', 'A home in the landscape.', 'Modular homes for small sites and open country.', 'Cabin|Courtyard|Studio', 'poster'],
  nexus: ['Nexus', 'Follow every release.', 'A shared view of deployments and service health.', 'Monitoring|Alerts|Release notes', 'type'],
  optimus: ['Studio Wave', 'Give your website a voice.', 'We build sites that answer visitor questions and help people book.', 'Site design|Voice agents|Scheduling', 'type'],
  spacex: ['Farline Orbital', 'From payload to orbit.', 'Launch planning and mission support for satellite teams.', 'Planning|Integration|Operations', 'cover'],
  stillness: ['Stillness', 'Take a moment to breathe.', 'Guided meditations and small-group breathing classes.', 'Group meditation|Breathing class', 'cover'],
  stillpoint: ['Stillpoint', 'Light, space and proportion.', 'Interior architecture for homes and studios.', 'Residential design|Space planning|Materials', 'type'],
  terra: ['Terra', 'Keep forests standing.', 'Follow restoration projects across the watershed.', 'Field surveys|Tree planting|Habitat mapping', 'cover'],
};

// Each family uses the same sections in the editor, the live preview and HTML.
// Only reviewed source material is eligible when the owner replaces an example.
const profiles = {
  auralink: ['Features','tiles','about services reviews'],
  bistro: ['On the menu','tiles','services about gallery'],
  crosshaven: ['Investment approach','numbered','about services gallery'],
  encore: ['Performances','rows','about services gallery'],
  essence: ['An evening at Linden','accordion','about services gallery'],
  fizz: ['Flavours','tiles','services about gallery'],
  folio: ['Studio services','tiles','gallery services about reviews'],
  hously: ['Services','rows','about gallery services faq'],
  hugo: ['Care services','tiles','services about reviews faq'],
  katachi: ['Featured collection','tiles','gallery services about'],
  mono: ['Models','numbered','gallery services about'],
  nexus: ['Features','tiles','services pricing about'],
  optimus: ['How it works','accordion','gallery services about'],
  spacex: ['Launch services','numbered','services gallery about'],
  stillness: ['Classes','rows','steps services gallery about reviews pricing faq'],
  stillpoint: ['Services','numbered','about services gallery'],
  terra: ['Conservation projects','accordion','services about gallery faq'],
};

const questions = {
  auralink:[
    ['Where did an answer come from?', 'Open the source under an answer to read the original passage in the project file.'],
    ['Can I narrow a search?', 'Choose a team space before asking a question to search only that project.'],
  ],
  crosshaven:[
    ['What should we bring to the first meeting?', 'Bring your ownership timeline and the questions your partners disagree on. We can start there.'],
    ['Do we need a buyer in mind?', 'No. We can compare staying independent, transferring ownership internally and selling to a third party.'],
  ],
  stillness:[
    ['Do I need experience?', 'No. We begin with a guided practice and leave time for questions.'],
    ['What should I bring?', 'Wear comfortable clothes. Chairs and cushions are available.'],
  ],
  hously:[['Where do you start?', 'We walk through your space and talk about the way you use each room.']],
  hugo:[['What should I bring to the first visit?', 'Bring vaccination records and your pet’s current medications.']],
  terra:[['Can I volunteer?', 'Our field team welcomes volunteers for local planting days.']],
};
const descriptions = {
   fizz:['Lime zest and a sharp lemon finish.','Tart and dry with a hint of pink peel.','Rich orange with a berry finish.'],
   folio:['Wordmarks, packaging and guidelines for using them.','Book covers, page grids and print production.','Visual concepts for campaigns and exhibitions.'],
   hugo:['A nose-to-tail exam and time for your questions.','A schedule based on your pet’s age and routine.','Talk through meals, portions and changes in appetite.'],
   auralink:['Find a decision in a document, even if you forgot its name.','Keep each project’s notes and questions together.','See which passage supports each answer.'],
   hously:['Compare plans for the rooms you already have.','Choose the lighting, finishes and built-in storage.','Give the builder a plan with dimensions and materials.'],
   nexus:['Check the status of each service.','See what changed before an incident.','Trace a fix back to its deployment.'],
   stillpoint:['Shape the plan around natural light.','Make room for movement between spaces.','Compare finishes in the light of the room.'],
   encore:['An evening of Chopin and Debussy.','Piano trios and a program for cello and piano.','Individual sessions for advanced students.'],
   crosshaven:['Compare expansion with a sale.','Plan how leadership will change hands.','Assess a potential purchase against your growth plans.'],
   mono:['One compact room opens onto the site.','Two wings shelter a private outdoor room.','A separate workspace for a garden or small lot.'],
   spacex:['Match payload requirements with an available launch window.','Check fit and interfaces before the payload handoff.','Coordinate ground teams through the launch sequence.'],
   katachi:['Lounge chairs and soft sofas','Dining and occasional tables','Low cabinets and shelving'],

  stillness:['Settle in together for a guided seated practice. Beginners are welcome.','Practice a slower rhythm with a teacher who guides each exercise.'],
  bistro:['Two thin patties, onions and sharp cheddar on a toasted roll.','Griddled mushrooms, smoked cheese and pickled shallots.','Skin-on potatoes, sea salt and a side of house sauce.'],
  essence:['A walk through the garden, from spring peas to mint ice.','A different glass for each course.','A table for your party in the library.'],
  optimus:['Choose the questions your site should answer.','Give visitors a way to ask by voice or text.','Set up an appointment calendar and test the handoff.'],
  terra:['Map existing growth and mark erosion along the river.','Restore canopy cover using native trees.','Trace the corridors animals use between forest patches.'],
};

export function catalogSections(id, sections, { assets = [], reviews = [] } = {}, photo) {
  const order = profiles[id][2].split(' ');
  const blocks = new Map(sections.map(s => [s.type, s]));
  const photos = assets.filter(a => a.kind === 'image' && ['place','project'].includes(a.content)
    && a.url !== photo && /^https:\/\//i.test(a.url)).map(a => a.url).slice(0,5);
  if (photos.length && order.includes('gallery')) blocks.set('gallery',{type:'gallery',heading:'Gallery',photos});
  if (reviews.length && order.includes('reviews')) blocks.set('reviews',{type:'reviews',heading:'Reviews',
    items:reviews.filter(r => r.quote).slice(0,6).map(({quote,author}) => ({quote,author}))});
  return [...new Set([...order,...blocks.keys()])].map(key => blocks.get(key)).filter(Boolean);
}

export const WORKSPACE_TEMPLATES = TEMPLATES.map(({ id, label, tagline, theme }) => ({
  id, label, detail: tagline, hasSampleDraft: true,
  design: { catalog: id, catalogVersion: editorialTemplates.includes(id)?3:2, layout: examples[id][4], type: /Georgia/.test(theme.display) ? 'serif' : 'sans',
    servicesLayout: profiles[id][1] },
}));

const demoAbout={
   auralink:'Ask about a decision and follow the answer back to the project file or meeting note.',
   bistro:'The first patties hit the griddle at lunch. We cut the potatoes here and cook every burger to order.',
   crosshaven:'We start with the decision facing your company, then compare the timelines and tradeoffs of each option.',
   encore:'Elena pairs Chopin nocturnes with études by Debussy for an evening that moves from dusk to daybreak.',
   essence:'The kitchen builds the evening around one ingredient from the garden. Each course brings out a different side of it.',
   fizz:'Choose a single flavour or mix a case. Serve cold, straight from the can or over ice.',
   folio:'I work with small teams on the first pieces people see, from a book cover to a product launch.',
   hously:'Our first visit begins with a walk through your home. Show us what works, what gets in the way and what you want to keep.',
   hugo:'Bring your pet’s records and a list of questions. We’ll plan the next visit around their age, routine and health.',
   nexus:'Trace an alert back to the release that triggered it and see which services changed.',
   stillpoint:'We study where light falls throughout the day before drawing the first floor plan.',
   mono:'Start with the site plan. Place the living space toward the view and keep the service wall compact.',
   spacex:'A single mission team coordinates the payload handoff, integration review and launch countdown.',
   katachi:'Our collection starts with the way a chair feels at the end of a long day. We pair sculpted upholstery with quiet wood finishes.',
   optimus:'Bring the questions your callers ask most often. We turn them into a working conversation and test the booking handoff with you.',
   terra:'Restoration starts at the riverbank. Field teams map habitat, plant native trees and return to track new growth.',
   stillness:'Take a seat, find a comfortable position and follow your teacher’s voice. You can pause at any time.'

};
// Keep the complete collection available in Settings, but avoid repeating the
// showcase in the gallery immediately below it.
const galleryDefaults={
  mono:[2,3],katachi:[2,4],essence:[3,4],stillness:[0,4],spacex:[1,3],
  terra:[0],optimus:[0],bistro:[3],
};
const demoGallery={bistro:'From the grill',essence:'Behind the pass',hously:'Selected homes',stillpoint:'Rooms in color',mono:'Drawing archive',katachi:'The seating edit',spacex:'Launch archive',optimus:'Featured site',terra:'Field journal',stillness:'In practice'};
const demoActions={
  auralink:'Explore features',crosshaven:'See our approach',encore:'View performances',
  essence:'Explore the menu',fizz:'See flavours',folio:'View selected work',hously:'Explore services',
  hugo:'Explore care',nexus:'Compare plans',stillpoint:'Explore services',
  mono:'View models',terra:'Explore projects',katachi:'View collection',spacex:'Explore launch services',stillness:'Explore classes',optimus:'How it works',bistro:'Explore the menu'};

export function workspaceExample(starter) {
  const { id, label, design } = starter;
  const [name, headline, intro, list] = examples[id];
  const services = list.split('|');
  const gallery = id === 'fizz' ? [] : siteImagesFor(id)?.gallery;
  const extras = [];
  if (id === 'auralink') extras.push({type:'pricing', heading:'Choose a workspace',items:[
    {name:'Personal',detail:'Free for one person',annual:'Free for one person'},
    {name:'Team',detail:'$12 per seat monthly',annual:'$120 per seat yearly'},
    {name:'Studio',detail:'$24 per seat monthly',annual:'$240 per seat yearly'},
  ]});
  const journeys = {
    crosshaven:['Working together',[
      ['Set the horizon','Choose a date for the next ownership decision.'],
      ['Compare paths','Map the people, timing and funding each path needs.'],
      ['Name the next move','Leave with one decision and the person responsible for it.'],
    ]],
    encore:['Dusk to daybreak',[
      ['Opening','Chopin · Nocturne in E-flat major, Op. 9 No. 2'],
      ['After dark','Chopin · Nocturne in C minor, Op. 48 No. 1'],
      ['Finale','Debussy · Étude pour les arpèges composés'],
    ]],
    hugo:['Your first visit',[
      ['Before you arrive','Tell us your pet’s name, age and what you’d like us to check.'],
      ['At the clinic','Meet the care team and walk us through a typical day at home.'],
      ['Back at home','Take a written visit summary and notes for your next checkup.'],
    ]],
  };
  if (journeys[id]) {
    const [heading,items]=journeys[id];
    extras.push({type:'steps',heading,items:items.map(([name,detail])=>({name,detail}))});
  }
  if (id === 'stillness') {
    extras.push({type:'steps', heading:'Your first visit', items:[
      {name:'Choose a class',detail:'Pick a guided group or a breathing session.'},
      {name:'Get comfortable',detail:'Find a seat on a cushion or chair.'},
      {name:'Follow along',detail:'Let your teacher set the pace.'},
      {name:'Take a moment',detail:'Stay for questions before you go.'},
    ]});
    extras.push({type:'pricing',heading:'Practice plans',hidden:true,items:[
      {name:'Weekly',detail:'$40 per month',annual:'$408 per year'},
      {name:'Unlimited',detail:'$80 per month',annual:'$816 per year'}]});
  }
  if (id === 'nexus') extras.push({type:'pricing',heading:'Choose a plan',items:[
    {name:'Starter',detail:'Free',annual:'Free'},
    {name:'Studio',detail:'$20 per month',annual:'$192 per year'},
    {name:'Team',detail:'$50 per month',annual:'$480 per year'},
  ]});
  const business = { name, city:'', phone:'', address:'', hours:'', services, photo:siteImagesFor(id)?.example || siteImagesFor(id)?.hero || '' };
  return {
    example:true, templateId:id, templateLabel:label, animation:2, brand:{name, city:'', phone:''},
    meta:{title:name, description:intro},
    design: { ...design, ...(business.photo && design.layout === 'type' ? {layout:'split'} : {}),
      edition:'studio', headline, intro, business, action: demoActions[id] || 'Learn more',
      ...(id==='auralink'?{secondary:{label:'Compare plans',destination:'pricing'}}:{}),
      ...(id==='encore'?{secondary:{label:'Recital program',destination:'steps'}}:{}),
      ...(id==='hously'?{secondary:{label:'Selected homes',destination:'showcase'}}:{}),
      ...(id==='katachi'?{destination:'gallery'}:id==='nexus'?{destination:'pricing'}:{}),
      ...(id === 'stillness' ? { kicker:'Meditation & breathwork',secondary:{label:'Read the FAQ',destination:'faq'} } : {}),
      ...(id === 'bistro' ? { kicker:'Burgers · Fries · Shakes',secondary:{label:'Our story',destination:'about'} } : {}),
      serviceDetails:services.map((name,i) => ({name, detail:descriptions[id]?.[i] || ''})) },
    sections:catalogSections(id, [
      ...extras,
      { type:'services', heading: profiles[id][0] },
      ...(gallery?.length ? [{ type:'gallery', heading:demoGallery[id] || 'Gallery', photos:gallery, ...(galleryDefaults[id]?{order:galleryDefaults[id]}:{}),
        ...(['hously','stillpoint'].includes(id)?{hidden:true}:{}) }] : []),
      { type:'about', heading:'About ' + name, body:demoAbout[id] || intro },
      ...(questions[id] ? [{ type:'faq', heading:id === 'stillness' ? 'Before your first class' : 'Questions',
        items:questions[id].map(([name, detail]) => ({name,detail})) }] : []),
    ]),
  };
}
