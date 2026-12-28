import test from 'node:test';
import assert from 'node:assert/strict';
import {recordingLines,recordedAnswer} from '../shared/miaReplyLibrary.js';

const workshop='Glaze workshop $38 per person, including one bowl';
const studio={business:'Moonkiln Pottery Demo',name:'Mia',
  services:['Wheel class $65 per person, including clay and firing',workshop,
    'Private pottery party from $280 for up to six guests'].join('\n'),
  details:[{name:workshop,detail:'Ask which materials to bring.'}]};
const recordings=recordingLines(studio).filter(line=>line.id==='services' || line.id.startsWith('service-'))
  .map(line=>({id:line.id,text:line.label,audio:line.id}));

test('Moonkiln class questions and quoted prices use only saved recordings',()=>{
  const ask=q=>recordedAnswer({...studio,recordings},q);
  for(const [question,id] of [
    ['What classes do you offer?','services'],['How much are your classes?','services'],
    ['How much is a wheel class?','service-0'],['What is the price of the glaze workshop?','service-1'],
    ['How much for glazing?','service-1'],['Tell me about '+workshop,'service-1'],
    ['How much is a pottery party?','service-2'],['How much for a party?','service-2']
  ]) assert.equal(ask(question).audio,id,question);
  for(const q of ['Is the wheel class free?', 'What discounts are available?', 'Is glazing available tomorrow?','How much for a sculpture class?'])
    assert.equal(ask(q).audio,undefined,q);
  assert(!recordedAnswer(studio,'How much are classes?').audio);
});

test('Moonkiln can record a separate workshop price and fall back to text on a missing clip',()=>{
  const price=recordingLines(studio).find(line=>line.id==='price-1');
  assert.equal(price.text,workshop);
  const profile={...studio,recordings:[...recordings,{id:price.id,text:workshop,audio:'quoted'}]};
  assert.equal(recordedAnswer(profile,'How much is the glaze workshop?').audio,'quoted');
  assert.equal(recordedAnswer(profile,'Tell me about '+workshop).audio,'service-1');
  assert.equal(recordedAnswer({...studio,recordings:recordings.slice(0,1)},'How much is a wheel class?').audio,undefined);
});
