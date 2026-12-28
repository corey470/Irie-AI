import MiaHandbook from './MiaHandbook.jsx';
import MiaQuestions,{ShareQuestion} from './MiaQuestions.jsx';
import MiaRecordings from './MiaRecordings.jsx';
import {greetingClip,conversationReply,recordingLines} from '../../shared/miaReplyLibrary.js';
import {examples,sampleServices} from '../../shared/agentExamples.js';
import React, {useState,useEffect,useRef} from 'react';
import {Link,useRouter} from '../lib/router.jsx';
import {post,patch} from '../lib/api.js';
import {rideHandoff,profileFor,welcome,serviceLabels,canBook,canCancel,callIntent} from '../../shared/rehearsal.js';
import {visitorRequestIntent,visitorRequestTypes} from '../../shared/visitorRequests.js';
import VisitorRequest from './VisitorRequest.jsx';
import {nextStepId,startsGuide,guideTurn} from '../../shared/visitorNextStep.js';
import {AGENT_TEMPLATES} from '../../shared/templates.js';
import {businessBrief} from '../../shared/businessBrief.js';
import AppointmentTest from './AppointmentTest.jsx';
import AgentFunctions from './AgentFunctions.jsx';
import CallRehearsal from './CallRehearsal.jsx';
import MiaMessageInbox from './MiaMessageInbox.jsx';
import MiaVoiceSample from './MiaVoiceSample.jsx';
import {sharedMiaSample} from '../lib/miaAgentSamples.js';
import '../styles/platform.css';

