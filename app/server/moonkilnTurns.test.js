import test from 'node:test';
import assert from 'node:assert/strict';
import {createMiaSession} from '../shared/mia/session.js';
import {browserSpeech} from '../shared/mia/browser.js';
import {interviewTurn,businessTurn} from '../shared/mia/flows.js';
import {previewProfile} from '../shared/rehearsal.js';

const studio=previewProfile({name:'Mia',business:'Moonkiln Pottery Demo',
  services:'Wheel class $65 per person, including clay and firing\nGlaze workshop $38 per person, including one bowl',
  ownerReplies:[{id:'answer-1',question:'Are there lockers?',aliases:['Can I store my bag?'],text:'Get a locker key at the desk.'}]},
  {sections:[]});
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const practice=(words,topic)=>businessTurn(studio,words,topic);
function setup(respond=practice){
  const timers=new Map(),ears=[],voices=[],messages=[];
  const clock={setTimeout(fn,ms){timers.set(fn,ms);return fn},clearTimeout(t){timers.delete(t)}};
  const fire=ms=>{
    const fn=[...timers.keys()].find(k=>timers.get(k)===ms);
    assert(fn,'missing timer '+ms);
    timers.delete(fn);
    fn();
  };
  const engine=createMiaSession({clock,respond,listen(row){
    assert(voices.every(v=>v.signal.aborted),'Mia spoke over the microphone');
    ears.push(row);
    return ()=>row.stopped=true;
  },speak(words,row){
    assert(ears.every(m=>m.signal.aborted),'The microphone was listening during playback');
    voices.push({...row,words});
  },onReply:(q,row)=>messages.push([q,row])});
  return {engine,ears,voices,fire,timers,messages};
}

test('Moonkiln repeats an arbitrary prompt, waits for a final answer and ends at review',async()=>{
  for(let size=1;size<=8;size++){
    const {engine,ears,voices,messages,timers,fire}=setup(interviewTurn);
    const prompts=Array.from({length:size},(_,i)=>'Moonkiln policy '+(size-i)+'?');
    const initial={answers:prompts.map(()=>''),questions:prompts,index:0,limit:900};
    engine.start({prompt:prompts[0],initial});
    voices[0].done();
    ears[0].transcript('Repeat the question.');
    ears[0].done();
    await tick();
    assert.equal(voices[1].words,prompts[0]);
    assert.deepEqual(messages[0][1].context.answers,initial.answers);
    for(let i=0;i<size;i++){
      voices.at(-1).done();
      const mic=ears.at(-1);
      mic.transcript('Answer','unfinished');
      mic.transcript('Answer '+i);
      fire(2400);
      assert(mic.stopped);
      mic.transcript('Answer '+i+' verified.');
      mic.done();
      mic.done();
      await tick();
      assert.equal(messages.at(-1)[1].context.answers[i],'Answer '+i+' verified.');
      assert.equal(messages.length,i+2);
      if(i+1<size)assert(voices.at(-1).words.endsWith(prompts[i+1]));
    }
    voices.at(-1).done();
    assert.equal(engine.state.phase,'complete');
    assert.equal(ears.length,size+1);
    assert.equal(timers.size,0);
    assert(initial.answers.every(a=>!a));
  }
});

test('Moonkiln repeated voice turns use prior service and only reviewed policies',async()=>{
  const {engine,ears,voices,messages}=setup();
  engine.start();
  for(let i=0;i<40;i++){
    for(const [question,expected] of [
      ['Can I try the wheel?',/wheel/i],['And what’s included?',/clay and firing/],
      ['How about glazing?',/glaze/i],['What does that cost?',/\$38/],
      ['Can I store my bag?',/locker key/],
    ]){
      const mic=ears.at(-1);
      mic.transcript(question);mic.done();
      await tick();
      assert.match(voices.at(-1).words,expected);
      voices.at(-1).done();
      assert.equal(engine.state.phase,'listening');
    }
  }
  assert.equal(messages.length,200);
  engine.pause();
  assert(ears.at(-1).signal.aborted);
  engine.send('Can I store my bag?');
  await tick();
  assert.equal(messages.at(-1)[1].reply,'Get a locker key at the desk.');
  assert.equal(voices.length,200);
});

test('Moonkiln stops on silence, interrupted recognition, blocked playback and timeouts',async()=>{
  const {engine,ears,voices,fire,timers,messages}=setup();
  for(const reason of ['silent','denied','offline','unavailable','interrupted']){
    engine.start();
    const mic=ears.at(-1);
    mic.fail(reason);mic.transcript('stale');mic.done();
    assert.equal(engine.state.error,reason);
    assert.equal(timers.size,0);
  }
  engine.start({prompt:'Moonkiln?'});
  voices[0].fail();
  voices[0].done();
  assert.equal(engine.state.error,'playback');
  engine.start();
  fire(60000);fire(3500);
  assert.equal(engine.state.error,'interrupted');
  engine.start();
  ears.at(-1).transcript('The studio','might change');
  ears.at(-1).done();
  assert.equal(engine.state.phase,'paused');
  engine.start();
  ears.at(-1).done();
  assert.equal(engine.state.error,'silent');
  assert.equal(messages.length,0);
  engine.dispose();
  assert.equal(timers.size,0);
});

