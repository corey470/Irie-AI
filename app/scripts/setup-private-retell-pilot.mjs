// Run inside the staging container. This command never assigns a phone number.
import assert from 'node:assert/strict';
import { projectById } from '../server/store.js';
import { getRetellSettings,retellCall } from '../server/retell.js';
import { readRetellPilot,writeRetellPilot } from '../server/retellPilot.js';
import { isPhoneNumber, privateRetellOrigin, privateRetellPath, retellEvents, retellReceptionPrompt, retellReceptionTools } from '../server/retellReception.js';

const [projectId,credentialProjectId,transferNumber]=process.argv.slice(2);
assert.equal(process.env.IRIE_PUBLIC_ORIGIN?.replace(/\/$/,''),privateRetellOrigin);
assert.equal(process.env.IRIE_LAUNCH_HOLD,'1');
assert.equal(process.env.IRIE_FREE_BETA,'1');
assert(isPhoneNumber(transferNumber),'A fixed staging transfer destination is required');
assert(!readRetellPilot().agentId,'Remove or reassign the existing pilot before creating another agent');
const project=projectById(projectId), credentialProject=projectById(credentialProjectId);
assert(project?.status==='draft' && credentialProject?.status==='draft');
const settings=getRetellSettings(credentialProject.userId);
assert(settings?.apiKey,'Approved staging Retell connection is unavailable');
const key=settings.apiKey;
const call=(url,body,method=body?'POST':'GET')=>retellCall(url,{method,body,apiKey:key,timeout:13000});

const savedVoice=settings.voiceId || credentialProject.miaPreview?.voiceId;
const sourceAgent=credentialProject.miaPreview?.agentId;
const voice=savedVoice || (sourceAgent ? (await call('/get-agent/'+sourceAgent)).voice_id : '');
assert(voice,'No Retell voice was found for the approved staging connection.');

let engine,agent;
try {
  engine=await call('/create-retell-llm',{
    general_prompt:retellReceptionPrompt({business:project.name}),
    general_tools:retellReceptionTools(transferNumber),start_speaker:'agent',
    begin_message:'Hi, I’m Mia, the AI receptionist for '+project.name+'. How can I help?',
    model_config:{type:'cascading',primary:{model:'gpt-4.1-mini',tier:'standard'}},
  });
  assert(engine?.llm_id,'Retell did not create the response engine');
  agent=await call('/create-agent',{
    response_engine:{type:'retell-llm',llm_id:engine.llm_id,version:engine.version ?? 0},
    voice_id:voice,agent_name:'IRiE AI · Private staging reception',
    webhook_url:privateRetellOrigin+privateRetellPath+'/event',webhook_events:retellEvents,
    max_call_duration_ms:120000,data_storage_setting:'basic_attributes_only',
  });
  assert(agent?.agent_id,'Retell did not create the voice agent');
  const saved=await call('/get-retell-llm/'+engine.llm_id);
  const transfer=saved.general_tools.find(tool=>tool.type==='transfer_call');
  assert(transfer?.transfer_destination?.number===transferNumber && transfer.transfer_option?.type==='warm_transfer',
    'Native transfer configuration did not match');
  assert(saved.general_tools.some(tool=>tool.name==='save_staff_message'));
  writeRetellPilot({ownerId:project.userId,projectId,credentialOwnerId:credentialProject.userId,
    agentId:agent.agent_id,llmId:engine.llm_id,transferNumber,calls:[]});
  console.log('Retell verified the native warm transfer and message tools. No phone is assigned.');
}catch(error){
  const cleanup=[];
  if(agent?.agent_id)cleanup.push(await call('/delete-agent/'+agent.agent_id,undefined,'DELETE').then(()=>true,()=>false));
  if(engine?.llm_id)cleanup.push(await call('/delete-retell-llm/'+engine.llm_id,undefined,'DELETE').then(()=>true,()=>false));
  if(cleanup.some(x=>!x))console.error('Retell rejected cleanup of a private pilot resource.');
  console.error(error.message);
  process.exitCode=1;
}
