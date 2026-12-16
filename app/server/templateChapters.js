import {starterShowcase} from '../shared/showcaseExamples.js';
import {siteImagesFor} from '../shared/siteImages.js';
import {businessBrief} from '../shared/businessBrief.js';
import {LAUNCH_ART} from '../shared/websiteStudio.js';

// Editorial prompts, not claims about the business. A restaurant using a
// portfolio layout should get restaurant copy and the portfolio's controls.
const subjects = [
  [/\b(?:pancakes?|brunch|bistro|burgers?|diners?|fries|bakery|cafe|coffee|sandwiches|pizza|tacos?)\b|café/i,
    'On the menu','Explore the menu','Around the table',[
      ['Something to share','For the table','Pick a dish everyone wants to try before choosing individual plates.'],
      ['The main event','Build your order','Start with the flavor you want most. Pair something rich with a crisp or acidic side.'],
      ['A last sip','Drinks','Look for a drink that brings a different note to the table. Citrus cuts through a rich meal.']]],
  [/\b(?:dining|restaurant|chef|wine|tasting|supper|catering|dinner)\b/i,
    'Dining','Explore dining','An evening together',[
      ['The occasion','Set the tone','Think about the pace you want, from a quick bite to a long conversation.'],
      ['The table','Your group','Count everyone in your party and check dietary needs before choosing a menu.'],
      ['The pairing','Flavor notes','Compare a bright, contrasting drink with one that echoes the flavors on the plate.']]],
  [/\b(?:soda|drinks?|beverages?|citrus|juice|sparkling|flavou?rs?)\b/i,
    'Flavors','Find a flavor','Tasting notes',[
      ['Aroma','Before the first sip','Notice which scent reaches you first. Try the same drink in a wider glass.'],
      ['Balance','On the palate','Taste for sweetness and acidity separately. Which one lingers?'],
      ['Finish','After the sip','Give the flavor a moment to fade before comparing another drink.']]],
  [/\b(?:dental|dentist|dentistry|teeth|whitening|clinic|cleanings?|hygiene)\b/i,
    'Care options','Explore care','Before your visit',[
      ['Questions','Make a list','Write down what you want to discuss first.'],
      ['Records','Check ahead','Ask which records or documents to bring.'],
      ['Timing','Plan the day','Check the visit length and leave time for the journey.']]],
  [/\b(?:vet|veterinary|pets?|dogs?|cats?|puppies|grooming)\b/i,
    'Pet care','Explore pet care','Ready for the visit?',[
      ['Daily routine','At home','Note any changes in appetite, play or sleep you want to discuss.'],
      ['History','Past visits','Ask which records to bring for your pet.'],
      ['Arrival','On the way','Check where to enter and how to keep your pet comfortable while you wait.']]],
  [/\b(?:meditation|yoga|breathwork|wellness|pilates|classes|retreats?|mindfulness)\b/i,
    'Sessions','Explore sessions','Find your pace',[
      ['Rhythm','Your week','Look for a time you can return to without rushing.'],
      ['Setting','Your space','Think about whether you prefer company or quiet.'],
      ['Intention','Your practice','Choose one thing you would like to focus on during a session.']]],
  [/\b(?:tours?|road trips?|excursions?|trips?|adventures?|travel|hikes?|journeys?)\b/i,
    'Experiences','Explore trips','Map your day',[
      ['Departure','First light','Mark your starting point and check how long it takes to get there.'],
      ['Along the way','Room to explore','Choose one stop worth lingering over. Leave room for an unexpected detour.'],
      ['Return','Last light','Check sunset and plan the trip back before setting out.']]],
  [/\b(?:lodge|hotel|cabins?|stays?|inn|lodging|getaways?)\b/i,
    'Your stay','Plan a stay','A slower weekend',[
      ['Arrival','Settle in','Check arrival times and plan the last stretch of the journey.'],
      ['Morning','Outdoors','Look up a local walk and check the weather before heading out.'],
      ['Evening','Wind down','Choose a spot to watch the light change before dinner.']]],
  [/\b(?:satellite|payload|spaceflight|orbital|aerospace|rockets?|launches)\b/i,
    'Capabilities','Explore capabilities','Mission planning',[
      ['Scope','Mission brief','Define the payload objective, target orbit and constraints.'],
      ['Interfaces','Integration','List mechanical, electrical and data interfaces that need review.'],
      ['Readiness','Handover','Identify who owns each test record and which milestones need sign-off.']]],
  [/\b(?:camera|optics|lens|lenses|sensors?|hardware)\b/i,
    'Specifications','Explore details','A closer look',[
      ['Form','In the hand','Compare the shape and scale against the equipment you use today.'],
      ['Controls','In use','Which adjustment do you reach for most often? Start there.'],
      ['Finish','In the light','Look at the surface from a low angle to see how it catches the light.']]],
  [/\b(?:concerts?|piano|recitals?|music|jazz|performances?|orchestra|pianist|festivals?|readings?|book fair|events?)\b/i,
    'Program','See the program','Make a day of it',[
      ['Before','Plan ahead','Check the venue, start time and entry arrangements.'],
      ['Arrival','Find your place','Leave room to settle in and look through the program.'],
      ['After','Keep a note','Save the name of a piece or artist you want to revisit.']]],
  [/\b(?:finance|financial|strategy|advisory|wealth|succession|acquisitions|consulting|investments?)\b/i,
    'Advisory','Explore services','Questions for the first meeting',[
      ['The decision','Define the question','What needs to change, and who will make the decision?'],
      ['The horizon','Compare timelines','Which dates are fixed and which can move?'],
      ['The tradeoff','Choose criteria','What would make one option a better fit than the others?']]],
  [/\b(?:furniture|tables|storage|chairs|sofas|seating|joinery)\b/i,
    'Collection','Explore pieces','In the room',[
      ['Proportion','Measure','Mark out the footprint on the floor and check the space around it.'],
      ['Surface','Compare','Look at finishes in daylight and again under a lamp.'],
      ['Placement','Move freely','Trace the path from the doorway to the far side of the room.']]],
  [/\b(?:interiors?|architecture|architects?|modular|homes?|renovations?|floor plans?|buildings?|space planning)\b/i,
    'Design services','Explore the work','A brief for your space',[
      ['Light','Morning to evening','Note where the sun falls at different times of day.'],
      ['Movement','Daily routes','Draw the path you take most often. Mark the spots where it feels tight.'],
      ['Materials','Texture and tone','Bring together samples of the finishes you want to keep.']]],
  [/\b(?:forests?|restoration|habitat|conservation|watershed|trees?|wildlife|ecology|planting)\b/i,
    'Field work','Explore the work','Field notes',[
      ['Landscape','Look out','Follow the contours of the land. Where does water collect?'],
      ['Canopy','Look up','Notice where sunlight reaches the ground through gaps in the trees.'],
      ['Ground cover','Look closer','Compare the colors and textures along the edge of a path.']]],
  [/\b(?:software|workspace|search|platform|automation|monitoring|alerts|deployments?|releases?|integrations?|scheduling|agents?|websites?)\b/i,
    'Features','Explore features','A workflow to try',[
      ['Input','Start with a real task','Choose one recurring task and gather the information it needs.'],
      ['Handoff','Follow the work','Identify who needs the result and what they need to see.'],
      ['Outcome','Check the result','Compare the result with your existing process. What would save a second pass?']]],
  [/\b(?:design|studio|branding|identity|editorial|photography|illustration|print|art direction|portfolio)\b/i,
    'Studio services','Explore services','Shape a project brief',[
      ['Audience','Who it reaches','Describe one person you want to reach and what they should remember.'],
      ['Direction','What it feels like','Pick two references and explain what draws you to each.'],
      ['Format','Where it lives','List the places the work needs to appear, from the smallest screen to the largest print.']]],
];
const fallback=[null,'What we offer','Explore options','Planning your next step',[
  ['Priorities','Start here','What would you like to accomplish? Choose the option that comes closest.'],
  ['Timing','Look ahead','Note any dates you need to work around.'],
  ['Questions','Before you decide','List what you want to know about availability, costs and what is included.']]];

