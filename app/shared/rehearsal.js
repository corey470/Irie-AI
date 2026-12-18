export const appointmentModes = ['off', 'book', 'book-and-cancel'];

export function canBook(profile) {
  return profile.role === 'receptionist' && profile.appointments !== 'off';
}

export function canCancel(profile) {
  return canBook(profile) && profile.appointments === 'book-and-cancel';
}

// Owner rehearsal settings stay private. No transcript, provider or generated claims.
export function profileFor(project) {
  const saved = project.rehearsal || {};
  const business = project.business || {};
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

export function reply(p, question) {
  const q=question.toLowerCase();
  const unknown='I don’t have that information yet.';
  if (/\b(book|appointment|reserve|schedule|booking)\b/.test(q))
    return canBook(p) ? 'Choose a sample time below. This won’t reserve a real appointment.' : 'I can answer questions, but I don’t book visits.';
  if (/\b(hours|open|closed?|when)\b/.test(q)) return p.hours || unknown;
  if (/\b(where|address|located|location)\b/.test(q)) return p.location || unknown;
  if (/\b(notes?|policy|policies|know|prepare)\b/.test(q)) return p.note || unknown;
  if (/\b(services?|offers?|sell|menu|options|do you do)\b/.test(q))
    return p.services.split('\n').filter(Boolean).join(' · ') || p.description || unknown;
  if (/\b(about|business|company)\b/.test(q)) return p.description || p.business;
  const item=p.services.split('\n').find(line=>line.trim() && q.includes(line.split(':')[0].trim().toLowerCase()));
  return item || unknown;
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
