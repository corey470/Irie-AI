import { hasRideJourney, rideBooking, rideFleet, rideQuestions } from './rideJourneyData.js';
import { visitorNextStep, asksForNextStep, nextStepReply } from './visitorNextStep.js';
export const appointmentModes = ['off', 'book', 'book-and-cancel'];

export function canBook(profile) {
  return profile.role === 'receptionist' && profile.appointments !== 'off' && !profile.bookingLink && !profile.nextStep;
}

export function canCancel(profile) {
  return canBook(profile) && profile.appointments === 'book-and-cancel';
}

// Owner rehearsal settings stay private. No transcript, provider or generated claims.
export function profileFor(project) {
  const saved = project.rehearsal || {};
  const business = project.linkedAgent?.business || project.business || {};
  return {
    role: saved.role === 'assistant' ? 'assistant' : 'receptionist',
    name: saved.name || project.agent?.persona || 'Mia',
    greeting: saved.greeting || '',
    tone: saved.tone || 'Warm',
    appointments: saved.appointments || 'book',
    transferTarget: saved.transferTarget || '',
    takeMessages: saved.takeMessages === true,
    note: saved.note || '',
    business: business.name || project.name || '',
    description: business.description || '',
    services: (Array.isArray(business.services) ? business.services.filter(s=>typeof s==='string') : []).join('\n'),
    location: business.address || business.city || '',
    hours: business.hoursText || '',
  };
}

export function cleanProfile(input, standalone) {
  const fields = {name:50, greeting:240, note:500, transferTarget:80};
  if (standalone) Object.assign(fields,{business:100,description:450,services:1250,location:150,hours:200});
  if (!['receptionist','assistant'].includes(input?.role) || !['Warm','Direct','Formal'].includes(input.tone)) return null;
  const appointments = input.appointments ?? 'book';
  if (!appointmentModes.includes(appointments)) return null;
  const takeMessages = input.takeMessages ?? false;
  if (typeof takeMessages !== 'boolean') return null;
  const profile = {role:input.role,tone:input.tone,appointments,takeMessages};
  for (const [key,max] of Object.entries(fields)) {
    const value = input[key] ?? '';
    if (typeof value !== 'string' || value.length>max) return null;
    profile[key]=value.trim();
  }
  if (!profile.name || (standalone && !profile.business)) return null;
  if (!standalone) return {profile};
  const {business,description,services,location,hours,...settings}=profile;
  const list=services.split('\n').map(s=>s.trim()).filter(Boolean);
  if (list.length>12 || list.some(s=>s.length>100)) return null;
  return {profile:settings,business:{name:business,description,services:list,city:location,hoursText:hours}};
}

export function callIntent(question) {
  if (/\b(?:leave|take)\s+(?:a|my)\s+message\b/i.test(question)) return 'message';
  if (/\b(?:transfer|connect)\s+(?:me|my call|this call)\b|\b(?:speak|talk)\s+(?:to|with)\s+(?:a\s+)?(?:person|human|someone|staff|the front desk)\b/i.test(question)) return 'transfer';
  return null;
}

export function welcome(p) {
  if (p.greeting) return p.greeting;
  const who = p.business || 'your business';
  if (p.tone === 'Direct') return who + ' · ' + p.name + ' here. What do you need?';
  if (p.tone === 'Formal') return 'Welcome to ' + who + '. My name is ' + p.name + '. How may I assist you?';
  return 'Hi, I’m ' + p.name + ' from ' + who + '! How can I help?';
}

