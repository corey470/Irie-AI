import TeachConversation from './TeachConversation.jsx';
import React,{useEffect,useState} from 'react';
import {api} from '../lib/api.js';

const prompts=[
  'What did Mia get wrong or leave out?',
  'What should Mia tell a customer who asks about this?',
  'When does this change start, and who does it apply to?',
  'What are the exceptions or extra charges?',
  'When should Mia take a message for your team?',
].join('\n');

export default function MiaHandbook({project,dirty,onDraft}){
  const path='/api/projects/'+project.id+'/mia-book';
  const [book,setBook]=useState(null);
  const [body,setBody]=useState('');
  const [questions,setQuestions]=useState(prompts);
  const [link,setLink]=useState('');
  const [review,setReview]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const edited=book && body!==book.body;
  async function request(action,id){
    setBusy(true);
    setError('');
    setNotice('');
    try{
      const next=await api(path,action?{method:'POST',body:{action,id,revision:book.revision,
        ...(action==='invite'?{questions:questions.split('\n').map(s=>s.trim()).filter(Boolean)}:{}),
        ...(action==='save'?{body}:{})}}:{});
      const {token,...snapshot}=next;
      if(token)setLink(location.origin+'/mia-brief#'+token);
      else if(!next.invitation)setLink('');
      if(!edited || action==='save' || action==='restore'){
        setBody(next.body);
        setReview('');
      }else if(book.body!==next.body){
        setError('Another operator edit arrived. Copy your changes before opening the latest file.');
        return;
      }
      setBook(snapshot);
      if(action==='save')setNotice('Private handbook saved. Review visitor wording separately.');
      if(action==='restore')setNotice('Previous version restored.');
    }catch(e){setError(e.message)}
    finally{setBusy(false)}
  }
  function reviewAnswers(row){
    const notes=row.questions.map((q,i)=>row.answers[i]?q+'\n'+row.answers[i]:'').filter(Boolean);
    setBody(body.trimEnd()+'\n\n## Owner interview · '+row.at.slice(0,10)+'\n\n'+notes.join('\n\n'));
    setReview(row.id);
  }
  return <details className="mia-clips mia-inbox mia-book" onToggle={e=>{
    if(e.target===e.currentTarget && e.target.open && !busy && !edited)request()
  }}>
    <summary>MIA.md · Business handbook{book?.pending.length?' · '+book.pending.length+' for review':''}</summary>
    <p>Operator only. Keep decisions here. Mia uses the business settings and approved visitor replies on the website.</p>
    {dirty && <p>Save your business changes first.</p>}
    <button type="button" disabled={busy || dirty} onClick={()=>request()}>Check for updates</button>
    {book && <fieldset disabled={busy || dirty}>
      <strong>{book.business}</strong>
      {book.approved.length>0 && <details>
        <summary>What Mia can tell visitors on this website ({book.approved.length})</summary>
        {book.approved.map(row=><blockquote key={row.id}><strong>{row.question}</strong><br/>{row.text}</blockquote>)}
      </details>}
      {book.waiting.length>0 && <details><summary>Visitor questions to investigate ({book.waiting.length})</summary>
        {book.waiting.map((q,i)=><blockquote key={i}>{q} · {book.repeats?.[i]??1} submissions</blockquote>)}</details>}
      <details>
        <summary>Ask the business owner</summary>
        <p>Send a one-use interview. The owner can listen to each question and speak or type a correction. Include only questions the business can see.</p>
        {book.waiting.length>0 && <button type="button" disabled={!!edited} onClick={()=>{
          if (!questions.trim() || confirm('Replace the interview draft with the most frequent visitor questions?')) {
            setQuestions(book.waiting.slice(0,8).map(q=>q.slice(0,240)).join('\\n'));
          }
        }}>Use top visitor questions</button>}
        <small>Read and edit every prompt first. Remove customer information before sharing.</small>
        <label>One question per line · up to 8
          <textarea rows={7} maxLength={1927} value={questions} onChange={e=>setQuestions(e.target.value)}/>
        </label>
        <button type="button" disabled={!questions.trim() || edited} onClick={()=>request('invite')}>
          {book.invitation?'Replace current link':'Create one-use link'}</button>
        {book.invitation && <>
          <strong>Questions on the active form</strong>
          <ol>{book.invitation.questions.map((q,i)=><li key={i}>{q}</li>)}</ol>
          <p>Anyone with this link can answer once until {new Date(book.invitation.expires).toLocaleString()}. Copy it now. Only the questions and business name are visible.</p>
          {link && <label>Private question link<input readOnly value={link} onFocus={e=>e.target.select()}/></label>}
          <button type="button" disabled={edited} onClick={()=>request('revoke')}>Withdraw link</button>
        </>}
      </details>
      {book.pending.map(row=><section key={row.id}>
        <h4>Owner answers · {new Date(row.at).toLocaleDateString()}</h4>
        {row.questions.map((q,i)=>row.answers[i] && <blockquote key={i}><strong>{q}</strong><br/>{row.answers[i]}
          {onDraft && row.canDraft && <div><button type="button" disabled={!!edited || !!review}
            onClick={()=>onDraft({business:book.business,question:q,text:row.answers[i],linkRevision:row.linkRevision,site:project.id,scope:row.scope,updatedAt:project.updatedAt})}>
            Review as a visitor reply</button></div>}</blockquote>)}
        <button type="button" disabled={!!review} onClick={()=>reviewAnswers(row)}>Review in MIA.md</button>
        <button type="button" disabled={!!edited || !!review} onClick={()=>{if(confirm('Discard these answers?'))request('dismiss',row.id)}}>Dismiss</button>
      </section>)}
      <label>Private notes and policies
        <textarea rows={12} value={body} maxLength={book.limit} onChange={e=>setBody(e.target.value)}/>
      </label>
      {review && <small>Verify dates and exceptions. Remove sensitive information before saving this interview.</small>}
      <button type="button" className="agent-save" disabled={!edited || !body.trim() || body.length>book.limit} onClick={()=>request('save',review)}>Save MIA.md</button>
      {(edited || review) && <button type="button" onClick={()=>{setBody(book.body);setReview('')}}>Discard edits</button>}
      <small>The Markdown download includes private notes. Keep it in your workspace.</small>
      <a href={path+'?download=1'} download="MIA.md">Download saved MIA.md</a>
      {book.history.length>0 && <details><summary>Previous versions</summary>
        {book.history.map(row=><button key={row.id} type="button" disabled={edited} onClick={()=>{
          if(confirm('Restore this version of the private notes?'))request('restore',row.id)
        }}>Restore version replaced {new Date(row.at).toLocaleString()}</button>)}
      </details>}
      {project.kind==='both' && <button type="button" disabled={edited} onClick={e=>{
        const panel=e.currentTarget.closest('.mia-book').parentElement.querySelector('.mia-knowledge');
        if(panel){panel.open=true;panel.querySelector('summary').focus();panel.scrollIntoView({block:'start'})}
      }}>Review visitor replies for this website</button>}
      {project.kind==='agent' && <small>Open a linked website’s Mia tab to approve answers for its visitors.</small>}
    </fieldset>}
    {error && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
  </details>;
}

export function BusinessInterview(){
  const [token,setToken]=useState(()=>location.hash.slice(1));
  useEffect(()=>{
    const change=()=>setToken(location.hash.slice(1));
    window.addEventListener('hashchange',change);
    return ()=>window.removeEventListener('hashchange',change);
  },[]);
  return <InterviewLink key={token} token={token}/>;
}

function InterviewLink({token}){
  const [brief,setBrief]=useState(null);

  const [error,setError]=useState('');
  const [done,setDone]=useState(false);
  const [busy,setBusy]=useState(false);
  useEffect(()=>{
    let active=true;
    api('/api/mia-brief',{method:'POST',credentials:'omit',body:{token}}).then(data=>{
      if(active){setBrief(data);}
    }).catch(e=>{if(active)setError(e.message)});
    return ()=>{active=false};
  },[token]);
  async function send(answers){
    if(busy || location.hash.slice(1)!==token)return;
    setBusy(true);
    setError('');
    try{
      await api('/api/mia-brief',{method:'POST',credentials:'omit',body:{token,answers}});
      if(location.hash.slice(1)===token)history.replaceState(null,'','/mia-brief');
      setDone(true);
      setBrief(null);
    }catch(e){setError(e.message)}
    finally{setBusy(false)}
  }
  return <main className="mia-brief">
    <strong>IRiE AI · Business interview</strong>
    {done ? <p role="status">Thank you. Your operator will review your answers before Mia uses them. You can close this page.</p> :
      brief ? <TeachConversation agent="Mia" questions={brief.questions} business={brief.business}
        submit={send} busy={busy} limit={900}/> : !error && <p>Opening questions…</p>}
    {error && <p role="alert">{error}</p>}
  </main>;
}
