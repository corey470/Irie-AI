import {welcome,reply,serviceLabels} from './rehearsal.js';

// Only prompts the visitor can see. Never record an arbitrary visitor's message.
export function recordingLines(p) {
  if (p?.name?.trim().toLowerCase()!=='mia') return [];
  const lines=[];
  const add=(id,label,question)=>{
    const text=question ? reply(p,question) : welcome(p);
    if (!text || text==='I don’t have that information yet.' || lines.some(line=>line.text===text)) return;
    lines.push({id,label,question,text});
  };
  add('welcome','First greeting','');
  if (p.services) add('services','Services','Services');
  if (p.location) add('location','Location','Location');
  if (p.hours) add('hours','Hours','Hours');
  if (p.description) add('about','About the business','About');
  serviceLabels(p).slice(0,12).forEach((name,i)=>add('service-'+i,name,'Tell me about '+name));
  // A service card can have a separate editorial description. Give the owner
  // a price slot when that description differs from the quoted service line.
  serviceLabels(p).slice(0,12).forEach((name,i)=>{
    const service=pricedName(name);
    if (service) add('price-'+i,service+' price','How much is '+service+'?');
  });
  (p.topics || []).slice(0,16).forEach(({name},i)=>add('topic-'+i,name,'Tell me about '+name));
  if (p.bookingLink) add('booking','Booking','How do I book?');
  if (p.nextStep) add('next',p.nextStep.label,p.nextStep.label);
  return lines;
}

function pricedName(label) {
  return label.match(/^(.+?)(?:\s*[:–—-]\s*|\s+)(?:(?:starting (?:at|from)|from)\s+)?\$\s*\d/i)?.[1].trim();
}

// Reuse a reviewed price recording for natural questions, never calculate a
// new quote or guess at discounts, availability, durations or group totals.
function classRecording(profile,question) {
  const q=String(question).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const names=serviceLabels(profile).slice(0,12).map(pricedName);
  if (!names.some(name=>name && /\b(class|workshop|lesson|course)\b/i.test(name))) return;
  const tokens=q.replace(/\bglazing\b/g,'glaze').split(' ');
  const matches=names.flatMap((name,i)=>{
    const terms=name?.toLowerCase().match(/[\p{L}\p{N}]+/gu)?.filter(w=>!['private','class','lesson','workshop','pottery','course','group'].includes(w));
    return terms?.length && terms.every(term=>tokens.includes(term)) ? [i] : [];
  });
  if (matches.length===1) {
    const i=matches[0];
    return profile.recordings.find(c=>c.id==='price-'+i) || profile.recordings.find(c=>c.id==='service-'+i);
  }
  if (matches.length>1 || /^(?:what (?:classes|workshops|lessons)(?: do you (?:offer|have|teach))?|what are (?:your |the )?(?:class |workshop )?(?:prices|fees|rates|options)|(?:class |workshop )?(?:prices|pricing|classes|workshops|rates)|how much (?:are|do) (?:your |the )?(?:classes|workshops)(?: cost)?|how much (?:is|does) (?:a |the )?class(?: cost)?)$/.test(q))
    return profile.recordings.find(c=>c.id==='services');
}

// Match the final answer, including a typed question that resolves to the same facts.
export function recordedAnswer(p, question) {
  const script=p.scriptedResponse?.(question);
  const answer=reply(p,question);
  if (script) return {...script,answer:script.includeDetails && answer!=='I don’t have that information yet.'
    ? answer+' '+script.text : script.text};
  if (!p.recordings?.length) return {answer};
  const lines=recordingLines(p);
  // A service button asks for a description. A typed availability question for
  // that same service can return the shorter affirmative answer instead.
  const unsupported=/\b(discounts?|specials?|deals?|hours?|open|closed|cancel|book|available|availability|free|refunds?|how long|where|when|total|deposit|off|tax|cheaper|instead|not|extra|additional|coupons?|online)\b/.test(String(question).toLowerCase());
  if (unsupported && lines.some(line=>(line.id.startsWith('price-') || pricedName(line.label)) && line.text===answer))
    return {answer:'I don’t have that information yet.'};
  const approved=lines.find(line=>line.id!=='welcome' && line.text===answer) ||
    lines.find(line=>line.id.startsWith('service-') && reply(p,'Do you offer '+line.label+'?')===answer
      && answer.startsWith('Yes, '));
  const clip=approved && p.recordings.find(c=>c.id===approved.id);
  // A studio may record the workshop description but not a separate fare.
  const match=clip || (!unsupported && (answer==='I don’t have that information yet.' || approved?.id.startsWith('price-'))
    ? classRecording(p,question) : null);
  return match ? {answer:match.text,audio:match.audio} : {answer};
}

// Text and playback must agree even if an older recording is still cached.
export function greetingClip(profile) {
  const clip=profile?.intro || profile?.recordings?.find(line=>line.id==='welcome');
  return profile?.greeting && clip?.text!==profile.greeting ? undefined : clip;
}
