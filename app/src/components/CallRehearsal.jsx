import React, {useEffect,useRef,useState} from 'react';
import {api,patch,post} from '../lib/api.js';

const labels = {
  'in-progress':'In progress',
  expired:'Ended after inactivity',
  completed:'Completed',
  transferred:'Transferred',
  'no-answer':'No answer',
  'message-taken':'Message saved',
};

function CallRecord({call, deleting, requestDelete, cancelDelete, remove, busy}) {
  const timestamp = new Date(call.startedAt);
  return <li>
    <div className="call-record-heading">
      <div><strong>{labels[call.outcome]}</strong><small>{call.projectName}</small></div>
      <time dateTime={call.startedAt}>{timestamp.toLocaleString([], {dateStyle:'medium',timeStyle:'short'})}</time>
    </div>
    {call.transfer && <p>Transfer to {call.transfer.destination} · {call.transfer.outcome==='answered' ? 'Answered' : 'No answer'}</p>}
    {call.message && <div className="call-record-message">
      <strong>{call.message.name}</strong>
      {call.message.callback && <small>{call.message.callback}</small>}
      <p>{call.message.text}</p>
    </div>}
    {call.outcome !== 'in-progress' && (deleting ? <div className="agent-chips">
      <button type="button" onClick={remove} disabled={busy}>Delete record</button>
      <button type="button" onClick={cancelDelete} disabled={busy}>Keep record</button>
    </div> : <button type="button" onClick={requestDelete} disabled={busy}>Remove test record</button>)}
  </li>;
}

export default function CallRehearsal({projectId,profile,handoff}) {
  const path = '/api/projects/'+projectId+'/call-rehearsal';
  const [active,setActive] = useState(null);
  const [calls,setCalls] = useState(null);
  const [open,setOpen] = useState(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');
  const [transfer,setTransfer] = useState(false);
  const [outcome,setOutcome] = useState('answered');
  const [message,setMessage] = useState(false);
  const [deleting,setDeleting] = useState('');
  const receptionist = profile.role==='receptionist';
  const section = useRef(null);
  useEffect(()=>{
    if (!handoff) return;
    setTransfer(handoff.action==='transfer');
    setMessage(handoff.action==='message');
    section.current?.scrollIntoView({block:'nearest'});
  },[handoff]);

  async function refresh() {
    const response=await api(path);
    setCalls(response.calls);
    setActive(response.active);
  }

  async function run(work) {
    setBusy(true);
    setError('');
    try { await work(); }
    catch (cause) {
      setError(cause.message);
      if (cause.status===409) await refresh().catch(()=>{});
    } finally { setBusy(false); }
  }

  function start() {
    run(async ()=>{
      const {call}=await post(path,{});
      setActive(call);
      setNotice('');
      if (call.transfer) setTransfer(false);
      if (open) await refresh();
    });
  }

  function act(action,fields={}) {
    return run(async ()=>{
      const {call}=await patch(path,{id:active.id,action,...fields});
      setActive(call.endedAt ? null : call);
      if (action==='transfer') {
        setTransfer(false);
        setMessage(!call.endedAt && profile.takeMessages);
        setNotice(call.endedAt
          ? 'Simulated transfer answered by '+call.transfer.destination+'.'
          : 'No answer from '+call.transfer.destination+'.');
      } else {
        setTransfer(false);
        setMessage(false);
        setNotice(action==='message' ? 'Test message saved in the call log.' : 'Test call ended.');
      }
      if (open) await refresh();
    });
  }

  function saveMessage(event) {
    event.preventDefault();
    act('message',{message:Object.fromEntries(new FormData(event.currentTarget))});
  }

  function showLog() {
    setOpen(!open);
    if (!open) run(refresh);
  }

  return <section ref={section} className="call-rehearsal" aria-label="Test calls">
    <div className="agent-functions-title"><h2>Test calls</h2>
      <button type="button" aria-expanded={open} onClick={showLog} disabled={busy}>{open ? 'Hide call log' : 'View call log'}</button>
    </div>
    {receptionist && !active && <div className="agent-chips">
      <button type="button" onClick={start} disabled={busy}>Start test call</button>
    </div>}
    {active && <>
      <p>Test call in progress</p>
      <div className="agent-chips">
        {receptionist && profile.transferTarget && !active.transfer && <button type="button"
          onClick={()=>{setTransfer(true);setMessage(false);}} disabled={busy}>Ask for a transfer</button>}
        {receptionist && profile.takeMessages && !message && <button type="button"
          onClick={()=>{setMessage(true);setTransfer(false);}} disabled={busy}>Leave a message</button>}
        <button type="button" onClick={()=>act('end')} disabled={busy}>End test call</button>
      </div>
      {transfer && <div className="call-rehearsal-fields">
        <label>Staff response
          <select value={outcome} onChange={event=>setOutcome(event.target.value)} disabled={busy}>
            <option value="answered">Answered</option>
            <option value="no-answer">No answer</option>
          </select>
        </label>
        <button type="button" onClick={()=>act('transfer',{outcome})} disabled={busy}>Try transfer to {profile.transferTarget}</button>
      </div>}
      {message && <form className="call-rehearsal-fields" onSubmit={saveMessage}>
        <small>Use fictional contact details for the test message.</small>
        <label>Caller name <input name="name" required maxLength={80} autoComplete="off"/></label>
        <label>Callback (optional) <input name="callback" maxLength={120} autoComplete="off"/></label>
        <label>Message <textarea name="text" rows={3} required maxLength={500}/></label>
        <button type="submit" disabled={busy}>Save test message</button>
      </form>}
    </>}
    {notice && <p role="status">{notice}</p>}
    {error && <p role="alert">{error}</p>}
    {open && <section aria-label="Call log">
      <h3>Call log</h3>
      {calls===null ? <p>{busy ? 'Loading test records…' : 'Test records are unavailable.'}</p> :
        calls.length===0 ? <p>No test calls yet.</p> :
        <ol className="call-records">{calls.map(call=><CallRecord key={call.id} call={call} busy={busy}
          deleting={deleting===call.id} requestDelete={()=>setDeleting(call.id)} cancelDelete={()=>setDeleting('')}
          remove={()=>run(async ()=>{
            await api(path,{method:'DELETE',body:{id:call.id}});
            setDeleting('');
            await refresh();
          })}/>)}</ol>}
    </section>}
  </section>;
}
