import {hourlyMinimum, rideRoutes, rideFleet, rideEstimateRules} from '../../shared/rideJourneyData.js';

const recording=(file,text,options)=>({audio:'/audio/irie-rides/'+file+'.mp3',text,options});
export const rideIntro=recording('opening',"Hi, this is IRiE Transportation. Let’s get your booking request set up. Where are you headed?");
const rides=recording('trip_type','Do you need a one-way ride, a round trip, or an hourly driver?', ['One way','Round trip','Hourly service']);
const mode=recording('airport_mode','Does the ride start or end at an airport?', ['Airport transfers','Port Canaveral cruise rides']);
const airport=recording('airport_service_area_id','Which airport?',rideRoutes.filter(r=>r.code!=='PCV').map(r=>r.label));
const duration=recording('hourly_hours','How many hours do you need the driver?',
  Array.from({length:rideEstimateRules.maxHours-hourlyMinimum+1},(_,i)=>(hourlyMinimum+i)+' hours'));
const vehicle=recording('vehicle_type','Do you prefer a particular vehicle?',rideFleet.map(v=>v.label));

const passengers=recording('passengers','How many passengers are riding?',
  ['1 rider','2 riders','3 riders','4 riders','5 riders','6 riders']);
const bags=recording('luggage','How many bags will you bring?',
  ['No bags','1 bag','2 bags','3 bags','4 bags','5+ bags']);
const review=recording('review','Please review your ride details.');

export function rideReply(question) {
  const q=question.trim().toLowerCase().replace(/[?.!]+$/,'');
  const prompt=(line,field,value)=>({...line,includeDetails:q.startsWith('tell me about ') ||
    /services|fare|price|cost|quote|estimate|hourly service|cruise rides|airport transfers/.test(q),update:field && {field,value}});
  if (/^(round trip|return|one[ -]way)$/.test(q))
    return prompt(mode,'direction',q==='one way'||q==='one-way'?'one-way':'return');
  const chosen=rideFleet.find(item=>item.label.toLowerCase()===q || q.endsWith('about '+item.label.toLowerCase()));
  if (chosen) return prompt(passengers,'vehicle',chosen.id);
  if (passengers.options.some(choice=>choice.toLowerCase()===q)) return prompt(bags,'riders',question);
  if (bags.options.some(choice=>choice.toLowerCase()===q)) return prompt(review,'bags',question);
  const hours=duration.options.find(value=>value===q);
  if (hours) return prompt(vehicle,'hours',hours.split(' ')[0]);
  const route=rideRoutes.find(r=>q===r.code.toLowerCase() || q.includes(r.label.toLowerCase()));
  if (route) return prompt(vehicle,'route',route.code);
  if (/^(?:driver|car|fleet|fleet options|vehicle|vehicles|van|vans|which vehicle|what vehicles do you have)$/.test(q)) return prompt(vehicle);
  if (/\b(hourly|hourly driver)\b/.test(q)) return prompt(duration,'route','hourly');
  if (/\b(port canaveral|cruises?|cruise rides?)\b/.test(q)) return prompt(vehicle,'route','PCV');
  if (/\b(airport|airports|airport transfers?)\b/.test(q)) return prompt(airport);
  if (/\b(book|booking|estimates?|price|fare|cost|quote|how much|request a ride|reserve|services|options|plan a ride)\b/.test(q))
    return prompt(rides);
  return null;
}