const words = value => String(value || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();

// Only use the reviewed ride destination, never arbitrary links in visitor notes.
export function rideHandoff(profile) {
  if (profile.bookingLink || !/^irie transportation$/i.test(profile.business?.trim())) return profile;
  const destination=rideBooking.replace(/^https:\/\//,'');
  const mentioned=(profile.description || '').split(/\s+/).some(word=>
    word.replace(/^https:\/\//i,'').replace(/[.!?,]$/,'')===destination);
  if (!mentioned) return profile;
  return {...profile,ride:true,bookingLink:rideBooking};
}

export function previewProfile(profile, site) {
  if (!site) return profile;
  const visible = (site.sections || []).filter(section=>!section.hidden);
  const topics = visible.filter(section=>['showcase','faq','steps'].includes(section.type)).flatMap(section=>section.items || [])
    .filter(item=>item.name && (item.story || item.detail))
    .map(item=>({name:item.name, text:(item.story || item.detail).replace(/\|/g,' · ')}));
  const ride=hasRideJourney(site);
  const nextStep = !ride && visitorNextStep(site);
  const requestedLink=site.design?.destination==='link' ? site.design.link : site.booking;
  let bookingLink;
  if (!nextStep && site.generation?.model==='GetDesign layout' && requestedLink) {
    try {
      const url=new URL(requestedLink);
      if (url.protocol==='https:' && !url.username && !url.password) bookingLink=url.href;
    } catch { /* The approved site has no usable handoff. */ }
  }
  if (ride) topics.push(...rideFleet.map(({label,description})=>({name:label,text:description})),
    ...rideQuestions.map(({name,detail})=>({name,text:detail})));
  const details = visible.some(section=>section.type==='services') ? site.design?.serviceDetails || [] : [];
  // A shared site can answer from its visible copy. Keep private rehearsal notes out.
  const description=visible.find(s=>s.type==='about')?.body || profile.description;
  return {...profile,description,topics,details,...(nextStep?{nextStep}:{}),...(bookingLink?{bookingLink}:{}),...(ride?{bookingLink:rideBooking,ride}: {})};
}

export function serviceLabels(profile) {
  return String(profile.services || '').split('\n').map(line=>line.split(/:\s+|\s+[—–-]\s+/)[0].trim()).filter(Boolean);
}

// Only quote a single saved line. Keep qualifications such as "from" and ranges intact.
function listedPrice(profile, question) {
  const matches = [];
  for (const line of (profile.services || '').split('\n')) {
    const priced = line.trim().match(/^(.+?)(?:\s*[:–—-]\s*|\s+)(?:(?:starting (?:at|from)|from)\s+)?\$\s*\d/i);
    if (!priced) continue;
    const name = words(priced[1]);
    if (name && (' '+question+' ').includes(' '+name+' ')) matches.push(line.trim());
  }
  return matches.length === 1 ? matches[0] : null;
}

export function reply(p, question) {
  const q=words(question);
  const unknown='I don’t have that information yet.';
  const selectedService = (p.details || []).find(item=>item.detail && q==='tell me about '+words(item.name));
  if (selectedService) return selectedService.name+' — '+selectedService.detail;
  const topic = (p.topics || []).find(item=>q===words(item.name) || q==='tell me about '+words(item.name));
  if (topic?.text) return topic.text;
  if (/\b(hours|open|closed?)\b/.test(q)) return p.hours || 'Opening hours haven’t been added to this preview.';
  if (/\b(address|located|location)\b/.test(q) || /^(where are you|where is the office)\b/.test(q)) return p.location || unknown;
  if (p.bookingLink && /\b(book|request (?:a|my) ride|ride request|bookings?|reservation|reserve|schedule|appointment)\b/.test(q))
    return p.ride
      ? 'Open Book Irie Rides to share your pickup, destination and timing. The team will review your request and confirm the fare and vehicle in writing.'
      : 'Use the link below to continue with '+(p.business || 'the business')+'.';
  if (p.ride && /\b(fares?|prices?|pricing|costs?|quote|estimate|how much)\b/.test(q)) {
    const price=listedPrice(p,q);
    if (price && !/\b(discounts?|available|availability|how long|cancel|off|free)\b/.test(q)) return price;
    return 'The trip estimator shows starting fares. Send your route and pickup time through Book Irie Rides for a written quote.';
  }
  if (asksForNextStep(p.nextStep,q)) return nextStepReply(p.nextStep);
  if (/\b(prices?|pricing|costs?|fees?|how much)\b/.test(q) &&
      !/\b(discounts?|available|availability|appointments?|how long|book|reserve|schedule|cancel|off|free)\b/.test(q))
    return listedPrice(p,q) || unknown;
  if (/\b(price|prices|pricing|cost|costs|fees?|discounts?|available|availability|appointments? today|how long|how much)\b/.test(q)) return unknown;
  if (/\b(book|appointment|reserve|schedule|booking)\b/.test(q))
    return canBook(p) ? 'Choose a sample time below. This won’t reserve a real appointment.' : 'I can answer questions, but I don’t book visits.';
  const labels=serviceLabels(p);
  const priced = listedPrice(p,q);
  if (priced) return priced;
  const item=labels.find(label=>(' '+q+' ').includes(' '+words(label)+' '));
  if (item) {
    const detail=(p.details || []).find(entry=>words(entry.name)===words(item))?.detail;
    return detail ? item+' — '+detail : 'Yes, '+(p.business || 'this business')+' offers '+item.charAt(0).toLowerCase()+item.slice(1)+'.';
  }
  if (/\b(notes?|policy|policies|know|prepare)\b/.test(q)) return p.note || unknown;
  if (/^(services|options|menu)$|\bwhat (?:services|options)\b|\bwhat do you (?:offer|sell|do)\b/.test(q))
    return labels.join(' · ') || p.description || unknown;
  if (/\b(about|business|company)\b/.test(q) && (q==='about' || /\b(?:your business|the company|about you|about the business)\b/.test(q))) return p.description || p.business || unknown;
  return unknown;
}

// Only these fields can be included in a link after the owner reviews them.
// Never spread the project, its rehearsal, credentials or conversation history.
export function demoFor(p) {
  if (p.status!=='draft' || p.getDesign || !p.agent ||
      !(p.kind==='both' && p.site && !p.site.example || p.kind==='agent' && p.rehearsal)) return null;
  const {name,role,tone,appointments,business,services,hours,location}=profileFor(p);
  if (![name,role,tone,business,services,hours,location].every(v=>typeof v==='string')) return null;
  return {name,role,tone,appointments,business,services,hours,location};
}
