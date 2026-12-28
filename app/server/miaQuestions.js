import {lessonKey} from '../shared/lessonKey.js';
import {randomUUID} from 'node:crypto';
import {maxBatch,maxPhrases,maxReplies} from '../shared/miaApproved.js';
import {recordedAnswer,replyKey,matchingReply,teachable} from '../shared/miaReplyLibrary.js';
import {previewProfile} from '../shared/rehearsal.js';

// Both lists live in the encrypted project store. Only reviewed public wording
// goes into a visitor profile. No visitor conversation is passed to the narrator.
export {scope as questionScope};
const scope=(p,demo)=>JSON.stringify([p.agentSourceId,demo?.business,p.site?.brand?.name]);
const enabled=(p,demo)=>p?.kind==='both' && p.site && !p.site.example && demo?.name?.trim().toLowerCase()==='mia';
// Resolve against the visitor's snapshot while a link includes Mia. Do not
// let private changes to the linked agent or greeting reach the shared audio.
export function replyProfile(p,profile) {
  return p.shareToken && p.sharedDemo ? p.sharedDemo : profile(p);
}
export function sharing(p) {
  return {live:!!(p.shareToken && p.sharedDemo),linkRevision:p.shareToken ? p.sharedAt || null : null};
}
export function currentLink(p,body) {
  const {live,linkRevision}=sharing(p);
  return live===(body?.live===true) && linkRevision===(body?.linkRevision ?? null);
}

export function reviewed(p,demo) {
  if (!enabled(p,demo)) return demo;
  const replies=(p.miaReplies || []).filter(r=>r.scope===scope(p,demo))
    .map(({id,question,text,aliases})=>({id,question,text,...(aliases?.length?{aliases} : {})}));
  if (!replies.length && !demo.ownerReplies) return demo;
  const {ownerReplies,...base}=demo;
  return replies.length ? {...base,ownerReplies:replies} : base;
}

const clean=(value,max)=>typeof value==='string' && value.length<=max &&
  !/[\p{Cc}\p{Cf}@]|https?:|www\.|(?:\d[\s.()+-]*){7}/iu.test(value) && value.trim().replace(/\s+/g,' ');
const problem=(res,status,error)=>res.status(status).json({error});
const unavailable=res=>problem(res,404,'This question inbox is unavailable.');

