import { createElement as h, useEffect, useRef } from 'react';
import { rideBooking, rideReviews, rideReviewFeed, ridePhone, rideRoutes, rideFleet,
  hourlyRate, hourlyMinimum, hourlyMileage, rideEstimateRules, rideQuestions } from './rideJourneyData.js';
import { mountRideJourney, rideEstimate } from './rideJourneyRuntime.js';

const picture = (src,alt) => h('img',{src,alt,loading:'lazy',decoding:'async'});
const rideAction = (label='Request a ride') => h('a',{href:rideBooking,className:'ride-action'},label);
const ask = (mia,topic,label) => mia && h('button',{type:'button','data-mia-topic':topic,className:'scratch-ask'},
  label || 'Ask '+mia+' about '+topic);
const fareLabel = fare=>fare==null?'Custom quote':'From $'+fare;

export function RideJourneyControls() {
  const marker = useRef(null);
  useEffect(()=>{
    const root = marker.current?.closest('[data-ride-journey]');
    if (root) return mountRideJourney(root,rideEstimate,rideEstimateRules,rideReviewFeed);
  },[]);
  return h('span',{ref:marker,hidden:true});
}

export const RIDE_JOURNEY_SCRIPT = `document.querySelectorAll('[data-ride-journey]').forEach(root=>(
  ${mountRideJourney.toString()})(root,${rideEstimate.toString()},${JSON.stringify(rideEstimateRules)},${JSON.stringify(rideReviewFeed)}));`;

export function RideMap({mia}) {
  return h('section',{id:'routes',className:'ride-chapter ride-map-chapter','aria-labelledby':'ride-map-heading'},
    h('div',{className:'ride-intro'},
      h('h2',{id:'ride-map-heading'},'Where are you headed?'),
      h('p',null,'Explore trips from New Smyrna Beach to Central Florida airports and Port Canaveral.')),
    h('div',{className:'ride-map-grid'},
      h('div',{className:'ride-map','aria-label':'Central Florida route map'},
        h('svg',{viewBox:'0 0 400 300',preserveAspectRatio:'none','aria-hidden':true},
          h('path',{d:'M282 0 Q270 60 310 120 Q345 190 379 300 H400 V0Z',fill:'#b4dce2'}),
          h('path',{d:'M282 0 Q270 60 310 120 Q345 190 379 300',fill:'none',stroke:'#577f88',strokeWidth:2}),
          h('path',{d:'M0 107Q133 96 286 98M0 206Q154 165 344 179M114 0Q105 113 100 300M212 0Q193 134 184 300',fill:'none',stroke:'#c3d9d0'}),
          ...rideRoutes.map(({code,x,y})=>h('path',{key:code,'data-map-line':code,className:code==='MCO'?'is-active':undefined,
            d:`M268 126 Q${(x*4+268)/2-12} ${(y*3+126)/2-15} ${x*4} ${y*3}`,fill:'none'}))),
        h('span',{className:'ride-map-base'},'New Smyrna Beach'),
        ...rideRoutes.map(({code,label,x,y})=>h('button',{key:code,type:'button','data-route':code,
          'aria-label':'View route to '+label,'aria-pressed':code==='MCO',style:{left:x+'%',top:y+'%'}},code))),
      h('div',{className:'ride-map-reading','aria-live':'polite'},
        ...rideRoutes.map(({code,label,time,fare})=>h('div',{key:code,'data-route-description':code,hidden:code!=='MCO'},
          h('h3',null,label),
          h('p',{className:'ride-route-time'},'About '+time+' from New Smyrna Beach'),
          h('p',{className:'ride-route-fare'},fareLabel(fare)))),
        h('p',null,'Your written quote confirms the final fare.'),
        h('div',{className:'ride-actions'},h('a',{href:'#estimate',className:'ride-action'},'Estimate my ride'),
          ask(mia,'Airport transfers')))));
}

export function RideFleet({photos,mia}) {
  return h('section',{id:'fleet',className:'ride-chapter ride-fleet-chapter','aria-labelledby':'ride-fleet-heading'},
    h('div',{className:'ride-intro'},h('h2',{id:'ride-fleet-heading'},'Choose room for the ride'),
      h('p',null,'Compare the cabins before you request a vehicle. Irie confirms availability with your quote.')),
    h('div',{className:'ride-choice',role:'group','aria-label':'Filter fleet'},
      h('button',{type:'button','data-fleet-choice':'all','aria-pressed':true},'Both vehicles'),
      ...rideFleet.map(({id,label})=>h('button',{key:id,type:'button','data-fleet-choice':id,'aria-pressed':false},label))),
    h('div',{className:'ride-fleet'},
      ...rideFleet.map(({id,label,alt,description})=>h('article',{key:id,'data-vehicle':id},
        picture(photos[id],alt),h('div',null,h('h3',null,label),h('p',null,description),ask(mia,label))))));
}

