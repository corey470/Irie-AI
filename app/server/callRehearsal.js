import { randomUUID } from 'node:crypto';
import { projectById, projectsFor, persistNow } from './store.js';

const recentLimit = 50;
const activeTime = 30 * 60_000;

function available(project) {
  if (!project || project.status !== 'draft' || project.getDesign || !project.agent) return false;
  return project.kind === 'agent' && Boolean(project.rehearsal) ||
    project.kind === 'both' && Boolean(project.site && !project.site.example);
}

function isActive(record, now) {
  return !record.endedAt && now - Date.parse(record.startedAt) < activeTime;
}

function plainField(input, size) {
  return typeof input === 'string' && input.length <= size ? input.trim() : null;
}

function messageFields(input) {
  const name = plainField(input?.name, 80);
  const callback = plainField(input?.callback ?? '', 120);
  const text = plainField(input?.text, 500);
  if (!name || !text || callback === null) return null;
  const normalized = callback.replace(/[ ()-]/g, '');
  if (callback && !/^\+?[0-9]{7,15}$/.test(normalized) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(callback)) return null;
  return {name,callback,text};
}

function result(project, record, now) {
  const outcome = record.endedAt ? record.outcome : isActive(record,now) ? 'in-progress' : 'expired';
  return {...record,projectId:project.id,projectName:project.name,outcome};
}

function error(res,status,message) {
  return res.status(status).json({error:message});
}

export function installCallRehearsal(app, auth, {sourceFor,profileFor}) {
  const path = '/api/projects/:id/call-rehearsal';

  // Only the account that owns the draft can access this log. Public demo links
  // use the separate share route and never expose a call or a message.
  function ownerDraft(req,res,next) {
    const project = projectById(req.params.id);
    if (!available(project) || project.userId !== req.user.id) return error(res,404,'Call rehearsal draft not found.');
    req.practiceProject = project;
    res.set('Cache-Control','private, no-store');
    return next();
  }

  function rows(project) {
    if (project.kind !== 'agent') return (project.testCalls || []).map(record=>({project,record}));
    return projectsFor(project.userId).flatMap(origin=>(origin.testCalls || [])
      .filter(record=>record.agentId === project.id).map(record=>({project:origin,record})));
  }

  app.get(path,auth,ownerDraft,(req,res)=>{
    const project = req.practiceProject;
    const now = Date.now();
    const active = project.testCalls?.find(record=>isActive(record,now));
    const calls = rows(project)
      .sort((a,b)=>b.record.startedAt.localeCompare(a.record.startedAt))
      .slice(0,recentLimit)
      .map(row=>result(row.project,row.record,now));
    res.json({active:active ? result(project,active,now) : null,calls});
  });

  app.post(path,auth,ownerDraft,(req,res)=>{
    const project = req.practiceProject;
    if (profileFor(project).role !== 'receptionist') return error(res,403,'Only receptionists can rehearse calls.');
    const now = Date.now();
    const active = project.testCalls?.find(record=>isActive(record,now));
    if (active) return res.json({call:result(project,active,now)});
    const record = {
      id:randomUUID(),agentId:sourceFor(project)?.id || project.id,startedAt:new Date(now).toISOString(),
      endedAt:null,outcome:'in-progress',
    };
    project.testCalls = [record,...(project.testCalls || [])].slice(0,recentLimit);
    persistNow();
    res.json({call:result(project,record,now)});
  });

  app.patch(path,auth,ownerDraft,(req,res)=>{
    const project = req.practiceProject;
    const {id,action} = req.body || {};
    const record = project.testCalls?.find(call=>call.id === id);
    if (!record) return error(res,404,'Test call not found.');
    const now = Date.now();
    if (!['end','transfer','message'].includes(action)) return error(res,400,'Choose a rehearsal action.');
    if (record.endedAt && action === 'end') return res.json({call:result(project,record,now)});
    if (!isActive(record,now)) return error(res,409,'This test call ended. Start a new one.');
    if (action === 'end') {
      record.endedAt = new Date(now).toISOString();
      record.outcome = record.message ? 'message-taken' : record.transfer ? 'no-answer' : 'completed';
    } else {
      const profile = profileFor(project);
      if (profile.role !== 'receptionist' || record.agentId !== (sourceFor(project)?.id || project.id))
        return error(res,409,'The agent changed. End this call and start a new one.');
      if (action === 'transfer') {
        const {outcome} = req.body;
        if (!profile.transferTarget) return error(res,403,'Save a transfer destination first.');
        if (!['answered','no-answer'].includes(outcome)) return error(res,400,'Choose a transfer result.');
        if (record.transfer || record.message) return error(res,409,'This test call already has a handoff result.');
        record.transfer = {outcome,destination:profile.transferTarget};
        if (outcome === 'answered') {
          record.endedAt = new Date(now).toISOString();
          record.outcome = 'transferred';
        }
      } else {
        if (!profile.takeMessages) return error(res,403,'Turn on message taking first.');
        const message = messageFields(req.body.message);
        if (!message) return error(res,400,'Enter a name and message. Use a test phone number or email for any callback.');
        if (record.message) return error(res,409,'This test call already has a saved message.');
        record.message = message;
        record.endedAt = new Date(now).toISOString();
        record.outcome = 'message-taken';
      }
    }
    persistNow();
    res.json({call:result(project,record,now)});
  });

  app.delete(path,auth,ownerDraft,(req,res)=>{
    const match = rows(req.practiceProject).find(row=>row.record.id === req.body?.id);
    if (!match) return error(res,404,'Test record not found.');
    if (isActive(match.record,Date.now())) return error(res,409,'End the test call before deleting it.');
    match.project.testCalls = match.project.testCalls.filter(record=>record.id !== match.record.id);
    persistNow();
    res.json({deleted:true});
  });
}
