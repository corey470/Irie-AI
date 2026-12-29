import {visitorGuides} from './visitorGuides.js';
import {bestSubject} from './businessIntent.js';

// The business chooses the subject. The selected layout supplies the controls.
// Each scene stays attached to its own visitor question, even when reordered.
// Only the customer's actual list becomes the service menu.
const guides = [
  [/\b(?:interior (?:home |house |residential )?paint(?:ing|ers?)|paint(?:ing)? (?:interior walls|room interiors))\b/i,
    'Painting services','See painting services','Plan your paint project','interiorPaint',[
      ['Rooms','What needs paint?','List the rooms and surfaces to include, from walls to trim.'],
      ['Color','Choose the finish','Look at color samples in the room during the day and under its lights.'],
      ['Timing','Get ready to talk scope','Gather photos of each room and note any dates that matter.']]],
  ...visitorGuides,
  [/\b(?:history walks?|historic(?:al)? walking tours?|(?:old town|market district|neighborhood history) (?:walking )?tours?|storefront history)\b/i,
    'Walking tours','Explore the walks','Plan your walking route',null,[
      ['Meeting point','Before you set out','Ask where the group meets and how to get there.'],
      ['Route','Distance and surfaces','Check the distance, pace and whether the route includes steps or uneven paving.'],
      ['Private groups','Plan a walk','Tell the guide the group size and which part of the neighborhood interests you.']]],
  [/\b(?:upholstery repair|reupholster\w*|seat webbing|chair reupholstery|upholstery seams?)\b/i,
    'Upholstery repairs','Explore upholstery repairs','Prepare a piece for repair','fabric',[
      ['Frame','Where it moves','Show where the chair rocks or where a seat has lost support.'],
      ['Fabric','What you want to keep','Share a close photo of the fabric, seams and trim.','fabric'],
      ['Pickup','Getting it to the shop','Have the dimensions handy when you ask about drop-off or pickup.']],[],null,'fabric'],
  [/\b(?:astronomy club|telescope sessions?|constellation walks?|lunar observation|stargazing lessons?)\b/i,
    'Skywatching sessions','See skywatching sessions','Prepare for a night under the sky','stars',[
      ['First telescope','What to bring','Tell the group if you have a telescope or want help choosing equipment.'],
      ['Visibility','Clouds and moonlight','Ask how the club handles cloud cover and which objects it plans to look for.','stars'],
      ['Arrival','Meet after dark','Check the meeting location and whether a red-light torch is useful.']]],
  [/\b(?:handwritten (?:letter |document )?transcription|meeting minute transcription|(?:harbor|ship|vessel) logs? transcription|archive indexing|document transcription)\b/i,
    'Archive services','Explore archive services','Prepare a batch for transcription','documents',[
      ['Sample pages','Check legibility','Choose a clear page and a hard-to-read page so the transcriber can assess the batch.'],
      ['Names and dates','Keep spellings consistent','Provide known names and dates so abbreviations can be checked against your records.'],
      ['Delivery','Choose the output','Ask about transcribed text, file names and search fields.']]],
  [/\b(?:refill shops?|laundry concentrate refills?|dish soap refills?|hand wash refills?|detergent refills?)\b/i,
    'Refill counter','See what you can refill','Plan your refill',null,[
      ['Container','Bring it clean','Ask which containers and sizes the counter can fill.'],
      ['Product','Check what goes in','Confirm which concentrate or soap you want and how to label the container.'],
      ['Quantity','Choose how much','Ask how refills are measured and whether there is a minimum quantity.']]],
  [/\b(?:shoe repair|boot resoling|shoe resoling|heel replacements?)\b/i,
    'Shoe repairs','Explore shoe repairs','Before you bring a pair in',null,[
      ['Sole','Show the wear','Take a photo of both soles and note where traction has worn away.'],
      ['Stitching','Point out loose seams','Show where the stitching has opened and whether the lining is affected.'],
      ['Heel','Check the height','Request an estimate for repairing both heels if the pair wears unevenly.']]],
  [/\b(?:tool librar(?:y|ies)|hand tool rentals?|tool orientation|tool lending)\b/i,
    'Tool lending','Explore tool lending','Borrow and return a tool',null,[
      ['Choose','Describe your project','Tell the tool library what you plan to make or fix before choosing a tool.'],
      ['Collect','Check the kit','Ask about an orientation and which accessories are included.'],
      ['Return','Close the loan','Confirm the return window and how to report missing or damaged parts.']]],
  [/\b(?:audiobook narration|audiobooks?|spoken.word editing|narrated books)\b/i,
    'Audiobook services','Explore audiobook services','From manuscript to master','microphone',[
      ['Manuscript','Prepare a sample','Share a short excerpt and a guide to pronouncing names.'],
      ['Recording','Approve the reading','Ask how you can review narration pace and tone before the full recording.'],
      ['Master','Plan the handoff','Confirm which file format and chapter splits your distributor requires.']]],
  [/\b(?:heat pumps?|heat.pump installations?)\b/i,
    'Heat pump services','Explore heat pump services','Plan a home assessment',null,[
      ['Current system','Identify what you have','Share the model or a clear photo of the equipment label.'],
      ['Rooms','Describe comfort needs','Note which rooms run hot or cold and how you use them.'],
      ['Access','Prepare for the visit','Ask where the team needs access to assess indoor and outdoor equipment.']]],
  [/\b(?:bat walks?|bat watching|bat tours?|bat emergence)\b/i,
    'Bat walks','Explore the walks','Before the bats emerge','batWalk',[
      ['Meeting point','Where to start','Ask where to meet and how far the group will walk.'],
      ['Dusk','Plan around the light','Confirm the start time, weather and what visibility to expect.'],
      ['Observation','Watch quietly','Ask the guide how to watch without disturbing the bats.']]],
  [/\b(?:tube radio|valve radios?|radio restoration|receiver diagnostics)\b/i,
    'Radio restoration','See restoration services','At the radio bench','radioBench',[
      ['Model','Identify the set','Share the model, cabinet condition and any history you know.'],
      ['Symptoms','What you hear','Describe when the sound changed and which inputs are affected.'],
      ['Assessment','Plan the handoff','Ask what to bring and how the technician evaluates the set.']]],
  [/\b(?:pierogi|dumpling kitchen)\b/i,
    'Pierogi menu','See the pierogi menu','Choose a filling','pierogiPlate',[
      ['Fillings','What’s inside','Compare the listed fillings and ask what sides go with each.'],
      ['Ingredients','Check what you need','Ask about allergens before ordering.'],
      ['Order','Eating here or taking it home','Ask which pickup or dining options are available.']]],
  [/\b(?:historic guesthouses?|guest room stays?|guesthouses?)\b/i,
    'Guest room stays','Explore the guesthouse','Plan your arrival','guestRoom',[
      ['Your stay','Choose a room','Ask what is included and confirm the room fits your group.'],
      ['Arrival','Find the door','Check the address, access and check-in instructions.'],
      ['Gathering','Space for your plans','Share how many people will attend and ask which spaces are available.']]],

  [/\b(?:museum audio descriptions?|multilingual museum captions?|audio descriptions?|gallery wayfinding maps?|exhibit access)\b/i,
    'Museum access services','Explore access services','Follow an exhibit visit','museum',[
      ['Audio descriptions','At the object','Identify the shapes, actions and visual details to describe.','museumAudio'],
      ['Multilingual captions','At the screen','List the languages and platforms a visitor needs to use.','museumCaptions'],
      ['Wayfinding','Between exhibits','Trace a route from the entrance to the exhibit.','museumMap']],[],null,'museum'],
  [/\b(?:rare book conservation|rare books?|paper conservation|paper repair|archival backing|gilded frame cleaning|(?:antique|picture) frame conservation)\b/i,
    'Conservation services','Explore conservation','Bring the piece into focus',null,[
      ['The object','What are you preserving?','Describe the piece, how it is used and what condition it is in.'],
      ['The surface','Show the detail','Take a close photo of loose, torn or discolored areas.'],
      ['The goal','Display or storage','Say whether you want to handle, display or store the piece.']]],
  [/\b(?:family mediation|co-parent planning|online mediation|workplace mediation)\b/i,
    'Mediation options','Explore mediation','Prepare for a conversation','mediationTable',[
      ['Topic','What needs a conversation?','Outline the decisions you want to discuss in the first session.'],
      ['Participants','Who should be there?','Check who needs to attend and how each person can participate.'],
      ['Format','Plan the setting','Ask how an online meeting works and which details to send ahead.']]],
  [/\b(?:hood cleaning|exhaust fan degreasing|hood filters?)\b/i,
    'Exhaust cleaning','See cleaning services','Plan a kitchen service',null,[
      ['Hood','Equipment to check','Share the hood type and which appliances it serves.'],
      ['Fan and ducts','Access','Explain how the crew can reach the exhaust fan and duct openings.'],
      ['Service window','Kitchen schedule','Share when the kitchen can be shut down for service.']]],
  [/\b(?:rain gardens?|drainage surveys?|native planting plans?)\b/i,
    'Rain garden services','Explore rain garden services','Start with the water',null,[
      ['Runoff','Where water comes from','Note the roof drains and paved areas that feed the site.'],
      ['Planting','What grows here','Describe the existing plants and how much light the spot gets.'],
      ['Care','The first season','Ask how to care for the planting while it gets established.']]],
  [/\b(?:bouldering|climbing technique|climbing strength training)\b/i,
    'Climbing coaching','See climbing classes','Find your first session',null,[
      ['Experience','What you have tried','Tell the coach if you are getting on the wall for the first time.'],
      ['Technique','What feels hard','Choose one move or route type you want to practice.'],
      ['Equipment','Before the session','Ask what gear is included and what you should bring.']]],
  [/\b(?:custom fireplaces?|hearth restoration|stone surround installation)\b/i,
    'Fireplace services','Explore fireplaces','Plan a hearth project','fireplace',[
      ['Room','Where it goes','Bring a photo of the fireplace wall and nearby materials.','fireplace'],
      ['Surround','Shape and finish','Note any stone, trim or details you want to preserve.'],
      ['Scope','What you want changed','Describe the work you have in mind and which parts should stay.']]],

  [/\b(?:(?:interior|residential interior) (?:home )?paint(?:ing|ers?)|(?:wall|room) repaint(?:ing|s)?)\b/i,
    'Interior painting','See painting services','Room color ideas','paintedLiving',[
      ['Living room','Terracotta color concept','Look at a color sample next to your floor and trim in both daylight and evening light.','paintedLiving'],
      ['Kitchen','Sage color concept','Think about how the wall color will look next to the cabinets, counters, and backsplash.','paintedKitchen'],
      ['Bedroom','Raspberry color concept','Bring a photo of the light and the fabrics you want to keep.','paintedBedroom']],['paintedKitchen','paintedBedroom']],
  [/\b(?:snowshoe(?:s|ing)?|ski lodge|winter cabins?)\b/i,
    'Winter stays','Plan a stay','A winter weekend','winterCabin',[
      ['Trail','Out in the snow','Ask about trail conditions and which gear to bring.','snowshoes'],
      ['Warmth','After the walk','Ask about sauna times and whether to reserve a session ahead.','sauna'],
      ['Nightfall','After dark','Check the sunset time and choose a clear evening for stargazing.','stars']]],
  [/\b(?:plumb(?:er|ers|ing)|drain (?:cleaning|clearing|repair)|water heaters?|leaking pipes?)\b/i,
    'Plumbing services','See repairs','Before you call','tools',[
      ['Water flow','At the fixture','Which fixtures drain slowly? Note when you first noticed the change.','faucet'],
      ['Hot water','At the heater','If hot water is the issue, note the unit type and how many rooms are affected.','heater'],
      ['Pipework','Access and timing','Describe the location of the leak and ask about the earliest available visit.','pipes']]],
  [/\b(?:kayaks?|kayaking|kayak tours?|paddl(?:es|ing)|snorkel(?:ing|ling)?)\b/i,
    'On the water','Explore trips','A day on the water','kayak',[
      ['Launch','At the shore','Check the launch point, tide window and meeting time before leaving home.','sandbar'],
      ['Below the surface','In the water','Ask about visibility and what gear to bring for this stretch of water.','snorkel'],
      ['Last light','Return paddle','Check the return route and how much daylight to allow for the paddle back.','paddleSunset']]],
  [/\b(?:marine conservation|oyster reefs?|sea turtles?|seagrass|beach cleanups?|coastal restoration)\b/i,
    'Coastal projects','Explore projects','Along the shoreline','dunes',[
      ['Shoreline','Beach access','Find the meeting point and ask which cleanup supplies to bring.','cleanup'],
      ['Reef','At low tide','Look for the line where shell beds meet the grass flats. Ask about tides before joining field work.','oysterReef'],
      ['Wildlife','From a distance','Ask the volunteer lead where to watch without disturbing nesting wildlife.','turtle']],['seagrass','marsh']],
  [/\b(?:couriers?|cycle dispatch|parcel pickups?|cargo bike routes?|document deliver(?:y|ies))\b/i,
    'Delivery services','See delivery options','Plan a pickup','cargoBike',[
      ['Pickup','Where it starts','Have the pickup address, collection window and a contact at the door ready.'],
      ['Parcel','What is going out','Note the number of parcels, dimensions and any handling needs.','cargoParcels'],
      ['Drop-off','The delivery window','Confirm the destination, recipient and when the delivery needs to arrive.','bikeLane']],[], 'bikeLane'],
  [/\b(?:cargo (?:bikes?|bicycles?)|electric (?:bikes?|bicycles?)|e-bikes?|bike shop)\b/i,
    'Bikes and gear','Explore the range','Before a test ride','bikeCoast',[
      ['Fit','At the bars','Check the reach to the handlebars and the riding position.','handlebar'],
      ['Load','What you carry','Measure the bag or box you use most and compare it with the available space.','basket'],
      ['Route','Your daily ride','Think of a familiar trip. Ask how the bike handles hills, turns and stops on that route.','bikeLane']],[], 'cargoBike'],
  [/\b(?:flower shops?|florists?|bouquets?|flower subscriptions?|floral arrangements?)\b/i,
    'Flowers','Choose flowers','Plan a delivery','bouquet',[
      ['Occasion','Mood and palette','Choose a color or bring a photo that captures the occasion.','bouquet'],
      ['Date','Seasonal stems','Share the date and ask which flowers will be in season.','florist'],
      ['Delivery','The last mile','Confirm the neighborhood, time window and a place to leave the flowers.','lilies']],[],null,'florist'],
  [/\b(?:vinyl records?|record sleeves?|record label|album covers?)\b/i,
    'Inside the release','Explore the release','From sound to sleeve','vinyl',[
      ['Record','On the turntable','Listen for a passage that sets the mood of the record.','needle'],
      ['Ink','At the press','Look closely at how each layer of ink overlaps the previous color.','press'],
      ['Sleeve','Cover art','Compare the cover with the record. Which shapes suggest the rhythm of the music?','sleeves']]],
  [/\b(?:tech repair|(?:laptop|phone|computer|device|tablet)s? repairs?|screen replacements?|battery swaps?|repair (?:laptops?|phones?))\b/i,
    'Device repair','Find a repair','Describe the issue','repair',[
      ['Device','Identify the model','Note the model and whether the issue affects a phone, tablet or computer.','device'],
      ['Symptoms','What changed?','Describe what happens when you power it on and when the problem started.','laptop'],
      ['Data','Before handoff','Ask what can be backed up and which files you need to keep.','calendar']]],
  [/\b(?:guava pastr(?:y|ies)|cuban bakery|empanadas?|coconut bread)\b/i,
    'From the oven','See the menu','Inside the bakery','pastryCase',[
      ['Pastry','Flaky layers','Look for a crisp edge and a bright fruit center.','guava'],
      ['Bread','By the slice','Ask about the crumb and which loaves are best toasted.','coconut'],
      ['Savory','Inside the crust','Check the filling choices and ask which batch just came out of the oven.','empanadas']]],
  [/\b(?:oyster bars?|oyster suppers?|lobster rolls?|lobster dinners?|(?:clam|seafood) chowder|seafood restaurant)\b/i,
    'Seafood menu','Explore the menu','At the waterfront','shellfish',[
      ['On ice','Shellfish','Ask which beds supplied the catch and how the flavors differ.','oysters'],
      ['Roll','By the water','Ask how the lobster is dressed and whether the roll is served warm.','lobster'],
      ['Bowl','From the pot','Check the daily selection and ask what goes into the broth.','chowder']]],
  [/\b(?:kombucha|hibiscus (?:iced )?tea|(?:soda|juice|drinks?).{1,55}glass bottles?)\b/i,
    'Drinks','Choose a drink','Tasting flight','bottles',[
      ['Ginger','Warmth','Take a sip and notice how the ginger builds after the first bubbles fade.','ginger'],
      ['Hibiscus','Tart fruit','Compare the floral aroma with the tart finish as the ice melts.','hibiscus'],
      ['Lime','Fresh citrus','Notice the citrus up front and the cooling finish.','limeBottle']]],
  [/\b(?:law firms?|legal consultations?|law offices?|attorneys?)\b/i,
    'Legal services','Plan a consultation','Your first conversation','lawOffice',[
      ['Topic','What happened','Outline the issue and the dates you want to discuss.','documents'],
      ['Intake','Before you share','Ask how the office handles confidential documents.','stationery'],
      ['Meeting','Next steps','Check the consultation length and fee before scheduling.','calendar']]],
  [/\b(?:skin consultations?|medical spas?|med spas?|medspas?|facial treatments?)\b/i,
    'Skin care','Explore services','Before your visit','massageRoom',[
      ['Focus','Your goals','Describe the result you want to discuss at your visit.'],
      ['Session','Time to plan','Ask what the session includes and how long it takes.','calendar'],
      ['Routine','At home','Ask which follow-up instructions come with the service.','linen']]],
  [/\b(?:heating repair|hvac|air conditioning|ac (?:service|repair)|furnace repairs?)\b/i,
    'Heating and cooling','Find a service','Plan a service visit','home',[
      ['Equipment','Know the unit','Note the model of your heating or cooling system.'],
      ['Symptoms','What changed','Describe the affected rooms and when the issue started.'],
      ['Access','Arrange a visit','Ask about appointment windows and access to the unit.','calendar']]],
  [/\bproduct demos?\b/i,
    'Product demos','Request a walkthrough','Plan your demo','laptop',[
      ['Goal','Your workflow','Choose one task you want to see from start to finish.'],
      ['Team','Who should join','Invite the people who will use the product.','calendar'],
      ['Follow-up','Compare notes','Write down questions about setup and ongoing costs.','documents']]],
  [/\b(?:hair salons?|hair colou?r(?:ing)?|blowouts?(?=\b.{0,35}hair)|curl cuts?|braids?|textured hair|haircuts?|hair stylists?|hairstylists?)\b/i,
    'Salon services','Choose a service','In the chair','salonRoom',[
      ['Shape','Cut and texture','Bring a photo of the shape you like and describe how you wear your hair most days.','curls'],
      ['Style','Length and detail','Discuss parting, length and how much time you want to spend on upkeep.','braids'],
      ['Care','At the basin','Share your wash routine and ask about care between visits.','salon']]],
  [/\b(?:boxing|boxers?|pad work|sparring|heavy bag)\b/i,
    'Training','See training','Your first round','gloves',[
      ['Gloves','Before class','Ask which gear to bring and whether gloves are available to borrow.','gloves'],
      ['Footwork','Find your stance','Tell the coach about your experience and ask where to start.','ring'],
      ['Rounds','Choose a pace','Compare pad work with group training and decide what you want to practice.','pads']],['pads','ring','gloves']],
  [/\b(?:ceramics?|pottery|porcelain|stoneware|potters?)\b/i,
    'Pieces','Browse pieces','Clay and glaze','kilnShelf',[
      ['Form','In the hand','Look at the curve of the handle and how the glaze gathers near the base.','mugs'],
      ['Surface','At the table','Compare the edges and the way light falls across the glaze.','porcelain'],
      ['Light','In the room','Consider the proportions of the base against the furniture around it.','lamp']]],
  [/\b(?:brass band|second lines?|marching band|horn section)\b/i,
    'Live events','Explore events','Plan the set','brass',[
      ['Arrival','Meeting point','Share a start time and a spot for the musicians to gather.','brass'],
      ['Route','On the move','Map any walking route, stops and cues with the band.','drum'],
      ['Finale','Closing number','Choose the moment for the last tune and tell the band how the event ends.','trumpet']],['drum','trumpet']],
  [/\b(?:bookkeeping|payroll|accountants?|accounting|tax (?:estimates?|planning|returns?))\b/i,
    'Accounting services','View services','Prepare for a meeting','accounts',[
      ['Tax calendar','Upcoming dates','Identify the period you want to discuss and any deadlines on your calendar.'],
      ['Books','Record keeping','List the accounts you use and the last month you reconciled.'],
      ['Payroll','Pay cycles','Note how often your team is paid and which reports you need.']]],
  [/\b(?:screen printing|letterpress|bookbinding)\b/i,
    'Print workshops','Explore workshops','Choose a technique','press',[
      ['Screen','Layer by layer','Think about the number of colors in your design and what you want to print on.','press'],
      ['Binding','Page by page','Consider paper weight and how flat you want an open book to lie.','book'],
      ['Press','Ink and pressure','Bring a simple design and ask how the paper will take an impression.','sleeves']],['press','book']],
  [/\b(?:elopements?|wedding photograph(?:y|ers?)|family portraits?|courthouse weddings?)\b/i,
    'Photography','Explore sessions','Photo inspiration','elopement',[
      ['Landscape','Time of day','Consider when the light reaches your chosen location.','elopement'],
      ['Family','Natural moments','Choose a place where your group can move and spend time together.','family'],
      ['Ceremony','Small details','Share the details you want to remember, from flowers to the walk outside.','wedding']]],
  [/\b(?:pilates|reformer sessions?)\b/i,
    'Pilates classes','View classes','Choose a class','reformer',[
      ['Studio','Class size','Ask how many people share the space and how the instructor introduces the equipment.','yoga'],
      ['Mat','Floor work','Find out which props to bring and how much room you will need.','mat'],
      ['Reformer','Equipment','Ask about an introduction to the carriage and springs before your first class.','pilates']]],
  [/\b(?:pediatric dent\w*|children.s dent\w*|first dental visits?)\b/i,
    'Dental visits','Explore visits','Before a first visit','pediatric',[
      ['Questions','Talk together','Ask your child what they want to know about the visit.'],
      ['Parent','In the room','Check where a parent can sit during the appointment.'],
      ['Timing','Plan ahead','Ask how long to allow and which records to bring.']],[],null,'parent'],
  [/\b(?:service monitoring|release alerts?|deployment history)\b/i,
    'Release tools','Explore release tools','Follow a deployment','wave',[
      ['Service monitoring','Before you ship','Choose which service to watch and what counts as degraded.'],
      ['Release alerts','When something changes','Decide which team needs the first alert and where it should land.'],
      ['Deployment history','After the release','Find the affected version and compare it with the last known good release.']]],
  [/\b(?:branding (?:agency|studio)|brand (?:studio|design)|hotel brand identity|guest stationery|illustrated city guides?)\b/i,
    'Brand services','See the work','Build a visual identity','swatches',[
      ['Identity','First impressions','Choose a detail that people should recognize across every piece.','stationery'],
      ['Place','Physical spaces','Look for colors and textures that carry the identity into the room.','lobby'],
      ['Print','Finding the way','Consider what a visitor will need away from the screen.','map']]],
  [/\b(?:radar imagery|shoreline change|satellite mapping|flood mapping)\b/i,
    'Capabilities','Explore the data','From orbit to shore','satellite',[
      ['Coverage','Area of interest','Mark the coastline and dates you need to compare.','radar'],
      ['Capture','Observation window','Identify the weather event and the interval between observations.','earth'],
      ['Delivery','Working with data','Choose a format and resolution for the map you need to produce.','orbit']]],
];

