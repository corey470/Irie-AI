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
  (p.topics || []).slice(0,16).forEach(({name},i)=>add('topic-'+i,name,'Tell me about '+name));
  if (p.bookingLink) add('booking','Booking','How do I book?');
  if (p.nextStep) add('next',p.nextStep.label,p.nextStep.label);
  return lines;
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
  const approved=lines.find(line=>line.id!=='welcome' && line.text===answer) ||
    lines.find(line=>line.id.startsWith('service-') && reply(p,'Do you offer '+line.label+'?')===answer
      && answer.startsWith('Yes, '));
  const match=approved && p.recordings.find(clip=>clip.id===approved.id);
  return match ? {answer:match.text,audio:match.audio} : {answer};
}

// Text and playback must agree even if an older recording is still cached.
export function greetingClip(profile) {
  const clip=profile?.intro || profile?.recordings?.find(line=>line.id==='welcome');
  return profile?.greeting && clip?.text!==profile.greeting ? undefined : clip;
}
