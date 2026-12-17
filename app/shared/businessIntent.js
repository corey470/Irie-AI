// A visitor task is useful even without an industry match. Keep the owner's
// actual offer list and ask questions rather than guessing services or stock.
const tasks = [
  [/\b(?:repair\w*|servicing|we service|maintain|refurbish\w*|tune|we clean|i clean|restore|tune-ups?|fix|maintenance|cleaning|restoration|restoring)\b/i,
    'Services','Compare services','Request an estimate',[
      ['Condition','What needs attention?','Describe what changed and when you first noticed it.'],
      ['Scope','Help us assess the work','Have the size, materials or model handy. Ask whether a photo would help.'],
      ['Timing','Arrange service','Confirm the location, expected turnaround and what the estimate covers.']]],
  [/\b(?:workshops?|courses?|classes|lessons?|coaching|teach\w*|tutoring|training)\b/i,
    'Learning options','Compare options','Choose a class',[
      ['Level','Where to start','What have you tried before? Note one skill you want to learn.'],
      ['Format','How you learn','Ask about group size and how much practice the session includes.'],
      ['Materials','Before class','Find out what to bring and which materials are included.']]],
  [/\b(?:rentals?|rent|hire|lease|leasing)\b/i,
    'Rentals','Compare rentals','Plan your rental',[
      ['Dates','Availability','Check availability for your start and return dates.'],
      ['Fit','What you need','Describe how you plan to use it and confirm the size or capacity.'],
      ['Return','Handoff','Ask where to collect and return it, and what the rental includes.']]],
  [/\b(?:shop|store|handmade|handcrafted|goods|products?|custom|sell|orders?|made.to.order|we make)\b/i,
    'Collection','View collection','Choose a piece',[
      ['Use','How it fits','Where will you use it? Bring measurements or a reference if size matters.'],
      ['Details','Compare options','Ask which materials or finishes are available.'],
      ['Delivery','When you need it','Confirm lead time and collection or delivery options before ordering.']]],
  [/\b(?:volunteer\w*|community|nonprofit|donations?|charity)\b/i,
    'Programs','View programs','Get involved',[
      ['Interest','Pick a cause','Choose which part of the work you want to support.'],
      ['Time','Make a commitment','Ask which dates or ongoing roles fit your schedule.'],
      ['Join','First meeting','Confirm who to contact and where to meet.']]],
  [/\b(?:appointments?|bookings?|consultations?|treatments?|sessions?|clinic)\b/i,
    'Appointments','Explore options','Prepare for a visit',[
      ['Purpose','Your goal','What would you like to get out of your visit?'],
      ['Timing','Choose a time','Check how long to allow and whether to arrive early.'],
      ['Preparation','Before you arrive','Ask what to bring and whether anything needs to be arranged ahead.']]],
  [/\b(?:events?|shows?|tickets?|concerts?|festivals?|performances?)\b/i,
    'Events','Browse events','Plan your visit',[
      ['Program','Choose a date','Compare dates and check who the event is for.'],
      ['Entry','Getting in','Ask how to reserve a place and when doors open.'],
      ['Arrival','Get there','Confirm directions and accessibility before setting out.']]],
];
export function visitorTask(text,services){
  // Prefer the business action over a later use case ("rentals for events").
  const matched=tasks.map(row=>({row,at:text.search(row[0])})).filter(x=>x.at>=0)
    .sort((a,b)=>a.at-b.at)[0]?.row;
  if(matched)return matched;
  const names=services.map(s=>s.split(/:| — /)[0].trim()).filter(s=>s && s.length<=32);
  const options=[
    ['Scope','What’s included','Ask which parts of the work are included and what you need to provide.'],
    ['Timing','Check availability','Share the date you have in mind and ask how much time to allow.'],
    ['Cost','Get a quote','Ask what affects the total and when you can expect an estimate.'],
  ];
  return [null,'What we offer','View options',names.length>1?'Compare options':'Before you inquire',
    options.map(([label,detail,story],i)=>names[i] ?
      [names[i][0].toUpperCase()+names[i].slice(1),detail,story] : [label,detail,story])];
}

// Collect evidence across fields. A word like “classes” or “studio” alone is
// not enough to infer yoga or graphic design. Longer phrases carry more weight.
const weak=/^(?:citrus|studio|design|classes|hardware|agent|performance|reading|festivals?|events?|clinic|cleanings?|tasting|travel|flavou?rs?|retreats?|sessions?|tours?|storage|restoration|homes?|illustration|print|planning|haircuts?|photography|drinks?|planting|launches|optics|releases?|scheduling|search)$/i;
export function bestSubject(rows,overview,services){
  let best,score=0;
  const first=overview.split(/[.!?]/,1)[0];
  const listed=services.join(' • ');
  for(const row of rows){
    const pattern=new RegExp(row[0].source,'gi');
    function evidence(text){
      const hits=new Set((text.toLowerCase().match(pattern)||[]).filter(word=>!weak.test(word)));
      return Math.min(6,[...hits].reduce((sum,word)=>sum+(word.includes(' ') || /^(?:vet|veterinary|veterinarian|modular|architecture|dentist|restaurant|photographer|badminton)$/.test(word)?3:1),0));
    }
    const n=evidence(first)*2+evidence(overview)+2*evidence(listed);
    if(n>score){score=n;best=row;}
  }
  return best;
}

// In "we repair espresso machines for cafés", neither the customer nor
// the equipment identifies a café menu. Specific trades still take priority.
export function taskFirst(text) {
  return /\b(?:we|i) (?:repair|service|restore|refurbish|maintain|clean|tune|rent out)\b|\b(?:repairs?|restoration|maintenance|cleaning|rentals?) (?:shop|service|company|business|for)\b|\b(?:machine|equipment|appliance|instrument|camera|watch|clock|piano)s? (?:repairs?|maintenance|rentals?)\b/i.test(text);
}
