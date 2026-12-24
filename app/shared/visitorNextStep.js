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

export function visitorNextStep(site) {
  if (site?.example || site?.generation?.model !== 'GetDesign layout' || !site.design) return null;
  const business = site.design.business || {};
  const visible = (site.sections || []).filter(section => !section.hidden);
  const hasServices = visible.some(section => section.type === 'services');
  const guide = visible.find(section => section.type === 'showcase');
  const ownSteps = visible.find(section => section.type === 'steps')?.items || [];
  const reference = site.design.presentation?.reference;
  const type = Object.hasOwn(relatedJourneys,reference) ? relatedJourneys[reference] : reference;
  const journey = Object.hasOwn(journeys,type) ? journeys[type] : {
    label: 'Plan your next step',
    intro: hasServices ? 'Choose the option that fits and gather what you’ll need to get started.'
      : 'Review the business details and decide what you’d like to ask or arrange.',
    checklist: ownSteps.length ? ownSteps.slice(0,4).map(step => step.name)
      : [hasServices ? 'Choose the service you’re interested in' : 'Make a note of what you’d like to ask',
        'Gather any details the business will need from you'],
  };
  return {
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
  const label = action.label.toLowerCase();
  return question === label || question === 'tell me about '+label ||
    /\b(?:next step|how do i (?:book|start|get started|reserve|schedule|request)|get started|book(?:ing)?|reserve|schedule|availability|appointment|request|sign up|plan)\b/.test(question) ||
    (/^(?:how|where|what should|i (?:want|need|would like))/.test(question) && Boolean(action.intent?.test(question)));
}

export function nextStepReply(action) {
  const guidance = action.checklist.map(step => step.replace(/[.!?]+$/,'')+'.').join(' ');
  const hours = action.facts.find(fact => fact.label==='Hours')?.value;
  return guidance+(hours ? ' Hours: '+hours+'.' : '')+' '+(action.destination
    ? 'Use “'+action.destination.label+'” when you’re ready.'
    : 'Open the checklist to prepare. Confirm arrangements with the business.');
}
