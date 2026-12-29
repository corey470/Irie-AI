// Local files only. Keys describe the actual image, independent of layout.
const path = (group, file, ext='webp') => '/site-images/'+group+'/'+file+'.'+ext;
const photo = name => '/library/'+name+'.webp';
export const photos = {
  ...Object.fromEntries((
    'batWalk batDetector radioBench pierogiPlate cherryPierogi cargoParcels mediationTable guestRoom fireplace '+
    'museumCaptions tattooPoppies interiorPaint '+
    'scentNotes poolGate glassLight stairPlan massageRoom massageOil motorCharge venueTour forestRide '+
    'trailRide saddle desertRide perfume incense vials outboard marineCell dockMotor '+
    'glasshouse ceremonyGarden reception groomVan dogBath dogTrim comedy micNight theaterSeats '+
    'interpreter documents headsets tacoVan tacos quesadilla tamarind lawOffice estate '+
    'puppets puppetShop puppetStage roaster beans coldBrew popCart melonPop pineapplePop '+
    'berryPop tattooStudio tattooInk tattooFern pool poolPump poolWater optometry optical '+
    'leather wallet belt duffel oakStair rail underStair badminton shuttle '+
    'badmintonHall museum museumAudio museumMap roofDrone roofHeat roof massage massageTable '+
    'glassArch leadGlass glassTools hive bees pollinators swarm desertDusk motorDemo '+
    'winterCabin sauna snowshoes bikeLane pads repair dawn parent clay '+
    'pastryCase bottles kilnShelf tools bikeCoast needle salonRoom shellfish cleanup '+
    'kayak snorkel paddleSunset dunes seagrass oysterReef turtle sandbar marsh '+
    'cargoBike basket handlebar bouquet florist lilies vinyl press sleeves '+
    'guava coconut empanadas oysters lobster chowder ginger hibiscus limeBottle '+
    'pipes faucet heater curls braids salon device gloves ring '+
    'brass drum trumpet mugs porcelain lamp elopement family wedding '+
    'reformer mat pilates lobby stationery map radar pediatric accounts '+
    'pancakes toast grapefruit brunch cafe latte shake sliders grill '+
    'lens filters strap book swatches illustration yoga lodge boat kitten shelf table laptop microphone calendar')
    .split(' ').map(name=>[name,photo(name)])),
  burger:path('bistro','hero'), fries:path('bistro',1), lime:path('bistro',2),
  cones:path('bistro',3), melts:path('bistro',4), salad:path('bistro',5),
  sorbet:path('essence',1), greens:path('essence',2), carrots:path('essence',3),
  glasses:path('essence',4), restaurant:path('essence',5), beets:path('essence','hero'),
  lemon:path('fizz',1), ruby:path('fizz',2), orange:path('fizz',3), ice:path('fizz',4),
  citrus:path('fizz',5), cans:path('fizz','hero'), soda:path('fizz','pulse'),
  office:path('crosshaven','example','jpg'), piano:path('encore','example','jpg'),
  pets:path('hugo','example','jpg'), wave:path('auralink','relay'), darkWave:path('auralink','hero'),
  chair:path('katachi','hero'), patchwork:path('katachi',1), sofa:path('katachi',2),
  oak:path('katachi',3), armchair:path('katachi',4), fabric:path('katachi',5),
  home:path('hously','example','jpg'), coast:path('hously',1,'jpg'), courtyard:path('hously',2,'jpg'),
  room:path('stillpoint','example','jpg'), library:path('stillpoint',1,'jpg'), lounge:path('stillpoint',2,'jpg'),
  plan:path('mono','hero'), elevation:path('mono',1), entry:path('mono',2), model:path('mono',3),
  section:path('mono',4), facade:path('mono',5),
  leaf:path('stillness',1), linen:path('stillness',2), river:path('stillness',3), bench:path('stillness',4),
  water:path('stillness',5), meadow:path('stillness','hero'), mountains:path('terra','hero'),
  canopy:path('terra',1), moss:path('terra',2), woods:path('terra',3),
  road:'/templates/open-road/open-road.webp', cabin:'/templates/open-road/north-cabin.webp',
  stars:'/templates/open-road/deep-field.webp', camera:'/templates/signal-bloom/helioform.webp',
  dental:'/showcase/tonys-treatment-room.webp', shades:'/showcase/tonys-shade-guide.webp',
  rideCarnival:'/journeys/irie-transportation/carnival.webp',
  rideBuzz:'/journeys/irie-transportation/id-buzz.webp',
  ridePort:'/journeys/irie-transportation/port.webp',
  paintedLiving:'/showcase/dezzyraes/terracotta-living.webp',
  paintedKitchen:'/showcase/dezzyraes/sage-kitchen.webp',
  paintedBedroom:'/showcase/dezzyraes/rose-bedroom.webp',
  launch:'/showcase/farline-launch-hero.webp', hangar:'/showcase/farline-payload-hangar.webp',
  liftoff:path('spacex','hero'), trail:path('spacex',1), rocket:path('spacex',2),
  orbit:path('spacex',3), satellite:path('spacex',4), earth:path('spacex',5),
};
export const libraryPaths = new Set(Object.values(photos));
