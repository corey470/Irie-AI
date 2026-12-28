import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync,readdirSync} from 'node:fs';
import {mp3Frames} from './miaRecordings.js';
import {recordedAnswer,recordingLines} from '../shared/miaReplyLibrary.js';
import {rideReply} from '../src/lib/rideReplies.js';

test('business replies use the matching transcript for both the prompt and a typed question',()=>{
  const profile={name:'Mia',business:'River Studio',services:'Airport transfers\nPrivate cars',
    topics:[{name:'Airport transfers',text:'Airport transfers by arrangement.'}],
    hours:'Weekends',location:'New Smyrna Beach',role:'receptionist',appointments:'off'};
  const lines=recordingLines(profile);
  assert(!lines.some(x=>JSON.stringify(x).includes('undefined')));
  assert(!recordingLines({...profile,name:'Jo'}).length);
  const recordings=[{id:'service-0',text:'Which airport?',audio:'/approved.mp3'}];
  for(const query of ['Do you offer airport transfers?','Tell me about Airport transfers','Airport transfers']){
    const {answer,audio}=recordedAnswer({...profile,recordings},query);
    assert.deepEqual({answer,audio},{answer:'Which airport?',audio:'/approved.mp3'});
  }
  assert.equal(recordedAnswer({...profile,recordings},'Hours').answer,'Weekends');
  assert(!recordedAnswer({...profile,recordings},'Is there a discount on airport transfers?').audio);
  assert(!recordedAnswer({...profile,recordings},'What is the address?').audio);
  assert(!recordedAnswer(profile,'Airport transfers').audio);
});

test('ride clip choices connect to the local estimate without inventing a quote',()=>{
  assert.deepEqual(rideReply('Round trip').update,{field:'direction',value:'return'});
  assert.deepEqual(rideReply('4 hours').update,{field:'hours',value:'4'});
  assert.equal(rideReply('Airport transfers').options.length,3);
  assert.equal(rideReply('Do you offer hourly service?').update.value,'hourly');
  assert.equal(rideReply('Who owns the business?'),null);
  assert.equal(rideReply('2 bags').text,'Please review your ride details.');
  for(const name of readdirSync(new URL('../public/audio/irie-rides/',import.meta.url))) {
    const mp3=readFileSync(new URL('../public/audio/irie-rides/'+name,import.meta.url));
    assert(mp3Frames(mp3),name);
  }
});

test('recording validation strips tags and blocks oversized, truncated and non-audio files',()=>{
  const body=mp3Frames(readFileSync(new URL('../public/audio/hero/mia.mp3',import.meta.url)));
  const header=Buffer.from([73,68,51,4,0,0,0,0,0,7]);
  const tagged=Buffer.concat([header,Buffer.from('private'),body,Buffer.from('TAG'),Buffer.alloc(125)]);
  assert.deepEqual(mp3Frames(tagged),body);
  for(const input of [body.subarray(0,-30),Buffer.alloc(385000),Buffer.from('<html>'),Buffer.concat(Array(7).fill(body))])
    assert.equal(mp3Frames(input),null);
});
