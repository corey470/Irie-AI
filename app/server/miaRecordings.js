import {installQuestions,reviewed,replyProfile,sharing,currentLink} from './miaQuestions.js';
import {createHash,randomUUID} from 'node:crypto';
import {statSync,existsSync,rmSync} from 'node:fs';
import path from 'node:path';
import {previewProfile} from '../shared/rehearsal.js';
import {recordingLines} from '../shared/miaReplyLibrary.js';
import {readProtected,writeProtected} from './protectedData.js';

const fileFor = project => {
  if (!/^prj_[\w-]{12}$/.test(project.id)) throw Error('Invalid draft');
  return path.resolve('data','mia-clips-'+project.id+'.json');
};
export function removeRecordings(project) {
  rmSync(fileFor(project),{force:true});
}

// Accept short Layer III recordings only. Drop tags, artwork and trailing metadata.
export function mp3Frames(bytes) {
  if (!bytes.length || bytes.length>384000) return null;
  let start=0;
  if (bytes.toString('ascii',0,3)==='ID3') {
    if (bytes.length<10 || bytes.subarray(6,10).some(x=>x>127)) return null;
    start=10+bytes.subarray(6,10).reduce((n,x)=>128*n+x,0);
  }
  let at=start,seconds=0;
  while (at+4<=bytes.length) {
    if (at+128===bytes.length && bytes.toString('ascii',at,at+3)==='TAG') break;
    const flags=bytes[at+1], code=bytes[at+2], version=(flags>>3)&3;
    if (bytes[at]!==255 || (flags&224)!==224 || version===1 || (flags&6)!==2) return null;
    const bitrate=(version===3 ? [0,32,40,48,56,64,80,96,112,128,160,192,224,256,320] :
      [0,8,16,24,32,40,48,56,64,80,96,112,128,144,160])[code>>4];
    const rate=[44100,48000,32000][(code>>2)&3]/(version===3?1:version===2?2:4);
    if (!bitrate || !rate) return null;
    const samples=version===3?1152:576;
    seconds+=samples/rate;
    at+=Math.floor(samples*125*bitrate/rate)+((code>>1)&1);
    if (at>bytes.length || seconds>30.1) return null;
  }
  return seconds>=0.25 && (at===bytes.length || at+128===bytes.length && bytes.toString('ascii',at,at+3)==='TAG')
    ? bytes.subarray(start,at) : null;
}

export const standardCount=clips=>Object.keys(clips).filter(id=>!id.startsWith('answer-')).length;

export function inventory(project,demo,site) {
  const profile=previewProfile(reviewed(project,demo),site);
  const clips=readProtected(fileFor(project),{});
  const lines=recordingLines(profile).map(line=>{
    const key=createHash('sha256').update(JSON.stringify([profile.business,site?.design?.business?.name,site?.brand?.name,line.id,line.label,line.text])).digest('hex');
    const clip=clips[line.id];
    const ready=clip?.key===key && !(clip.generated && project.miaMutedSlots?.includes(line.id));
    return {...line,key,version:ready ? clip.version : null,script:ready ? clip.script || line.text : line.text};
  });
  return {clips,lines};
}

// Never write an asynchronous result against a stale answer or over a manual
// replacement. This runs synchronously after the renderer yields back to Node.
export function storeAutomatic(p,profile,wanted,script,bytes,hash,digest) {
  const {lines,clips}=inventory(p,profile,p.site);
  const current=lines.find(line=>line.id===wanted.id);
  if (!current || current.key!==wanted.key || current.version || p.miaMutedSlots?.includes(wanted.id) ||
      (p.shareToken && p.sharedDemo!==profile) || digest(lines)!==hash) return;
  const frames=bytes.length<=384000 && mp3Frames(bytes);
  if (!frames) throw Error('Invalid recording from local voice');
  for(const [id,clip] of Object.entries(clips)) {
    if (!p.shareToken && clip.generated && !lines.some(line=>line.id===id && line.version)) delete clips[id];
  }
  if(!Object.hasOwn(clips,wanted.id) && !wanted.id.startsWith('answer-') && standardCount(clips)>=12)return;
  clips[wanted.id]={key:current.key,script,mp3:frames.toString('base64'),version:randomUUID(),generated:true};
  writeProtected(fileFor(p),clips);
}

// Each approval changes the reviewed wording. The offline recorder writes
// versioned clips later, without necessarily touching the project's timestamp.
// Check just the file metadata when visitors already have the latest replies.
export function replyRevision(p) {
  if (!p?.site || p.sharedDemo?.name?.trim().toLowerCase()!=='mia') return null;
  const stat=statSync(fileFor(p),{bigint:true,throwIfNoEntry:false});
  const rows=reviewed(p,p.sharedDemo).ownerReplies || [];
  const marker=[rows,p.site?.design?.business?.name,p.site?.brand?.name,p.miaMutedSlots,stat && [String(stat.ino),String(stat.mtimeNs),String(stat.size)]];
  return '"'+createHash('sha256').update(JSON.stringify(marker)).digest('hex')+'"';
}

export function withRecordings(project,demo,site,base) {
  if (!demo || !site) return demo;
  demo=reviewed(project,demo);
  if (!existsSync(fileFor(project))) return demo;
  const {lines}=inventory(project,demo,site);
  const recordings=lines.filter(line=>line.version).map(({id,version,script})=>({
    id,text:script,audio:base+'/recordings/'+id+'/'+version,
  }));
  return recordings.length ? {...demo,recordings} : demo;
}

