// Local acceptance run. Uses no account, model, remote assets or build credits.
import { starterExample, SITE_STARTERS } from '../shared/websiteStudio.js';
import { reviewDesign } from '../server/designReview.js';
import { designWebsite } from '../server/websiteDesign.js';

const facts = {name:'North Shore Studio',city:'Portland, Maine',
  description:'Guided breathing classes in small groups by the water.',
  services:['Breathing','Group lessons'],hoursText:'Weekdays from 9 to 5'};
for (const {id} of SITE_STARTERS.filter(s => s.design.catalog)) {
  const client = await designWebsite('test',facts,{model:'irie-template',animation:2,start:id});
  for (const [kind,site] of [['example',starterExample(id)],['client',client]]) {
    const r=await reviewDesign(site);
    if (!r.passed) process.exitCode=1;
    console.log(id,kind,r.passed?'PASS':'FAIL',JSON.stringify(r.passes));
  }
}
