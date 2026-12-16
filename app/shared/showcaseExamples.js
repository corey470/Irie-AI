// Sample data only. Client builds start from the approved business material.
import guides from './openDesignProfiles.json' with {type:'json'};
import {siteImagesFor} from './siteImages.js';

const gallery = (name, index) => siteImagesFor(name).gallery[index - 1];
const trip = file => '/templates/open-road/'+file+'.webp';
const showcase = file => '/showcase/'+file+'.webp';

// Mode, guide, navigation, headline, introduction, entries.
// Each entry owns its illustration, title, annotation and expanded story.
const editions = {
  'open-road':['route','airbnb','Itinerary','One day on the road','Choose a stop to see the route from sunrise to the last light over the lake.',[
    ['Canyon road','06:15 · East overlook','Meet by the trail sign for coffee. Watch the sun cross the mesas, then take the gravel road along the canyon rim.',trip('open-road')],
    ['Pine water','16:30 · North shore','Leave the bags at the cabin. A short footpath through the trees takes you down to the dock.',trip('north-cabin')],
    ['Star watch','21:00 · Upper ridge','After supper, walk to the dome for an introduction to the night sky. The cabin porch is a good spot on cloudy nights.',trip('deep-field')],
  ]],
  'signal-bloom':['lens','apple','Optics','Inside Helioform','Explore the camera from the glass to the grip.',[
    ['Optics','01 / The front element','The recessed front glass sits behind a metal lip. Turn the outer ring to set the focus point.','/templates/signal-bloom/helioform.webp'],
    ['Body','02 / The shell','The top plate carries a single shutter control. The rest of the face stays clear for your fingers.','/templates/signal-bloom/helioform.webp'],
    ['Finish','03 / The surface','Low light brings out the grain of the dark shell. The bright edge helps you find the camera in a bag.','/templates/signal-bloom/helioform.webp'],
  ]],
  launch:['timeline','ibm','Flight log','A day on the range','Follow the team through three moments from a demonstration flight.',[
    ['Hangar','05:40 UTC · Inside the bay','The day starts with a group portrait in the integration hall before the teams leave for the viewing area.',showcase('farline-payload-hangar')],
    ['First light','08:10 UTC · Coastal range','The cloud layer breaks over the water. Photographers on the coast catch the first few seconds of flight.',gallery('spacex',2)],
    ['Above Earth','09:25 UTC · Mission gallery','The first image in the public gallery catches a thin arc of atmosphere over the ocean.',gallery('spacex',5)],
  ]],
  cover:['route','oura','Field guide','Around North Lake','Choose a time of day for a walk from the lodge.',[
    ['Morning','The approach · 40 minutes','The valley trail follows the old road above the pines. Pause at the bend for a view across the water.',trip('open-road')],
    ['Evening','Cabin loop · 20 minutes','Pick up the boardwalk at the boathouse. The cabin lights come into view just past the last turn.',trip('north-cabin')],
    ['After dark','Ridge path · 1 hour','Follow the lodge guide up to the observatory for the evening sky watch. Meet on the porch after supper.',trip('deep-field')],
  ]],
  feature:['checklist','airbnb','First visit','Before your appointment','Keep track of what to bring. Your checks stay on this page.',[
    ['Contact details','At check-in','Have your current contact information and a photo ID ready for the front desk.'],
    ['Insurance card','If you have coverage','Bring your current card or open the digital version on your phone.'],
    ['Your questions','In the treatment room','Write down what you want to discuss so you can go through it together.'],
  ],showcase('tonys-shade-guide')],
  type:['schedule','figma','Timetable','Two days at the press','Select a day to find a session and its room.',[
    ['Saturday','Day 01 · Print hall','10:00 | Small press market | Hall A\n12:30 | Fold a pocket book | Bindery\n15:00 | Drawing from type | Studio 3'],
    ['Sunday','Day 02 · Open studios','10:30 | The first edition | Reading room\n13:00 | Two-color printing | Press room\n16:00 | Zine exchange | Hall A'],
  ]],
  auralink:['demo','linear.app','Try Relay','Ask a project question','Try a sample query. Each answer names the source of a decision in the demo workspace.',[
    ['Launch date','When does the store open?','The team chose Friday for the opening. The first hour is reserved for neighbors.','', 'Store launch / Planning notes · 14 May'],
    ['Photography','Which cover did we choose?','The window portrait was selected for the cover. The wide interior shot goes on the back.','', 'Campaign / Photo review · 16 May'],
    ['Packaging','Who has the print proofs?','Sam has the first set of proofs. The printer is waiting for the final paper choice.','', 'Packaging / Production log · 18 May'],
  ]],
  bistro:['spread','nike','Counter picks','Save room for these.','Open a counter special for ingredients and serving notes.',[
    ['Citrus crush','Cold drinks · $5','Orange, lime and a squeeze of grapefruit over crushed ice. We shake each one at the counter.',gallery('bistro',2)],
    ['The double scoop','Soft serve · $6','Strawberry and vanilla with a butter wafer. The strawberry batch changes with the fruit delivery.',gallery('bistro',3)],
    ['House bowl','Lunch · $12','Crisp greens, warm squash and toasted seeds under a spoonful of lemon dressing.',gallery('bistro',5)],
  ]],
  crosshaven:['ledger','ibm','Case notes','Decisions at a crossroads','Three fictional founder stories. Open a case to read how the team reached a decision.',[
    ['A family handover','Succession · Manufacturing','Two siblings wanted different roles. A shared operating calendar separated ownership decisions from daily management. The family tested the split for one quarter before changing titles.'],
    ['A second workshop','Expansion · Furniture','A maker had outgrown a rented workshop. We mapped the seasonal backlog and compared a second location with a shared production floor. The team tried a short lease first.'],
    ['An offer from a supplier','Ownership · Distribution','The founders wanted to keep their local team together. A side-by-side review put staff commitments and transition timing on the same page as the offer.'],
  ]],
  encore:['schedule','oura','Calendar','On the calendar','Select a season to browse the sample concert diary.',[
    ['Autumn','September – November','12 Sep | Dusk to daybreak | Linden Hall\n18 Oct | Trio in the round | Studio West\n09 Nov | Young artists class | North Room'],
    ['Winter','December – February','06 Dec | Cello and piano | Glasshouse\n16 Jan | The nocturnes | Linden Hall\n02 Feb | Open rehearsal | Studio West'],
  ]],
  essence:['sequence','oura','Courses','From the kitchen','Follow three courses from the spring menu.',[
    ['Garden','First course · Peas and mint','Warm peas meet thin slices of radish. The kitchen adds a spoon of chilled herb broth at the table.',gallery('essence',2)],
    ['Hearth','Main course · Market vegetables','The vegetables roast in separate pans so each keeps its own texture. Brown butter ties the plate together.',gallery('essence',3)],
    ['Snow','Last course · Milk ice','A scoop of milk ice sits over a tart fruit center, with a fine layer of sugar on top.',gallery('essence',1)],
  ]],
  fizz:['flavours','nike','Mixes','Pick your pour.','Choose a can for a serve you can make at home.',[
    ['Lemon lime','Cucumber cooler','Fill a tall glass with ice and a ribbon of cucumber. Add lemon lime soda and finish with a pinch of salt.','','lime'],
    ['Ruby grapefruit','Pink spritz','Add a few frozen strawberries to a short glass. Pour over ruby grapefruit and tuck in a sprig of rosemary.','','ruby'],
    ['Blood orange','Sunset fizz','Press two basil leaves against the glass. Add a slice of orange and pour the soda slowly over ice.','','orange'],
  ]],
  folio:['posters','figma','Projects','From sketch to print','Open a project to read the brief and see how the final design took shape.',[
    ['Flour Mill Bakery','Packaging · Identity','A bakery wanted one mark that would stamp clearly on a paper bag. I drew a rising loaf in concentric lines, then tested the smallest stamp on rough kraft paper.','','mill'],
    ['The Tidal Journal','Publication · Art direction','Each issue follows one shoreline. A rippling cover grid carries through the chapter dividers, leaving photographs full bleed on the facing pages.','','tidal'],
    ['Cut Paper','Exhibition · Wayfinding','The gallery needed a poster that doubled as a map. Four cut shapes became room markers, each with its own color and direction.','','cut'],
  ]],
  hously:['portfolio','apple','Projects','Two houses, two climates','Open a project for the brief and the architectural response.',[
    ['Meadow house','Coastal grassland · Renovation','A low roof follows the slope of the meadow. The brief called for a sheltered entrance and a warm place to watch the weather. Deep window reveals make room for a bench.',gallery('hously',1)],
    ['Courtyard house','Garden district · Addition','A family wanted a shaded place to eat outdoors. The addition turns toward the garden, where a recessed porch extends the dining room into the afternoon shade.',gallery('hously',2)],
  ]],
  hugo:['checklist','airbnb','Packing list','Ready for the clinic?','Check off the items you have packed. This list resets when you reload.',[
    ['Visit records','From your previous clinic','Bring a copy of previous visit notes if your pet is new to Willow.'],
    ['Medication list','Names and packaging','Pack the labels or a photo of the packaging so the team can read them with you.'],
    ['Something familiar','For the waiting room','Bring a favorite blanket or toy for the time you spend together at the clinic.'],
  ],'/site-images/hugo/example.jpg'],
  katachi:['sequence','oura','Materials','A seat in three fabrics','Select a finish for a closer look at the weave, silhouette and setting.',[
    ['Patchwork','No. 01 · Low lounge','Color blocks trace the rounded arms. Pair it with a plain rug to leave space for the pattern.',gallery('katachi',1)],
    ['Cloud','No. 02 · Two seats','A pale weave catches side light along the curved back. The slim legs keep the floor in view.',gallery('katachi',2)],
    ['Moss','No. 03 · Reading chair','A deep green cover and a high back make a quiet corner beside a lamp.',gallery('katachi',4)],
  ]],
  mono:['plans','ibm','Studies','Elevation studies','Compare the openings and proportions of three small homes.',[
    ['Cabin','01 · Front elevation','A broad opening frames the view from one room. The roof overhang shelters the full width of the threshold.',gallery('mono',1)],
    ['Courtyard','02 · Garden elevation','The entrance sits behind the outer wall. The enclosed approach makes a small outdoor room.',gallery('mono',2)],
    ['Studio','03 · Side elevation','One tall window lights the work surface. The remaining wall gives the studio space for shelves and drawings.',gallery('mono',5)],
  ]],
  nexus:['demo','linear.app','Deployments','Inspect a release','Choose a sample deployment to trace its status and changes.',[
    ['Production','v2.18.0 · Live','The checkout update reached all regions after the preview checks passed. The previous release remains available.','','14:06 UTC / 42 checks passed'],
    ['Preview','v2.19.0 · In review','The new search filters are ready to review. Two team members have been asked to check keyboard navigation.','','14:17 UTC / Preview ready'],
    ['Build','v2.19.1 · Tests running','The team added a currency selector. The build is waiting on the last set of payment display tests.','','14:21 UTC / 36 of 42 checks'],
  ]],
  optimus:['portfolio','linear.app','Case studies','Conversations in context','Open a site to see the visitor question and the handoff it was designed for.',[
    ['Tony’s Dental','Appointment enquiry','A new patient asks about a first visit. The assistant explains what to bring and points to the appointment calendar. A scheduling question stays with the front desk.',gallery('optimus',2)],
    ['Vibe Bistro','Dining enquiry','Guests ask about group tables before choosing a time. The assistant gathers the party size and directs large groups to the restaurant team.',gallery('optimus',3)],
    ['Mono','Project enquiry','A homeowner wants to compare layouts for a narrow plot. The site opens the model index and offers a design consultation for site-specific questions.',gallery('optimus',4)],
  ]],
  spacex:['timeline','ibm','Archive','From coast to orbit','Browse the public photographs from a sample mission.',[
    ['Night launch','Frame 01 · The coast','A column of light rises above the coastal plain. A long exposure keeps the edge of the cloud visible.',gallery('spacex',1)],
    ['Above the clouds','Frame 02 · Ascent','The camera looks back over a bank of clouds lit by the afternoon sun.',gallery('spacex',3)],
    ['The horizon','Frame 03 · Orbit','The blue rim of the planet follows the curve of the frame. At this distance the coast is just a thin line.',gallery('spacex',5)],
  ]],
  stillness:['sequence','oura','Practice','A moment for yourself','Choose a short practice for the time you have.',[
    ['One minute','Notice the room','Take a comfortable seat. Notice the nearest sound and then one farther away. Let both fade into the room.',gallery('stillness',3)],
    ['Five minutes','An anchor for attention','Rest your hands in your lap. Notice the feeling of the fabric under your fingers and return to it when your attention wanders.',gallery('stillness',2)],
    ['Ten minutes','A quiet seat','Find a place outdoors. Let your gaze rest on one point and listen to the sounds that come and go around you.',gallery('stillness',4)],
  ]],
  stillpoint:['portfolio','oura','Interiors','Room studies','Select a room to explore the material palette and the idea behind it.',[
    ['The reading room','Glazed tile · Oak','The green hearth gives the shelves a center. We set the reading chairs close enough to share a lamp and left the route to the window clear.',gallery('stillpoint',1)],
    ['Evening room','Dark timber · Linen','A timber ceiling draws the seating area together. Low upholstery leaves a clear view across the room to the garden.',gallery('stillpoint',2)],
  ]],
  terra:['timeline','airbnb','Fieldwork','Follow the watershed','Select a stage of the restoration project to inspect the field notes.',[
    ['Survey','Spring · The wider view','Field teams follow the river through the meadow and mark gaps along the banks.',gallery('stillness',3)],
    ['Planting','Autumn · Valley floor','The first native trees go into the sheltered edges of the valley. Crews record each site for the next visit.',siteImagesFor('terra').hero],
    ['Monitoring','Year two · Return visits','The team compares new observations with the first survey and marks patches that need another planting season.',gallery('terra',3)],
  ]],
};

