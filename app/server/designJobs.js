import {reviewCosts} from '../shared/reviewCosts.js';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {persistNow} from './store.js';

const root=path.resolve('data','design-reviews');
const digest=data=>createHash('sha256').update(data).digest('hex');
const jobPath=(p,id)=>{
  if(!/^prj_[\w-]+$/.test(p.id) || !/^run_[\w-]+$/.test(id)) throw Error('Invalid review reference');
  return path.join(root,p.id,id);
};

// The JSON project store has one writer. Serialize expensive review jobs and
// checkpoint each input before work starts. Never replay a remote model request.
let tail=Promise.resolve();
export async function enterQueue(p,input,review,resume) {
  const {run,controller}=review;
  const signal=controller.signal;
  const job=resume || {runId:run.id,revision:p.updatedAt,attempt:0,input};
  p.designJob=job;
  job.state='queued';
  run.queue='waiting';
  persistNow();
  const preceding=tail;
  let release;
  const done=new Promise(resolve=>{release=resolve;});
  tail=preceding.then(()=>done);
  let cancel;
  try {
    await Promise.race([preceding,new Promise(resolve=>{
      cancel=resolve;
      signal.addEventListener('abort',cancel,{once:true});
    })]);
    signal.throwIfAborted();
    if(p.updatedAt!==job.revision) throw Object.assign(new Error('The draft changed while waiting.'),{code:'design_input'});
    job.attempt++;
    job.state='running';
    job.leaseUntil=new Date(Date.now()+8*60*1000).toISOString();
    run.attempt=job.attempt;
    run.queue='active';
    persistNow();
    const timer=setTimeout(()=>controller.abort(),8*60*1000);
    return ()=>{clearTimeout(timer);release()};
  } catch(error){release();throw error;}
  finally {signal.removeEventListener('abort',cancel);}
}

export function canResume(p) {
  const job=p.designJob;
  return !!(job && job.runId===p.designRun?.id && p.designRun.state==='running' &&
    job.revision===p.updatedAt && job.attempt<2 && !job.input.model &&
    !['connected','fal'].includes(job.input.reviewer) && !p.proposal);
}

export function saveArtifact(p,item,zip,run) {
  const dir=jobPath(p,item.id);
  fs.mkdirSync(dir,{recursive:true,mode:0o700});
  const write=(name,bytes)=>fs.writeFileSync(path.join(dir,name),bytes,{flag:'wx',mode:0o600});
  write('source.zip',zip);
  const shots={};
  for(const {width,before,after} of item.comparison?.screens||[]) {
    for(const [side,jpeg] of Object.entries({before,after})) {
      const name=width+'-'+side+'.jpg';
      const bytes=Buffer.from(jpeg,'base64');
      write(name,bytes);
      shots[name]=digest(bytes);
    }
  }
  const report=JSON.stringify({runId:run.id,startedAt:run.startedAt,revision:run.revision,reviewer:run.reviewer,falDesignCosts:reviewCosts(run),
    before:run.before,iterations:run.iterations,visionCalls:run.visionCalls,budget:run.budget,modelCalls:run.modelCalls,votes:run.votes,placement:run.placement,checks:item.checks,changes:item.changes,repairs:item.repairs,source:item.source,shots},null,2);
  write('report.json',report);
  item.artifact={id:item.id,createdAt:new Date().toISOString(),files:{'source.zip':digest(zip),'report.json':digest(report),...shots}};
}
export function readArtifact(p,artifact,name) {
  if(!artifact || !Object.hasOwn(artifact.files,name)) return null;
  try {
    const bytes=fs.readFileSync(path.join(jobPath(p,artifact.id),name));
    return digest(bytes)===artifact.files[name]?bytes:null;
  } catch {return null;}
}

export function pruneArtifacts(p,deleted=false) {
  const kept=new Set(deleted?[]:[...(p.designRecords||[]).map(r=>r.id),
    p.proposal?.revision===p.updatedAt?p.proposal?.id:null]);
  if(!/^prj_[\w-]+$/.test(p.id)) return;
  const folder=path.join(root,p.id);
  if(!fs.existsSync(folder)) return;
  for(const id of fs.readdirSync(folder)) if(/^run_[\w-]+$/.test(id)&& !kept.has(id)) {
    fs.rmSync(jobPath(p,id),{recursive:true,force:true});
  }
}