export function Conversation({profile:inputProfile,callProfile=inputProfile,projectId,shared=false,initialQuestion='',onGuide,sendVisitorRequest,greeting,questionPath}) {
  const profile=rideHandoff(inputProfile);
  const guide=profile.nextStep;
  const inbox=profile.name?.trim().toLowerCase()==='mia' ? questionPath : null;
  // Saved clips carry only text and audio. Derive button labels and prompts
  // from the same visible site facts used to create the clips.
  const prompts=recordingLines(profile).filter(line=>profile.recordings?.some(clip=>clip.id===line.id));
  const [progress,setProgress]=useState(()=>startsGuide(guide,initialQuestion) ? {} : null);
  const initialRequest = !progress && sendVisitorRequest && visitorRequestIntent(initialQuestion);
  const [requestType,setRequestType]=useState(initialRequest);
  const [turns,setMessages]=useState(()=>initialQuestion && !initialRequest
    ? [{question:initialQuestion,replySource:shared && inputProfile,...conversationReply(profile,initialQuestion)}] : []);
  // Keep the original subject of a follow-up, even when its earlier turn
  // leaves the log. Refresh answers without resubmitting any visitor action.
  const messages=React.useMemo(()=>turns.map(turn=>{
    if (!turn.replySource || turn.replySource===inputProfile || inputProfile.ride || inputProfile.scriptedResponse) return turn;
    const fresh=conversationReply(profile,turn.question,turn.previous);
    const updated=fresh.answer!==turn.answer || fresh.audio!==turn.audio;
    return {...turn,...fresh,updated,audio:fresh.audio,subject:fresh.subject,options:fresh.options,
      clarification:fresh.clarification,unanswered:fresh.unanswered};
  }),[turns,inputProfile]);
  const [question,setQuestion]=useState('');
  const [booking,setBooking]=useState(false);
  const [handoff,setHandoff]=useState(null);
  const [voiceError,setVoiceError]=useState('');
  const [voices,setVoices]=useState([]);
  const [voiceId,setVoiceId]=useState('');
  useEffect(()=>{
    if(shared)return;
    const synth=window.speechSynthesis;
    if(!synth)return;
    const sync=()=>setVoices(synth.getVoices().filter(v=>v.localService && /^en(-|_|$)/i.test(v.lang)));
    sync();
    synth.addEventListener('voiceschanged',sync);
    return ()=>synth.removeEventListener('voiceschanged',sync);
  },[shared]);
  const history=useRef(null);
  const last=messages.at(-1)?.answer || welcome(profile);
  useEffect(()=>{
    if (history.current) history.current.scrollTop=history.current.scrollHeight;
  },[turns,requestType]);
  useEffect(()=>()=>{if(!shared)window.speechSynthesis?.cancel()},[shared]);
  function listen(){
    greeting?.stop();
    const synth=window.speechSynthesis;
    const voice=voices.find(v=>v.voiceURI===voiceId)||voices[0];
    if (!voice) return setVoiceError('No English voice installed on this device. You can still try the conversation in text.');
    synth.cancel();
    const line=new SpeechSynthesisUtterance(last);
    line.voice=voice;
    line.onerror=()=>setVoiceError('Voice playback unavailable on this device.');
    setVoiceError('');
    synth.speak(line);
  }
  function choose(option) {
    greeting?.stop();
    setQuestion('');
    const service=progress.service || option;
    const step=guideTurn(guide,service);
    const summary=progress.service ? service+' · '+step.detail+': '+option : '';
    setMessages(items=>[...items.slice(-9),{question:option,answer:summary
      ? summary+'. '+step.finish+(sendVisitorRequest ? ' You can edit the details before sending.' : ' This is a preview. Nothing was sent.')
      : step.second}]);
    setProgress({service,summary});
  }

  function ask(value){
    if (!value.trim()) return;
    greeting?.stop();
    const start=startsGuide(guide,value);
    if(progress && !progress.summary && !start) {
      const options=progress.service ? guideTurn(guide,progress.service).choices : guide.offerings;
      const selected=options.find(option=>option.toLowerCase()===value.trim().toLowerCase());
      if(selected)return choose(selected);
    }
    setProgress(start ? {} : null);
    const intent = !start && sendVisitorRequest && visitorRequestIntent(value);
    if (intent) {
      setQuestion('');
      setRequestType(intent);
      return;
    }
    const action = !shared && projectId && callProfile.role === 'receptionist' ? callIntent(value) : null;
    const previous=messages.at(-1)?.subject;
    const response=conversationReply(profile,value,previous);
    let answer = response.answer;
    if (action === 'transfer') {
      answer = callProfile.transferTarget ? 'I can try '+callProfile.transferTarget+'. Use Test calls below.' :
        'The transfer destination is off for this agent.';
    }
    if (action === 'message') {
      answer = callProfile.takeMessages ? 'I can take a test message. Use Test calls below.' :
        'Message taking is off for this agent.';
    }
    if (action === 'transfer' && callProfile.transferTarget || action === 'message' && callProfile.takeMessages)
      setHandoff({action});
    const audio=!action && response.audio;
    if (audio) greeting?.play(audio);
    if(response.update) profile.applyTripChoice(response.update);
    setMessages(m=>[...m.slice(-9),{question:value,answer,audio,previous,replySource:shared && !action && !response.update && inputProfile,subject:action ? undefined : response.subject,options:response.options,
      clarification:!action && response.clarification,unanswered:!action && response.unanswered}]);
    setQuestion('');
    setBooking(!action && canBook(profile) && /\b(book|appointment|reserve|schedule|booking)\b/i.test(value));
  }
  const recorded=profile.scriptedResponse || profile.recordings?.some(clip=>clip.id!=='welcome');
  const audioLabel=recorded ? 'Recorded replies + text' : 'Recorded greeting · Text replies';
  return <div className="agent-conversation">
    <div className="agent-heading"><span className="agent-orb" aria-hidden="true"/><div><strong>{profile.name} · {profile.role}</strong><small>{sendVisitorRequest?'Shared preview':shared?'Shared demo':'Private simulation'} · {greeting?.control ? audioLabel : 'No live calls'}</small></div>{greeting?.control}</div>
    {requestType ? <VisitorRequest key={requestType} type={requestType} profile={profile}
      initialText={requestType===guide?.type ? progress?.summary : ''}
      send={sendVisitorRequest} onClose={()=>setRequestType(null)}/> : <>
    <div className="agent-log" role="log" ref={history}>
      <p>{greetingClip(profile)?.text || welcome(profile)}</p>
      {messages.map((m,i)=><React.Fragment key={i}><p className="question">{m.question}</p><p>{m.updated && <small className="mia-reply-update">Updated reply</small>}{m.answer}{m.audio && greeting?.control &&
        <button className="agent-replay" type="button" onClick={()=>greeting.replay(m.audio)}>Replay reply</button>}</p>
        {m.clarification && <p>{m.clarification}</p>}
        {m.unanswered && i===messages.length-1 && inbox &&
          <ShareQuestion key={i+':'+m.question} path={inbox} question={m.question} shared={shared}/>}
      </React.Fragment>)}
    </div>
    {progress && <div className="agent-chips" aria-label="Next steps with Mia">
      {progress.summary ? <>
        {sendVisitorRequest && <button type="button" className="studio-primary"
          onClick={()=>setRequestType(guide.type)}>{guide.type==='estimate'?'Prepare quote request':'Prepare inquiry'}</button>}
        {guide.destination && <a href={guide.destination.href}>{guide.destination.label}</a>}
        <button type="button" onClick={()=>ask(guide.label)}>Change choices</button>
      </> : (progress.service ? guideTurn(guide,progress.service).choices : guide.offerings).map(option=>
        <button key={option} type="button" onClick={()=>choose(option)}>{option}</button>)}
      <button type="button" onClick={()=>setProgress(null)}>Other questions</button>
    </div>}
    {messages.at(-1)?.options && <div className="agent-chips mia-options" aria-label="Reply to Mia">
      {messages.at(-1).options.map(q=><button type="button" key={q} onClick={()=>ask(q)}>{q}</button>)}
    </div>}
    {!progress && !messages.at(-1)?.unanswered && <>
    <div className="agent-chips">
      {serviceLabels(profile).slice(0,profile.recordings?.length ? 12 : 2).map(item=><button key={item} type="button" onClick={()=>ask('Tell me about '+item)}>{item}</button>)}
      {[profile.recordings?.some(line=>line.id==='services') && /\b(?:class|lesson|workshop|course)\b/i.test(profile.services) ? 'Classes and prices' : 'Services',profile.hours && 'Hours',profile.location && 'Location',profile.note && 'What should I know?',profile.ride ? 'Request a ride' : profile.nextStep?.label || (profile.bookingLink ? 'How do I book?' : canBook(profile) && 'Book a visit')].filter(Boolean).map(q=>
        <button key={q} type="button" onClick={()=>ask(q==='Classes and prices' ? 'Services' : q)}>{q}</button>)}
      {prompts.filter(line=>line.id==='about' || line.id.startsWith('topic-') ||
        (line.id==='booking' && !profile.ride && profile.nextStep)).map(line=>
        <button key={line.id} type="button" onClick={()=>ask(line.question)}>{line.label}</button>)}
    </div>
    {sendVisitorRequest && <div className="agent-chips" aria-label="Send a request">
      {Object.entries(visitorRequestTypes).map(([type,{action}])=><button type="button" key={type}
        onClick={()=>{greeting?.stop();setRequestType(type)}}>{action}</button>)}
    </div>}
    {profile.nextStep && <div className="agent-chips">
      <a href={'#'+nextStepId} onClick={onGuide} className="studio-primary">Open checklist</a>
    </div>}
    {profile.bookingLink && <div className="agent-chips">
      <a href={profile.bookingLink} target="_blank" rel="noreferrer" className="studio-primary">
        {profile.ride ? 'Open Book Irie Rides' : 'Continue to the business'}
      </a>
    </div>}
    </>}
    {booking && shared && <SampleVisit/>}
    {booking && !shared && (projectId ? <AppointmentTest path={'/api/projects/'+projectId+'/appointment-test'} allowCancel={canCancel(profile)}/> : <small>Save this draft to try the test calendar.</small>)}
    <form onSubmit={e=>{e.preventDefault();ask(question)}}>
      <input aria-label="Visitor question" placeholder="Ask in your own words…" maxLength={250} value={question} onChange={e=>setQuestion(e.target.value)}/>
      <button type="submit" disabled={!question.trim()}>Ask</button>
    </form>
    <div className="agent-chips">
      {!shared && voices.length>1 && <select aria-label="Voice on this device" value={voiceId||voices[0].voiceURI} onChange={e=>setVoiceId(e.target.value)}>
        {voices.map((v,i)=><option key={v.voiceURI+i} value={v.voiceURI}>{v.name} · {v.lang}</option>)}
      </select>}
      {!shared && <button type="button" onClick={listen}>▷ Hear reply on device</button>}
      <button type="button" onClick={()=>{greeting?.stop();setMessages([]);setProgress(null);setBooking(false);setQuestion('');if(!shared)window.speechSynthesis?.cancel()}}>Restart</button>
    </div>
    {voiceError && <small role="status">{voiceError}</small>}
    {shared && !greeting && <div className="agent-shared-voice">
      <p>Recorded Mia voice sample. This business’s replies appear in text.</p>
      <MiaVoiceSample sample={sharedMiaSample} label="Recorded Mia voice sample"/>
    </div>}
    {!shared && projectId && <CallRehearsal key={projectId} profile={callProfile} projectId={projectId} handoff={handoff}/>}
    </>}
  </div>;
}