export function starterShowcase(id) {
  const [mode,guide,nav,heading,body,entries,photo]=editions[id];
  return {type:'showcase',mode,guide,nav,heading,body,photo,rhythm:{...guides.profiles[guide]},
    items:entries.map(([name,detail,story,image,mark])=>({name,detail,story,image,mark}))};
}

// Resolve bundled assets by exact catalog membership, never by a submitted path.
export const showcaseMedia = new Set(Object.keys(editions).flatMap(id=>{
  const s=starterShowcase(id);
  return [s.photo,...s.items.map(item=>item.image)].filter(Boolean);
}));

// A rebuild may use reviewed project photos and their own titles. No sample
// names, dates, illustrations, prices or project narratives cross this boundary.
export function approvedShowcase(id, material, hero) {
  if (!Object.hasOwn(editions,id)) return null;
  const seen=new Set([hero]);
  const items=[];
  for(const asset of material?.assets || []) {
    if(asset.kind!=='image' || asset.content!=='project' || !asset.title?.trim() || seen.has(asset.url)) continue;
    let url;
    try { url=new URL(asset.url); } catch { continue; }
    if (url.protocol!=='https:' || url.username || url.password) continue;
    seen.add(asset.url);
    items.push({name:asset.title.trim().slice(0,100),detail:'Project '+String(items.length+1).padStart(2,'0'),
      story:typeof asset.description==='string'?asset.description.trim().slice(0,1200):'',image:asset.url});
    if(items.length===6)break;
  }
  if(!items.length)return null;
  const [style,guide]=editions[id];
  const mode=items.length>1 && ['spread','sequence','route','lens','plans','timeline','flavours'].includes(style) ? style : 'portfolio';
  return {type:'showcase',mode,guide,rhythm:{...guides.profiles[guide]},items,
    nav:'Projects',heading:'Selected work',body:mode==='portfolio' || mode==='spread' ? 'Open a project for a closer look.' : 'Choose a project to explore.'};
}

