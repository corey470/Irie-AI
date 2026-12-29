import test from 'node:test';
import assert from 'node:assert/strict';
import {readReplies,formatReplies} from '../shared/miaApproved.js';
import {recordedAnswer,teachable} from '../shared/miaReplyLibrary.js';

const studio={name:'Mia',business:'Moonkiln Pottery Demo',hours:'Wednesday through Sunday',
  services:'Wheel class $65 per person, including clay and firing\nGlaze workshop $38 per person, including one bowl'};
const example='### What should I wear at the wheel?\n> Can I wear sandals?\n\nWear closed shoes.';

test('A reviewed question overrides a guessed service, with the same clip for every approved phrase',()=>{
  const [row]=readReplies(example);
  const profile={...studio,ownerReplies:[{...row,id:'answer-130'}],
    recordings:[{id:'answer-130',text:row.text,audio:'/demo-clip'}]};
  assert.equal(formatReplies([row]),example);
  for (const q of [row.question,...row.aliases]){
    assert(teachable(studio,q));
    assert.equal(recordedAnswer(profile,q).audio,'/demo-clip');
    assert.equal(recordedAnswer(profile,q).answer,row.text);
  }
  for (const q of ['Can I wear sandals after firing?','Can I not wear sandals?','What size sandals?']){
    assert.notEqual(recordedAnswer(profile,q).answer,row.text);
  }
  for (const q of ['Hours','Please tell me about Wheel class','Book a class','I want to leave a message','Where are you?']){
    assert(!teachable(studio,q));
  }
});
test('Training rejects private documents, unfinished answers and unexpected paragraphs',()=>{
  for (const input of ['# Moonkiln · MIA.md\n## Operator notes\n'+example,example+'\nConfidential','### What should I bring?',example+'\n## Notes','',example.repeat(17)]){
    assert.throws(()=>readReplies(input));
  }
  assert.deepEqual(readReplies(example.replaceAll('\n','\r\n')),readReplies(example));
});
