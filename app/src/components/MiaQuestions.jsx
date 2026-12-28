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

export default function MiaQuestions({project,onProject,dirty,onSaved}){
  const path='/api/projects/'+project.id+'/questions';
  const [data,setData]=useState(null);
  const [selected,setSelected]=useState(null);
  const [question,setQuestion]=useState('');
  const [text,setText]=useState('');
  const [approved,setApproved]=useState(false);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const [error,setError]=useState('');
  function edit(row) {
    setSelected(row);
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
  async function update(row,discard=false){
    setBusy(true);
    setError('');
    try{
      const saved=await api(path,{method:'PATCH',body:{id:row.id,updatedAt:data.updatedAt,live:data.live,linkRevision:data.linkRevision,discard,
        ...(!discard ? {question,text,approved} : {})}});
      setData(saved);
      edit(null);
      if (!discard || row.text) {
        onProject({...project,updatedAt:saved.updatedAt,ownerReplies:saved.replies.filter(r=>!r.obsolete)});
        onSaved();
      }
      setNotice(discard ? 'Removed.' : saved.localVoice ?
        saved.live ? 'Answer saved. Open chats will pick up the recording automatically.' : 'Reply saved. Open Recorded replies to check the recording as it finishes.' :
        'Text saved. Upload the matching MP3 in Recorded replies.');
    }catch(e){setError(e.message)}
    finally{setBusy(false)}
  }
  return <details className="mia-clips mia-inbox" onToggle={e=>{if(e.currentTarget.open && !selected && !busy)load()}}>
    <summary>Unanswered questions{data ? ' · '+data.questions.length+' new' : ''}</summary>
    <div className="mia-inbox-head">
      <small>Only questions people choose to send appear here. Visitors can’t see this inbox.</small>
      <button type="button" disabled={busy || !!selected} onClick={load}>Refresh</button>
    </div>
    {data?.live && <p>Open chats update automatically. Visitors can read approved answers first and play the recording when it’s ready.</p>}
    {dirty && <p>Save your business changes first.</p>}
    {error && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {data && <fieldset disabled={busy || dirty}>
      {selected ? <>
        <small>{selected.id==='new'?'Operator reply':selected.text?'Saved question':'Private submission'}</small>
        {selected.question && <blockquote>{selected.question}</blockquote>}
        {selected.question && !selected.text && <button type="button" onClick={()=>{setQuestion(selected.question.slice(0,180));setApproved(false)}}>Use submitted wording</button>}
        <label>Public question
          <input value={question} maxLength={180} placeholder="Write a question anyone could ask" onChange={e=>{setQuestion(e.target.value);setApproved(false)}}/>
        </label>
        <label>Mia’s answer
          <textarea rows={4} maxLength={450} value={text} onChange={e=>{setText(e.target.value);setApproved(false)}}/>
        </label>
        <small>Use up to 70 words. Remove personal details. Keep the original wording if you want Mia to match it.</small>
        <label><input type="checkbox" checked={approved} onChange={e=>setApproved(e.target.checked)}/> I approve this question and answer for {data.live?'everyone with the current link':'visitors'}.</label>
        <button className="agent-save" type="button" disabled={!approved || !question.trim() || !text.trim()} onClick={()=>update(selected)}>
          {data.live ? (data.localVoice?'Update link and record reply':'Update link') : data.localVoice?'Save and record reply':'Save reply'}</button>
        <button type="button" onClick={()=>edit(null)}>Cancel</button>
      </> : <>
        <button type="button" disabled={data.replies.length>=6} onClick={()=>edit({id:'new'})}>Write a visitor reply</button>
        {!data.questions.length && <p>No questions waiting.</p>}
        {data.questions.map(row=><div className="mia-inbox-row" key={row.id}>
          <small>{row.privateTest?'Private test':'Visitor'} · {new Date(row.created).toLocaleDateString()}</small>
          <strong>{row.question}</strong>
          <div><button type="button" disabled={row.obsolete} onClick={()=>edit(row)}>Add reply</button>
            <button type="button" onClick={()=>update(row,true)}>Dismiss</button></div>
        </div>)}
        {data.replies.length>0 && <h4>Saved replies · {data.replies.length} of 6</h4>}
        {data.replies.map(row=><div className="mia-inbox-row" key={row.id}>
          <strong>{row.question}</strong>
          <small>{row.obsolete?'Inactive · Business changed':row.text}</small>
          <div><button type="button" disabled={row.obsolete} onClick={()=>edit(row)}>Edit reply</button>
            <button type="button" disabled={!!data.linkRevision} title={data.linkRevision?'Stop sharing to remove the entire answer. You can edit it here.':undefined} onClick={()=>{if(window.confirm('Remove this answer and its recording?'))update(row,true)}}>Remove reply</button></div>
        </div>)}
      </>}
    </fieldset>}
  </details>;
}
