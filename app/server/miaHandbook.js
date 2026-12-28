import {lessonKey} from '../shared/lessonKey.js';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {formatReplies} from '../shared/miaApproved.js';
import {profileFor} from '../shared/rehearsal.js';
import {reviewed,replyProfile,questionScope} from './miaQuestions.js';

// The project workspace belongs to the operator. A client gets a one-use
// question form, never a workspace session, a project ID or the Markdown.
const hash=value=>createHash('sha256').update(value).digest('hex');
const tidy=s=>String(s || '').trim().toLowerCase().replace(/\s+/g,' ');

const fail=(res,status,error)=>res.status(status).json({error});
const valid=(s,max)=>typeof s==='string' && s.length<=max && !/[\u0000-\u0008\u000b-\u001f\u007f]/.test(s);
const limit=48000;
const lifetime=72*3600000;

// A linked agent can be a template for an entirely different business. Only
// reuse its notebook when the validated business link actually supplies facts.
function businessRoot(site,agent){
  if (agent && agent.userId===site.userId && agent.id===site.agentSourceId &&
      tidy(site.business?.name) && tidy(profileFor(agent).business)===tidy(site.business.name)) return agent;
  return site;
}

function starter(business,profile) {
  const services=String(profile.services || '').split('\n').filter(Boolean).map(s=>'- '+s).join('\n');
  return [
    '# '+business+' · MIA.md',
    '## Business overview',profile.description || '',
    '## Services, prices and inclusions',services,
    '## Hours and service area',[profile.location,profile.hours].filter(Boolean).join('\n'),
    '## What changed and when it takes effect','',
    '## Policies, limits and exceptions','',
    '## When Mia should take a message','',
    '## Questions to verify with the business','',
    '## Operator notes','',
  ].join('\n\n');
}

