import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanProfile,profileFor,welcome,reply,callIntent,previewProfile} from '../shared/rehearsal.js';
const input={name:'June',role:'assistant',tone:'Warm',business:'Iris Studio',hours:'Monday 10–6',
  services:'Haircuts\nColor',note:'Use the side entrance.',activation:true,model:'remote'};

test('draft input never applies live controls or changes the website facts',()=>{
  const {profile,business}=cleanProfile(input,true);
  assert.equal(profile.activation,undefined);
  assert.equal(profile.model,undefined);
  assert.deepEqual(business.services,['Haircuts','Color']);
  assert.equal(cleanProfile(input,false).business,undefined);
  assert.equal(cleanProfile({...input,role:'owner'},true),null);
  assert.equal(cleanProfile({...input,services:'x'.repeat(101)},true),null);
  assert.equal(cleanProfile({...input,business:''},true),null);
});
test('rehearsals use owner facts, decline unsupported questions and respect the role',()=>{
  const {profile,business}=cleanProfile(input,true);
  const p=profileFor({rehearsal:profile,business});
  assert.match(welcome(p),/June from Iris Studio/);
  assert.equal(reply(p,'When are you open?'),input.hours);
  assert.equal(reply(p,'What should I know?'),input.note);
  assert.match(reply(p,'Book a visit'),/don’t book/);
  assert.match(reply(p,'Do you have discounts?'),/don’t have/);
  assert.match(reply({...p,role:'receptionist'},'Book a visit'),/sample time/);
});

import {demoFor} from '../shared/rehearsal.js';
import {draftCommand} from '../shared/draftCommand.js';
test('share review omits private instructions and excludes old live agents',()=>{
  const {profile,business}=cleanProfile({...input,greeting:'secret greeting'},true);
  const project={agent:{},status:'draft',kind:'agent',rehearsal:profile,business};
  assert.deepEqual(Object.keys(demoFor(project)).sort(),['appointments','business','hours','location','name','role','services','tone']);
  assert.equal(demoFor({...project,rehearsal:null}),null);
  assert.equal(demoFor({...project,status:'published'}),null);
});
test('chat suggests explicit edits without mutating the original or calling a provider',()=>{
  const p={kind:'both',agent:{},site:{design:{headline:'First'},sections:[{type:'gallery'}]}};
  assert.equal(draftCommand(p,'Please change the headline to Fresh every day').body.changes.headline,'Fresh every day');
  assert.equal(draftCommand(p,'Hide gallery').body.changes.sections[0].hidden,true);
  assert.equal(draftCommand(p,'Greeting: Hello').body.rehearsal.greeting,'Hello');
  assert.equal(draftCommand({...p,kind:'website'},'Greeting: Hi'),undefined);
  assert.equal(p.site.design.headline,'First');
  assert.equal(p.site.sections[0].hidden,undefined);
  assert.equal(draftCommand(p,'delete the site'),undefined);
  assert.equal(draftCommand(p,'hide pricing'),undefined);
});

import {AGENT_TEMPLATES} from '../shared/templates.js';
import {sampleServices} from '../shared/agentExamples.js';
import {suggestedPhotos} from '../shared/templatePhotos.js';
import {photos} from '../shared/photoLibrary.js';
test('every agent example carries a relevant cover into its recommended layout',()=>{
  const covers={vet:'pets',salon:'salonRoom',dental:'dental',law:'lawOffice',medspa:'massageRoom',
    restaurant:'restaurant',business:'laptop',hvac:'home'};
  for(const {id,template} of AGENT_TEMPLATES){
    const services=sampleServices(id);
    assert.equal(suggestedPhotos(template,{services,description:''})[0],photos[covers[id]],id);
  }
});

test('caller requests map to handoff steps without treating ordinary questions as transfers',()=>{
  assert.equal(callIntent('Could you transfer me to reception?'),'transfer');
  assert.equal(callIntent('Can I speak with someone?'),'transfer');
  assert.equal(callIntent('Can I leave a message?'),'message');
  assert.equal(callIntent('When are you open?'),null);
});

test('site rehearsals answer a named service and use only the visible project guide',()=>{
  const profile={business:'Juniper Kiln',services:'Porcelain dinnerware\nGlaze workshops'};
  const site={design:{serviceDetails:[{name:'Glaze workshops',detail:'Bring a glaze sample.'}]},
    sections:[{type:'services'}, {type:'showcase',items:[{name:'Pickup',story:'Bring the pickup address.'},{name:'Glaze workshops',story:'Ask which materials to bring.'}]},
      {type:'showcase',hidden:true,items:[{name:'Password',story:'private'}]}]};
  const voice=previewProfile(profile,site);
  assert.equal(reply(voice,'Do you offer glaze workshops?'),'Glaze workshops — Bring a glaze sample.');
  assert.equal(reply(voice,'Tell me about Glaze workshops'),'Glaze workshops — Bring a glaze sample.');
  assert.equal(reply(voice,'Tell me about Pickup'),'Bring the pickup address.');
  assert.match(reply(voice,'Tell me about Password'),/don’t have/);
  assert.match(reply(voice,'How much do glaze workshops cost?'),/don’t have/);
  assert.match(reply(profile,'Do you offer glaze workshops?'),/Juniper Kiln offers glaze workshops/);
});

test('questions about a named service only quote the saved price and qualifiers',()=>{
  const p={...input,services:'Curly cut $85\nBlowout: from $45\nColor\nTrim — $25–$40'};
  assert.equal(reply(p,'How much is a blowout?'),'Blowout: from $45');
  assert.equal(reply(p,'Curly cut'),'Curly cut $85');
  assert.equal(reply(p,'What does a trim cost?'),'Trim — $25–$40');
  for (const q of ['How much for color?', 'How much for a cut?', 'What is the discount price on a blowout?', 'How much for a blowout and trim?'])
    assert.match(reply(p,q),/don’t have/);
});

test('linked transportation drafts use the saved fare and the same external handoff as Agents', async()=>{
  const {rideHandoff}=await import('../shared/rehearsal.js');
  const {rideBooking}=await import('../shared/rideJourneyData.js');
  const facts={name:'IRiE Transportation',description:'Request a ride at '+rideBooking+'.',
    services:['MCO from $150 for New Smyrna Beach pickups'],city:'New Smyrna Beach',hoursText:'By request'};
  const site={design:{business:facts,destination:'link',link:rideBooking},generation:{model:'GetDesign layout'}};
  const source=profileFor({business:facts,rehearsal:input});
  const linked=profileFor({linkedAgent:{business:facts},business:{name:'Old',services:['MCO $90']},rehearsal:input});
  assert.deepEqual(linked,source);
  for (const profile of [rideHandoff(source),previewProfile(linked,site)]) {
    assert.equal(reply(profile,'How much is a ride to MCO?'),facts.services[0]);
    assert.equal(reply(profile,'What is the MCO fare?'),facts.services[0]);
    assert.doesNotMatch(reply(profile,'How much for XYZ?'),/150/);
    assert.equal(profile.bookingLink,rideBooking);
    for (const question of ['How do I book a ride?', 'Request a ride']) {
      assert.match(reply(profile,question),/Book Irie Rides/);
    }
  }
  assert.equal(rideHandoff({...source,description:rideBooking+'.example.com'}).bookingLink,undefined);
});
