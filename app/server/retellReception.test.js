import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash,createHmac,randomBytes} from 'node:crypto';
import {
  applyReceptionEvent,matchesPrivatePhone,privatePhoneWindow,publicReceptionRecord,retellMessageTools,retellReceptionTools,
  runReceptionTool,verifyBrowserToolToken,verifyRetellSignature,
} from './retellReception.js';

const dest='+12025550107';
const now=Date.now();
const phone={id:'call_a',status:'registered',channel:'phone_call',transferNumber:dest,events:[]};
const web={...phone,channel:'web_call'};
const speech=(...lines)=>({call_type:'web_call',transcript_object:lines.map(content=>({role:'user',content}))});

test('a private phone route requires a version, a bounded window and both approved phone numbers',()=>{
  const route={line:'+12025550108',caller:'+12025550109',agentVersion:0,expiresAt:now+900_000};
  assert(privatePhoneWindow(route,now));
  assert(!privatePhoneWindow(route,route.expiresAt));
  assert(!privatePhoneWindow({...route,expiresAt:now+31*60_000},now));
  assert(!privatePhoneWindow({...route,agentVersion:undefined},now));
  assert(matchesPrivatePhone(route,{to_number:route.line,from_number:route.caller}));
  assert(!matchesPrivatePhone(route,{to_number:route.line,from_number:dest}));
  assert(!matchesPrivatePhone(route,{to_number:dest,from_number:route.caller}));
});

test('Retell warm transfers use a fixed destination and are absent from browser tools',()=>{
  const transfer=retellReceptionTools(dest).find(tool=>tool.type==='transfer_call');
  assert.deepEqual(transfer.transfer_destination,{type:'predefined',number:dest});
  assert.equal(transfer.transfer_option.type,'warm_transfer');
  assert(!retellReceptionTools(dest,true).some(tool=>tool.type==='transfer_call'));
  assert.throws(()=>retellReceptionTools('{{caller_supplied}}'));
});

test('the private message-only tools cannot dial a transfer destination',()=>{
  assert.deepEqual(retellMessageTools().map(tool=>tool.name),['prepare_staff_message','save_staff_message','end_call']);
});

test('Retell callbacks require an authentic fresh signature over the original bytes',()=>{
  const key='fixture-key';
  const raw=Buffer.from('{ "event": "call_ended" }');
  const sign=time=>'v='+time+',d='+createHmac('sha256',key).update(raw).update(String(time)).digest('hex');
  assert(verifyRetellSignature(raw,sign(now),key,now));
  assert(!verifyRetellSignature(raw,sign(now-300001),key,now));
  assert(!verifyRetellSignature(Buffer.from('{"event":"call_ended"}'),sign(now),key,now));
  assert(!verifyRetellSignature(raw,sign(now),'wrong-key',now));
});

test('message capture requires a separate affirmative caller turn, and retries save one message',()=>{
  const record=structuredClone(web);
  const pending=new Map();
  const base=speech('I want to leave my contact information.');
  assert.equal(runReceptionTool(record,pending,{name:'check_browser_transfer',call:base},now).status,'browser_transfer_unavailable');
  const prepared=runReceptionTool(record,pending,{name:'prepare_staff_message',call:base,args:{
    name:'Taylor QA',callback:'+1 202 555 0107',message:'Please call about a test project.',
  }},now);
  assert.equal(prepared.status,'awaiting_confirmation');
  assert.equal(prepared.callback,'0107');
  assert.equal(record.message,undefined);
  const confirm={name:'save_staff_message',args:{confirmation_id:prepared.confirmation_id,confirmed:true}};
  for(const call of [base,speech('I want to leave my contact information.','Yes, but do not save that.')]){
    assert.equal(runReceptionTool(record,pending,{...confirm,call},now).status,'confirmation_required');
  }
  const confirmed={...confirm,call:speech('I want to leave my contact information.','Yes, please save it.')};
  assert.equal(runReceptionTool(record,pending,confirmed,now).status,'saved');
  assert.equal(runReceptionTool(record,pending,confirmed,now+20).status,'saved');
  assert.equal(record.message.savedAt,now);
  assert.equal(publicReceptionRecord(record).message.name,'Taylor QA');
  assert.equal(publicReceptionRecord(record).transfer,'browser-unavailable');
});

test('only phone events can report a bridge and late callbacks keep the outcome',()=>{
  const row=structuredClone(phone), browser=structuredClone(web);
  assert(!applyReceptionEvent(browser,{event:'transfer_bridged',call:{}},now));
  assert(!applyReceptionEvent(row,{event:'transfer_bridged',call:{},transfer_destination:{number:'+12025550113'}},now));
  const details={start_timestamp:now-8000,end_timestamp:now,duration_ms:8000,call_status:'ended',
    transcript:'private audio transcript',recording_url:'https://example.invalid/recording',call_cost:{combined_cost:1.5}};
  for(const event of ['transfer_started','transfer_bridged','transfer_ended','call_ended','call_started','call_ended'])
    assert(applyReceptionEvent(row,{event,call:details,transfer_destination:{number:dest}},now));
  assert.equal(row.status,'ended');
  assert.equal(publicReceptionRecord(row).transfer,'bridged');
  assert.equal(row.events.length,5);
  assert(!JSON.stringify(row).includes('private audio transcript'));
  assert(!JSON.stringify(row).includes('https://'));
});

test('a browser tool credential only authorizes its matching call digest',()=>{
  const token=randomBytes(32).toString('base64url');
  const other=randomBytes(32).toString('base64url');
  const digest=createHash('sha256').update(token).digest('hex');
  assert(verifyBrowserToolToken(token,digest));
  assert(!verifyBrowserToolToken(other,digest));
  assert(!verifyBrowserToolToken(token,'0000'));
});
