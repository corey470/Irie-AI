import {reviewed,replyProfile} from './miaQuestions.js';
// Website builds never wait on speech. Only saved reply scripts reach this
// private local socket. No visitor input, provider connection or microphone.
import net from 'node:net';
import {existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {recordingLines} from '../shared/miaReplyLibrary.js';
import {previewProfile} from '../shared/rehearsal.js';
import {inventory,storeAutomatic} from './miaRecordings.js';

const socketPath='data/.mia-render/voice.sock';
export const localVoiceInstalled=()=>existsSync(socketPath);

export function renderLine(script, socket=socketPath) {
  return new Promise((resolve,reject)=>{
    const peer=net.createConnection(socket);
    const parts=[];
    let bytes=0;
    peer.setTimeout(65000,()=>peer.destroy(Error('Recording timed out')));
    peer.on('error',reject);
    peer.on('data',part=>{
      bytes+=part.length;
      if (bytes>384000) return peer.destroy(Error('Recording too large'));
      parts.push(part);
    });
    peer.on('end',()=>resolve(Buffer.concat(parts)));
    peer.on('connect',()=>peer.end(script));
  });
}

// Derive speech from structured facts. Keep any user-saved greeting verbatim.
export function narration(line,lines) {
  if (line.id==='welcome') return line.text;
  const overview=lines.filter(l=>l.id.startsWith('service-'));
  if (line.id==='services' && overview.length && overview.every(l=>l.label.includes('$')))
    return overview.map(item=>quote(item.label)).join(' ');
  if (line.id.startsWith('service-') && line.label.includes('$')) return quote(line.label);
  if (line.id.startsWith('price-')) return quote(line.text);
  return line.text.replace(/\s+[·|]\s+/g,'. ').replace(/\s+—\s+/g,'. ').trim();
}
function quote(label) {
  const fields=label.match(/^(.+?)(?:\s*[:–—-]\s*|\s+)((?:(?:from|starting at|starting from)\s+)?\$\s*\d.*)$/i);
  if (!fields) return label;
  const [,name,value]=fields;
  const phrase=value.replace(/^from\s+/i,'starting at ').replace(/^starting from\s+/i,'starting at ');
  return name.trim()+', '+phrase+(/[.!?]$/.test(phrase)?'':'.');
}

const valid=p=>p?.status==='draft' && p.kind==='both' && p.site && !p.site.example && p.agent && !p.getDesign;
const stamp=(p,source)=>[p.updatedAt,p.agentSourceId,source?.updatedAt,!!p.shareToken,!!valid(p)].join('|');
const digest=lines=>createHash('sha256').update(JSON.stringify(lines.map(l=>[l.id,l.label,l.text]))).digest('hex');

// The protected project row is the durable queue. It contains only hashes,
// progress and retry times. A restart resumes work, never a blanket backfill.
export function createNarrator({projects,profile,save,render=renderLine,now=Date.now}) {
  const observed=new Map();
  let running=false;
  function observe(initial=false) {
    const all=projects();
    const sources=new Map(all.filter(p=>p.kind==='agent').map(p=>[p.id,p]));
    const current=new Set();
    for (const p of all) {
      if (p.kind!=='both' && !p.miaAudio) continue;
      current.add(p.id);
      const revision=stamp(p,sources.get(p.agentSourceId));
      if (observed.get(p.id)===revision) continue;
      observed.set(p.id,revision);
      if (!valid(p)) { delete p.miaAudio; continue; }
      if (initial) continue;
      let lines;
      try {
        const demo=replyProfile(p,profile);
        lines=demo ? recordingLines(previewProfile(reviewed(p,demo),p.site)) : [];
      } catch {
        // A malformed legacy draft must never prevent another account's save.
        continue;
      }
      if (!lines.length) {delete p.miaAudio;continue;}
      const hash=digest(lines);
      if (p.miaAudio?.hash===hash && !!p.shareToken===(p.miaAudio.state==='paused' || !!p.miaAudio.shared)) continue;
      p.miaAudio={hash,state:p.shareToken?'paused':'waiting',due:now()+1800,attempt:0};
    }
    for (const id of observed.keys()) if (!current.has(id)) observed.delete(id);
  }

  function enqueue(p,{answersOnly=false}={}) {
    if (!valid(p)) return false;
    const demo=replyProfile(p,profile);
    const lines=demo && recordingLines(previewProfile(reviewed(p,demo),p.site));
    if (!lines?.length) return false;
    p.miaAudio={hash:digest(lines),state:'waiting',due:now(),attempt:0,
      shared:!!p.shareToken,answersOnly};
    save();
    return true;
  }

  async function tick() {
    if (running) return;
    const p=projects().filter(item=>valid(item) && !!item.shareToken===!!item.miaAudio?.shared &&
      ['waiting','retry'].includes(item.miaAudio?.state) && item.miaAudio.due<=now())
      .sort((a,b)=>a.miaAudio.due-b.miaAudio.due)[0];
    if (!p) return;
    running=true;
    const task=p.miaAudio;
    if (task.state==='retry') {task.state='waiting';task.failed=[];}
    try {
      const demo=replyProfile(p,profile);
      if (!demo) {delete p.miaAudio;save();return;}
      const {lines,clips}=inventory(p,demo,p.site);
      if (digest(lines)!==task.hash) {
        if (p.shareToken) {task.state='paused';save();}
        else enqueue(p);
        return;
      }
      const pending=lines.filter(row=>(!task.answersOnly || row.id.startsWith('answer-')) && !row.version && !p.miaMutedSlots?.includes(row.id));
      // Owner-approved answers have six dedicated slots, independent of the
      // twelve standard replies. A full service menu cannot starve the inbox.
      const inUse=Object.entries(clips).filter(([id,clip])=>!id.startsWith('answer-') && !clip.generated).length+
        lines.filter(l=>!l.id.startsWith('answer-') && l.version && clips[l.id].generated).length;
      const wanted=pending.find(row=>!task.failed?.includes(row.id) &&
        (row.id.startsWith('answer-') || (clips[row.id] && !clips[row.id].generated) || inUse<12));
      if (!wanted) {
        task.state=pending.length ? 'partial' : 'ready';
        save();
        return;
      }
      const script=narration(wanted,lines);
      if (!script || script.length>550 || script.split(/\s+/).length>74) {
        (task.failed??=[]).push(wanted.id);
      } else {
        // A manual replacement, new source revision, removal or share can
        // happen during inference. Re-read the inventory before committing.
        const bytes=await render(script);
        const latest=projects().find(row=>row.id===p.id);
        if (!valid(latest) || latest!==p || p.miaAudio!==task || !!p.shareToken!==!!task.shared) return;
        const fresh=replyProfile(p,profile);
        if(!fresh)return;
        storeAutomatic(p,fresh,wanted,script,bytes,task.hash,digest);
      }
      task.attempt=0;
      task.due=now();
      save();
    } catch {
      if (p.miaAudio!==task) return;
      task.attempt++;
      task.due=now()+Math.min(300000,5000*2**Math.min(task.attempt,6));
      if (task.attempt>=4) {
        task.attempt=0;
        task.state='retry';
        task.due=now()+900000;
      }
      save();
    } finally {
      running=false;
    }
  }
  observe(true);
  return {observe:()=>observe(),enqueue,tick};
}
