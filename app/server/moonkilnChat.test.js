import test from 'node:test';
import assert from 'node:assert/strict';
import {recordedAnswer,recordingLines} from '../shared/miaReplyLibrary.js';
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