export function installQuestions(app,{auth,owned,shared,profile,changed,narrator,save,forget}) {
  const path='/api/projects/:id/questions';
  function collect(p,demo,req,res,privateTest) {
    res.set('Cache-Control','private, no-store');
    if (!enabled(p,demo)) return unavailable(res);
    const question=clean(req.body?.question,250);
    if (!req.is('application/json') || req.body?.consent!==true || !question || replyKey(question).length<3)
      return problem(res,400,'Use a short question without links or contact details.');
    if (!recordedAnswer(previewProfile(reviewed(p,demo),p.site),question).unanswered)
      return problem(res,409,'Mia has an answer for that question. Refresh to try it.');
    const inbox=p.miaQuestions || [];
    const now=Date.now();
    // Keep private tests and visitor reports independent. This key groups
    // operator work only. Visitor playback still requires an approved match.
    const key=lessonKey(question);
    const current=scope(p,demo);
    const prior=inbox.find(row=>row.scope===current && !!row.privateTest===privateTest &&
      (key ? lessonKey(row.question)===key : replyKey(row.question)===replyKey(question)));
    if (prior) {
      prior.occurrences=Math.min(1000000,(prior.occurrences??1)+1);
      prior.lastSeen=now;
      save();
      return res.json({saved:true});
    }
    if (inbox.length>=40 || inbox.filter(row=>now-row.created<60000).length>=6)
      return problem(res,429,'Mia’s inbox is busy. Please try again later.');
    p.miaQuestions=[{id:randomUUID(),question,created:now,occurrences:1,lastSeen:now,privateTest,scope:current},...inbox];
    save();
    return res.json({saved:true});
  }
  app.post('/api/preview/:token/questions',(req,res)=>{
    const p=shared(req.params.token);
    return collect(p,p?.sharedDemo,req,res,false);
  });
  app.post(path,auth,(req,res)=>{
    const p=owned(req);
    return collect(p,p && profile(p),req,res,true);
  });

  function manage(req,res) {
    res.set('Cache-Control','private, no-store');
    const p=owned(req);
    const demo=p && replyProfile(p,profile);
    if (!enabled(p,demo)) return unavailable(res);
    const current=scope(p,demo);
    const review=()=>res.json({updatedAt:p.updatedAt,businessScope:current,...sharing(p),localVoice:!!narrator,practice:previewProfile(demo,p.site),
      questions:[...(p.miaQuestions || [])].sort((a,b)=>Number(a.scope!==current)-Number(b.scope!==current) ||
        Number(!!a.privateTest)-Number(!!b.privateTest) || (b.occurrences??1)-(a.occurrences??1) ||
        (b.lastSeen??b.created)-(a.lastSeen??a.created)).map(({scope,...row})=>({...row,obsolete:scope!==current})),
      replies:(p.miaReplies || []).map(({scope,...row})=>({...row,obsolete:scope!==current}))});
    if (req.method==='GET' || req.method==='HEAD') return review();
    const {id,updatedAt,discard,question,text,approved}=req.body || {};
    if (updatedAt!==p.updatedAt || !currentLink(p,req.body)) return problem(res,409,'The draft changed. Refresh questions first.');
    const entry=p.miaQuestions?.find(row=>row.id===id);
    const old=p.miaReplies?.find(row=>row.id===id);
    const manual=id==='new' && discard!==true;
    if (!manual && !entry && !old) return unavailable(res);
    if (discard!==true) {
      if (!manual && (entry || old).scope!==current) return problem(res,409,'Review the current business before recording.');
      // Validate the entire batch before changing any question, clip or reply.
      const batch=req.body.batch;
      if (batch!==undefined && (!manual || !Array.isArray(batch) || !batch.length || batch.length>maxBatch))
        return problem(res,400,'Add between one and '+maxBatch+' new replies at a time.');
      const rows=batch || [{question,text,aliases:req.body.aliases ?? old?.aliases ?? []}];
      const replies=(p.miaReplies || []).filter(row=>row.id!==id);
      if (replies.length+rows.length>maxReplies)
        return problem(res,409,'This website can keep '+maxReplies+' replies. Edit or remove an existing answer first.');
      const additions=[];
      const profile=previewProfile(demo,p.site);
      const keys=new Set();
      const active=replies.filter(r=>r.scope===current);
      for (const [i,row] of rows.entries()) {
        const prompt=clean(row?.question,180);
        const script=clean(row?.text,450);
        const input=row?.aliases===undefined?[]:row.aliases;
        if (approved!==true || !prompt || !script || script.split(/\s+/).length>70 ||
            !Array.isArray(input) || input.length>maxPhrases)
          return problem(res,400,'Reply '+(i+1)+': approve a question and a reply up to 70 words. Leave out links and personal details.');
        const aliases=input.map(q=>clean(q,180));
        for (const phrase of [prompt,...aliases]){
          const key=phrase && replyKey(phrase);
          if (!key || key.length<3) return problem(res,400,'Review the wording in reply '+(i+1)+'. Use short questions without personal details.');
          if (keys.has(key) || matchingReply(active,key) ||
              !teachable(profile,phrase))
            return problem(res,409,'Reply '+(i+1)+' overlaps an existing answer or repeats a question. Edit that answer or change the wording.');
          keys.add(key);
        }
        const slot=old?.id || 'answer-'+String(parseInt(randomUUID().slice(0,12),16));
        additions.push({id:slot,scope:current,question:prompt,text:script,...(aliases.length?{aliases}:{})});
      }
      p.miaReplies=[...additions,...replies];
      p.miaMutedSlots=p.miaMutedSlots?.filter(v=>!additions.some(row=>row.id===v));
      // A reviewed alternative can also resolve a pending, opted-in question.
      p.miaQuestions=p.miaQuestions?.filter(row=>row.scope!==current || !keys.has(replyKey(row.question)));
    } else if (old) {
      if (p.shareToken) return problem(res,409,'Stop sharing before removing a saved answer.');
      forget(p,id);
      p.miaReplies=p.miaReplies.filter(row=>row.id!==id);
    }
    if (entry) p.miaQuestions=p.miaQuestions.filter(row=>row.id!==id);
    if (discard===true && entry) save();
    else {
      changed(p);
      // The narrator normally pauses on share. Only an approved edit may
      // initiate this limited pass while the same link is active.
      if (!discard && p.shareToken) narrator?.enqueue(p,{answersOnly:true});
    }
    return review();
  }
  app.get(path,auth,manage);
  app.patch(path,auth,manage);
}