// A guide can cover a broader trade, but a product photo must have
// evidence of that product. Drop unmatched items instead of advertising
// them. Fill spare slots with questions about the actual service list.
const cues={
  trailRide:/desert|southwest|arizona|cactus/i, desertRide:/desert|southwest|arizona|cactus/i,
  desertDusk:/desert|southwest|arizona|cactus/i, forestRide:/woods?|forest/i,
  motorCharge:/batter|charg|electric/i, venueTour:/greenhouse|glasshouse|conservatory/i,
  museumCaptions:/captions?|multilingual|subtitles?|translation/i,
  marineCell:/batter|charg|electric/i, motorDemo:/demo|trial|harbor/i,
  glasshouse:/greenhouse|glasshouse|conservatory/i, ceremonyGarden:/garden|outdoor|oak/i,
  groomVan:/mobile|van|driveway/i, dogBath:/bath|wash/i, dogTrim:/trim|haircut|clip/i,
  incense:/incense/i, vials:/sample|collection|set|miniature/i,
  tacoVan:/truck|cart|mobile/i, tacos:/tacos?/i, quesadilla:/quesadilla/i, tamarind:/tamarind|agua fresca/i,
  popCart:/cart/i, melonPop:/watermelon/i, pineapplePop:/pineapple/i, berryPop:/strawberry/i,
  wallet:/wallet|billfold/i, belt:/belt/i, duffel:/bag|duffel/i, tattooFern:/botanical|fern|floral/i,
  oakStair:/wood|oak/i, underStair:/storage/i, rail:/rail|balustrade/i, coldBrew:/cold brew/i,
  roofHeat:/thermal|infrared/i, swarm:/swarm/i, pollinators:/flowers?|pollinat|planting/i,
  leadGlass:/repair|restor/i, glassTools:/class|workshop|lesson/i,
  puppetShop:/workshop|making/i, museumMap:/map/i, headsets:/audio|event|interpret/i,
  optical:/eyewear|glasses|frame/i, poolPump:/pump|equipment/i,

  sauna:/sauna/i,
  guava:/guava/i, coconut:/coconut/i, empanadas:/empanada/i,
  oysters:/oyster/i, lobster:/lobster/i, chowder:/chowder/i,
  ginger:/ginger/i, hibiscus:/hibiscus/i, limeBottle:/lime/i,
  curls:/curl/i, braids:/braid/i, salon:/scalp|wash|hair salon|hair colou?r|blowout/i,
  mugs:/mug/i, porcelain:/plat(?:e|ter)|porcelain/i, lamp:/lamp/i,
  heater:/water heater/i, snorkel:/snorkel/i, paddleSunset:/sunset/i,
  cleanup:/cleanup|clean.up/i, oysterReef:/oyster/i, turtle:/turtle/i,
  elopement:/elopement/i, family:/family/i, wedding:/wedding/i,
  mat:/mat\b/i, pilates:/reformer/i,
  basket:/basket/i, map:/guide|map/i, lobby:/hotel|lodging/i,
};
// Pair an illustrated guide prompt with the actual approved offering.
const illustratedOffers = {
  'Pop flavors': [
    ['Watermelon', /\bwatermelon\b/i, 'melonPop', 'Fruit pairings', 'Ask which other flavors are paired with the melon.'],
    ['Pineapple', /\bpineapple\b/i, 'pineapplePop', 'Sweet or tart', 'Find out how sweet the pineapple tastes.'],
    ['Strawberry', /\bstrawberry\b/i, 'berryPop', 'Ingredients', 'Check the ingredients if you need a dairy-free option.'],
  ],
  'Bat walks': [
    ['Dusk', /\bbat detectors?\b/i, 'batDetector', 'Listen to the calls', 'Ask how the guide uses a detector while the group watches.'],
  ],
  'Delivery services': [
    ['Pickup', /\bdocument deliver(?:y|ies)\b/i, 'documents', 'Before pickup', 'Have the recipient and delivery address ready.'],
    ['Parcel', /\bparcel pickups?\b/i, 'cargoParcels', 'At collection', 'Confirm the parcel dimensions and pickup instructions.'],
  ],
  'Pierogi menu': [
    ['Fillings', /\b(?:potato|mushroom)\b/i, null, 'Savory fillings', 'See the listed filling before choosing.'],
    ['Ingredients', /\b(?:sour )?cherr(?:y|ies)\b/i, 'cherryPierogi', 'A sweet filling', 'Ask which ingredients go into the cherry filling.'],
  ],
  'Mediation options': [
    ['Topic', /\bco[ -]parent planning\b/i, 'documents', 'Before the conversation', 'Bring the dates and topics you want to discuss.'],
    ['Format', /\bonline mediation\b/i, 'laptop', 'Joining remotely', 'Choose a quiet place and ask how to join the meeting.'],
  ],
};
const productGroups=new Set(['From the oven','Seafood menu','Drinks','Pieces']);
export function businessGuide(text,services=[],overview=text){
  const entry=bestSubject(guides,overview,services);
  if(!entry)return;
  const [match,heading,action,title,hero,scenes,gallery=[],chapter,check]=entry;
  const relevant=key=>!cues[key] || cues[key].test(text);
  const rows=scenes.filter(([,,,key])=>relevant(key));
  if (heading==='Pieces' && /\b(?:glaze|pottery|ceramics?) workshops?\b/i.test(text)) {
    const studioOptions=[
      [/\b(?:porcelain|dinnerware|tableware)\b/i,'Surface','At the table','Compare shape and finish alongside the pieces you use most.','porcelain'],
      [/\b(?:glaze|pottery|ceramics?) workshops?\b/i,'Light','In the studio','Ask which materials to bring and what you can make during a workshop.','clay'],
      [/\bmugs?\b/i,'Form','In the hand','Look at the handle and the size of the cup beside one you already use.','mugs'],
    ];
    for(const [keyword, original, detail, story, photo] of studioOptions){
      const service=services.find(value=>keyword.test(value));
      if(!service)continue;
      const name=service.split(/:\s+|\s+[—–-]\s+/)[0].trim();
      const index=rows.findIndex(row=>row[0]===original);
      const entry=[name.charAt(0).toUpperCase()+name.slice(1),detail,story,photo];
      if(index>=0)rows[index]=entry;
      else if(rows.length<3) rows.push(entry);
    }
  }
  for (const [slot, pattern, photo, detail, story] of illustratedOffers[heading] || []) {
    const index = rows.findIndex(row=>row[0]===slot);
    const service = services.map(value=>value.split(/:\s+|\s+[—–-]\s+/)[0].trim()).find(name=>pattern.test(name));
    if (index>=0 && service) {
      const label = (service[0].toUpperCase()+service.slice(1)).replace(/^Co parent\b/i,'Co-parent');
      rows[index] = [label,detail,story,photo];
    }
  }
  const matched=rows.map(row=>row[3]).filter(Boolean);
  let cover=hero;
  if((productGroups.has(heading) && matched.length<scenes.length) || (cues[hero] && !cues[hero].test(text)))
    cover=matched[0];
  if(heading==='Rides and lessons' && !relevant(hero))cover=relevant('forestRide')?'forestRide':'saddle';
  if(heading==='Estate planning' && /famil(?:y|ies)|parents?|guardians?|children/i.test(text))cover='estate';
  if(heading==='Tattoo options' && /botanical|popp(?:y|ies)|floral|flowers?/i.test(text))cover='tattooPoppies';
  if(heading==='Grooming services' && !cover)cover='dogTrim';
  if(heading==='Gatherings' && !cover)cover='reception';
  if(heading==='Stair projects' && !cover)cover='rail';
  if(heading==='Street food' && !/truck|cart|mobile/i.test(text))cover=matched[0];
  if(heading==='Pieces' && !cover)cover='kilnShelf';
  if(heading==='From the oven' && !cover)cover='cafe';
  if(heading==='Drinks' && (!cover || !/glass|bottles?/i.test(text)))cover='ice';
  if(heading==='Device repair' && !/laptops?|computers?/i.test(text))cover='device';
  if(heading==='On the water' && !/mangrove/i.test(text))cover=/snorkel/i.test(text)?'snorkel':'sandbar';
  const prompts=[
    ['Your choice','What matters','Which details would help you decide?'],
    ['Timing','The right moment','What date or occasion do you have in mind?'],
    ['Details','Before you choose','Ask about quantities, availability and options.'],
  ];
  while(rows.length<3){
    const i=rows.length;
    const [label,detail,story]=prompts[i];
    const service=services[i]?.split(/:| — /)[0].trim();
    rows.push([service && service.length<=21 && !rows.some(row=>row[0].toLowerCase()===service.toLowerCase()) ?
      service[0].toUpperCase()+service.slice(1) : label,detail,story]);
  }
  const extra=heading==='On the water' && /mangrove/i.test(text) ? ['dawn','sandbar'] :
    heading==='Pieces' && /mugs?/i.test(text) ? ['clay','mugs'] : gallery;
  const contextual=visitorGuides.includes(entry) || ['Interior painting','Delivery services','Bat walks','Radio restoration','Pierogi menu','Guest room stays','Fireplace services'].includes(heading);
  const headline=contextual ? ({
    'Rides and lessons':/trail ride/i.test(text)?'Trail rides':'Horseback riding', 'Marine equipment':'Outboard motors',
    'Grooming services':'Dog grooming', 'Estate planning':'Estate planning',
    'Shows and workshops':hero==='puppets'?'Puppet shows':'Live comedy',
    'Scent collection':'Perfume studio', 'Tour features':'Museum tours',
    'Glasswork':'Stained glass', 'Stair projects':'Custom stairs',
    'Pop flavors':'Frozen pops', 'Inspection services':'Roof surveys',
    'Court options':'Badminton', 'Hive projects':'Beekeeping', 'Interior painting':'Interior painting',
    'Delivery services':/cargo bikes?|cycle dispatch/i.test(text)?'Cargo bike delivery':undefined,
  })[heading] : undefined;
  return {topic:[match,heading,action,title,rows],hero:cover,gallery:extra.filter(relevant),
    chapter:relevant(chapter)?chapter:null,check:relevant(check)?check:null,headline,contextual};
}
