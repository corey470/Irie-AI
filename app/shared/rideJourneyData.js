import {photos} from './photoLibrary.js';

export const rideBooking = 'https://irietransportation.com/book.html';
export const rideReviews = 'https://irieproof.iriecommerce.com/businesses/irie-transportation';
export const rideReviewFeed = 'https://irieproof.iriecommerce.com/api/businesses/irie-transportation/public-proof';
export const ridePhone = '+13869565230';

export const ridePhotos = {
  carnival:photos.rideCarnival,
  buzz:photos.rideBuzz,
  port:photos.ridePort,
};

export const rideRoutes = [
  {code:'DAB',label:'Daytona Beach International',time:'25–35 min',fare:30,x:60,y:18},
  {code:'SFB',label:'Orlando Sanford International',time:'45–55 min',fare:55,x:40,y:53},
  {code:'MCO',label:'Orlando International',time:'60–75 min',fare:150,x:24,y:81},
  {code:'PCV',label:'Port Canaveral',time:'60–75 min',fare:null,x:79,y:83},
];
export const hourlyRate = 100;
export const hourlyMinimum = 3;
export const hourlyMileage = 25;

export const rideFleet = [
  {id:'carnival',label:'Kia Carnival',alt:'Black Kia Carnival beside a palm-lined driveway',
    description:'Room for families, extra luggage and easy boarding. A good fit for airport pickups and cruise transfers.'},
  {id:'buzz',label:'Volkswagen ID. Buzz',alt:'Blue and white Volkswagen ID. Buzz parked beside a Florida beach boardwalk',
    description:'A quiet all-electric ride for airport trips, coastal evenings and hourly reservations.'},
];

// Enable these business-specific modules only for the named business with
// its own booking URL selected as the primary destination.
export function hasRideJourney(site) {
  if (site?.example || site?.generation?.model !== 'GetDesign layout' ||
      !/^irie transportation$/i.test(site.design?.business?.name?.trim() || '')) return false;
  return (site.design.destination === 'link' ? site.design.link : site.booking) === rideBooking;
}

export const rideEstimateRules = {routes:rideRoutes,hourlyRate,hourlyMinimum,maxHours:10};

export const rideQuestions = [
  {name:'What if my flight is delayed?',detail:'Include your flight number when requesting a ride. Irie monitors the flight and coordinates the pickup if timing changes.'},
  {name:'Can I bring a mobility aid?',detail:'Include the equipment and any extra boarding time in your request so Irie can plan the vehicle and pickup.'},
  {name:'How do I know the final fare?',detail:'The estimator gives starting fares from New Smyrna Beach. Irie reviews your route and sends the final quote in writing.'},
];
