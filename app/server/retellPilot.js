import express from 'express';
import {createHash,createHmac,randomBytes} from 'node:crypto';
import path from 'node:path';
import { getRetellSettings, retellCall } from './retell.js';
import { projectById } from './store.js';
import { readProtected, writeProtected } from './protectedData.js';
import {
  applyReceptionEvent, isCallId, isPhoneNumber, privateRetellOrigin, privateRetellPath,
  matchesPrivatePhone, privatePhoneWindow, publicReceptionRecord, retellMessageTools, retellReceptionTools, runReceptionTool,
  verifyBrowserToolToken, verifyRetellSignature,
} from './retellReception.js';

export const retellPilotFile = path.resolve('data','retell-pilot.json');
const hour = 3600_000;

export function readRetellPilot() {
  return readProtected(retellPilotFile,{calls:[]});
}

export function writeRetellPilot(pilot) {
  writeProtected(retellPilotFile,pilot);
}

function enabled() {
  return process.env.IRIE_LAUNCH_HOLD==='1' &&
    process.env.IRIE_PUBLIC_ORIGIN?.replace(/\/$/,'')===privateRetellOrigin;
}

function validPilot(pilot) {
  if (!pilot?.agentId || !pilot.ownerId || !isPhoneNumber(pilot.transferNumber)) return false;
  const project=projectById(pilot.projectId);
  return project?.userId===pilot.ownerId && project.status==='draft';
}

function ownedRecord(pilot,id) {
  return pilot.calls.find(row=>row.id===id && row.agentId===pilot.agentId && row.ownerId===pilot.ownerId && row.projectId===pilot.projectId);
}

function appendCall(pilot,providerCall,channel) {
  const row={id:providerCall.call_id,agentId:pilot.agentId,ownerId:pilot.ownerId,projectId:pilot.projectId,
    channel,transferNumber:pilot.transferNumber,createdAt:Date.now(),status:'registered',events:[]};
  pilot.calls=[row,...pilot.calls].slice(0,50);
  return row;
}

