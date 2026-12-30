import {createHash,randomUUID} from 'node:crypto';
import {readProtected} from './protectedData.js';
import {withRecordings} from './miaRecordings.js';
import {previewProfile} from '../shared/rehearsal.js';
import {recordingLines,conversationReply} from '../shared/miaReplyLibrary.js';

const origin='https://irieaivoice.irielaunch.com/api/v1/';
const file='data/mia-studio.json';
const clean=t=>t.trim().replace(/\s+/g,' ');
export const revision=line=>createHash('sha256').update(JSON.stringify([line.question,line.text])).digest('hex');

export function pilotFor(p){
  if(!p || p.kind!=='both' || !p.site || p.site.example || p.status!=='draft')return null;
  try{
    const c=readProtected(file,null);
    return c?.enabled && c.project===p.id && c.owner===p.userId && c.agent===p.agentSourceId &&
      p.business?.name===c.business && p.site.brand?.name===c.business && c.key ? c : null;
  }catch{return null}
}

// Snapshot only visitor-ready lines. Never forward raw visitor text or the handbook.
export function studioLines(p,demo){
  const profile=previewProfile(withRecordings(p,demo,p.site,'/api/projects/'+p.id),p.site);
  // A saved narration script can override the base card text. The checksum
  // must cover the actual visitor wording, including these corrections.
  return recordingLines(profile).map(row=>({
    ...row,text:profile.recordings?.find(clip=>clip.id===row.id)?.text || row.text
  })).filter(row=>row.question && row.text.length<=450 &&
    !['booking','next'].includes(row.id) && conversationReply(profile,row.question).answer===row.text);
}

function wav(chunks){
  const pcm=Buffer.concat(chunks);
  const h=Buffer.alloc(44);
  h.write('RIFF'); h.writeUInt32LE(36+pcm.length,4); h.write('WAVEfmt ',8);
  h.writeUInt32LE(16,16); h.writeUInt16LE(1,20); h.writeUInt16LE(1,22);
  h.writeUInt32LE(24000,24); h.writeUInt32LE(48000,28); h.writeUInt16LE(2,32);
  h.writeUInt16LE(16,34); h.write('data',36); h.writeUInt32LE(pcm.length,40);
  return Buffer.concat([h,pcm]);
}

export async function studioReply(config,line,signal,send=fetch){
  async function call(path,body,abort=signal,method='POST'){
    const result=await send(origin+path,{method,redirect:'error',signal:abort,
      headers:{Authorization:'Bearer '+config.key,'Content-Type':'application/json'},
      body:body && JSON.stringify(body)});
    if(!result.ok)throw Error('Studio unavailable');
    return result;
  }
  const session=await (await call('sessions',{requestId:randomUUID()})).json();
  if(!/^[a-zA-Z0-9_-]{1,100}$/.test(session.sessionId) || session.assistantId!==config.assistant ||
    session.applicationId!==config.application || session.practice!==true)throw Error('Wrong practice scope');
  const path='sessions/'+session.sessionId;
  try{
    const turn=await (await call(path+'/messages',{requestId:randomUUID(),text:line.question,approvedOnly:true})).json();
    const sentences=turn.events.filter(e=>e.type==='sentence');
    if(turn.sessionId!==session.sessionId || !sentences.length || sentences.length>8 ||
       clean(sentences.map(s=>s.text).join(' '))!==clean(line.text) || clean(turn.response)!==clean(line.text))
      throw Error('Unverified answer');
    const parts=[];
    let total=0;
    for(const {text,sig} of sentences){
      const audio=await call(path+'/speech',{text,sig});
      if(audio.headers.get('x-audio-format')!=='pcm_s16le' || audio.headers.get('x-audio-sample-rate')!=='24000' ||
         audio.headers.get('x-audio-channels')!=='1')throw Error('Bad audio format');
      const bytes=Buffer.from(await audio.arrayBuffer());
      total+=bytes.length;
      if(bytes.length<1200 || bytes.length%2 || total>1440000 || !bytes.some(x=>x))throw Error('Bad audio');
      parts.push(bytes);
    }
    return {answer:line.text,audio:wav(parts).toString('base64')};
  }finally{
    await call(path,undefined,AbortSignal.timeout(1000),'DELETE').catch(()=>{});
  }
}

export function installStudio(app,{auth,owned,profile},configFor=pilotFor,reply=studioReply){
  // One authenticated draft per process. Two simultaneous device checks fit
  // Studio's practice budget without opening an unlimited speech proxy.
  let busy=0;
  const starts=[];
  app.post('/api/projects/:id/studio-reply',auth,async(req,res)=>{
    res.set('Cache-Control','private, no-store');
    const p=owned(req), config=p && configFor(p);
    if(!config)return res.sendStatus(404);
    if(req.get('sec-fetch-site') && req.get('sec-fetch-site')!=='same-origin')return res.sendStatus(403);
    const local=()=>res.json({source:'local'});
    const id=req.body?.line;
    if(typeof id!=='string'||id.length>80||Object.keys(req.body).length!==1||busy>=2)return local();
    function current(){
      const project=owned(req);
      if(!project || configFor(project)?.application!==config.application)return;
      const line=studioLines(project,profile(project)).find(l=>l.id===id);
      if(line && config.approved.includes(revision(line)))return line;
    }
    busy++;
    try{
      const line=current();
      if(!line)return local();
      const now=Date.now();
      while(starts.length && starts[0]<=now-60000)starts.shift();
      if(starts.length>=15)return local();
      starts.push(now);
      const cancel=new AbortController();
      res.once('close',()=>cancel.abort());
      const data=await reply(config,line,AbortSignal.any([cancel.signal,AbortSignal.timeout(6500)]));
      if(cancel.signal.aborted || current()?.text!==line.text)return local();
      res.json({source:'studio',...data});
    }catch{return local()}
    finally{busy--}
  });
}
