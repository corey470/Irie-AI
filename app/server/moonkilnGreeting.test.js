import test from 'node:test';
import assert from 'node:assert/strict';
import {linkedAnswers} from './linkedAnswers.js';
import {welcome,profileFor,previewProfile, demoFor} from '../shared/rehearsal.js';
import {greetingClip,recordingLines} from '../shared/miaReplyLibrary.js';

const greeting='Hi, I’m Mia at Moonkiln! Would you like to throw your first pot, glaze a bowl or plan a pottery party?';
const site={kind:'both',status:'draft',agent:{},business:{name:'Moonkiln Pottery Demo'},site:{sections:[]}};
const agent={business:{name:'Moonkiln Pottery Demo',services:['Wheel class $65 per person']},
  rehearsal:{name:'Mia',role:'assistant',tone:'Warm',greeting,note:'Internal studio note'}};
const draft=(source=agent)=>previewProfile(profileFor(linkedAnswers(site,source,{ownerPreview:true})),site.site);

test('Moonkiln website reads the current greeting on open, edit and reset without copying private notes',()=>{
  assert.equal(welcome(draft()),welcome(profileFor(agent)));
  assert.equal(draft().note,'');
  const changed={...agent,rehearsal:{...agent.rehearsal,greeting:'Welcome back to Moonkiln!'}};
  assert.equal(welcome(draft(changed)),changed.rehearsal.greeting);
  const blank=draft({...agent,rehearsal:{...agent.rehearsal,greeting:''}});
  assert.equal(welcome(blank),welcome({...draft(),greeting:''}));
  assert.equal(site.rehearsal,undefined);
});

test('Moonkiln owner greeting stays out of shared demos, copies and unrelated links',()=>{
  assert.equal(linkedAnswers(site,agent).rehearsal.greeting,undefined);
  assert.equal(demoFor(linkedAnswers(site,agent,{ownerPreview:true})).greeting,undefined);
  assert.equal(linkedAnswers({...site,business:{name:''}},agent,{ownerPreview:true}).rehearsal.greeting,undefined);
  assert.equal(linkedAnswers(site,null,{ownerPreview:true}),site);
});

test('Moonkiln never substitutes a stale recording for the saved greeting',()=>{
  const profile=draft();
  const saved={id:'welcome',audio:'/clip',text:greeting};
  assert.equal(recordingLines(profile).find(line=>line.id==='welcome').text,greeting);
  assert.equal(greetingClip({...profile,recordings:[saved]}),saved);
  assert.equal(greetingClip({...profile,recordings:[{...saved,text:'Earlier Moonkiln greeting'}]}),undefined);
  assert.equal(greetingClip({...profile,greeting:'',recordings:[saved]}),saved);
});
