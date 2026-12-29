import {lessonKey} from '../../shared/lessonKey.js';
import {ReplyBatch,ReplySearch} from './MiaReplyBatch.jsx';
import {maxReplies,maxPhrases} from '../../shared/miaApproved.js';
import React,{useEffect,useState} from 'react';
import {api} from '../lib/api.js';

export function ShareQuestion({path,question,shared}){
  const [status,setStatus]=useState('');
  async function send(){
    setStatus('Sending…');
    try{
      const result=await api(path,{method:'POST',credentials:shared?'omit':'same-origin',body:{question,consent:true}});
      setStatus(result?.saved ? 'Saved for Mia’s operator to review.' : 'Couldn’t confirm delivery.');
    }catch(e){setStatus(e.message)}
  }
  if (!path) return null;
  return <div className="mia-unknown">
    <small>Send just this question to Mia’s operator to improve Mia’s replies. Leave out contact details.</small>
    {status ? <small role="status">{status}</small> :
      <button type="button" onClick={send}>{shared?'Send question for review':'Save to unanswered questions'}</button>}
  </div>;
}

export default function MiaQuestions({project,onProject,dirty,onSaved,draftReply,clearDraft}){
  const path='/api/projects/'+project.id+'/questions';
  const panel=React.useRef(null);
  const [data,setData]=useState(null);
  const [selected,setSelected]=useState(null);
  const [question,setQuestion]=useState('');
  const [text,setText]=useState('');
  const [alternatives,setAlternatives]=useState('');
  const [filter,setFilter]=useState('');
  const [approved,setApproved]=useState(false);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const [error,setError]=useState('');
  function edit(row) {
    setSelected(row);
    setAlternatives((row?.aliases || []).join('\n'));
    setQuestion(row?.text ? row.question : '');
    setText(row?.text || '');
    setApproved(false);
    setNotice('');
    setError('');
  }
  async function load(){
    setBusy(true);
    setError('');
    try {setData(await api(path))}
    catch(e){setError(e.message)}
    finally{setBusy(false)}
  }
  useEffect(()=>{load()},[path]);
  useEffect(()=>{
    if (!draftReply || !data || dirty) return;
    const draft=draftReply;
    if(!panel.current) return;
    clearDraft();
    if(draft.site!==project.id || draft.linkRevision!==data.linkRevision || draft.scope!==data.businessScope ||
       draft.updatedAt!==project.updatedAt || draft.updatedAt!==data.updatedAt || selected) {
      setError('The business, draft or shared link changed. Finish any edit and reopen the owner answer.');
      return;
    }
    const matches=row=>!row.obsolete && lessonKey(row.question)===lessonKey(draft.question);
    const current=data.replies.find(matches) || data.questions.find(r=>!r.privateTest && matches(r));
    edit(current || {id:'new'});
    const source=current?.question||draft.question;
    setQuestion(source.length>180?'':source);
    setText(draft.text);
    setNotice('Private answer from '+draft.business+'. Edit the public wording, then approve it for this business.');
    panel.current.open=true;
    panel.current.scrollIntoView({block:'start'});
  },[draftReply,data,dirty,project.id,project.updatedAt]);
  async function update(row,discard=false,batch){
    setBusy(true);
    setError('');
    try{
      const saved=await api(path,{method:'PATCH',body:{id:row.id,updatedAt:data.updatedAt,live:data.live,linkRevision:data.linkRevision,discard,
        ...(batch ? {batch,approved:true} : !discard ? {question,text,approved,aliases:alternatives.split('\n').map(q=>q.trim()).filter(Boolean)} : {})}});
      setData(saved);
      setFilter('');
      edit(null);
      if (!discard || row.text) {
        onProject({...project,updatedAt:saved.updatedAt,ownerReplies:saved.replies.filter(r=>!r.obsolete)});
        onSaved();
      }
      setNotice(batch ? batch.length+' replies approved. '+(saved.localVoice?'Check Recorded replies for audio progress.':'Upload audio in Recorded replies.') : discard ? 'Removed.' : saved.localVoice ?
        saved.live ? 'Answer saved. Open chats will pick up the recording automatically.' : 'Reply saved. Open Recorded replies to check the recording as it finishes.' :
        'Text saved. Upload the matching MP3 in Recorded replies.');
    }catch(e){setError(e.message)}
    finally{setBusy(false)}
  }
  const matches=(data?.replies || []).filter(row=>[row.question,row.text,...(row.aliases || [])].join(' ').toLowerCase().includes(filter.trim().toLowerCase()));
  return <details ref={panel} className="mia-clips mia-inbox mia-knowledge" onToggle={e=>{if(e.currentTarget.open && !selected && !busy)load()}}>
    <summary>Visitor replies &amp; unanswered questions{data ? ' · '+data.questions.length+' new' : ''}</summary>
    <div className="mia-inbox-head">
      <small>Only questions people choose to send appear here. Visitors can’t see this inbox.</small>
      <button type="button" disabled={busy || !!selected} onClick={load}>Refresh</button>
    </div>
    {data?.live && <p>Open chats update automatically. Visitors can read approved answers first and play the recording when it’s ready.</p>}
    {dirty && <p>Save your business changes first.</p>}
    {error && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {data && <fieldset disabled={busy || dirty}>
      {selected?.id==='batch' ? <ReplyBatch data={data} onSave={rows=>update({id:'new'},false,rows)} onCancel={()=>edit(null)}/> : selected ? <>
        <small>{selected.id==='new'?'Operator reply':selected.text?'Saved question':'Private submission'}</small>
        {selected.question && <blockquote>{selected.question}</blockquote>}
        {selected.question && !selected.text && <button type="button" onClick={()=>{setQuestion(selected.question.slice(0,180));setApproved(false)}}>Use submitted wording</button>}
        <label>Public question
          <input value={question} maxLength={180} placeholder="Write a question anyone could ask" onChange={e=>{setQuestion(e.target.value);setApproved(false)}}/>
        </label>
        <label>Other ways visitors ask · one per line, up to {maxPhrases}
          <textarea rows={3} value={alternatives} maxLength={904} placeholder="Where can I leave my bag?" onChange={e=>{setAlternatives(e.target.value);setApproved(false)}}/>
        </label>
        <label>Mia’s answer
          <textarea rows={4} maxLength={450} value={text} onChange={e=>{setText(e.target.value);setApproved(false)}}/>
        </label>
        <small>{text.length} / 450 characters · {text.trim()?text.trim().split(/\s+/).length:0} / 70 words</small>
        <small>Use up to 70 words. Remove personal details. Mia matches the approved phrasings, including polite introductions.</small>
        <p>Review for <strong>{project.business?.name || project.name}</strong>. This updates only this website’s reply.</p>
        <label><input type="checkbox" checked={approved} onChange={e=>setApproved(e.target.checked)}/> I approve this question and answer for {data.live?'everyone with the current link':'visitors'}.</label>
        <button className="agent-save" type="button" disabled={!approved || !question.trim() || !text.trim() || text.length>450 || text.trim().split(/\s+/).length>70} onClick={()=>update(selected)}>
          {data.live ? (data.localVoice?'Update link and record reply':'Update link') : data.localVoice?'Save and record reply':'Save reply'}</button>
        <button type="button" onClick={()=>edit(null)}>Cancel</button>
      </> : <>
        <button type="button" disabled={data.replies.length>=maxReplies} onClick={()=>edit({id:'new'})}>Write a visitor reply</button>
        <button type="button" disabled={data.replies.length>=maxReplies} onClick={()=>edit({id:'batch'})}>Add several replies</button>
        {!data.questions.length && <p>No questions waiting.</p>}
        {data.questions.map(row=><div className="mia-inbox-row" key={row.id}>
          <small>{row.occurrences??1} submissions · {row.privateTest?'Private test':'Visitor'} · {new Date(row.lastSeen??row.created).toLocaleDateString()}</small>
          <strong>{row.question}</strong>
          <div><button type="button" disabled={row.obsolete} onClick={()=>edit(row)}>Add reply</button>
            <button type="button" onClick={()=>update(row,true)}>Dismiss</button></div>
        </div>)}
        {data.replies.length>0 && <>
          <h4>Saved replies · {data.replies.length} of {maxReplies}</h4>
          <ReplySearch panel={panel} key={data.updatedAt} rows={data.replies.filter(r=>!r.obsolete)} profile={data.practice}/>
          <label>Find a saved reply<input type="search" value={filter} onChange={e=>setFilter(e.target.value)}/></label>
          {!matches.length && <small>No matching replies.</small>}
        </>}
        {matches.map(row=><div className="mia-inbox-row" key={row.id}>
          <strong>{row.question}</strong>
          {!row.obsolete && row.aliases?.map(q=><small key={q}>{q}</small>)}
          <small>{row.obsolete?'Inactive · Business changed':row.text}</small>
          <div><button type="button" disabled={row.obsolete} onClick={()=>edit(row)}>Edit reply</button>
            <button type="button" disabled={!!data.linkRevision} title={data.linkRevision?'Stop sharing to remove the entire answer. You can edit it here.':undefined} onClick={()=>{if(window.confirm('Remove this answer and its recording?'))update(row,true)}}>Remove reply</button></div>
        </div>)}
      </>}
    </fieldset>}
  </details>;
}
