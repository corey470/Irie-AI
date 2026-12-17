import {businessGuide} from './businessGuides.js';

const subjects = [
  [/\b(?:pancakes?|cheeseburgers?|breakfast|brunch|bistro|toast|milkshakes?|grilled cheese|salads?|ice cream|croissants?|lattes?|espresso|burgers?|diners?|fries|bakery|cafe|coffee|sandwiches|pizza|tacos?)\b|café/i,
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
  [/\b(?:orthodontics|dental|dentist|dentistry|teeth|whitening|clinic|cleanings?|hygiene)\b/i,
    'Care options','Explore care','Before your visit',[
      ['Questions','Make a list','Write down what you want to discuss first.'],
      ['Records','Check ahead','Ask which records or documents to bring.'],
      ['Timing','Plan the day','Check the visit length and leave time for the journey.']]],
  [/\b(?:vet|veterinarian|veterinary|pets?|dogs?|cats?|kittens?|puppies|grooming)\b/i,
    'Pet care','Explore pet care','Ready for the visit?',[
      ['Daily routine','At home','Note any changes in appetite, play or sleep you want to discuss.'],
      ['History','Past visits','Ask which records to bring for your pet.'],
      ['Arrival','On the way','Check where to enter and how to keep your pet comfortable while you wait.']]],
  [/\b(?:meditation|yoga|breathwork|wellness|pilates|classes|retreats?|mindfulness)\b/i,
    'Sessions','Explore sessions','Find your pace',[
      ['Rhythm','Your week','Look for a time you can return to without rushing.'],
      ['Setting','Your space','Think about whether you prefer company or quiet.'],
      ['Intention','Your practice','Choose one thing you would like to focus on during a session.']]],
  [/\b(?:tours?|road trips?|excursions?|trips?|hiking|stargazing|adventures?|travel|hikes?|journeys?)\b/i,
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
  [/\b(?:furniture|tables|storage|chairs|sofas|shelving|seating|joinery)\b/i,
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

export function templateSubject({description='',services=[],name=''},parsed) {
  // An edited offer list is more specific than the original prose. Ignore
  // exclusions and remove the old list when the owner has corrected it.
  const corrected=services.length && parsed.services.length && parsed.services.some(label=>
    !services.some(s=>s.toLowerCase().startsWith(label.toLowerCase())));
  const contextText=corrected ? description.split(/\b(?:serving|offering|offers?|providing|provides?|featuring|we (?:make|build|design|serve|sell))\b/i)[0] : description;
  const positive=s=>s.replace(/\b(?:no|not|never|without|don[’']t|doesn[’']t|except|excluding)\b[^.!?;]*/gi,'');
  const text=[...services.map(positive),positive(contextText)].join(' ');
  const subject=text.replace(/\b(?:we|i) design\b/gi,'');
  const overview=positive(contextText).replace(/\b(?:we|i) design\b/gi,'');
  function topicFor(value) {
    // Qualifiers such as citrus and wellness also describe other subjects.
    const hits=subjects.map(row=>({row,at:value.search(row[0])})).filter(hit=>hit.at>=0)
      .sort((a,b)=>a.at-b.at);
    const first=hits[0]?.row;
    if(['Care options','Sessions'].includes(first?.[1]) && /\b(?:vet|veterinary|veterinarian|pet clinic)\b/i.test(value))
      return hits.find(({row})=>row[1]==='Pet care').row;
    if(first?.[1]==='Flavors' && /\b(?:brunch|pancakes?|breakfast|burgers?|bistro)\b/i.test(value))
      return hits.find(({row})=>row[1]==='On the menu').row;
    return first;
  }
  // Prefer compound industry cues over generic tokens like cleaning or classes.
  // Never match deleted offerings or a negated product in the original brief.
  const guide=businessGuide(subject,services);
  if(guide)return {topic:guide.topic,subject,guide};
  const fromList=topicFor(subject);
  const primary=topicFor(overview);
  const topic=(corrected && fromList) || primary || fromList
    || subjects.find(([match])=>match.test(name)) || fallback;
  return {topic,subject:fromList?subject:name};
}