export function RideCruise({photos,mia}) {
  return h('aside',{className:'ride-cruise','aria-labelledby':'ride-cruise-heading'},
    picture(photos.port,'Palms and a cruise ship along a Florida harbor'),
    h('div',null,h('h3',{id:'ride-cruise-heading'},'From your door to the ship'),
      h('p',null,'Share your ship, terminal and boarding window. Plan the return pickup and space for your luggage in the same request.'),
      ask(mia,'Port Canaveral cruise rides')));
}

export const rideSampleTopic = 'Try a sample ride request';

export function RideEstimator({mia,sample}) {
  return h('section',{id:'estimate',className:'ride-chapter ride-estimate-chapter','aria-labelledby':'ride-estimate-heading'},
    h('div',{className:'ride-intro'},h('h2',{id:'ride-estimate-heading'},'Know your starting fare'),
      h('p',null,'Estimates start in the New Smyrna Beach area. Your written quote accounts for the exact route, stops and trip details.')),
    h('div',{className:'ride-estimator'},
      h('fieldset',null,h('legend',null,'Trip details'),
        h('label',null,'Destination',h('select',{'data-estimate-route':'',defaultValue:'MCO'},
          ...rideRoutes.map(({code,label})=>h('option',{key:code,value:code},label)),
          h('option',{value:'hourly'},'Hourly service'))),
        h('label',null,'Trip direction',h('select',{'data-estimate-direction':''},
          h('option',{value:'one-way'},'One way'),h('option',{value:'return'},'Round trip'))),
        h('label',{hidden:true},'Hours with driver',h('select',{'data-estimate-hours':''},Array.from({length:rideEstimateRules.maxHours-hourlyMinimum+1},(_,i)=>
          h('option',{key:i},hourlyMinimum+i)))),
        h('label',null,'Vehicle preference',h('select',{'data-estimate-vehicle':''},
          h('option',{value:''},'No preference'),...rideFleet.map(({id,label})=>h('option',{key:id,value:id},label))))),
      h('div',{className:'ride-total',role:'status'},h('span',null,'Estimated starting fare'),
        h('strong',{'data-estimate-total':''},fareLabel(rideRoutes[2].fare)),
        h('p',{'data-trip-notes':''},'Orlando International · One way · No preference'),
        h('small',null,'Keep these details handy for the request form.'))),
    h('p',{className:'ride-fine'},'Hourly rides start at $'+hourlyRate+'/hour, with a '+hourlyMinimum+'-hour minimum and '+hourlyMileage+' miles included per hour.'),
    h('div',{className:'ride-actions'},sample ? ask(mia,rideSampleTopic,rideSampleTopic)
      : rideAction('Continue to Book Irie Rides'),ask(mia,'booking','Ask '+mia+' how to request a ride')));
}

export function RideStory({questions}) {
  return h('section',{id:'how-it-works',className:'ride-chapter ride-story-chapter','aria-labelledby':'ride-story-heading'},
    h('div',{className:'ride-intro'},h('h2',{id:'ride-story-heading'},'From request to pickup')),
    h('ol',{className:'ride-story'},[
      ['Share the trip','Give us your pickup and destination, flight or cruise details, passenger count and luggage.'],
      ['Get a written confirmation','Corey checks availability and confirms the vehicle, time and exact price.'],
      ['Know who’s coming','On ride day, coordinate with Irie directly and get updates if your timing changes.'],
    ].map(([title,detail])=>h('li',{key:title},h('h3',null,title),h('p',null,detail)))),
    questions && h('div',{id:'ride-faq',className:'ride-faq'},h('h3',null,'Before you book'),
      ...rideQuestions.map(({name,detail})=>h('details',{key:name},h('summary',null,name),h('p',null,detail)))));
}

export function RideReviews() {
  return h('section',{id:'reviews',className:'ride-chapter ride-review-chapter','aria-labelledby':'ride-reviews-heading'},
    h('div',{className:'ride-intro'},h('h2',{id:'ride-reviews-heading'},'What riders say')),
    h('div',{'data-rider-reviews':'',className:'ride-reviews'}),
    h('a',{href:rideReviews,className:'scratch-ask'},'Read published reviews on Irie Proof'));
}

export function RideContact({sample,mia} = {}) {
  if (sample) return h('section',{id:'visit',className:'ride-chapter ride-contact-chapter','aria-labelledby':'ride-contact-heading'},
    h('div',{className:'ride-intro'},h('h2',{id:'ride-contact-heading'},'Try the ride request'),
      h('p',null,'Review your sample itinerary and see the confirmation a visitor would receive.')),
    ask(mia,rideSampleTopic,rideSampleTopic));

  return h('section',{id:'visit',className:'ride-chapter ride-contact-chapter','aria-labelledby':'ride-contact-heading'},
    h('div',{className:'ride-intro'},h('h2',{id:'ride-contact-heading'},'Ready when you are'),
      h('p',null,'Send your itinerary and receive the price and pickup details in writing before confirming.')),
    h('div',{className:'ride-actions'},rideAction(),
      h('a',{href:'tel:'+ridePhone},'Call (386) 956-5230'),
      h('a',{href:'https://irietransportation.com/customer-portal.html'},'My rides')));
}