function SampleVisit(){
  const [time,setTime]=useState('');
  return <div className="agent-chips">
    {time ? <p role="status">Sample visit selected for {time}. No appointment was made.</p>
      : ['Tuesday at 10 AM','Thursday at 2 PM'].map(t=><button key={t} onClick={()=>setTime(t)}>{t}</button>)}
  </div>;
}

export function DraftAgent({profile,id,shared=false,session,sendVisitorRequest,questionPath}){
  const {request,open,close,greeting}=session;
  const panel=useRef(null);
  useEffect(()=>{if(request && !visitorRequestIntent(request.question))panel.current?.focus({preventScroll:true})},[request]);
  function openGuide() {
    close();
    document.getElementById(nextStepId)?.focus({preventScroll:true});
  }
  return <aside ref={panel} tabIndex={-1} aria-label={profile.name+' conversation'} className="draft-agent" onKeyDown={e=>{if(e.key==='Escape')close()}}>
    {request && <Conversation key={request.id} greeting={greeting} profile={profile} projectId={id} shared={shared} initialQuestion={request?.question} onGuide={openGuide} questionPath={questionPath} sendVisitorRequest={sendVisitorRequest}/>}
    <button className="agent-trigger" aria-expanded={Boolean(request)} onClick={()=>request ? close() : open()}>
      <span className="agent-orb"/>{request?'Close': 'Try '+profile.name}
    </button>
  </aside>;
}

