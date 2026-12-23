const templates = 'https://getdesign.md/website-templates/';
const videos = 'https://getdesign.md/design-md-pro/video-templates/';

const patterns = [
  { id:'ceramics', matches:/\b(ceramics?|pottery|porcelain|stoneware|glaze workshops?|kiln rooms?)\b/i,
    template:'interior-studio-website-template', label:'Interior Studio', kit:'studio', title:'From the kiln',
    idea:'Lead with materials and finished pieces. Put the collection before the studio story.' },
  { id:'dispatch', matches:/\b(couriers?|cycle dispatch|parcel pickups?|cargo bike routes?|document deliver(?:y|ies))\b/i,
    template:'manufacturing-company-website-template', label:'Manufacturing Company', kit:'proof', title:'From pickup to drop-off',
    film:'editorial-task-focus-motion-graphic-template',
    idea:'Put the dispatch board up front. Expand each delivery type to show the requirements for that job.' },
  { id:'estate', matches:/\b(estate law|estate planning|estate plan reviews?|wills and trusts|probate|attorneys?|law practice)\b/i,
    template:'consulting-firm-website-template', label:'Consulting Firm', kit:'brief', title:'Start with a question',
    idea:'Give each service a clear starting question, with a short set of conversation topics.' },
  { id:'bat-watch', matches:/\b(?:bat walks?|bat watching|bat detector walks?|bat tours?)\b/i,
    template:'community-garden-website-template', label:'Community Garden', kit:'studio', title:'Before the bats emerge',
    idea:'A full-width scene leads into a field guide. Put walk choices and arrival information on the same route through the page.' },
  { id:'field', matches:/\b(wildlife observation|wildlife tours?|rain gardens?|drainage surveys?|native planting plans?)\b/i,
    template:'cabin-rental-website-template', label:'Cabin Rental', kit:'studio', title:'Plan your time outside',
    idea:'Build around the place. Pair a location-led opening with useful information for planning the visit or project.' },
  { id:'workshop', matches:/\b(tube radio|valve radios?|radio restoration|rare books?|book conservation|paper repair|gilded frame cleaning|archival backing|frame conservation)\b/i,
    template:'freelance-designer-website-template', label:'Freelance Designer', kit:'proof', title:'On the workbench',
    idea:'Lead with a close look at the material or object. Show services by the condition or work they address.' },
  { id:'service', matches:/\b(kitchen hood cleaning|exhaust fan degreasing|hood filters?|duct cleaning|custom fireplaces?|stone surround installation|hearth restoration)\b/i,
    template:'commercial-contractor-website-template', label:'Commercial Contractor', kit:'brief', title:'Plan the work',
    idea:'Lead with the job and the site requirements so a visitor knows what to describe before requesting service.' },
  { id:'mediation', matches:/\b(?:family mediation|co-parent planning|online mediation|workplace mediation)\b/i,
    template:'therapy-practice-website-template', label:'Therapy Practice', kit:'brief', title:'Before the first conversation',
    idea:'Give visitors a quiet place to choose a conversation, then show how they can prepare.' },
  { id:'pierogi', matches:/\b(?:pierogi|dumpling kitchen)\b/i,
    template:'bakery-website-template', label:'Bakery', kit:'studio', title:'From the pierogi kitchen',
    idea:'Treat the home page as a printed counter menu. Put the named fillings and pickup details first.' },
  { id:'visit', matches:/\b(reformer pilates|mat pilates|bouldering|climbing coaching)\b/i,
    template:'therapy-practice-website-template', label:'Therapy Practice', kit:'brief', title:'Prepare for your first session',
    idea:'Put session choices and what to bring ahead of company history.' },
  { id:'menu', matches:/\b(oyster suppers?|lobster dinners?|seafood chowder|kombucha)\b/i,
    template:'coffee-shop-website-template', label:'Coffee Shop', kit:'studio', title:'Explore the selection',
    idea:'Show what is actually made and served. Give each named item its own space and matching detail.' },
  { id:'care', matches:/\b(physiotherapy|dentistry|dental|therapy|clinics?|counsel(?:ing|ling)|patient care)\b/i,
    template:'therapy-practice-website-template', label:'Therapy Practice', kit:'brief', title:'Before your first visit',
    idea:'Put care options and visit preparation ahead of the practice story.' },
  { id:'food', matches:/\b(caf[eé]s?|coffee|espressos?|bakery|pastr(?:y|ies)|roasters?|brunch)\b/i,
    template:'coffee-shop-website-template', label:'Coffee Shop', kit:'studio', title:'On the counter',
    idea:'Lead with the selection and its details. Keep directions and service hours easy to find.' },
  { id:'exhibit', matches:/\b(?:branding (?:studio|agency)|(?:hotel )?brand identity|guest stationery|interior studio|photography|photographer|stained glass|art commissions?)\b/i,
    template:'interior-studio-website-template', label:'Interior Studio', kit:'studio', title:'Look through the work',
    idea:'Let the work carry the page. Use an open index to lead visitors into the relevant example or service.' },
  { id:'program', matches:/\b(?:brass band|puppet theater|comedy club|rehearsals?|recitals?|live performances?|concerts?|book fair|workshops?)\b/i,
    template:'event-conference-website-template', label:'Event Conference', kit:'proof', title:'Choose an event',
    idea:'Structure the page as a program with a way to explore events and ask how to attend.' },
  { id:'spaces', matches:/\b(interior (?:painting|design)|furniture|architects?|room repainting|cabinet paint)\b/i,
    template:'interior-studio-website-template', label:'Interior Studio', kit:'studio', title:'Inside the work',
    idea:'Lead with the finished space. Follow with material, color and service choices.' },
  { id:'stays', matches:/\b(cabin rentals?|cabins?|lodges?|hotels?|guesthouses?|guest room stays?|weekend stays?)\b/i,
    template:'cabin-rental-website-template', label:'Cabin Rental', kit:'studio', title:'Picture your stay',
    idea:'Use a photo-led introduction. Surface arrival details and help visitors compare the available options.' },
  { id:'software', matches:/\b(software|saas|monitoring platform|automation platform|dashboard|api integration)\b/i,
    template:'project-management-saas-website-template', label:'Project Management SaaS', kit:'proof', title:'See it in use',
    film:'editorial-task-focus-motion-graphic-template',
    idea:'Put the workflow before company copy. Show the visitor’s task, the handoff and the result.' },
  { id:'advisory', matches:/\b(consult(?:ant|ing)|advisory|insurance|accountants?|accounting|bookkeeping|tax planning)\b/i,
    template:'consulting-firm-website-template', label:'Consulting Firm', kit:'brief', title:'What to bring to the table',
    idea:'Use a question-led introduction, with named practices and a useful next step.' },
];

