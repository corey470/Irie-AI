import test from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate} from 'node:timers/promises';
import {observeMiaReplies} from '../src/lib/observeMiaReplies.js';

const moonkiln='moonkiln'.repeat(3);
const reply=text=>({recordings:[{id:'answer-1',text}],ownerReplies:[]});

function browser(t,{hidden=false,talking=true}={}){
  const doc=Object.assign(new EventTarget(),{hidden});
  const win=new EventTarget();
  const net={onLine:true};
  const timers=new Map(),requests=[],answers=[];
  let next=0,closed=0;
  for (const [key,value] of Object.entries({window:win,document:doc,navigator:net})){
    const before=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{configurable:true,value});
    t.after(()=>{if(before)Object.defineProperty(globalThis,key,before);else delete globalThis[key]});
  }
  t.mock.method(globalThis,'setTimeout',(fn,ms)=>{timers.set(++next,{fn,ms});return next});
  t.mock.method(globalThis,'clearTimeout',n=>timers.delete(n));
  t.mock.method(globalThis,'fetch',(url,opts)=>new Promise((resolve,reject)=>{
    assert.equal(url,'/api/preview/'+moonkiln+'/replies');
    assert.equal(opts.credentials,'omit');
    assert.equal(opts.cache,'no-store');
    requests.push({tag:opts.headers['If-None-Match'],signal:opts.signal,reject,
      send:(status,tag,body)=>resolve({ok:status===200,status,headers:new Headers({etag:tag}),json:async()=>body})});
  }));
  const stop=observeMiaReplies({token:moonkiln,revision:'a',talking,update:r=>answers.push(r),expired:()=>closed++});
  t.after(stop);
  const advance=ms=>{
    assert.equal(timers.size,1);
    const [[id,timer]]=timers;
    assert.equal(timer.ms,ms);
    timers.delete(id);
    timer.fn();
    return requests.at(-1);
  };
  function emit(type){
    if(type==='offline'||type==='online')net.onLine=type==='online';
    if(type==='hidden'||type==='visible'){
      doc.hidden=type==='hidden';
      doc.dispatchEvent(new Event('visibilitychange'));
    }else (['freeze','resume'].includes(type)?doc:win).dispatchEvent(new Event(type));
  }
  return {stop,emit,advance,requests,answers,timers,closed:()=>closed};
}

test('Moonkiln tab switch and phone lock coalesce wake events and ignore a stale request',async t=>{
  const {emit,advance,requests,answers,timers,stop}=browser(t);
  const old=advance(0);
  emit('hidden');emit('pagehide');emit('freeze');
  assert(old.signal.aborted);
  assert.equal(timers.size,0);
  emit('resume');emit('pageshow');
  assert.equal(timers.size,0);
  emit('visible');emit('focus');
  const current=advance(60);
  assert.equal(requests.length,2);
  current.send(200,'b',reply('Wheel class, including firing.'));
  await setImmediate();
  old.send(200,'old',reply('Old wheel class'));
  await setImmediate();
  assert.deepEqual(answers,[reply('Wheel class, including firing.')]);
  const next=advance(4000);
  assert.equal(next.tag,'b');
  next.send(304,'b');
  await setImmediate();
  assert.equal(answers.length,1);
  stop();emit('focus');emit('online');
  assert.equal(timers.size,0);
});

test('Moonkiln reconnects after an offline lock and stops on a revoked preview',async t=>{
  const {emit,advance,answers,timers,closed}=browser(t,{hidden:true});
  assert.equal(timers.size,0);
  emit('visible');
  const stale=advance(60);
  emit('offline');emit('hidden');emit('online');
  assert.equal(timers.size,0);
  emit('visible');
  const current=advance(60);
  stale.send(404);
  current.send(200,'b',reply('Glaze workshop'));
  await setImmediate();
  assert.equal(answers.length,1);
  assert.equal(closed(),0);
  emit('offline');emit('focus');
  assert.equal(timers.size,0);
  emit('online');advance(60).send(410);
  await setImmediate();
  emit('focus');emit('pageshow');
  assert.equal(closed(),1);
  assert.equal(timers.size,0);
});

test('Moonkiln recovers from a silent disconnect, missed focus and invalid response without a reload',async t=>{
  const {advance,answers,emit}=browser(t,{talking:false});
  const stalled=advance(15000);
  advance(10000);
  assert(stalled.signal.aborted);
  advance(1000).reject(new Error('Connection lost'));
  await setImmediate();
  advance(2000).send(503);
  await setImmediate();
  advance(4000).send(200,'bad',{recordings:[]});
  await setImmediate();
  assert.equal(answers.length,0);
  emit('focus');
  const current=advance(60);
  assert.equal(current.tag,'a');
  current.send(200,'new',reply('Moonkiln has lockers.'));
  await setImmediate();
  assert.equal(advance(15000).tag,'new');
  assert.equal(answers.length,1);
});
