import {createHash,createHmac,randomUUID,timingSafeEqual} from 'node:crypto';

export const privateRetellOrigin = 'https://stage-irie-ai.coreysteward.com';
export const privateRetellPath = '/api/retell-pilot';
export const retellEvents = [
  'call_started','call_ended','call_analyzed','transfer_started','transfer_bridged','transfer_cancelled','transfer_ended',
];
export const isPhoneNumber = value => typeof value === 'string' && /^\+[1-9]\d{7,14}$/.test(value);
export const isCallId = value => typeof value === 'string' && /^[\w-]{1,100}$/.test(value);

export function privatePhoneWindow(phone,now=Date.now()) {
  return isPhoneNumber(phone?.line) && isPhoneNumber(phone?.caller) &&
    Number.isSafeInteger(phone.agentVersion) && phone.agentVersion>=0 &&
    Number.isSafeInteger(phone.expiresAt) && phone.expiresAt>now && phone.expiresAt<=now+30*60_000;
}

export function matchesPrivatePhone(phone,call) {
  return Boolean(phone && call && call.to_number===phone.line && call.from_number===phone.caller);
}

export function verifyRetellSignature(raw,header,key,now=Date.now()) {
  if (!Buffer.isBuffer(raw) || typeof header !== 'string' || typeof key !== 'string' || !key) return false;
  const signature = /^v=(\d{13}),d=([a-f\d]{64})$/i.exec(header);
  if (!signature || Math.abs(Number(signature[1])-now)>300_000) return false;
  const actual = createHmac('sha256',key).update(raw).update(signature[1]).digest();
  return timingSafeEqual(actual,Buffer.from(signature[2],'hex'));
}

function custom(name, description, properties={}, required=[]) {
  return {
    type:'custom',name,description,method:'POST',url:privateRetellOrigin+privateRetellPath+'/tool',
    headers:{Authorization:'Bearer {{irie_tool_token}}'},
    timeout_ms:6500,parameters:{type:'object',properties,required},
  };
}

export function verifyBrowserToolToken(token,digest) {
  return typeof token==='string' && /^[\w-]{43}$/.test(token) && typeof digest==='string' &&
    /^[a-f\d]{64}$/.test(digest) &&
    timingSafeEqual(createHash('sha256').update(token).digest(),Buffer.from(digest,'hex'));
}

export function retellReceptionTools(number, web=false) {
  if (!isPhoneNumber(number)) throw Error('A fixed transfer destination in international format is required.');
  const transfer = web ? custom('check_browser_transfer',
    'Call when the browser caller asks for a person or a transfer. It records that this browser cannot transfer by phone. Offer to take a message after the response.') : {
    type:'transfer_call',name:'transfer_to_staff',
    description:'Warm transfer to the fixed staff destination when a phone caller asks for a person. If the transfer fails or goes unanswered, offer to take a message.',
    transfer_destination:{type:'predefined',number},
    transfer_option:{type:'warm_transfer',agent_detection_timeout_ms:12000,transfer_ring_duration_ms:15000},
  };
  return [transfer,...retellMessageTools()];
}

export function retellMessageTools() {
  return [
    custom('prepare_staff_message',
      'After the caller gives their name and message, prepare a message for staff. A phone number or email is optional. Read the returned details back and ask for a separate yes before saving.',
      {name:{type:'string',description:'Name the caller gave'},callback:{type:'string',description:'Optional callback number or email the caller gave'},
        message:{type:'string',description:'Briefly capture the message the caller wants staff to receive'}},['name','message']),
    custom('save_staff_message',
      'Save the message only after a new caller response explicitly says yes to the reviewed details. Use the exact confirmation ID returned by prepare_staff_message.',
      {confirmation_id:{type:'string'},confirmed:{type:'boolean'}},['confirmation_id','confirmed']),
    {type:'end_call',name:'end_call',description:'End after saying goodbye. Ask whether the caller needs anything else if they have not already said goodbye.'},
  ];
}

export function retellReceptionPrompt({business,web=false}) {
  return [
    'You are Mia, the AI receptionist for '+business+'. Speak in short, clear sentences.',
    web ? 'In this browser test use check_browser_transfer for a staff request, then offer a message.' :
      'Call mode is {{irie_channel}}. In browser mode, use check_browser_transfer for a staff request and then offer a message. On an approved phone call, use transfer_to_staff for an explicit human transfer request. If the transfer fails, return to the caller and offer to take a message.',
    'If a caller wants to leave a message, ask for their name and what to tell staff. Ask for an optional callback. Call prepare_staff_message once you have the details.',
    'Read the returned details back and ask whether to save them. Pause for a new affirmative caller reply. Then call save_staff_message with the confirmation ID and confirmed true. Never infer consent from the initial request.',
    'Tell the caller the message was saved for staff only when the tool says saved. Never promise a reply, send a notification, or claim a transfer succeeded without a confirmed handoff.',
  ].join('\n');
}

