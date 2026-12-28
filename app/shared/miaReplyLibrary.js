import {welcome,reply,serviceLabels,callIntent} from './rehearsal.js';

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
  for (const {id,question,text} of p.ownerReplies || [])
    lines.push({id,label:question,question,text});
  return lines;
}

function pricedName(label) {
  return label.match(/^(.+?)(?:\s*[:–—-]\s*|\s+)(?:(?:starting (?:at|from)|from)\s+)?\$\s*\d/i)?.[1].trim();
}

const unknown='I don’t have that information yet.';
const normalize=text=>String(text).toLowerCase().replace(/['’]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();

const subjectFor=label=>normalize(pricedName(label) || label);

// Index public phrases by the offering they describe. Common words are not
// evidence for choosing between two offerings with the same category.
const filler=new Set('a an and or the by on in of for to at is are it that this those its my me i we our your you yours should would shall might do does can could may will did have has had what whats how where when which who please hi hey hello so then ok okay also about tell more like try want need interested first per person'.split(' '));
function terms(text) {
  return normalize(text).split(' ').filter(w=>w && !filler.has(w)).map(w=>w
    .replace(/ies$/,'y').replace(/sses$/,'ss').replace(/([^s])s$/,'$1')
    .replace(/(\w{3,})ing$/,'$1').replace(/(\w{3,})e$/,'$1'));
}
const has=(set,values)=>values.some(t=>set.has(t));
const categories=new Set(terms('class workshop lesson course service option private group session package'));
const eventWords=/\b(?:birthday|celebration|private (?:group|event)|party|parties)\b/;
const priceQuestion=/\b(how much|what (?:would|will|do|should) i pay|how expensive|prices?|pricing|costs?|fees?|rates?|charge[sd]?|pay for|run me|whats that run|whats that worth|budget for|what do i owe|set me back|will it run|much would|much will|much to|how pricey)\b/;
const inclusionQuestion=/\b(include[ds]?|including|comes? with|what do i get|covered|provided|supplied|part of (?:it|that|the price)|get with|does that cover|what do you supply|do you supply)\b/;
const restriction=/\b(discounts?|specials?|deals?|available|availability|free|refunds?|how long|duration|cancellation|rescheduling|shipping|delivery|refund|(?:two|three|four|five|six|seven|eight|nine|ten) (?:people|guests|friends)|when is|total|deposit|off|tax|cheaper|instead|not|extra|additional|coupons?|online|age|kids?|children|bring|parking|pets?|allergies|how many|how soon|sold out|slots?|spots?|tomorrow|tonight|next week|how old|walk ins?|cancellations?|gift cards?|\d+ (?:people|guests|friends)|for \d+|for (?:two|three|four|five|six|seven|eight|nine|ten)|per group)\b/;

function menu(p) {
  const items=serviceLabels(p).map((label,i)=>{
    const subject=subjectFor(label);
    const detail=p.details?.find(row=>normalize(row.name)===normalize(label) || normalize(row.name)===subject)?.detail;
    return {label,subject,id:'service-'+i,keys:new Set(terms(subject)),aliases:new Set(),
      facts:new Set(terms([label,detail].filter(Boolean).join(' ')))};
  });
  // Learn short forms from the owner's descriptions. Require one named
  // offering per clause. Shared words can never break a tie.
  for (const clause of String(p.description || '').split(/[,.!?;]|\b(?:or|and)\b/i)) {
    const words=terms(clause);
    const named=items.filter(item=>has(item.keys,words));
    if (named.length===1) for (const word of words) named[0].aliases.add(word);
  }
  return items;
}

// Use an FAQ only if its subject is supported. An unrelated question about
// the same service must not turn into a quote or a policy statement.
function topicFor(p,words,subject) {
  const candidates=(p.topics || []).flatMap((topic,i)=>{
    const keys=terms(topic.name);
    const focus=terms(subject || '');
    const rest=keys.filter(k=>!focus.includes(k));
    if (!topic.text || !keys.length || !rest.length) return [];
    const n=keys.filter(k=>words.includes(k) || focus.includes(k)).length;
    if (!rest.some(k=>words.includes(k)) || n<keys.length) return [];
    return [{id:'topic-'+i,score:n,answer:topic.text}];
  }).sort((a,b)=>b.score-a.score);
  if (candidates.length && candidates[0].score!==candidates[1]?.score) return candidates[0];
}

function visitorIntent(p,q,previous) {
  const items=menu(p);
  const words=terms(q);
  const price=priceQuestion.test(q);
  const included=inclusionQuestion.test(q);
  const hours=/\b(hours|open|closed?|what (?:days?|time) (?:can i|do you)|when can i (?:visit|come|stop|swing|drop)|weekends?|saturday|sunday|monday|tuesday|wednesday|thursday|friday)\b/.test(q);
  const location=/\b(address|located|location|directions|where (?:are you|can i find|is your|is the|do i go)|how (?:do|can) i get (?:there|to you))\b/.test(q);
  if (/\b(book|booking|reserve|schedule|appointment|cancel|message|quote|estimate)\b/.test(q)) return;
  const prior=items.find(item=>item.subject===previous);
  const explicit=items.filter(item=>item.subject && (' '+q+' ').includes(' '+item.subject+' '));
  const named=items.filter(item=>has(item.keys,words));
  const specific=named.filter(item=>words.some(k=>item.keys.has(k) && !categories.has(k)));
  const choices=explicit.length && specific.every(item=>explicit.includes(item)) ? explicit : specific;
  const references=items.filter(item=>has(item.aliases,words) || (eventWords.test(q) && eventWords.test(item.subject)));
  if (!choices.length) choices.push(...references);
  else if (references.some(ref=>!choices.includes(ref) && words.some(k=>ref.aliases.has(k) && !choices.some(c=>c.keys.has(k)))))
    return {id:'services'};
  if (!choices.length && (included || price || /\b(which one|one with|one that|option with)\b/.test(q)))
    choices.push(...items.filter(item=>words.some(w=>item.facts.has(w) &&
      !categories.has(w) && !/^(from|up|includ|including|one|with)$/.test(w))));
  if (!choices.length && /^(?:and|what about|how about|tell me about|how much for) (?:a |the )?\w+$/.test(q)) choices.push(...named);
  const short=q.replace(/^(?:and|so|ok|okay|then) /,'').replace(/ please$/,'');
  const follow=(/\b(that|it|this one|that one|those|the same)\b/.test(q) &&
    (included || price || /\b(details|more|information|involve|explain)\b/.test(q))) ||
    /^(?:how much|what(?:s| is) (?:the )?(?:price|cost|included)|what do i get|tell me more|more details|whats covered|how much again|whats the fee|what does it come with)$/.test(short);
  const item=choices.length===1 ? choices[0] : (!choices.length && follow ? prior : null);
  const topicSubject=item || (!choices.length && prior);
  const topic=topicFor(p,words,topicSubject?.subject);
  if (topic && !price && !included && choices.length<=1) {
    const refersToPrior=topicSubject && has(topicSubject.keys,terms(p.topics[topic.id.slice(6)].name));
    return {...topic,subject:refersToPrior ? topicSubject.subject : undefined};
  }
  if (restriction.test(q)) return {answer:unknown};
  if (hours || location) {
    if (price || included || choices.length || (hours && location)) return {answer:unknown};
    return {id:hours?'hours':'location'};
  }
  if (/\b(when|where)\b/.test(q)) return {answer:unknown};
  const beginner=/\b(beginners?|new to this|first timers?|never (?:done this|tried|touched|used)|no experience|just starting out)\b/.test(q);
  if (beginner && !price && !included && /\b(beginners?|first timers?|no experience|newcomers?)\b/i.test(p.description || ''))
    return {id:'about'};
  if (choices.length>1) return {id:'services',choices:choices.map(row=>row.label)};
  if (!item && price && !follow && !/^how much (?:are|do|is|does) (?:your |the |a )?(?:class(?:es)?|workshops?|lessons?)(?: cost)?$/.test(q)
      && !/^(?:what (?:are )?(?:your |the )?(?:class |workshop |lesson )?(?:prices|rates|fees)|what do you (?:guys )?charge|pricing|prices|fees|rates)$/.test(q))
    return {answer:unknown};
  if (item) {
    const {id,subject,label}=item;
    if (included && !/\b(includ\w*|comes with|provided)\b/i.test(label)) return {answer:unknown};
    if (included && !/^(?:(?:and|so|ok|okay|then) )?(?:what|whats|which|does it|does that|tell me|is that)\b/.test(q) &&
        !words.some(w=>item.facts.has(w) && !item.keys.has(w) && !/^(includ|with|one|from)$/.test(w)))
      return {answer:unknown};
    if (price && !pricedName(label)) return {answer:unknown};
    return {id,quote:(price || included) && pricedName(label) ? label : undefined,subject};
  }
  if (!items.length) return;
  if (included && follow) return {answer:'Which service do you mean? '+items.map(item=>item.label).join(' · ')};
  if (price && !follow) return {id:'services'};
  if (included) return {answer:unknown};
  if (follow || beginner || /\b(what (?:do you|can i) (?:guys )?(?:offer|teach|do|try|choose from)$|what are (?:my|your|the) options|what kind of (?:classes|workshops|services) do you (?:have|offer)|what do you (?:guys )?charge|how much does it cost$|what have you got|what can i make)\b/.test(q)
      || /^(?:what |which )?(?:are |do )?(?:your |the |a )?(?:class |workshop |lesson |course )?(?:prices|fees|rates|options|pricing|classes|workshops|lessons|courses)(?: do you (?:offer|have|teach))?$/.test(q)
      || /^how much (?:are|do|is|does) (?:your |the |a )?(?:class(?:es)?|workshops?|lessons?)(?: cost)?$/.test(q))
    return {id:'services'};
}

// Only the owner's reviewed wording is used for matching. Preserve numbers,
// negation and qualifiers. Do not match an unrelated question by one keyword.
export function replyKey(q) {
  return normalize(q).replace(/^(?:hi |hey |hello |please |can you tell me |could you tell me )+/, '').replace(/ please$/,'').trim();
}

// These three fixed questions use the same offline narrator as the reply
// library. No visitor message goes into speech synthesis.
const clarificationPrompts={
  choose:'Which service do you mean?',
  price:'Which service would you like a price for?',
  rephrase:'I don’t have that information yet. Could you tell me a little more?',
};

export function conversationReply(profile,question,previous) {
  const result=recordedAnswer(profile,question,previous);
  if (!result.clarification || !profile.recordings?.length) return result;
  const slot=result.options ? (priceQuestion.test(normalize(question)) ? 'price' : 'choose') : 'rephrase';
  return {...result,answer:clarificationPrompts[slot],audio:'/audio/mia/'+slot+'.mp3',clarification:undefined};
}

// Exact reviewed alternatives only. Keep qualifiers, quantities and negation.
export function matchingReply(rows,key) {
  if (!key) return;
  return rows?.find(row=>replyKey(row.question)===key || row.aliases?.some(q=>replyKey(q)===key));
}

// A reviewed, specific question can correct an inferred service match.
// Keep structured actions, core facts and explicit menu prompts authoritative.
export function teachable(p,question){
  const key=replyKey(question);
  if (!key || p.ride || p.scriptedResponse || callIntent(key) ||
      /\b(book|booking|reserve|schedule|appointment|cancel|message|quote|estimate|hours|address|location)\b/.test(key))
    return false;
  if (['about','services','where are you','where is the office'].includes(key)) return false;
  const subject=key.replace(/^tell me about /,'');
  if (serviceLabels(p).some(label=>replyKey(label)===subject || replyKey(pricedName(label) || '')===subject)) return false;
  if (p.topics?.some(topic=>replyKey(topic.name)===subject)) return false;
  return !recordingLines({...p,ownerReplies:[]}).some(line=>replyKey(line.question)===key);
}

export function recordedAnswer(p,question,previous) {
  const result=lookup(p,question,previous);
  if (p.ride || p.scriptedResponse || p.name?.trim().toLowerCase()!=='mia') return result;
  if (p.ownerReplies?.length) {
    const key=replyKey(question);
    const approved=matchingReply(p.ownerReplies,key);
    if (approved && teachable(p,question)) {
      const clip=p.recordings?.find(row=>row.id===approved.id);
      return {answer:clip?.text || approved.text,audio:clip?.audio};
    }
  }
  const labels=result.choices || serviceLabels(p);
  const price=priceQuestion.test(normalize(question));
  const general=result.answer===reply(p,'Services') ||
    p.recordings?.some(row=>row.id==='services' && row.audio && row.audio===result.audio);
  if (labels.length>1 && (result.choices || /^which service/i.test(result.answer) || (price && general && !result.subject))) {
    const prompt=price ? 'Which service would you like a price for?' : 'Which service do you mean?';
    return {...result,clarification:prompt,options:labels.slice(0,6),unanswered:true};
  }
  if (result.answer!==unknown) return result;
  const prompt=labels.length ? 'Could you say a little more or name the service you’re asking about?' : 'Could you ask that another way?';
  return {...result,clarification:prompt,unanswered:true};
}

// Match the final answer, including a typed question that resolves to the same facts.
function lookup(p, question, previous) {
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
  const subject=service ? subjectFor(serviceLabels(p)[service[1]]) : undefined;
  const fallback=direct ? {answer:direct.text,audio:direct.audio,subject} : {answer,subject};
  if (p.ride || (approved && (question===approved.question || approved.id.startsWith('topic-'))) ||
      (answer!==unknown && !approved) || approved?.id==='next' || approved?.id==='booking') return fallback;
  const intent=visitorIntent(p,normalize(question),previous);
  if (!intent) return fallback;
  if (!intent.id) return intent;
  const ids=intent.quote ? [intent.id.replace('service-', 'price-'),intent.id] : [intent.id];
  for (const id of ids) {
    const clip=recordings.find(c=>c.id===id && lines.some(line=>line.id===id));
    if (clip) return {answer:clip.text,audio:clip.audio,subject:intent.subject,choices:intent.choices};
  }
  const line=lines.find(line=>ids.includes(line.id));
  const fact={hours:p.hours,location:p.location,about:p.description,services:serviceLabels(p).join(' · ')}[intent.id];
  return {answer:intent.answer || intent.quote || line?.text || fact || unknown,subject:intent.subject,choices:intent.choices};
}

// Text and playback must agree even if an older recording is still cached.
export function greetingClip(profile) {
  const clip=profile?.intro || profile?.recordings?.find(line=>line.id==='welcome');
  return profile?.greeting && clip?.text!==profile.greeting ? undefined : clip;
}
