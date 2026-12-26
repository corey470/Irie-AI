import { inboxReplyContact } from '../../shared/miaInbox.js';
import React, { useEffect, useRef, useState } from 'react';
import { validReplyContact, visitorRequestLimits, visitorRequestTypes } from '../../shared/visitorRequests.js';

export default function VisitorRequest({ type, profile, send, onClose, initialText = '' }) {
  const [fields, setFields] = useState({name:'',callback:'',text:initialText});
  const [stage, setStage] = useState('details');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const requestId = useRef(null);
  const heading = useRef(null);
  const sending = useRef(false);
  const kind = visitorRequestTypes[type];
  const business = profile.business || 'the business';
  const contact = inboxReplyContact(fields.callback.trim());

  useEffect(() => { heading.current?.focus(); },[stage]);

  function edit(event) {
    setFields(previous => ({...previous,[event.target.name]:event.target.value}));
  }

  function review(event) {
    event.preventDefault();
    if (!fields.name.trim() || !fields.text.trim() || !validReplyContact(fields.callback.trim())) {
      setError('Add your name, a valid email or phone number, and the request details.');
      return;
    }
    setError('');
    setStage('review');
  }

  async function confirm() {
    if (sending.current) return;
    sending.current=true;
    setBusy(true);
    setError('');
    try {
      requestId.current ||= crypto.randomUUID();
      await send({...fields, type, confirmed:true, requestId:requestId.current});
      setFields({name:'',callback:'',text:''});
      setStage('saved');
    } catch (failure) {
      setError(failure.message || 'I couldn’t save your request. Please try again.');
    } finally {
      sending.current=false;
      setBusy(false);
    }
  }

  if (stage==='saved') return <section className="visitor-request" aria-label={kind.label}>
    <h2 ref={heading} tabIndex={-1}>Request saved</h2>
    <p role="status">I saved your {kind.label.toLowerCase()} in {business}’s project inbox. The team can reply using the contact details you provided.</p>
    <div className="agent-chips"><button type="button" onClick={onClose}>Back to Mia</button></div>
  </section>;

  return <section className="visitor-request" aria-label={kind.label}>
    <h2 ref={heading} tabIndex={-1}>{stage==='review' ? 'Review your request' : kind.label}</h2>
    {stage==='review' ? <>
      <p>I’ll share these details with {business} when you confirm.</p>
      {contact?.channel==='email' && <p>I’ll send a confirmation copy to {contact.address}.</p>}
      <dl>
        <div><dt>Name</dt><dd>{fields.name}</dd></div>
        <div><dt>Reply contact</dt><dd>{fields.callback}</dd></div>
        <div><dt>Request</dt><dd>{fields.text}</dd></div>
      </dl>
      <div className="agent-chips">
        <button className="visitor-request-primary" type="button" disabled={busy} onClick={confirm}>
          {busy ? 'Saving request…' : 'Confirm and send'}
        </button>
        <button type="button" disabled={busy} onClick={()=>{setStage('details');setError('');}}>Edit details</button>
        <button type="button" disabled={busy} onClick={onClose}>Cancel request</button>
      </div>
    </> : <form onSubmit={review}>
      <p>{type==='estimate' ? 'Tell me what you want priced and include anything that affects the estimate.'
        : 'Tell me what you’d like the team to help you with.'} I’ll ask you to review it before I send it.</p>
      <label>{kind.details}<textarea name="text" rows={3} required maxLength={visitorRequestLimits.text}
        value={fields.text} onChange={edit}/></label>
      <label>Your name<input name="name" autoComplete="name" required maxLength={visitorRequestLimits.name}
        value={fields.name} onChange={edit}/></label>
      <label>Email or phone for a reply<input name="callback" autoCapitalize="off" required maxLength={visitorRequestLimits.callback}
        value={fields.callback} onChange={edit}/></label>
      <small>Share only what the team needs to reply. Keep payment details and sensitive information out of this request.</small>
      <div className="agent-chips">
        <button type="submit">Review request</button>
        <button type="button" className="visitor-request-secondary" onClick={onClose}>Cancel request</button>
      </div>
    </form>}
    {error && <p role="alert">{error}</p>}
  </section>;
}
