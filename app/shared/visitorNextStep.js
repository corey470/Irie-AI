export const nextStepId = 'next-step';

const journeys = {
  program: {
    label: 'Plan a performance',
    intro: 'Choose a show or workshop and gather the details the organizer will need.',
    checklist: ['Choose a show or workshop', 'Note the audience size and ages', 'Gather the venue details and a few possible dates'],
    intent: /\b(show|performance|workshop|venue|group|dates?)\b/,
  },
  workshop: {
    label: 'Prepare a repair request',
    intro: 'Gather enough detail for the workshop to assess the item and advise you on the next step.',
    checklist: ['Identify the make and model if you can', 'Describe the fault and when it first appeared', 'Have clear photos and any repair history handy'],
    intent: /\b(repair|restore|restoration|assessment|diagnostics?|drop off)\b/,
  },
  'bat-watch': {
    label: 'Plan a bat walk',
    intro: 'Pick a walk and review what you need to know before heading out.',
    checklist: ['Choose the walk that suits your group', 'Confirm the meeting point and walking distance', 'Check the weather and confirm the walk is going ahead'],
    intent: /\b(bat|walk|meeting point|weather|bring)\b/,
  },
  skywatching: {
    label: 'Plan a stargazing visit',
    intro: 'Pick a session and check the details before traveling to the observatory.',
    checklist: ['Choose a stargazing session', 'Confirm when and where to meet', 'Check weather and sky conditions before you travel'],
    intent: /\b(stargaz\w*|observatory|session|weather|telescope)\b/,
  },

  dispatch: {
    label: 'Prepare a pickup request',
    intro: 'Put the route and timing together before contacting dispatch.',
    checklist: ['Note the pickup and drop-off addresses', 'Describe what you’re sending', 'Note when it needs to arrive'],
  },
  service: {
    label: 'Prepare a service request',
    intro: 'Choose the work you need and gather details for the team.',
    checklist: ['Choose the work you need', 'Note the address and any access constraints', 'Gather photos and a preferred time frame'],
  },
  stays: {
    label: 'Plan a stay',
    intro: 'Compare the available lodging and gather your trip details.',
    checklist: ['Check the lodging options', 'Note your travel dates and group size', 'Confirm arrival details with the property'],
  },
  menu: {
    label: 'Plan what to order',
    intro: 'Check the selection, then confirm service details with the business.',
    checklist: ['Choose what you’d like from the menu', 'Check the listed hours', 'Ask about availability or dietary needs'],
  },
  visit: {
    label: 'Prepare for a first visit',
    intro: 'Review the available options and make a note of what you want to ask.',
    checklist: ['Choose the visit that fits your needs', 'Review the location and hours', 'Ask what you should bring'],
  },
  consultation: {
    label: 'Prepare for a consultation',
    intro: 'Organize the questions you want to discuss with the business.',
    checklist: ['Choose a service to ask about', 'Write down your goal and main questions', 'Ask what information to bring'],
  },
};

const relatedJourneys = {
  intake:'service', spaces:'service', field:'visit', 'walking-route':'visit',
  counter:'menu', food:'menu', pierogi:'menu',
  care:'visit', estate:'consultation', mediation:'consultation', advisory:'consultation',
};

function destination(site, business) {
  const { design } = site;
  const requested = design.destination === 'link' ? design.link : site.booking;
  if (requested && design.destination !== 'call') {
    try {
      const url = new URL(requested);
      if (url.protocol === 'https:' && !url.username && !url.password)
        return { href:url.href, label:design.destination === 'link' && design.action || 'Continue on the business website' };
    } catch { /* An unusable link falls back to the approved phone number. */ }
  }
  const number = (business.phone || '').replace(/[^+\d]/g, '');
  return /^\+?\d{5,}$/.test(number) ? { href:'tel:'+number, label:'Call '+(business.name || 'the business') } : null;
}

// The same business can use many layouts. Route by approved offerings first.
const businessGuides = [
  {
    match:/\b(?:screen[ -]?print(?:ing|ers?)?|gig posters?|tour (?:t-?)?shirts?|merch printing)\b/i,
    label:'Get a print quote', type:'estimate', intent:/\b(?:print|posters?|shirt|merch|artwork)\b/,
    intro:'Pick a print job. Have the quantity, artwork and deadline handy for a quote.',
    checklist:['Choose what to print','Note the quantity and sizes','Describe your artwork and when you need the order'],
    first:'What would you like printed?', second:'About how many do you need?',
    choices:['1–24','25–99','100 or more','Quantity undecided'],
    detail:'Quantity', finish:'Add sizes, artwork details and your deadline. The shop will need to confirm price and turnaround.',
  },
  {
    match:/\b(?:apiar(?:y|ies|ists?)|beekeep(?:ing|ers?)|swarm (?:rescue|removal)|hive relocation|honeybees?)\b/i,
    label:'Ask about a swarm or hive', type:'inquiry', intent:/\b(?:swarm|hive|bees?|pollinator)\b/,
    intro:'Tell us what you can see from a safe distance and where it is. Please leave the bees undisturbed.',
    checklist:['Choose the kind of help you need','Note the location from a safe distance','Include your neighborhood and when you first noticed the bees'],
    first:'What do you need help with?', second:'What can you see from a safe distance?',
    choices:['A cluster on a branch','Bees entering a wall','A visible hive','I’m not sure'],
    detail:'Observation', finish:'Stay back and leave the bees undisturbed. Include your neighborhood and when you first noticed them.',
  },
  {
    match:/\b(?:pottery|ceramics?|stoneware|glaze workshops?|kiln (?:hire|rental)|porcelain)\b/i,
    label:'Explore pottery and workshops',type:'inquiry',intent:/\b(?:pottery|ceramics?|stoneware|glaze|kiln|tableware)\b/,
    intro:'Choose a piece, a workshop or studio time and check the details with the studio.',
    checklist:['Pick a piece or studio activity','Note your preferred date or quantity','Ask the studio to confirm availability and pricing'],
    first:'What interests you at the studio?',
    second:'What would you like to check?',choices:['Pricing','Availability','Custom options'],
    detail:'Question',finish:'Include your preferred timing so the studio can check availability.',
  },
];

