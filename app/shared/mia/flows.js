import {recordedAnswer,replyKey} from '../miaReplyLibrary.js';

// The caller owns the prompts and drafts. Only the caller can submit them.
export function interviewTurn(words,context){
  const {questions,index,answers,limit}=context;
  const current=questions[index];
  if(/^(?:please )?(?:repeat (?:that|the question)|say that again|could you repeat the question)[?.! ]*$/i.test(words))
    return {reply:current,context};
  if(/^(?:please )?(?:go back|go back one question|previous question)[?.! ]*$/i.test(words)){
    const back=Math.max(0,index-1);
    return {reply:questions[back],context:{...context,index:back}};
  }
  if(/^(?:please )?(?:skip this question|skip for now)[?.! ]*$/i.test(words)){
    const next=index+1;
    return {reply:questions[next] || 'Review everything on screen before sending.',
      context:{...context,index:next},done:next===questions.length};
  }
  const value=[answers[index].trim(),words].filter(Boolean).join(' ');
  const saved=answers.map((a,i)=>i===index?value:a);
  const over=value.length>limit;
  const next=over?index:index+1;
  const last=next===questions.length;
  const reply=over?'Please shorten this answer on screen before continuing.':
    last?'Thank you. Review your answers on screen before sending them.':
    'Got it. '+questions[next];
  return {reply,context:{...context,index:next,answers:saved},done:last || over};
}

// Recognition can substitute a single word ("play" for "clay"). A close
// phrase is permission to ask for confirmation, never permission to answer.
function suggest(profile,key){
  const words=key.split(' ');
  if(words.length<5 || words.length>30 || /\d/.test(key))return;
  const candidates=new Map();
  for(const row of profile.ownerReplies || []){
    for(const q of [row.question,...(row.aliases || [])]){
      const known=replyKey(q).split(' ');
      if(known.length!==words.length)continue;
      const changed=known.filter((word,i)=>word!==words[i]);
      if(changed.length!==1 || /\d/.test(q))continue;
      candidates.set(row.id,row);
      if(candidates.size>2)return [];
      break;
    }
  }
  return [...candidates.values()];
}

export function businessTurn(profile,words,prior){
  const key=replyKey(words);
  // Keep only a reference to the proposed wording. Verify it still belongs
  // to this business and still says the same thing on the next turn.
  if(prior?.choices && prior.business===profile.business){
    const picked=/^(?:the )?(?:first|first one|one|1)$/.test(key)?0:
      /^(?:the )?(?:second|second one|two|2)$/.test(key)?1:-1;
    if(picked!==-1){
      const row=profile.ownerReplies?.find(r=>r.id===prior.choices[picked]);
      if(row && row.question===prior.labels[picked])return {reply:row.text};
      return {reply:'Please ask your question again.'};
    }
  }
  if(prior?.pending && prior.business===profile.business){
    if(/^(yes|yes please|correct|thats right|right)$/.test(key)){
      const saved=profile.ownerReplies?.find(row=>row.id===prior.pending);
      if(saved && saved.question===prior.label)return {reply:saved.text};
      return {reply:'That answer has changed. Please ask the question again.'};
    }
    if(/^(no|no thanks|nope|thats wrong)$/.test(key))
      return {reply:'Could you ask that another way?'};
  }
  const result=recordedAnswer(profile,words,prior?.subject);
  if(result.unanswered && !result.choices){
    const guesses=suggest(profile,key) || [];
    if(guesses.length===2){
      const labels=guesses.map(q=>q.question);
      return {reply:'Which did you mean? First, '+labels[0]+' Second, '+labels[1]+' Say first or second.',
        context:{choices:guesses.map(q=>q.id),labels,business:profile.business}};
    }
    const [suggestion]=guesses;
    if(suggestion)return {reply:'Did you mean, '+suggestion.question,context:{pending:suggestion.id,label:suggestion.question,business:profile.business}};
  }
  return {reply:result.clarification || result.answer,context:{subject:result.subject}};
}