const defaults = {
  studio:{id:'studio',template:'interior-studio-website-template',label:'Interior Studio',kit:'studio',title:'See the details',
    idea:'Introduce the work with a photo or material detail, then show the available options.'},
  brief:{id:'brief',template:'consulting-firm-website-template',label:'Consulting Firm',kit:'brief',title:'Find your starting point',
    idea:'Start with a clear visitor question. Group related choices so a new visitor knows what to ask about.'},
  proof:{id:'proof',template:'design-agency-website-template',label:'Design Agency',kit:'proof',title:'See how it works',
    idea:'Lead with useful examples, then show the service choices and a clear next action.'},
};

// These directions are selected by the same approved visitor guide used
// for copy and photography, including when none of the broad patterns fit.
const guidePlans = {
  'walking-route':{id:'walking-route',template:'community-garden-website-template',label:'Community Garden',kit:'studio',
    title:'Plan your walking route',idea:'Lead with the named walks and make the meeting and terrain details easy to find.'},
  'skywatching':{id:'skywatching',template:'cabin-rental-website-template',label:'Cabin Rental',kit:'studio',
    title:'Prepare for a night under the sky',idea:'Begin with the night sky, then guide visitors through sessions and arrival details.'},
  'counter':{id:'counter',template:'bakery-website-template',label:'Bakery',kit:'studio',
    title:'See what is at the counter',idea:'Use a printed counter menu with named products and photographs of the matching items.'},
  'handoff':{id:'handoff',template:'freelance-designer-website-template',label:'Freelance Designer',kit:'proof',
    title:'Plan the handoff',idea:'Pair the work with a clear order for supplying material, reviewing it and receiving the result.'},
  'intake':{id:'intake',template:'commercial-contractor-website-template',label:'Commercial Contractor',kit:'brief',
    title:'Choose the work',idea:'Show the named options and let visitors expand the details they need before getting in touch.'},
};

const compositions = {
  'walking-route':'field-guide', skywatching:'field-guide', counter:'counter-menu', handoff:'workflow', intake:'job-board',
  'bat-watch':'field-guide', field:'field-guide', stays:'field-guide',
  dispatch:'job-board', service:'job-board', workshop:'job-board',
  pierogi:'counter-menu', food:'counter-menu', menu:'counter-menu',
  mediation:'conversation', care:'conversation', estate:'conversation', advisory:'conversation', visit:'conversation', brief:'conversation',
  ceramics:'exhibit', spaces:'exhibit', exhibit:'exhibit', studio:'exhibit',
  software:'workflow', program:'program', proof:'service-index',
};

export function scratchComposition(site) {
  if (site?.example || site?.generation?.model !== 'GetDesign layout') return null;
  const direction = site.design?.direction;
  if (direction?.hero || direction?.services || direction?.type || direction?.palette || site.design?.special) return null;
  const id = site.design?.presentation?.reference;
  return Object.hasOwn(compositions,id) ? compositions[id] : null;
}

export const usesCatalogGuide = site => !site?.example && site?.generation?.model === 'Template layout';

export function getDesignBuildPlan(business = {}, defaultKit = 'proof', reference = '') {
  const positive = value => typeof value === 'string'
    ? value.replace(/\b(?:no|not|never|without|excluding|don[’']t|doesn[’']t)\b[^.!?;]*?(?=\bbut\b|[.!?;]|$)/gi,'') : '';
  const services = Array.isArray(business.services) ? business.services.map(positive).join(' ') : '';
  const description = positive(business.description);
  const plan = (Object.hasOwn(guidePlans,reference) ? guidePlans[reference] : null) || patterns.find(entry=>entry.id===reference) || Object.values(defaults).find(entry=>entry.id===reference) ||
    patterns.find(entry=>entry.matches.test(services)) ||
    patterns.find(entry=>entry.matches.test(description)) || defaults[defaultKit] || defaults.proof;
  return {
    id:plan.id, label:plan.label, kit:plan.kit, title:plan.title, idea:plan.idea, template:templates + plan.template,
    ...(plan.film ? {film:videos + plan.film} : {}),
    composition: Object.hasOwn(compositions,plan.id) ? compositions[plan.id] : null,
  };
}