function businessJourney(business, visible) {
  const section=visible.find(s=>s.type==='services');
  if(!section)return null;
  const services=section.items;
  const offerings=(Array.isArray(services) && services.length ? services : Array.isArray(business.services) ? business.services : []).map(s=>typeof s==='string'?s:s?.name)
    .filter(s=>typeof s==='string' && s.trim()).map(s=>s.split(/:\s+|\s+[—–-]\s+/)[0].trim().slice(0,80)).slice(0,8);
  if (!offerings.length) return null;
  const guide=businessGuides.find(g=>g.match.test(offerings.join(' '))) ||
    businessGuides.find(g=>g.match.test(business.description || ''));
  if(!guide)return null;
  const {match,...action}=guide;
  return {...action,offerings:[...new Set(offerings)]};
}

export function guideTurn(action, offering) {
  if (!action?.offerings?.includes(offering)) return null;
  if (/\b(?:pollinators?|gardens?)\b/i.test(offering))
    return {second:'Where are you planting?',choices:['A balcony','A yard','A shared garden','Still planning'],
      detail:'Location type',finish:'Describe the sunlight and space available so the beekeeper can suggest suitable plants.'};
  if (/\b(?:workshops?|class(?:es)?|lessons?)\b/i.test(offering))
    return {second:'How many people are interested?',choices:['Just me','Two people','A group','Group size undecided'],
      detail:'Group size',finish:'Include a preferred date and any questions about the session. The team can confirm the details.'};
  if (/\b(?:tableware|stoneware|mugs?|plates?|bowls?)\b/i.test(offering))
    return {second:'How many pieces are you looking for?',choices:['One piece','A pair','A set','Still deciding'],
      detail:'Quantity',finish:'Tell the studio about the shape and glaze you like. The studio can confirm stock and pricing.'};
  if (/\bkiln\b/i.test(offering))
    return {second:'What kind of firing do you need?',choices:['Bisque','Glaze','I need advice'],
      detail:'Firing',finish:'Add your clay type, cone and preferred date so the studio can check the kiln schedule.'};
  return action;
}

export function startsGuide(action, value) {
  if(!action?.offerings)return false;
  const q=String(value || '').toLowerCase().trim().replace(/[?!.]+$/,'');
  return [action.label,'Tell me about '+action.label].some(label=>label.toLowerCase()===q) ||
    /^(?:how (?:do|can) i (?:get started|start|request|order|book|arrange)|what(?:’s| is) the next step|next step|start over)\b/.test(q) ||
    (/\b(?:can i|i need|i want|help me|how do i|how can i)\b/.test(q) && action.intent.test(q));
}

export function visitorNextStep(site) {
  if (site?.example || site?.generation?.model !== 'GetDesign layout' || !site.design) return null;
  const business = site.design.business || {};
  const visible = (site.sections || []).filter(section => !section.hidden);
  const hasServices = visible.some(section => section.type === 'services');
  const guide = visible.find(section => section.type === 'showcase');
  const ownSteps = visible.find(section => section.type === 'steps')?.items || [];
  const reference = site.design.presentation?.reference;
  const type = Object.hasOwn(relatedJourneys,reference) ? relatedJourneys[reference] : reference;
  const custom = businessJourney(business,visible);
  const journey = custom || (Object.hasOwn(journeys,type) ? journeys[type] : {
    label: 'Plan your next step',
    intro: hasServices ? 'Choose the option that fits and gather what you’ll need to get started.'
      : 'Review the business details and decide what you’d like to ask or arrange.',
    checklist: ownSteps.length ? ownSteps.slice(0,4).map(step => step.name)
      : [hasServices ? 'Choose the service you’re interested in' : 'Make a note of what you’d like to ask',
        'Gather any details the business will need from you'],
  });
  return {
    ...custom,
    label: journey.label,
    intro: journey.intro,
    checklist: journey.checklist,
    intent: journey.intent,
    facts: [
      ...(business.hours ? [{label:'Hours', value:business.hours}] : []),
      ...(business.address || business.city ? [{label:'Location', value:business.address || business.city}] : []),
    ],
    hasServices,
    guide: guide?.items?.length ? { href:'#showcase', label:guide.heading } : null,
    destination: destination(site,business),
  };
}

export function asksForNextStep(action, question) {
  if (!action) return false;
  if(startsGuide(action,question))return true;
  const label = action.label.toLowerCase();
  return question === label || question === 'tell me about '+label ||
    /\b(?:next step|how do i (?:book|start|get started|reserve|schedule|request)|get started|book(?:ing)?|reserve|schedule|availability|appointment|request|sign up|plan)\b/.test(question) ||
    (/^(?:how|where|what should|i (?:want|need|would like))/.test(question) && Boolean(action.intent?.test(question)));
}

export function nextStepReply(action) {
  if(action.offerings)return action.first;
  const guidance = action.checklist.map(step => step.replace(/[.!?]+$/,'')+'.').join(' ');
  const hours = action.facts.find(fact => fact.label==='Hours')?.value;
  return guidance+(hours ? ' Hours: '+hours+'.' : '')+' '+(action.destination
    ? 'Use “'+action.destination.label+'” when you’re ready.'
    : 'Open the checklist to prepare. Confirm arrangements with the business.');
}