export function installRetellPilot(app,auth) {
  if (!enabled()) return;
  const pending = new Map();
  let starting = false;
  const raw = express.raw({type:'application/json',limit:'256kb'});
  function stagingOnly(req,res,next) {
    if (req.hostname!==new URL(privateRetellOrigin).hostname) return res.sendStatus(404);
    res.set('Cache-Control','private, no-store');
    return next();
  }
  function owner(req,res,next) {
    const pilot=readRetellPilot();
    if (!validPilot(pilot) || pilot.ownerId!==req.user.id || req.user.access?.suspended)
      return res.sendStatus(404);
    if (req.method!=='GET' && req.get('origin')!==privateRetellOrigin) return res.sendStatus(403);
    if (req.method==='POST' && ['start','refresh','stop'].includes(req.params.action) && !req.is('application/json'))
      return res.sendStatus(415);
    req.retellPilot=pilot;
    return next();
  }
  const apiKey = pilot=>getRetellSettings(pilot.credentialOwnerId || pilot.ownerId)?.apiKey;
  const signingKey = pilot=>pilot.signingKey || apiKey(pilot);

  app.post(privateRetellPath+'/inbound',stagingOnly,raw,(req,res)=>{
    const pilot=readRetellPilot();
    const reject=()=>res.json({call_inbound:{reject:true}});
    if (!validPilot(pilot) || !privatePhoneWindow(pilot.phone)) return reject();
    const key=signingKey(pilot);
    if (!verifyRetellSignature(req.body,req.get('x-retell-signature'),key)) return reject();
    let payload;
    try {payload=JSON.parse(req.body.toString('utf8'));} catch {return reject();}
    const call=payload?.call_inbound;
    if (payload?.event!=='call_inbound' || !isCallId(call?.call_id) ||
        (call.agent_id && call.agent_id!==pilot.agentId) || !matchesPrivatePhone(pilot.phone,call)) return reject();
    let row=ownedRecord(pilot,call.call_id);
    if (row && (row.channel!=='phone_call' || row.endedAt || row.phoneWindow!==pilot.phone.expiresAt)) return reject();
    const calls=pilot.calls.filter(record=>record.channel==='phone_call' && record.phoneWindow===pilot.phone.expiresAt);
    if (!row && (calls.length>=2 || calls.some(record=>!record.endedAt && Date.now()-record.createdAt<150_000))) return reject();
    const token=createHmac('sha256',key).update('irie-retell-phone:'+call.call_id).digest('base64url');
    if (!row) {
      row=appendCall(pilot,call,'phone_call');
      row.phoneWindow=pilot.phone.expiresAt;
      row.toolDigest=createHash('sha256').update(token).digest('hex');
      writeRetellPilot(pilot);
    }
    // The number has no default inbound agent. If admission fails, Retell disconnects.
    return res.json({call_inbound:{override_agent_id:pilot.agentId,override_agent_version:pilot.phone.agentVersion,
      dynamic_variables:{irie_channel:'message-only',irie_tool_token:token},
      agent_override:{agent:{data_storage_setting:'basic_attributes_only'},
        retell_llm:{begin_message:'Hi, this is Mia. I can take a message for the team. How can I help?',
          general_tools:retellMessageTools()}},
    }});
  });

  // Only the provider signature can authorize lifecycle events.
  app.post(privateRetellPath+'/:handler(tool|event)',stagingOnly,raw,(req,res)=>{
    const pilot=readRetellPilot();
    if (!validPilot(pilot)) return res.sendStatus(404);
    const event=req.params.handler==='event';
    const providerSigned=verifyRetellSignature(req.body,req.get('x-retell-signature'),signingKey(pilot));
    const sentToken=/^Bearer ([\w-]{43})$/.exec(req.get('authorization') || '')?.[1];
    if (!providerSigned && (event || !sentToken)) return res.sendStatus(401);
    let payload;
    try {payload=JSON.parse(req.body.toString('utf8'));} catch {return res.sendStatus(400);}
    const call=payload?.call;
    if (!isCallId(call?.call_id)) return res.sendStatus(404);
    const transferEvent=event && ['transfer_started','transfer_bridged','transfer_cancelled','transfer_ended'].includes(payload.event);
    const record=ownedRecord(pilot,call.call_id);
    // The tool credential is issued per admitted call and stored only as a digest.
    // It cannot authorize lifecycle events or another call's tool invocation.
    if (!providerSigned && !verifyBrowserToolToken(sentToken,record?.toolDigest))
      return res.sendStatus(401);
    if (call.agent_id!==pilot.agentId && !(transferEvent && record && !call.agent_id)) return res.sendStatus(404);
    if (!record || (record.channel!==call.call_type && !(transferEvent && !call.call_type))) return res.sendStatus(404);
    if (event) {
      if (applyReceptionEvent(record,payload)) {
        if (payload.event==='call_ended') record.endedViaWebhook=true;
        writeRetellPilot(pilot);
      }
      if (record.endedAt) pending.delete(record.id);
      return res.sendStatus(204);
    }
    if (record.endedAt || Date.now()-record.createdAt>5*60_000) return res.sendStatus(409);
    for (const [id,draft] of pending) if (draft.expires<=Date.now()) pending.delete(id);
    const before=JSON.stringify([record.webHandoffRequested,record.message,record.messagePrepared]);
    const result=runReceptionTool(record,pending,payload);
    if (before!==JSON.stringify([record.webHandoffRequested,record.message,record.messagePrepared])) writeRetellPilot(pilot);
    return res.json(result);
  });

  app.get(privateRetellPath,stagingOnly,auth,owner,(req,res)=>{
    const pilot=req.retellPilot;
    const calls=pilot.calls.filter(row=>ownedRecord(pilot,row.id)).map(publicReceptionRecord);
    res.json({business:projectById(pilot.projectId).name,phoneConfigured:privatePhoneWindow(pilot.phone),calls});
  });

  app.post(privateRetellPath+'/:action(start|refresh|stop)',stagingOnly,express.json({limit:'2kb'}),auth,owner,async(req,res)=>{
    const pilot=req.retellPilot;
    const key=apiKey(pilot);
    if (!key) return res.status(409).json({error:'The pilot needs a connected Retell account.'});
    const action=req.params.action;
    try {
      if (action!=='start') {
        const record=ownedRecord(pilot,req.body?.id);
        if (!record) return res.sendStatus(404);
        if (action==='stop') {
          if (!record.endedAt) await retellCall('/v2/stop-call/'+record.id,{apiKey:key,method:'POST',timeout:6500});
          return res.sendStatus(204);
        }
        const details=await retellCall('/v2/get-call/'+record.id,{apiKey:key,timeout:7500});
        if (details?.agent_id!==pilot.agentId || details.call_id!==record.id || details.call_type!==record.channel)
          return res.sendStatus(502);
        const latest=readRetellPilot();
        const updated=ownedRecord(latest,record.id);
        if (!updated) return res.sendStatus(404);
        if (['ended','error','not_connected'].includes(details.call_status)) {
          applyReceptionEvent(updated,{event:'call_ended',call:details});
          // Provider readback is distinct from receiving a signed callback.
          if (!updated.endedViaWebhook)
            updated.events=updated.events.filter(event=>event!=='call_ended');
          writeRetellPilot(latest);
        } else if (details.call_status==='ongoing' && updated.status==='registered') {
          updated.status='ongoing';
          if (Number.isSafeInteger(details.start_timestamp) && details.start_timestamp>0) updated.startedAt=details.start_timestamp;
          writeRetellPilot(latest);
        }
        return res.json({call:publicReceptionRecord(updated)});
      }
      if (starting || pilot.calls.some(row=>ownedRecord(pilot,row.id) && !row.endedAt && Date.now()-row.createdAt<135_000) ||
        pilot.calls.filter(row=>row.createdAt>Date.now()-hour).length>=8)
        return res.status(429).json({error:'Wait for the previous test call to finish before starting another.'});
      starting=true;
      const toolToken=randomBytes(32).toString('base64url');
      try {
        const call=await retellCall('/v3/create-web-call',{apiKey:key,method:'POST',timeout:10000,body:{
          agent_id:pilot.agentId,agent_version:'latest',
          retell_llm_dynamic_variables:{irie_channel:'browser',irie_tool_token:toolToken},
          agent_override:{agent:{data_storage_setting:'basic_attributes_only'},
            retell_llm:{general_tools:retellReceptionTools(pilot.transferNumber,true)}},
        }});
        if (!isCallId(call?.call_id) || !call.access_token || call.transport!=='gateway') return res.sendStatus(502);
        const latest=readRetellPilot();
        if (latest.agentId!==pilot.agentId || latest.ownerId!==pilot.ownerId || latest.projectId!==pilot.projectId)
          return res.sendStatus(409);
        appendCall(latest,call,'web_call').toolDigest=createHash('sha256').update(toolToken).digest('hex');
        writeRetellPilot(latest);
        return res.json({callId:call.call_id,accessToken:call.access_token,transport:call.transport,iceServers:call.ice_servers});
      } finally {starting=false;}
    } catch {
      return res.status(502).json({error:'Retell could not complete the private test request.'});
    }
  });
}