test('Moonkiln ignores a late response after an interruption and isolates concurrent sessions',async()=>{
  const pending=[];
  const {engine,voices,ears,messages,fire}=setup((words,ctx,{signal})=>new Promise(resolve=>pending.push({signal,resolve})));
  engine.start();
  const first=ears[0];
  first.transcript('Moonkiln');first.done();
  engine.pause();
  assert(pending[0].signal.aborted);
  engine.start();
  first.done();first.fail('offline');
  ears[1].transcript('Moonkiln pricing');ears[1].done();
  fire(12000);
  assert.equal(engine.state.error,'response');
  pending.forEach(op=>op.resolve({reply:'Old answer'}));
  await tick();
  assert(!messages.length && !voices.length);
  engine.start({prompt:'Ready?'});
  engine.dispose();
  voices.at(-1).done();
  assert.equal(ears.length,2);
});

test('Moonkiln browser transcript snapshots replace interim text and ignore duplicate events',()=>{
  let current;
  class Microphone {
    start(){current=this}
    stop(){this.onend()}
    abort(){this.aborted=true}
  }
  const messages=[];
  const engine=createMiaSession({...browserSpeech({navigator:{language:'en-US'},webkitSpeechRecognition:Microphone}),
    onReply:q=>messages.push(q),respond:practice});
  const row=(transcript,isFinal)=>Object.assign([{transcript}],{isFinal});
  engine.start({mode:'dictate'});
  const callback=current.onresult;
  callback({results:[row('cl',false)]});
  callback({results:[row('clay',true),row('and',false)]});
  callback({results:[row('clay',true),row('and firing',true)]});
  callback({results:[row('clay',true),row('and firing',true)]});
  engine.finish();
  engine.start({mode:'dictate'});
  callback({results:[row('stale',true)]});
  current.onresult({results:[row('yes',true),row('yes',true)]});
  engine.finish();
  assert.deepEqual(messages,['clay and firing','yes yes']);
  engine.dispose();
});

test('Moonkiln pauses for oversized corrections and keeps the entire draft',()=>{
  const result=interviewTurn('days',{questions:['When?'],answers:['Week'],index:0,limit:5});
  assert(result.done);
  assert.equal(result.context.index,0);
  assert.equal(result.context.answers[0],'Week days');
});

test('Moonkiln asks before repairing a misheard policy, and the confirmation is local to one turn',()=>{
  const rule={id:'answer-9',question:'Can I bring my own clay?',text:'Only studio clay goes in the kiln.'};
  const demo={...studio,ownerReplies:[rule]};
  const repair=businessTurn(demo,'Can I bring my own play?');
  assert.match(repair.reply,/Did you mean/);
  assert(!repair.reply.includes(rule.text));
  assert.equal(businessTurn(demo,'Yes.',repair.context).reply,rule.text);
  const rejected=businessTurn(demo,'No',repair.context);
  assert(!businessTurn(demo,'Yes',rejected.context).reply.includes(rule.text));
  assert(!businessTurn(demo,'Yes').reply.includes(rule.text));
  assert(!businessTurn({...studio,ownerReplies:[]},'Yes',repair.context).reply.includes(rule.text));
  assert(!businessTurn({...demo,ownerReplies:[rule,{...rule,id:'answer-10',question:'Can I bring my own glaze?'}]},'Can I bring my own play?').context?.pending);
  assert(!businessTurn(demo,'Can I bring my own clay for free?').context?.pending);
});

test('Moonkiln confirms two competing materials by position and rejects stale options',()=>{
  const demo={...studio,ownerReplies:['clay','glaze'].map((item,i)=>({id:'answer-'+i,
    question:'Can I bring my own '+item+'?',text:'Ask about '+item+'.'}))};
  const confused=businessTurn(demo,'Can I bring my own play?');
  assert.match(confused.reply,/First.*clay.*Second.*glaze/);
  assert.equal(businessTurn(demo,'First.',confused.context).reply,'Ask about clay.');
  assert.equal(businessTurn(demo,'The second one',confused.context).reply,'Ask about glaze.');
  assert(!businessTurn(demo,'Yes',confused.context).reply.includes('Ask about'));
  assert(!businessTurn({...demo,business:'Moonkiln Annex'},'First',confused.context).reply.includes('Ask about'));
});

test('Moonkiln voice navigation keeps answers private, with no accidental business facts from commands',async()=>{
  const initial={questions:['Moonkiln hours?','What changed?'],answers:['Closed Tuesdays',''],index:1,limit:90};
  const back=interviewTurn('Go back!',initial);
  assert.equal(back.context.index,0);
  const skip=interviewTurn('Skip this question.',back.context);
  assert.deepEqual(skip.context,initial);
  const {engine,ears,voices,messages}=setup(interviewTurn);
  engine.start({initial});
  ears[0].transcript('Stop listening.');
  ears[0].done();
  await tick();
  assert.equal(engine.state.phase,'paused');
  assert.equal(messages.length,0);
  assert.equal(voices.length,0);
  assert.equal(interviewTurn('Please go back to the desk for the key.',initial).context.answers[1],'Please go back to the desk for the key.');
});
