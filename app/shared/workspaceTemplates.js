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
  folio: ['Jo Lane', 'A selection of recent work.', 'Independent designer working across print and digital products.', 'Identity|Editorial|Art direction', 'type'],
  hously: ['East House', 'Made for the way you live.', 'A residential design studio for renovations and small additions.', 'Planning|Interiors|Construction drawings', 'type'],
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
  folio: ['Selected work','tiles','gallery services about reviews'],
  hously: ['Services','rows','about gallery services faq'],
  hugo: ['Membership','tiles','services about reviews faq'],
  katachi: ['Featured collection','tiles','services gallery about'],
  mono: ['Models','numbered','services gallery about'],
  nexus: ['Features','tiles','services pricing about'],
  optimus: ['How it works','accordion','services about gallery'],
  spacex: ['Launch services','numbered','services gallery about'],
  stillness: ['Classes','rows','services steps gallery about reviews pricing faq'],
  stillpoint: ['Services','numbered','about services gallery'],
  terra: ['Conservation projects','accordion','services gallery about faq'],
};

const questions = {
  stillness:[
    ['Do I need experience?', 'No. We begin with a guided practice and leave time for questions.'],
    ['What should I bring?', 'Wear comfortable clothes. Chairs and cushions are available.'],
  ],
  hously:[['Where do you start?', 'We walk through your space and talk about the way you use each room.']],
  hugo:[['What should I bring to the first visit?', 'Bring vaccination records and your pet’s current medications.']],
  terra:[['Can I volunteer?', 'Our field team welcomes volunteers for local planting days.']],
};
const descriptions = {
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
  design: { catalog: id, catalogVersion: 2, layout: examples[id][4], type: /Georgia/.test(theme.display) ? 'serif' : 'sans',
    servicesLayout: profiles[id][1] },
}));

export function workspaceExample(starter) {
  const { id, label, design } = starter;
  const [name, headline, intro, list] = examples[id];
  const services = list.split('|');
  const gallery = siteImagesFor(id)?.gallery;
  const extras = [];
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
  const business = { name, city:'', phone:'', address:'', hours:'', services, photo:siteImagesFor(id)?.hero || '' };
  return {
    example:true, templateId:id, templateLabel:label, animation:2, brand:{name, city:'', phone:''},
    meta:{title:name, description:intro},
    design: { ...design, edition:'studio', headline, intro, business, action: id === 'bistro' ? 'Explore the menu' : id === 'stillness' ? 'Explore classes' : 'Learn more',
      ...(id === 'stillness' ? { kicker:'Meditation & breathwork',secondary:{label:'Read the FAQ',destination:'faq'} } : {}),
      ...(id === 'bistro' ? { kicker:'Burgers · Fries · Shakes',secondary:{label:'Our story',destination:'about'} } : {}),
      serviceDetails:services.map((name,i) => ({name, detail:descriptions[id]?.[i] || ''})) },
    sections:catalogSections(id, [
      ...extras,
      { type:'services', heading: profiles[id][0] },
      ...(gallery?.length ? [{ type:'gallery', heading:id === 'optimus' ? 'Selected work' : 'Gallery', photos:gallery }] : []),
      { type:'about', heading:'About ' + name, body:intro },
      ...(questions[id] ? [{ type:'faq', heading:id === 'stillness' ? 'Before your first class' : 'Questions',
        items:questions[id].map(([name, detail]) => ({name,detail})) }] : []),
    ]),
  };
}