export function installHandbook(app,{auth,owned,linked,profile,projects,users,save,now=Date.now}){
  const stamp=()=>new Date(now()).toISOString();
  const route='/api/projects/:id/mia-book';
  const missing=res=>fail(res,404,'This business handbook is unavailable.');
  const scope=(p,root)=>hash(JSON.stringify([p.userId,root.id,tidy(p.business?.name)]));
  function resolve(p){
    if (!p || p.status!=='draft' || p.getDesign || p.site?.example ||
        !(p.kind==='agent' && p.rehearsal || p.kind==='both' && p.site && p.agent)) return;
    const demo=p.kind==='agent'?profileFor(p):profile(p);
    if (!demo?.business || tidy(demo.name)!=='mia') return;
    const root=businessRoot(p,linked(p));
    if(root!==p && (root.status!=='draft' || root.getDesign || !root.rehearsal)) return;
    const key=scope(p,root);
    const book=root.miaHandbook;
    return {root,key,demo,book};
  }
  function manage(req,res){
    res.set('Cache-Control','private, no-store');
    const p=owned(req);
    const ctx=resolve(p);
    if (!ctx || ctx.root.userId!==req.user.id) return missing(res);
    const {root,key,demo}=ctx;
    let book=ctx.book || {key,revision:key,body:starter(demo.business,demo),history:[],pending:[]};
    const detached=book.key!==key;
    // Changing the business must never silently transfer a previous client's notes.
    if (detached) return fail(res,409,'The business identity changed. Review the link with your operator before continuing.');
    const disclose=()=>{
      const snapshot=replyProfile(p,profile);
      const answers=reviewed(p,snapshot)?.ownerReplies || [];
      const approved=formatReplies(answers);
      const inbox=(p.miaQuestions || []).filter(row=>!row.privateTest && row.scope===questionScope(p,snapshot))
        .sort((a,b)=>(b.occurrences??1)-(a.occurrences??1) || (b.lastSeen??b.created)-(a.lastSeen??a.created));
      const waiting=inbox.slice(0,12).map(row=>row.question);
      const repeats=inbox.slice(0,12).map(row=>row.occurrences??1);
      const lines=[book.body];
      if (approved) lines.push('## Approved visitor replies for this website\n\n'+approved);
      const invitation=book.invite?.expires>now() ? {expires:book.invite.expires,questions:book.invite.questions} : null;
      return {business:demo.business,revision:book.revision,body:book.body,limit,
        markdown:lines.join('\n\n').trimEnd()+'\n',pending:book.pending.map(row=>({...row,canDraft:row.site===p.id && p.kind==='both'
          && row.scope===questionScope(p,snapshot) && row.linkRevision===(p.sharedAt||null)})),invitation,waiting,repeats,
        history:book.history.map(({body,...row})=>row),approved:answers};
    };
    if (req.method==='GET'||req.method==='HEAD') {
      if(req.query.download==='1') return res.type('text/markdown').attachment('MIA.md').send(disclose().markdown);
      return res.json(disclose());
    }
    const {revision,action,body,questions,id}=req.body || {};
    if (revision!==book.revision) return fail(res,409,'Mia’s file changed. Reload the latest version before saving.');
    const next={...book};
    let token;
    if(action==='invite'){
      if(req.user.access?.sharesBlocked) return fail(res,403,'Question links are disabled on this account.');
      if (!Array.isArray(questions) || !questions.length || questions.length>8 ||
          questions.some(q=>!valid(q,240)||!q.trim()||/[\n\r]/.test(q))) return fail(res,400,'Use one to eight short questions, one per line.');
      if (book.pending.length>=12) return fail(res,409,'Review the pending submissions first.');
      if(new Set(questions.map(lessonKey)).size!==questions.length || questions.some(q=>!lessonKey(q)))
        return fail(res,400,'Ask each question once. Merge repeated questions before sharing.');
      token=randomBytes(32).toString('base64url');
      next.invite={digest:hash(token),expires:now()+lifetime,questions:questions.map(s=>s.trim()),site:p.id,scope:questionScope(p,replyProfile(p,profile)),linkRevision:p.sharedAt||null};
    }else if(action==='revoke'){
      delete next.invite;
    }else if(action==='dismiss'){
      if(!book.pending.some(row=>row.id===id)) return missing(res);
      next.pending=book.pending.filter(row=>row.id!==id);
    }else if(action==='save' || action==='restore'){
      const saved=action==='restore'?book.history.find(row=>row.id===id)?.body:body;
      if(!valid(saved,limit)||!saved.trim()) return fail(res,400,'Enter a nonempty Markdown file up to 48,000 characters.');
      if(action==='save' && id){
        if (!book.pending.some(row=>row.id===id)) return missing(res);
        next.pending=book.pending.filter(row=>row.id!==id);
      }
      if(saved===book.body) return fail(res,400,'Review and edit the file before saving.');
      next.history=[{id:randomUUID(),at:stamp(),body:book.body},...book.history].slice(0,5);
      next.body=saved;
    }else return fail(res,400,'Choose a handbook action.');
    next.revision=randomUUID();
    root.miaHandbook=next;
    save();
    book=next;
    res.json({...disclose(),...(token?{token}:{})});
  }
  app.get(route,auth,manage);
  app.post(route,auth,manage);

  // Clients submit a fragment token in the POST body. Only its digest is stored.
  app.post('/api/mia-brief',(req,res)=>{
    res.set({'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow'});
    const {token,answers}=req.body || {};
    const unavailable=()=>fail(res,404,'This request has expired, was withdrawn or has already been used.');
    if(!req.is('application/json') || typeof token!=='string' || !/^[\w-]{43}$/.test(token)) return unavailable();
    const digest=hash(token);
    const root=projects().find(row=>row.miaHandbook?.invite?.digest===digest);
    if(!root)return unavailable();
    const book=root.miaHandbook, invite=book.invite;
    const p=projects().find(row=>row.id===invite.site && row.userId===root.userId);
    const user=users().find(row=>row.id===root.userId);
    if(!user || user.access?.suspended || user.access?.sharesBlocked || invite.expires<=now() ||
        resolve(p)?.root!==root || scope(p,root)!==book.key) return unavailable();
    if(answers===undefined)return res.json({business:resolve(p).demo.business,questions:invite.questions});
    if(!Array.isArray(answers) || answers.length!==invite.questions.length || !answers.some(a=>typeof a==='string' && a.trim()) ||
      answers.some(a=>!valid(a,900)))return fail(res,400,'Answer at least one question. Keep each answer under 900 characters.');
    book.pending=[{id:randomUUID(),at:stamp(),site:p.id,scope:invite.scope,linkRevision:invite.linkRevision,questions:invite.questions,answers:answers.map(s=>s.trim())},...book.pending];
    delete book.invite;
    book.revision=randomUUID();
    save();
    res.json({received:true});
  });
}