function field(value,limit) {
  return typeof value === 'string' && value.length<=limit ? value.trim() : '';
}

function contact(args) {
  const name = field(args?.name,80), text = field(args?.message,500), callback = field(args?.callback ?? '',120);
  if (!name || !text || (args?.callback && !callback)) return null;
  if (callback && !/^\+?[\d .()-]{7,22}$/.test(callback) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(callback)) return null;
  if (callback && !callback.includes('@') && !/^\+?\d{7,15}$/.test(callback.replace(/[ .()-]/g,''))) return null;
  return {name,callback,text};
}

export function callerReplies(call) {
  const transcript = call?.transcript_object;
  if (!Array.isArray(transcript)) return [];
  return transcript.filter(turn=>turn.role==='user' && typeof turn.content==='string').map(turn=>turn.content.trim()).filter(Boolean);
}

export function runReceptionTool(record,pending,{name,args,call},now=Date.now(),storeMessage) {
  if (name==='check_browser_transfer' && call.call_type==='web_call') {
    record.webHandoffRequested = true;
    return {status:'browser_transfer_unavailable',offer_message:true};
  }
  if (!['prepare_staff_message','save_staff_message'].includes(name)) return {status:'unavailable'};
  if (record.message) return {status:'saved'};
  const turns = callerReplies(call);
  if (name==='prepare_staff_message') {
    const message = contact(args);
    if (!message || !turns.length) return {status:'invalid_details'};
    const draft={id:randomUUID(),message,turns:turns.length,expires:now+90_000};
    pending.set(record.id,draft);
    record.messagePrepared=true;
    const {callback,text,name:caller}=message;
    return {status:'awaiting_confirmation',confirmation_id:draft.id,caller,message:text,
      callback:callback.includes('@') ? callback : callback.slice(-4)};
  }
  const draft=pending.get(record.id);
  const last=turns.at(-1) || '';
  if (!draft || args?.confirmation_id!==draft.id || args.confirmed!==true || draft.expires<=now ||
    turns.length<=draft.turns || !/^(?:yes\b|yeah\b|please do\b|save it\b)/i.test(last) || /\b(?:no|don.t|do not|cancel|stop)\b/i.test(last))
    return {status:'confirmation_required'};
  const message={...draft.message,savedAt:now};
  storeMessage?.(message);
  record.message=message;
  record.messagePrepared=false;
  pending.delete(record.id);
  return {status:'saved'};
}

// Only metadata and the confirmed message are persisted by the application.
export function applyReceptionEvent(record,{event,call,transfer_destination},now=Date.now()) {
  if (!retellEvents.includes(event)) return false;
  if (event.startsWith('transfer_') && record.channel!=='phone_call') return false;
  if (event.startsWith('transfer_')) {
    const number = typeof transfer_destination==='string' ? transfer_destination : transfer_destination?.number;
    if (number && number!==record.transferNumber) return false;
  }
  const stamp = Number.isSafeInteger(call?.start_timestamp) && call.start_timestamp>0 && call.start_timestamp<=now+300_000
    ? call.start_timestamp : record.startedAt || now;
  const events=record.events ||= [];
  if (!events.includes(event)) events.push(event);
  if (!record.startedAt && (event==='call_started' || event==='call_ended')) record.startedAt=stamp;
  if (event==='call_ended' || event==='call_analyzed') {
    if (Number.isSafeInteger(call?.end_timestamp) && call.end_timestamp>=stamp && call.end_timestamp<=now+300_000)
      record.endedAt=call.end_timestamp;
    else record.endedAt ||= now;
    if (Number.isSafeInteger(call?.duration_ms) && call.duration_ms>=0) record.durationMs=call.duration_ms;
    if (Number.isFinite(call?.call_cost?.combined_cost) && call.call_cost.combined_cost>=0) record.costCents=call.call_cost.combined_cost;
    record.status=['error','not_connected'].includes(call.call_status) ? call.call_status : 'ended';
  } else if (event==='call_started' && !record.endedAt) record.status='ongoing';
  return true;
}

export function publicReceptionRecord(record) {
  const {id,status,startedAt,endedAt,durationMs,costCents,channel,events,webHandoffRequested,message,messagePrepared}=record;
  const transfer = events.includes('transfer_bridged') ? 'bridged' :
    events.includes('transfer_cancelled') ? 'cancelled' : events.includes('transfer_started') ? 'started' :
      webHandoffRequested ? 'browser-unavailable' : null;
  return {id,status,startedAt,endedAt,durationMs,costCents,channel,events,transfer,message,messagePrepared:!endedAt && !!messagePrepared};
}