// Sparse briefs still get an interactive chapter. Show only practical details
// from the reviewed page. Project photographs always take precedence.
export function visitorGuide(id, facts, hasFaq) {
  if (!Object.hasOwn(editions,id)) return null;
  const [style,guide] = editions[id];
  const items = [];
  const add = (name,detail,story) => {
    if (story) items.push({name,detail,story,illustration:name});
  };
  if (hasFaq) {
    if (facts.services.length<2) return null;
    return {type:'showcase',guide,mode:'checklist',nav:'Shortlist',rhythm:{...guides.profiles[guide]},
      heading:'Make a shortlist',body:'Mark the options you want to ask about. Your choices stay on this page.',
      items:facts.services.map((name,i)=>({name,detail:'Option '+String(i+1).padStart(2,'0'),story:''})),linkedServices:true};
  }
  add('Hours','Opening hours',facts.hours);
  add('Location','Where to find us',facts.address || facts.city);
  add('Phone','Call '+facts.name,facts.phone);
  if (items.length<2 && facts.services.length) add('Options','What we offer',facts.services.join(' · '));
  if (items.length<2) return null;
  const mode = ['schedule','lens'].includes(style) ? 'demo' : style;
  return {type:'showcase',guide,mode,items,nav:'Guide',rhythm:{...guides.profiles[guide]},
    heading:['bistro','hugo','essence','stillness','encore'].includes(id) ? 'Plan your visit' : facts.name+' at a glance',
    body:mode==='checklist'?'Check off the details you need.':''};
}
