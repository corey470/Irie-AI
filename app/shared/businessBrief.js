// Local and deliberately conservative. Keep prose intact for the page even
// when we can't infer a useful list. The customer can correct the list.
const clean = text => text.trim().replace(/\s+/g,' ');
const lead = /\b(?:playing(?= (?:weddings|concerts|gigs|festivals|events|second lines)\b)|performing at|serving|offering|offers?|providing|provides?|speciali[sz](?:es?|ing) in|featuring|features(?: include)?|selling|sells?|including|includes?|(?:we|i) (?:also )?(?:serve|make|build|design|teach|host|bake|do|create|run(?! (?:a|an|the) )|carry|service|restore|refurbish|repair|deliver|supply|fix|install|sell|prepare|perform|rent(?: out)?|plan|clean|train)|(?:help|helps) [^.!?\n]{1,65}? with|our (?:services|menu|specialties|products) (?:are|includes?)|(?:menu|services|products|options):)\s+/i;
const negative = /\b(?:no|not|never|without|don[’']t|doesn[’']t|except|excluding)\b/i;
const plain = /^(?:we|i|our|my|this|it|a|an|the|located|based|open|call|contact|visit|come|book now|from|join|find|at|for|in|you|with)\b|\b(?:is|are|was|has|helps?|serves|located|based|brings|works?|runs|sells|creates|makes|open daily)\b/i;
const pair = /^(?:fish and chips|mac and cheese|bed and breakfast|hair and makeup|black and white|arts and crafts|salt and pepper|food and drink|research and development|rock and roll|bread and butter|design and build)$/i;
const splitList = text => text.split(/\s*[,;•\n]\s*/).flatMap((item,i,all)=>{
  item=item.replace(/^(?:and|or|plus|also)\s+/i,'').replace(/^(?:[-*]|\d+[.)])\s+/,'');
  if(pair.test(item) || i<all.length-1 || /[:—]/.test(item))return [item];
  const pieces=item.split(/\s+(?:and|or)\s+/i);
  if(pieces.length>2 && pair.test(pieces.slice(0,2).join(' and ')))return [pieces.slice(0,2).join(' and '),...pieces.slice(2)];
  return pieces;
});

// Keep explicit site directions out of customer-facing prose and image matching.
export function websiteDescription(text = '') {
  const direction = /^(?:(?:design|style|tone|palette|colors?|layout|motion|typography|fonts?|images?)\s*(?::|—)|(?:please\s+)?(?:make|design|build|style)\s+(?:me\s+)?(?:the|a|an|this|my|our)\s+(?:new\s+)?(?:website|site|page)\b|(?:the|this|my|our)\s+(?:website|site|page)\s+(?:should|needs? to|must)\b|(?:use|choose)\s+[^.!?]*\b(?:colou?rs?|palette|fonts?|typography|layout|animations?)\b)/i;
  return text.split(/\n+|(?<=[.!?])(?<!\bSt\.)(?<!\bDr\.)\s+(?=[A-Z])/)
    .map(line => line.trim()).filter(line => line && !direction.test(line)).join('\n');
}

export function businessBrief(raw) {
  const text = raw.trim().replace(/\r/g,'');
  const services = [];
  const seen = new Set();
  let prose = false;
  const lines=text.split(/\n+|(?<=[.!?])(?<!\bSt\.)(?<!\bDr\.)\s+(?=[A-Z])/);
  const paragraph=lines.length>1 && !text.includes('\n');
  let context='';
  // A labeled service list outranks verbs in introductory prose. Preserve
  // subsequent bullet lines and keep the entire story for the About section.
  const explicit=/^(?:our )?(?:menu|services|products|specialties|offerings|options|flavou?rs|varieties|features|collection|work|treatments)(?:\s+(?:are|includes?)\b|\s*:)/i;
  // Prefer a concrete enumeration over a single introductory verb like
  // "we build" or "we specialize in". Keep separate lists and bullet points.
  const choices=/^choose(?: from)?\s+(?=.+(?:,|\sor\s))/i;
  const actions=/^(?:we|i) help [^,.!?]{1,45}?\s+(?=(?:write|choose|plan|set up|prepare|compare|find|create|file)\b[^.!?]*,)/i;
  const direct=/^(?:we|i|our [a-z]+) (?:also )?(?:offers?|provides?|sells?|hosts?|runs?|teaches|teach|carries|carry|serves?)\s+/i;
  let start=lines.findIndex(line=>explicit.test(line.trim()));
  if(start<0 && paragraph){
    const list=lines.findIndex(s=>(direct.test(s) || choices.test(s) || actions.test(s)) && /,|\s(?:and|or)\s/i.test(s));
    if(list>0 && !lines.slice(0,list).some(s=>lead.test(s) && /,/.test(s)))start=list;
  }
  if(start>0)prose=true;
  for(const line of lines.slice(Math.max(0,start))) {
    const sentence=line.trim().replace(/[.!?]+$/,'');
    const choice=choices.exec(sentence);
    if(!choice && /^(?:we|i) run (?:a|an|the) /i.test(sentence) && !lead.test(sentence)){
      prose=true;
      continue;
    }
    const match=explicit.exec(sentence) || choice || actions.exec(sentence) || lead.exec(sentence);
    const prefix=match?sentence.slice(0,match.index):'';
    if(paragraph || match || plain.test(sentence) || negative.test(sentence) || sentence.length>100 && !sentence.includes(','))prose=true;
    if(!match && /\b(?:can|specialize|delivers|founded|since|where|while)\b/i.test(sentence)){
      prose=true;
      continue;
    }
    if(negative.test(prefix) || !match && (paragraph || plain.test(sentence) || negative.test(sentence)))continue;
    let list=match?sentence.slice(match.index+match[0].length):sentence;
    // A location after "serving" is not a list of services.
    const next=lead.exec(list);
    if(next && /serving/i.test(match?.[0]))list=list.slice(next.index+next[0].length);
    list=list.split(/\s+(?:but|and we|and our|so that|as well as our team|and are based)\b/i)[0];
    if(match && /\bserving\b/i.test(match[0]) && /,\s*[A-Z]{2}$/.test(list))continue;
    const qualifier=list.match(/\s+(?:for|during|throughout|across|every|on)\s+((?:(?:weekend|weekday|sunday|saturday|daily)\s+)?(?:brunch|lunch|dinner|breakfast|weekends?|weekdays?)|(?:our )?(?:local )?(?:teams|families|small businesses|homeowners|clients|kids|adults|couples|businesses|students|beginners|startups)(?:\s+in .+)?)$/i);
    if(qualifier && (match || list.includes(','))) {
      context ||= qualifier[1];
      list=list.slice(0,qualifier.index);
      prose=true;
    }
    for(const part of splitList(list)) {
      const name=clean(choice ? part.trim().replace(/^(?:a|an)\s+/i,'') : part);
      if(negative.test(name) || /^(?:for|with|in|from|at|on|to)\b/i.test(name))break;
      if(!name || (!match && plain.test(name)) || name.length>100 || name.split(' ').length>10 || /(?:https?:|www\.|@|[<>]|\d{3}[-. ]\d{3})/i.test(name)) {
        if(name)prose=true;
        continue;
      }
      const key=name.toLowerCase();
      if(!seen.has(key))services.push(name);
      seen.add(key);
    }
  }
  return {description:prose || !services.length ? clean(text) : '',services,context};
}
