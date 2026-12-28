import test from 'node:test';
import assert from 'node:assert/strict';
import {recordedAnswer,recordingLines,conversationReply} from '../shared/miaReplyLibrary.js';
import {previewProfile} from '../shared/rehearsal.js';

const about={type:'about',body:'Beginners learn to throw clay on the wheel, glaze a bowl or host a pottery party. Clay, tools and firing are included.'};
const studio=previewProfile({business:'Moonkiln Pottery Demo',name:'Mia',hours:'Wednesday through Sunday, 10 AM to 6 PM. Closed Monday and Tuesday.',location:'Lantern Bay',
  services:'Wheel class $65 per person, including clay and firing\nGlaze workshop $38 per person, including one bowl\nPrivate pottery party from $280 for up to six guests'},
  {sections:[about]});
const recordings=recordingLines(studio).map(({id,text})=>({id,text,audio:id}));
const ask=(q,last)=>recordedAnswer({...studio,recordings},q,last?.subject);

test('Moonkiln visitor paraphrases select the matching reply and recording',()=>{
  for (const [q,id] of [
    ['I’ve never touched clay. Do you have anything for beginners?','about'],
    ['How much is it to throw my first pot?','service-0'],
    ['Can you tell me what it costs to paint a bowl?','service-1'],
    ['What about a private event?','service-2'],
    ['What do you guys teach?','services'],['What do you charge?','services'],
    ['Can I compare the wheel and glazing?','services'],
    ['What days can I drop in?','hours'],['Where can I find you guys?','location']
  ]) {
    const result=ask(q);
    assert.equal(result.audio,id,q);
    assert.equal(result.answer,recordings.find(r=>r.id===id).text);
  }
});

test('Moonkiln follows the last subject, switches services and drops ambiguous context',()=>{
  const wheel=ask('Can I try the wheel?');
  assert.match(ask('And what’s included?',wheel).answer,/clay and firing/);
  const glaze=ask('How about glazing?',wheel);
  assert.match(ask('What does that cost?',glaze).answer,/\$38/);
  assert.match(ask('How much?',ask('Private pottery party?')).answer,/from \$280 for up to six/);
  assert.match(ask('What’s included?',ask('Where are you?',wheel)).answer,/Which service/);
  assert.equal(ask('How much?',undefined).audio,'services');
  assert.match(recordedAnswer(studio,'How much to throw my first pot?').answer,/\$65/);
});

test('Moonkiln will not quote unsaved offers, policies, totals or a hidden introduction',()=>{
  for (const q of ['How much for a sculpture class?', 'Can I bring my dog to the wheel class?',
    'How much is a private pottery party for 9?', 'Do you have wheel spots left?', 'Is glazing free?','Is a wheel class available tomorrow?']) {
    assert.equal(ask(q).audio,undefined,q);
    assert.doesNotMatch(ask(q).answer,/\$|Yes,/i,q);
  }
  const hidden=previewProfile({...studio,description:undefined},{sections:[{...about,hidden:true}]});
  assert(!recordingLines(hidden).some(line=>line.id==='about'));
  assert(!recordedAnswer(hidden,'Do you have anything for beginners?').answer.includes(about.body));
});

test('Moonkiln learns unfamiliar service names and vocabulary from visible copy alone',()=>{
  const revision={...studio,services:'Dawn session $72 including materials\nTwilight session from $91 including refreshments',
    description:'Make a keepsake at Dawn, or decorate a platter at Twilight.',
    topics:[{name:'What should I wear to Dawn?',text:'Wear your studio apron.'},
      {name:'Can I park nearby?',text:'Use the marked studio lot.'}]};
  const lines=recordingLines(revision).map(({id,text})=>({id,text,audio:id}));
  const type=(q,last)=>recordedAnswer({...revision,recordings:lines},q,last?.subject);
  const early=type('I’d love to make a keepsake. What would I pay?');
  assert.equal(early.audio,'service-0');
  assert.match(type('What comes with that?',early).answer,/materials/);
  const clothes=type('What do I wear?',early);
  assert.equal(clothes.audio,'topic-0');
  assert.equal(type('How much was that again?',clothes).audio,'service-0');
  const later=type('And decorating a platter?',early);
  assert.equal(later.audio,'service-1');
  assert.match(type('What’s the fee for that?',later).answer,/from \$91/);
  assert.equal(type('How much for a session?').audio,'services');
  assert.equal(type('Is there parking nearby?').audio,'topic-1');
  assert.equal(type('What’s the cancellation fee for Dawn?').audio,undefined);
  assert.equal(type('Can I still get the wheel class?').audio,undefined);
  assert.doesNotMatch(type('How much?',ask('Wheel class?')).answer,/\$65/);
  const changed={...revision,services:revision.services.replace('$72','$75')};
  assert.match(recordedAnswer(changed,'What does the keepsake cost?').answer,/\$75/);
});

test('Moonkiln picks an offering by its saved inclusions and protects unsupported follow-ups',()=>{
  for(const [q,slot] of [['Which one comes with firing?','service-0'],['How much for the one with the bowl?','service-1'],
    ['How much would a birthday celebration cost?', 'service-2'],['Can I get directions?', 'location']])
    assert.equal(ask(q).audio,slot,q);
  for(const q of ['Can I get a refund for that?', 'What if I have nine guests?', 'How much does shipping cost?', 'How much for an advanced sculpture class?', 'Is lunch included?']) {
    const result=ask(q,ask('Tell me about the wheel'));
    assert.equal(result.audio,undefined,q);
    assert.doesNotMatch(result.answer,/\$|Yes,/,q);
  }
});

test('Moonkiln clarifies vague questions and accepts typed service choices',()=>{
  const price=ask('How much?');
  assert.match(price.clarification,/Which service/);
  assert.equal(price.options.length,3);
  assert.equal(ask('The one with the bowl',price).audio,'service-1');
  const lost=ask('Do you have lockers for bags?');
  assert(lost.unanswered);
  assert.match(lost.clarification,/\?$/);
  assert.equal(ask('Hours').unanswered,undefined);
  assert.equal(ask('Glaze workshop?').clarification,undefined);
});

test('Moonkiln prompts for the service even when the menu is a rewritten voice script',()=>{
  const profile={...studio,recordings:recordings.map(r=>({...r,audio:'/recordings/'+r.id+'/version',
    text:r.id==='services'?'Moonkiln offers wheel classes, workshops and private parties.':r.text}))};
  assert.match(recordedAnswer(profile,'How much?').clarification,/Which service/);
});

test('Moonkiln clarification uses fixed recordings only with a talking profile',()=>{
  const profile={...studio,recordings};
  for (const [question,slot] of [['How much?', 'price'], ['Wheel or glaze?', 'choose'], ['Is there secure storage?', 'rephrase']]){
    const answer=conversationReply(profile,question);
    assert.equal(answer.audio,'/audio/mia/'+slot+'.mp3',question);
    assert.match(answer.answer,/\?$/);
    assert(answer.unanswered);
    assert.equal(conversationReply(studio,question).audio,undefined);
  }
});