export default function AgentStudio({project,onProject,onShare,preset,role,brief='',inboxRequest=''}) {
  const {navigate}=useRouter();
  const standalone=!project || project.kind==='agent';
  const [ownerDraft,setOwnerDraft]=useState(null);
  const [agentId,setAgentId]=useState(project?.agentPreset || preset?.id || 'business');
  const [profile,setProfile]=useState(()=>project ? profileFor(project) : {
    ...profileFor({}),appointments:'book-and-cancel',role:role || 'receptionist',description:brief,services:businessBrief(brief).services.join('\n')
  });
  const [busy,setBusy]=useState(false);
  const [status,setStatus]=useState('');
  const [error,setError]=useState('');
  const [dirty,setDirty]=useState(false);
  const practice = useRef(null);
  function change(key,value){
    setDirty(true);
    setStatus('Unsaved changes');
    setProfile(p=>({...p,[key]:value}));
  }
  async function save(e){
    e.preventDefault();
    setBusy(true);setError('');
    try{
      const data=project ? await patch('/api/projects/'+project.id+'/rehearsal',{updatedAt:project.updatedAt,rehearsal:profile})
        : await post('/api/projects',{kind:'agent',agentPreset:agentId,rehearsal:profile});
      if(!project) return navigate('/projects/'+data.project.id,{replace:true});
      onProject(data.project);
      setProfile(profileFor(data.project));
      setDirty(false);
      setStatus('Saved to this draft');
    }catch(err){setError(err.message)}finally{setBusy(false)}
  }
  const linked = project?.linkedAgent;
  const linkedSites = project?.linkedWebsites || [];
  function field(key,label,maxLength,placeholder,rows){
    const Tag=rows?'textarea':'input';
    return <label>{label}<Tag {...{rows,placeholder,maxLength}} required={['name','business'].includes(key)}
      value={profile[key]} onChange={e=>change(key,e.target.value)}/></label>;
  }
  return <div className={'agent-studio'+(standalone?' standalone':'')}>
    {standalone && <div className="agent-top"><Link to="/projects">← Projects</Link><h1>{project?.name || (role==='assistant'?'New AI assistant':'New AI receptionist')}</h1></div>}
    <div className="agent-columns">
      <form onSubmit={save} className="agent-fields"><fieldset disabled={busy}>
        {linked ? <>
          <p>{linked.usesAgentFacts ? 'This draft uses the linked agent’s business details. Edit them under Agents.' : 'The business names differ, so this draft uses the website’s details.'}</p>
          <AgentFunctions profile={profile} linkedAgent={linked} savedProject/>
          <Link className="studio-secondary" to={'/projects/'+linked.id}>Open linked agent</Link>
          {onShare && <button className="studio-primary" type="button" onClick={onShare}>Share preview</button>}
        </> : <>
        {standalone && <>
          {!project && <label>Agent template<select value={agentId} onChange={e=>setAgentId(e.target.value)}>
            {AGENT_TEMPLATES.map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</select></label>}
          {field('business','Business name',100,'Your business')}
          {field('description','About the business',450,'What do you do?',2)}
          {field('services','Services · one per line',1250,examples[agentId],3)}
          {!project && !profile.services.trim() && <button type="button" className="preset-example" onClick={()=>change('services',sampleServices(agentId).join('\n'))}>Use sample services</button>}
          {field('location','Location',150,'City or address')}
          {field('hours','Hours',200,'Weekdays, 9–5')}
        </>}
        {!standalone && <p>Mia uses your website’s details. Choose a greeting style and which functions to practice, then save.</p>}
        {field('name','Agent name',50,'Mia')}
        <label>Role<select aria-label="Role" value={profile.role} onChange={e=>change('role',e.target.value)}>
          <option value="receptionist">Receptionist · Questions and test bookings</option><option value="assistant">Assistant · Questions only</option>
        </select></label>
        <label>Greeting style<select value={profile.tone} onChange={e=>change('tone',e.target.value)}>
          {['Warm','Direct','Formal'].map(t=><option key={t}>{t}</option>)}</select></label>
        {field('greeting','Custom greeting (optional)',240,'Use the selected style',2)}
        {field('note','What should visitors know?',500,'Parking, policies or preparation',2)}
        <AgentFunctions profile={profile} onChange={change} savedProject={Boolean(project)}/>
        {linkedSites.length > 0 && <section className="agent-links">
          <h2>Linked websites</h2>
          <ul>{linkedSites.map(site=><li key={site.id}><Link to={'/projects/'+site.id}>{site.name}</Link>{' '}
            <Link to={'/projects/'+site.id+'?view=agent'}>Review Mia’s questions</Link></li>)}</ul>
        </section>}
        <div className="agent-setup-actions">
          <button className="agent-save" type="submit">{busy?'Saving…':project?'Save agent':'Create agent'}</button>
          {onShare && project.rehearsal && !dirty && <button className="studio-primary" type="button" onClick={onShare}>
            {project.hasPreviewLink ? 'Manage preview link' : 'Share preview'}
          </button>}
        </div>
        {status && <small role="status">{status}</small>}{error && <p role="alert">{error}</p>}
        {onShare && project.rehearsal && !dirty && <button type="button" className="agent-practice" onClick={() => practice.current?.focus()}>
          Try a question with Mia
        </button>}
        <small>Uses saved facts and scripted replies. No credits spent. <Link to="/projects/keys">Connections</Link></small>
        </>}
      </fieldset></form>
      <div ref={practice} tabIndex={onShare ? -1 : undefined} aria-label={onShare ? 'Practice with Mia' : undefined}
        role={onShare ? 'region' : undefined}>
        {project && (project.kind==='agent' || (project.kind==='both' && project.site && !project.site.example)) &&
          profile.name?.trim().toLowerCase()==='mia' && <MiaHandbook onDraft={setOwnerDraft} key={'book-'+project.id} project={project} dirty={dirty}/>}
        {project?.kind==='both' && project.site && !project.site.example && profile.name?.trim().toLowerCase()==='mia' &&
          <OwnerAnswers draftReply={ownerDraft?.site===project.id?ownerDraft:null} clearDraft={()=>setOwnerDraft(null)} key={project.id} project={project} onProject={onProject} dirty={dirty}/>}
        <Conversation key={JSON.stringify([profile,project?.ownerReplies])} questionPath={project?.kind==='both' && project.site && !project.site.example ? '/api/projects/'+project.id+'/questions' : undefined}
          profile={{...profile,ownerReplies:project?.ownerReplies}} callProfile={project ? profileFor(project) : profile} projectId={project?.id}/>
        {project?.kind === 'both' && <MiaMessageInbox key={project.id} projectId={project.id} focusRequest={inboxRequest}/>}
      </div>
    </div>
  </div>;
}


function OwnerAnswers(props) {
  const [revision,refresh]=useState(0);
  return <>
    <MiaQuestions {...props} onSaved={()=>refresh(n=>n+1)}/>
    <MiaRecordings {...props} revision={revision}/>
  </>;
}