export function installRecordings(app,{auth,owned,shared,profile,changed,narrator,save}) {
  installQuestions(app,{auth,owned,shared,profile,changed,narrator,save,forget:(p,id)=>{
    const clips=readProtected(fileFor(p),{});
    if (Object.hasOwn(clips,id)) {
      delete clips[id];
      if (Object.keys(clips).length) writeProtected(fileFor(p),clips);
      else removeRecordings(p);
    }
    p.miaMutedSlots=p.miaMutedSlots?.filter(slot=>slot!==id);
  }});
  const route='/api/projects/:id/recordings';
  function unavailable(res) {return res.status(404).json({error:'Recording unavailable.'});}
  function send(req,res,p,demo,params) {
    if (!p || !p.site || !demo || !/^[a-z]+(?:-\d+)?$/.test(params.slot)) return unavailable(res);
    const {clips,lines}=inventory(p,demo,p.site);
    if (!lines.some(x=>x.id===params.slot && x.version && x.version===params.version)) return unavailable(res);
    res.set({'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin',
      'X-Robots-Tag':'noindex','Referrer-Policy':'no-referrer','Content-Type':'audio/mpeg'});
    const data=Buffer.from(clips[params.slot].mp3,'base64');
    res.set('Accept-Ranges','bytes');
    const ranges=req.headers.range && req.range(data.length);
    if (ranges===-1) return res.status(416).set('Content-Range','bytes */'+data.length).end();
    if (Array.isArray(ranges) && ranges.type==='bytes' && ranges.length===1) {
      const {start,end}=ranges[0];
      return res.status(206).set('Content-Range','bytes '+start+'-'+end+'/'+data.length).send(data.subarray(start,end+1));
    }
    return res.send(data);
  }
  app.get(route+'/:slot/:version',auth,(req,res)=>{
    const p=owned(req);
    return send(req,res,p,p && replyProfile(p,profile),req.params);
  });
  app.get('/api/preview/:token/replies',(req,res)=>{
    res.set({'Cache-Control':'private, no-store','X-Robots-Tag':'noindex','Referrer-Policy':'no-referrer'});
    const p=shared(req.params.token);
    const tag=replyRevision(p);
    if (!tag) return unavailable(res);
    res.set('ETag',tag);
    if (req.get('If-None-Match')===tag) return res.status(304).end();
    const demo=withRecordings(p,p.sharedDemo,p.site,'/api/preview/'+req.params.token);
    return res.json({recordings:demo.recordings || [],ownerReplies:demo.ownerReplies || []});
  });
  app.get('/api/preview/:token/recordings/:slot/:version',(req,res)=>{
    const p=shared(req.params.token);
    return send(req,res,p,p?.sharedDemo,req.params);
  });

  function manage(req,res){
    res.set('Cache-Control','private, no-store');
    const p=owned(req);
    const demo=p && replyProfile(p,profile);
    if (!demo || !p.site) return unavailable(res);
    const {lines,clips}=inventory(p,demo,p.site);
    const base='/api/projects/'+p.id+'/recordings/';
    function review(){
      return {...sharing(p),updatedAt:p.updatedAt,
        automatic:narrator ? p.miaAudio?.state || 'available' : null,
        lines:lines.map(line=>({
        ...line,audio:line.version ? base+line.id+'/'+line.version : null,
      })),saved:Object.keys(clips)};
    }
    if(req.method==='GET' || req.method==='HEAD') return res.json(review());
    if (req.method==='POST') {
      if (!currentLink(p,req.body) || !narrator || !narrator.enqueue(p))
        return res.status(409).json({error:'Refresh the recording list and check that the site uses Mia.'});
      return res.json(review());
    }
    const {slot,key,confirmed,mp3,updatedAt,script}=req.body || {};
    if (updatedAt!==p.updatedAt || !currentLink(p,req.body)) return res.status(409).json({error:'The draft changed. Refresh before editing recordings.'});
    if (typeof slot!=='string') return unavailable(res);
    if (req.method==='DELETE') {
      if(!Object.hasOwn(clips,slot)) return unavailable(res);
      delete clips[slot];
      if (narrator && lines.some(item=>item.id===slot))
        p.miaMutedSlots=[...new Set([...(p.miaMutedSlots||[]),slot])];
      const prior=lines.find(line=>line.id===slot);
      if(prior){prior.version=null;prior.script=prior.text;}
    } else {
      const line=lines.find(item=>item.id===slot);
      if (!line || line.key!==key || confirmed!==true) return res.status(409).json({error:'Review this business’s current answer and approve the clip.'});
      if (!Object.hasOwn(clips,slot) && !slot.startsWith('answer-') && standardCount(clips)>=12)
        return res.status(409).json({error:'Remove one of the 12 recordings before adding another.'});
      if(typeof script!=='string' || !script.trim() || script.length>550 || /[\u0000-\u0008\u000B-\u001F\u007F]/.test(script))
        return res.status(400).json({error:'Add a transcript of the recording, up to 550 characters.'});
      const data=typeof mp3==='string' && mp3.length<=512000 ? Buffer.from(mp3,'base64') : null;
      const frames=data && data.toString('base64')===mp3 && mp3Frames(data);
      if(!frames) return res.status(400).json({error:'Choose an MP3 file up to 30 seconds and 384 KB.'});
      if (p.miaMutedSlots) p.miaMutedSlots=p.miaMutedSlots.filter(id=>id!==slot);
      clips[slot]={key,script:script.trim(),mp3:frames.toString('base64'),version:randomUUID()};
      line.version=clips[slot].version;
      line.script=clips[slot].script;
    }
    if(Object.keys(clips).length) writeProtected(fileFor(p),clips);
    else removeRecordings(p);
    changed(p);
    return res.json(review());
  }
  app.get(route,auth,manage);
  if (narrator) app.post(route,auth,manage);
  app.put(route,auth,manage);
  app.delete(route,auth,manage);
}