const preparation={
  stillness:['Sessions','Make space for a session',
    ['Before','Set aside a little time on either side of your session.'],
    ['During','Choose a spot where you can settle comfortably.'],
    ['After','Write down one thing you want to revisit next time.']],
  crosshaven:['Advisory','Bring to the table',
    ['A snapshot','Gather the figures that explain where you are today.'],
    ['Two paths','Outline the options you are weighing.'],
    ['A constraint','Name the one thing you cannot compromise on.']],
  hugo:['Pet care','Help us get to know your pet',
    ['At home','Write down the foods and treats your pet enjoys.'],
    ['Out and about','Think about what tends to make your pet nervous.'],
    ['With new people','Let the team know how your pet likes to be greeted.']],
  optimus:['Features','Outline your build',
    ['The visitor','Describe who will use the site and why.'],
    ['The first screen','Choose the first thing a visitor should see.'],
    ['The next click','Decide which action matters most.']],
  encore:['Program','Listening notes',
    ['Opening','Listen for a phrase that catches your ear.'],
    ['Variation','Notice how it changes when the tempo or volume shifts.'],
    ['Finale','Which sound stays with you after the last note?']],
};

const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);

export function templateCopy(facts) {
  const {services,name,description,city}=facts;
  const text=[description,...services].join(' ');
  const subject=text.replace(/\b(?:we|i) design\b/gi,'');
  const topic=subjects.map(row=>({row,at:subject.search(row[0])})).filter(hit=>hit.at>=0)
    .sort((a,b)=>a.at-b.at)[0]?.row
    || subjects.find(([match])=>match.test(name)) || fallback;
  const [,heading]=topic;
  const {context}=businessBrief(description);
  const sentences=description.split(/(?<=[.!?])(?<!\bSt\.)(?<!\bDr\.)\s+(?=[A-Z])/);
  const focus=/^(?:weekend |weekday |sunday |saturday |daily )?(?:brunch|lunch|dinner|breakfast)$/i.test(context) ? cap(context) : '';
  const short=sentences[0].length<=46 && !/^(we |our |i |a |an |the )/i.test(sentences[0]) ? sentences[0] : '';
  const details=services.map(service=>{
    const [label,...detail]=service.split(/\s+(?:—|–|-)\s+|:\s+/);
    return {name:cap(label || service),detail:detail.join(' ')};
  });
  const first=details[0]?.name;
  const second=details[1]?.name;
  const pair=second && sentences.length>1 && first.length<15 && first.length+second.length<=26 && !/[&]/.test(first+second)
    ? first+' & '+second : '';
  const headline=focus || short || pair || (first?.length<=38 ? first : name);
  const introLimit=110;
  const intro=details.map(d=>d.name).filter(label=>!headline.includes(label) && label.length<=45).slice(0,3).join(' · ');
  const summary=description && sentences[0]!==headline && sentences[0].length<=introLimit && (sentences.length>1 || !intro) ? sentences.shift() : '';
  if(sentences[0]===headline)sentences.shift();
  const body=sentences.join(' ');
  return {topic,headline,heading,intro:summary || intro || [name,city].filter(Boolean).join(' · '),
    body,details};
}

