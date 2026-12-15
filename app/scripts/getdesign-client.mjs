// Use the signed-in operator's local Codex connection for one client brief.
// Only the design search or slug goes to GetDesign. No model turn is started.
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {writeFile} from 'node:fs/promises';
import {clientStyle} from '../shared/clientStyle.js';

async function getDesign(tool, args) {
  const proc = spawn('codex', ['app-server', '--stdio'], {stdio:['pipe','pipe','ignore']});
  const lines = createInterface({input:proc.stdout});
  const pending = new Map();
  let seq = 0;
  const send = msg => proc.stdin.write(JSON.stringify(msg)+'\n');
  function rpc(method, params) {
    return new Promise((resolve, reject) => {
      const id = ++seq;
      pending.set(id,{resolve,reject});
      send({method,id,params});
    });
  }
  function stop(){
    for(const {reject} of pending.values()) reject(new Error('Check your local Codex and GetDesign sign-in.'));
    pending.clear();
    proc.kill();
  }
  proc.on('error',stop);
  proc.once('exit',stop);
  proc.stdin.on('error',stop);
  lines.on('line',line=>{
    let msg;
    try {msg=JSON.parse(line);} catch {return;}
    if(msg.method || !pending.has(msg.id)) return;
    const {resolve,reject}=pending.get(msg.id);
    pending.delete(msg.id);
    if(msg.error) reject(new Error('Codex could not reach GetDesign. Check the connection and try again.'));
    else resolve(msg.result);
  });
  const deadline=setTimeout(stop,75000);
  try {
    await rpc('initialize',{clientInfo:{name:'irie_client',title:'Irie client projects',version:'1.0.0'},capabilities:{experimentalApi:true}});
    send({method:'initialized'});
    const {thread}=await rpc('thread/start',{ephemeral:true,cwd:process.cwd()});
    const threadId=thread.id;
    const {data}=await rpc('mcpServerStatus/list',{threadId,limit:100});
    const connection=data.find(s=>s.name==='getdesign');
    if(!connection?.tools?.[tool]?.annotations?.readOnlyHint)
      throw new Error('Connect getdesign in Codex and enable its read-only design tools.');
    const res=await rpc('mcpServer/tool/call',{threadId,server:'getdesign',tool,arguments:args});
    if(!res.isError) {
      try{return res.structuredContent ?? JSON.parse(res.content[0].text);}catch{}
    }
    throw new Error('GetDesign could not provide this design. Check the slug and your plan.');
  } finally {clearTimeout(deadline);lines.close();proc.stdin.end();proc.kill();}
}

const [command,query,out]=process.argv.slice(2);
try {
  if(command==='search' && query?.trim() && query.length<=200) {
    const {designs}=await getDesign('search_designs',{query,limit:10});
    if(!designs?.length)console.log('No matches. Try a shorter design name.');
    for(const d of designs || []) if(/^[a-z0-9-]+$/.test(d.slug))
      console.log(d.slug, d.locked ? 'locked' : d.access==='pro'?'Pro':'available');
  } else if(command==='export' && /^[a-z0-9-]{1,160}$/.test(query||'') && out?.endsWith('.json')) {
    const result=await getDesign('export_tokens',{slug:query,format:'dtcg'});
    let tokens;
    try { tokens=JSON.parse(result.files[0].content); clientStyle(tokens); }
    catch {throw new Error('No supported color roles in this export. Choose another design.');}
    await writeFile(out,JSON.stringify(tokens,null,2),{flag:'wx',mode:0o600});
    console.log('Saved a private client design file. Open it in GetDesign setup for this client.');
    if(result.warnings?.length)console.log('GetDesign reported conversion warnings. Check the preview against your original.');
  } else throw new Error('Run npm run getdesign:client -- search "design name" or export <slug> <new-file.json>.');
} catch(error) {
  console.error(error.code==='EEXIST'?'Choose a new filename to preserve the existing file.':error.code?'Could not complete the local export.':error.message);
  process.exitCode=1;
}
