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

const unknown='I don’t have that information yet.';
const normalize=text=>String(text).toLowerCase().replace(/['’]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();

const subjectFor=label=>normalize(pricedName(label) || label);

// Match only subjects in this site's menu. A follow-up carries a service name,
// never a previous price, transcript or visitor input from another session.
function visitorIntent(p,q,previous) {
  const labels=serviceLabels(p);
  const names=labels.map(subjectFor);
  const classes=names.some(name=>/\b(class|workshop|lesson|course)\b/.test(name));
  const beginner=/\b(beginners?|new to this|first timers?|never (?:done this|tried|touched|used)|no experience|just starting out)\b/.test(q);
  const price=/\b(how much|what would i pay|whats the damage|price[s]?|pricing|costs?|fees?|rates?|charge|charges|pay for|how expensive)\b/.test(q);
  const included=/\b(include[ds]?|including|comes? with|what do i get|covered|provided|supplied)\b/.test(q);
  const hours=/\b(hours|open|closed?|what (?:days?|time) (?:can i|do you)|when can i (?:visit|come|stop|swing|drop)|weekends?|saturday|sunday|monday|tuesday|wednesday|thursday|friday)\b/.test(q);
  const location=/\b(address|located|location|directions|where (?:are you|can i find|is your|is the studio|do i go)|how (?:do|can) i get (?:there|to you))\b/.test(q);
  if (/\b(book|booking|reserve|schedule|appointment|cancel|message|quote|estimate)\b/.test(q)) return;
  if (/\b(discounts?|specials?|deals?|available|availability|free|refunds?|how long|duration|per group|sold separately|any room|walk ins?|how old|cancellations?|gift cards?|when is|total|deposit|off|tax|cheaper|instead|not|extra|additional|coupons?|online|age|kids?|children|bring|parking|pets?|allergies|how many|how soon|sold out|slots?|spots?|tomorrow|tonight|next week|\d+ (?:people|guests|friends)|for \d+)\b/.test(q))
    return {answer:unknown};
  if (hours && !price && !included && (!classes || !/\b(class|lesson|workshop|party|wheel|glaze)\b/.test(q)))
    return {id:'hours'};
  if (location && !price && !included) return {id:'location'};
  if (hours || location || /\b(when|where)\b/.test(q)) return;
  if (beginner && !price && !included && /\b(beginners?|first timers?|no experience|newcomers?)\b/i.test(p.description || ''))
    return {id:'about'};

  const pottery=names.some(name=>/\bpottery\b/.test(name)) || /\bpottery\b/i.test(p.business);
  let query=q.replace(/\bparties\b/g,'party').replace(/\bclasses\b/g,'class').replace(/\bworkshops\b/g,'workshop');
  if (pottery) query=query.replace(/\b(?:throw(?:ing)? (?:my |a |your |the )?(?:first )?(?:pot|clay|bowl)|wheel throwing|potters wheel)\b/g,'wheel')
    .replace(/\b(?:glazing|paint(?:ing)? (?:my |a |the )?bowl)\b/g,'glaze')
    .replace(/\b(?:private (?:event|group)|birthday|celebration)\b/g,'party');
  const tokens=new Set(query.split(' '));
  const matches=names.filter(name=>{
    const terms=name.split(' ').filter(term=>!['private','class','lesson','workshop','pottery','course','group'].includes(term));
    return terms.length && terms.every(term=>tokens.has(term));
  });
  if (matches.length>1) return {id:'services'};
  // Only narrow a short category reference if the category is unique.
  const category=query.match(/^(?:and|what about|tell me about) (?:the |a )?(workshop|lesson|class|course)(?: please)?$/)?.[1];
  if (!matches.length && category) {
    const options=names.filter(name=>name.split(' ').includes(category));
    if (options.length===1) matches.push(options[0]);
  }
  const followUp=/^(?:(?:and|so|ok|okay|then) )?(?:how much(?: is (?:it|that)| does (?:it|that) cost| for that)?|what(?:s| is) (?:the )?(?:price|cost|included)|what (?:does (?:that|it) (?:cost|include)|comes with (?:it|that)|do i get)|is (?:clay|firing|a bowl|that) included|tell me more)(?: please)?$/.test(q);
  const subject=matches[0] || (followUp && names.includes(previous) ? previous : undefined);
  if (subject) {
    const i=names.indexOf(subject);
    const label=labels[i];
    if (included && !/\b(includ\w*|comes with|provided)\b/i.test(label)) return {answer:unknown};
    return {id:'service-'+i,quote:(price || included) && pricedName(label) ? label : undefined,subject};
  }
  if (!labels.length) return;
  if (followUp && included) return {answer:'Which service do you mean? '+labels.join(' · ')};
  if (beginner && !price && !included) return {id:'services'};
  if (followUp || /\b(what (?:do you|can i) (?:guys )?(?:offer|teach|do|try|choose from)$|what are (?:my|your|the) options|what kind of (?:classes|workshops) do you (?:have|offer)|what classes do you (?:have|offer|teach)|what do you (?:guys )?charge|how much does it cost|what have you got)\b/.test(q)
      || (classes && (/^(?:(?:what|which) )?(?:(?:are|do) )?(?:(?:your|the|a) )?(?:class|workshop|lesson|course)? ?(?:prices|fees|rates|options|pricing|class|workshop|lesson|course)(?: do you (?:offer|have|teach))?$/.test(query)
        || /^how much (?:are|do|is|does) (?:your |the |a )?(?:class|workshop|lesson)(?: cost)?$/.test(query)
        || /\b(?:try pottery|learn pottery|classes do you have|what can i make)\b/.test(q))))
    return {id:'services'};
}

// Match the final answer, including a typed question that resolves to the same facts.
export function recordedAnswer(p, question, previous) {
  const script=p.scriptedResponse?.(question);
  const answer=reply(p,question);
  if (script) return {...script,answer:script.includeDetails && answer!=='I don’t have that information yet.'
    ? answer+' '+script.text : script.text};
  const recordings=p.recordings || [];
  const lines=recordingLines(p);
  // A service button asks for a description. A typed availability question for
  // that same service can return the shorter affirmative answer instead.
  const unsupported=/\b(discounts?|specials?|deals?|hours?|open|closed|cancel|book|available|availability|free|refunds?|how long|where|when|total|deposit|off|tax|cheaper|instead|not|extra|additional|coupons?|online)\b/.test(String(question).toLowerCase());
  if (unsupported && lines.some(line=>(line.id.startsWith('price-') || pricedName(line.label)) && line.text===answer))
    return {answer:'I don’t have that information yet.'};
  const approved=lines.find(line=>line.id!=='welcome' && line.text===answer) ||
    lines.find(line=>line.id.startsWith('service-') && reply(p,'Do you offer '+line.label+'?')===answer
      && answer.startsWith('Yes, '));
  const direct=approved && recordings.find(c=>c.id===approved.id);
  const service=approved?.id.match(/^(?:service|price)-(\d+)$/);
  const subject=service && subjectFor(serviceLabels(p)[service[1]]);
  if (direct && !service) return {answer:direct.text,audio:direct.audio};
  const fallback=direct ? {answer:direct.text,audio:direct.audio,subject} : {answer,subject};
  if (p.ride || (answer!==unknown && !service) || (service && question==='Tell me about '+approved.label)) return fallback;
  const intent=visitorIntent(p,normalize(question),previous);
  if (!intent || intent.answer) return intent || fallback;
  const ids=intent.quote ? [intent.id.replace('service-', 'price-'),intent.id] : [intent.id];
  for (const id of ids) {
    const clip=recordings.find(c=>c.id===id);
    if (clip) return {answer:clip.text,audio:clip.audio,subject:intent.subject};
  }
  const line=lines.find(line=>ids.includes(line.id));
  return {answer:intent.quote || line?.text || answer,subject:intent.subject};
}

// Text and playback must agree even if an older recording is still cached.
export function greetingClip(profile) {
  const clip=profile?.intro || profile?.recordings?.find(line=>line.id==='welcome');
  return profile?.greeting && clip?.text!==profile.greeting ? undefined : clip;
}