// Borrow the interaction and spacing from the selected layout. Never copy
// sample business names, customer stories, schedules, prices or testimonials.
export function dressTemplate(page,id,copy,art) {
  const d=page.design, b=d.business;
  const sample=starterShowcase(id);
  const [,heading,action,title,rows]=copy.topic;
  const menu=page.sections.find(s=>s.type==='services');
  if(menu){
    menu.heading=heading;
    d.serviceDetails=copy.details;
    b.services=copy.details.map(item=>item.name);
  }
  if(!page.booking && !b.phone && !d.sourceTemplate){
    d.destination=menu?'services':'about';
    d.action=menu?action:'About us';
  }
  if(art){
    d.templateArt=true;
    if(id==='launch') b.chapter=LAUNCH_ART.chapter;
    if(b.photo && d.layout==='type' && d.catalog)d.layout='split';
  }
  const about=page.sections.find(s=>s.type==='about');
  if(about && copy.body)about.body=copy.body;
  if(!about && copy.body)page.sections.push({type:'about',heading:'About '+b.name,body:copy.body});
  if(d.catalog && page.sections.some(s=>s.type==='about') && menu && !d.secondary)
    d.secondary={destination:'about',label:'About us'};
  const existing=page.sections.find(s=>s.type==='showcase');
  if(existing?.nav==='Projects' || (!art && !menu))return;
  const work={type:'showcase',mode:sample.mode,guide:sample.guide,rhythm:sample.rhythm,nav:'Guide',heading:title,
    body:sample.mode==='checklist'?'Check off each item as you go.':'',
    photo:art?sample.photo:undefined,
    items:rows.map(([name,detail,story],i)=>({
      name,detail,story:sample.mode==='schedule'?name+'|'+story:story,
      image:art && id!=='optimus'?sample.items[i]?.image:undefined,
      mark:['flavours','posters'].includes(sample.mode) ? sample.items[i]?.mark : undefined,
    }))};
  if(existing)page.sections.splice(page.sections.indexOf(existing),1);
  // Give visitors a way to prepare for a real conversation without
  // presenting invented appointments, pricing tiers or customer quotes.
  const prompts=preparation[id];
  if(prompts && copy.topic[1]===prompts[0] && !page.sections.some(s=>s.type==='steps')){
    page.sections.push({type:'steps',heading:prompts[1],items:prompts.slice(2).map(([name,detail])=>({name,detail}))});
  }
  const first=['folio','mono','type','optimus','hously','stillpoint','essence','katachi'].includes(id);
  page.sections.splice(first?0:Math.min(1,page.sections.length),0,work);
  const gallery=siteImagesFor(id)?.gallery;
  if(art && gallery?.length && !['optimus','fizz'].includes(id) && !page.sections.some(s=>s.type==='gallery')){
    const photos=gallery.filter(src=>!work.items.some(item=>item.image===src));
    if(photos.length>=2)page.sections.push({type:'gallery',heading:'In pictures',photos});
  }
}
