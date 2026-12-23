// A match can supply section labels and questions. Only the customer's text
// supplies services, availability, prices and contact details. Optional product
// images need evidence in the description or the approved service list.
export const visitorGuides = [
  [/\b(?:horseback|horse riding|trail rides?|riding lessons?|equestrian)\b/i,
    'Rides and lessons','Compare rides','Before you saddle up','trailRide',[
      ['Trail','Pick your route','Compare time in the saddle and the terrain with your riding experience.','desertRide'],
      ['Saddle','A comfortable fit','Tell the guide who is riding for the first time and ask what to wear.','saddle'],
      ['Timing','Meet your guide','Check where to meet and how early to arrive before the ride.','desertDusk']],['desertDusk','saddle']],
  [/\b(?:perfum(?:e|es|ery|er)|fragrance[s]?|cologne|scent oils?)\b/i,
    'Scent collection','Explore scents','Find your scent','perfume',[
      ['Notes','First impression','Which notes do you gravitate toward in a fragrance?','scentNotes'],
      ['Room','Scent at home','Compare how incense fills a room with the way an oil wears on skin.','incense'],
      ['Samples','Take your time','Try one scent at a time and revisit it once it settles.','vials']]],
  [/\b(?:outboards?|boat motors?|marine propulsion|electric boat motors?)\b/i,
    'Marine equipment','See equipment','Plan your installation','outboard',[
      ['Fit','At the stern','Bring your boat model and transom measurements to discuss motor fit.','dockMotor'],
      ['Power','Typical trip','How far do you travel between opportunities to charge?','motorCharge'],
      ['On the water','Try the controls','Ask how to arrange a demonstration and what to bring.','motorDemo']],[],'marineCell'],
  [/\b(?:wedding venues?|wedding receptions?|garden ceremonies|reception halls?|event venues?)\b/i,
    'Gatherings','Explore events','Plan a venue tour','glasshouse',[
      ['Ceremony','Walk the aisle','Where will guests enter and what is the backup plan for rain?','ceremonyGarden'],
      ['Dinner','Set the tables','Bring a guest count and compare seating plans for the reception.','reception'],
      ['Tour','Visit the venue','Ask to see the space at the time of day you have in mind.','venueTour']]],
  [/\b(?:(?:pet|canine|dog|puppy|doggy|mobile dog) groom(?:ers?|ing)|dog baths?|grooming van|groom(?:ing)? (?:pets|dogs))\b/i,
    'Grooming services','See grooming','Before the groom','groomVan',[
      ['Coat','Bath and brush','Describe your dog’s coat, any tangles and the care routine at home.','dogBath'],
      ['Trim','Length and shape','Bring a photo of the length you want to keep.','dogTrim'],
      ['Arrival','Meeting your dog','Tell the groomer how your dog responds to water and clippers.','pets']],[],null,'dogBath'],
  [/\b(?:comedy|stand[ -]up shows?|open mic nights?|improv workshops?)\b/i,
    'Shows and workshops','See the lineup','Plan a night out','comedy',[
      ['Audience','Take a seat','Choose a show and check the doors and start times.','theaterSeats'],
      ['Open mic','Take the stage','Ask how to get on the list and how many minutes to prepare.','micNight'],
      ['Practice','Try a workshop','Check whether the group welcomes first-time performers.','comedy']],['comedy','micNight','theaterSeats']],
  [/\b(?:interpreters?|interpretation|translation|translators?|language services)\b/i,
    'Language services','Compare services','Request a quote','interpreter',[
      ['Language pair','Who needs to understand?','Specify the spoken or written languages and the direction of translation.','interpreter'],
      ['Format','Live or written','For a document, note the word count. For a meeting, estimate the time.','documents'],
      ['Delivery','Date and place','Share your deadline and whether participants will join in person or online.','headsets']],['documents','headsets']],
  [/\b(?:taco trucks?|taquer[ií]as?|fish tacos?|quesadillas?|taco stands?)\b/i,
    'Street food','See the menu','Choose your order','tacoVan',[
      ['Tacos','From the grill','Ask which toppings come with the tacos and choose your salsa.','tacos'],
      ['Quesadillas','From the griddle','Check the filling and ask which sides come with the quesadilla.','quesadilla'],
      ['Agua fresca','Something cold','Ask which flavors are available today.','tamarind']]],
  [/\b(?:estate planning|probate|wills? and trusts?|write wills|living trusts?)\b/i,
    'Estate planning','Explore planning','Your introductory call','lawOffice',[
      ['Priorities','What prompted the call?','Note the questions you want to discuss with the attorney.','estate'],
      ['People','Family and caregivers','Think about who you want involved in the conversation.'],
      ['Documents','Existing plans','Ask which documents to bring and how to share them privately.']]],
  [/\b(?:puppets?|puppetry|puppeteers?|marionettes?)\b/i,
    'Shows and workshops','See the program','Plan a performance','puppets',[
      ['Audience','Age and group size','Tell the troupe how many people will attend and their age range.','puppets'],
      ['Stage','Space and setup','Describe the performance area and ask about setup time.','puppetStage'],
      ['Dates','Touring schedule','Suggest a few dates and ask about a hands-on session after the show.','puppetShop']],['puppetStage','puppetShop']],
  [/\b(?:coffee (?:roasters?|roasting|subscriptions?|beans?)|roast coffee|roastery|cold brew|single.origin beans)\b/i,
    'Coffee selection','Explore coffee','Find your brew','roaster',[
      ['Beans','Roast and grind','Choose a roast and tell the roaster which brewing method you use.','beans'],
      ['Cold brew','Over ice','Check the mixing instructions before pouring over ice.','coldBrew'],
      ['Frequency','Your coffee routine','How many cups do you brew in a week? Compare that with the size of each bag.','latte']]],
  [/\b(?:popsicles?|ice pops?|fruit pops?|paletas?|frozen pops?|ice lollies|(?:watermelon|pineapple|strawberry|mango)(?: [a-z]+){0,2} (?:ice |frozen )?pops?)\b/i,
    'Pop flavors','Pick a flavor','Choose a pop','popCart',[
      ['Watermelon','Fruit pairings','Ask which other flavors are paired with the melon.','melonPop'],
      ['Pineapple','Sweet or tart','Find out how sweet the pineapple tastes.','pineapplePop'],
      ['Strawberry','Ingredients','Check the ingredients if you need a dairy-free option.','berryPop']]],
  [/\b(?:tattoos?|tattooing|tattooists?|flash designs?|body art)\b/i,
    'Tattoo options','See styles','Plan your tattoo','tattooStudio',[
      ['Style','Line and detail','Choose references for the line weight and shapes you like.','tattooFern'],
      ['Placement','Size and position','Estimate the dimensions and where the design will sit.','tattooStudio'],
      ['Consultation','Share a reference','For a cover-up, ask how to send a clear photo of the existing ink.','tattooInk']]],
  [/\b(?:swimming pools?|(?:pool|pools) (?:care|cleaning|cleaners?|repairs?|service|maintenance|pumps?)|saltwater conversions?)\b/i,
    'Pool services','See pool services','Request a pool visit','pool',[
      ['Water','Current condition','Describe the water color and when you first noticed a change.','poolWater'],
      ['Equipment','Pump and filter','Have the pump model and a photo of the equipment handy.','poolPump'],
      ['Access','Plan the visit','Confirm the service area and how the crew can reach the pool.','poolGate']]],
  [/\b(?:optometr\w*|opticians?|eye exams?|eyewear|contact lens(?:es)?|vision care)\b/i,
    'Eye care','See eye care','Your eye exam','optometry',[
      ['Glasses','Existing eyewear','Bring your current glasses so you can discuss what works and what has changed.','optical'],
      ['Routine','Daily activities','Note when you notice a difference in your vision, such as reading or driving.'],
      ['Fitting','Questions to ask','Ask about frame fit or contact lens options at the visit.']],[],null,'optical'],
  [/\b(?:leather(?:work|craft| goods| bags?| belts?| wallets?| accessories| shop| studio| handbags?)|saddle.stitched|billfolds?)\b/i,
    'Leather goods','Browse leather goods','Leather and finish','leather',[
      ['Stitching','Look closely','Compare thread color and edge finishing on a piece you like.','wallet'],
      ['Sizing','Measure the fit','Ask which measurements are needed for a custom fit.','belt'],
      ['Personal details','Make it yours','Choose a leather color and ask where initials can go.','duffel']]],
  [/\b(?:staircases?|stairs?|stairways?|banisters?|balustrades?|stair rails?)\b/i,
    'Stair projects','Explore stair work','Measure the space','oakStair',[
      ['Layout','Floor to floor','Share a photo of the stairs and any measurements you already have.','stairPlan'],
      ['Rails','Lines and finishes','Compare the rail profile with finishes in adjoining rooms.','rail'],
      ['Storage','Below the stairs','Consider what you need to reach from the space underneath.','underStair']]],
  [/\b(?:badminton|shuttlecocks?)\b/i,
    'Court options','Choose how to play','Find a game','badmintonHall',[
      ['Court','Pick a time','Share your preferred time and the number of players.','badmintonHall'],
      ['Partner','Pair up','Ask about matching with a partner at your level.','badminton'],
      ['Equipment','Pack your bag','Check which shoes, rackets and shuttles to bring.','shuttle']],['badminton','badmintonHall','shuttle']],
  [/\b(?:museum (?:tours?|software|apps?)|museum audio guides?|museums?.{0,45}tours?|exhibit tours?)\b/i,
    'Tour features','See the features','Try a museum tour','museum',[
      ['Listen','At the exhibit','Open an exhibit stop and try the audio guide on a phone.','museumAudio'],
      ['Navigate','Between galleries','Follow the route to the next stop using the map.','museumMap'],
      ['Read','Language access','Check how a visitor selects a language and follows the captions.','museumCaptions']]],
  [/\b(?:drone inspections?.{0,35}roofs?|roof (?:surveys?|photography|inspections?)|drones?.{0,40}roofs?|aerial roof inspections?)\b/i,
    'Inspection services','See inspections','Plan a roof survey','roofDrone',[
      ['Site','Roof and access','Identify the building, the section of roof and any access constraints.','roof'],
      ['Scan','Areas of interest','Ask whether a thermal scan would help answer your question.','roofHeat'],
      ['Report','What to document','List the roof areas you need photographed or annotated.','documents']]],
  [/\b(?:massage|massages|massage therapy|bodywork)\b/i,
    'Massage sessions','Compare sessions','Choose a session','massageTable',[
      ['Focus','Your routine','Tell the therapist which areas you want to focus on.','massage'],
      ['Pressure','Personal preference','Describe what feels comfortable and what you would like to avoid.','massageOil'],
      ['Length','Time on the table','Compare session lengths and choose a time that fits your day.','massageRoom']]],
  [/\b(?:stained glass|leaded glass|glass restoration|transom windows?)\b/i,
    'Glasswork','Explore glasswork','Inside the glass studio','glassArch',[
      ['Light','Window position','Take a photo of the opening when daylight comes through it.','glassLight'],
      ['Repair','Existing panel','Share a close view of the glass and the condition of the lead.','leadGlass'],
      ['Workshop','Tools and materials','Ask which tools and materials are provided for the class.','glassTools']]],
  [/\b(?:beekeep(?:ing|ers?)|apiar(?:y|ies|ists?)|swarm rescue|honeybees?|bee hives?|beehives?)\b/i,
    'Hive projects','Explore projects','Help the pollinators','hive',[
      ['Swarm','Request help','Contact a local beekeeper with the location and a description of the swarm.','swarm'],
      ['Learn','Meet the colony','Ask about beginner sessions and what to bring.','bees'],
      ['Plant','Volunteer outdoors','Find out which native plants are needed and when to join the team.','pollinators']]],
];
