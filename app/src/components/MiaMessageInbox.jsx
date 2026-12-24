import React, { useEffect, useRef, useState } from 'react';
import { inboxReplyContact, inboxReplyLink, inboxReplySubject, inboxStatuses } from '../../shared/miaInbox.js';
import { visitorRequestTypes } from '../../shared/visitorRequests.js';
import { api } from '../lib/api.js';

function InboxReply({message,contact,onClose}) {
  const [body,setBody] = useState(() => 'Hi '+message.name+',\n\nThanks for reaching out.\n\n');
  const [notice,setNotice] = useState('');
  const subject = inboxReplySubject(message);
  const href = body.trim() ? inboxReplyLink(contact,subject,body) : undefined;
  return <section className="mia-inbox-reply" aria-label="Reply draft">
    <p>To <strong>{message.callback}</strong></p>
    {contact.channel==='email' && <p>Subject <strong>{subject}</strong></p>}
    <label>Reply message<textarea autoFocus rows={4} maxLength={1000} value={body}
      onChange={event=>{setBody(event.target.value);setNotice('');}} /></label>
    <div className="agent-chips">
      {href && <a className="studio-primary" href={href}>
        {contact.channel==='email'?'Open email draft':'Open text draft'}
      </a>}
      <button type="button" disabled={!body.trim()} onClick={async()=>{
        try {
          await navigator.clipboard.writeText(body);
          setNotice('Reply copied.');
        } catch {
          setNotice('Select and copy the message from the text box.');
        }
      }}>Copy reply</button>
      <button type="button" onClick={onClose}>Close reply</button>
    </div>
    <small>After sending, set the request to Contacted.</small>
    {notice && <small role="status">{notice}</small>}
  </section>;
}

function inboxQuery(filter,before) {
  const query = new URLSearchParams();
  if (filter) query.set('status',filter);
  if (before) query.set('before',before);
  return query.size ? '?'+query.toString() : '';
}

export default function MiaMessageInbox({ projectId, focusRequest='' }) {
  const endpoint = '/api/projects/' + encodeURIComponent(projectId) + '/mia-messages';
  const [open, setOpen] = useState(Boolean(focusRequest));
  const [selected, setSelected] = useState(focusRequest);
  const selectedCard = useRef(null);
  const openedRequest = useRef('');
  const [messages, setMessages] = useState(null);
  const [next, setNext] = useState(null);
  const [full, setFull] = useState(false);
  const [filter, setFilter] = useState('');
  const [replying, setReplying] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState('');
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    setError('');
    setBusy(true);
    const query = selected ? '?request='+encodeURIComponent(selected) : inboxQuery(filter);
    api(endpoint + query, { signal: controller.signal })
      .then(result => { setMessages(result.messages); setNext(result.next); setFull(result.full); })
      .catch(failure => { if (!controller.signal.aborted) setError(failure.message); })
      .finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [endpoint, filter, open, refresh, selected]);

  useEffect(() => {
    if (!open || !selected || !selectedCard.current || openedRequest.current === selected) return;
    openedRequest.current=selected;
    selectedCard.current.focus();
    selectedCard.current.scrollIntoView({block:'nearest'});
  }, [messages, open, selected]);

  async function showOlder() {
    setBusy(true);
    setError('');
    try {
      const result = await api(endpoint + inboxQuery(filter,next));
      setMessages(previous => [...previous, ...result.messages]);
      setNext(result.next);
      setFull(result.full);
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  async function changeStatus(message,status) {
    setBusy(true);
    setError('');
    try {
      const result = await api(endpoint, { method:'PATCH', body:{id:message.id,status,previousStatus:message.status} });
      if (filter && result.message.status !== filter) {
        setMessages(previous => previous.filter(entry => entry.id !== message.id));
        if (replying === message.id) setReplying('');
        setRefresh(value => value + 1);
      } else {
        setMessages(previous => previous.map(entry => entry.id === message.id ? result.message : entry));
      }
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  async function remove(id) {
    setBusy(true);
    setError('');
    try {
      const result = await api(endpoint, { method: 'DELETE', body: { id } });
      setMessages(previous => previous.filter(message => message.id !== id));
      setFull(result.full);
      if (next === id) setRefresh(value => value + 1);
      setRemoving('');
      if (replying === id) setReplying('');
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  return <section className="call-rehearsal mia-inbox" aria-label="Mia message inbox" data-open={open || undefined}>
    <div className="agent-functions-title">
      <h2>Mia inbox</h2>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? 'Hide inbox' : 'Open inbox'}</button>
    </div>
    {open && <>
      <p>Messages and website requests that visitors confirmed with Mia.</p>
      {full && <p role="status">The inbox is full. Remove a message to receive new ones.</p>}
      <div className="mia-inbox-controls">
        {selected ? <button type="button" disabled={busy} onClick={()=>{
          setSelected('');setMessages(null);setNext(null);setReplying('');setRemoving('');
        }}>View all messages</button> : <label>Filter by status<select value={filter} disabled={busy} onChange={event=>{
          setFilter(event.target.value);setMessages(null);setNext(null);setReplying('');setRemoving('');
        }}>
          <option value="">All statuses</option>
          {Object.entries(inboxStatuses).map(([value,label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>}
        <button type="button" disabled={busy} onClick={() => setRefresh(value => value + 1)}>Refresh messages</button>
      </div>
      {error && <p role="alert">{error}</p>}
      {busy && !messages && <p role="status">Loading messages…</p>}
      {messages?.length === 0 && !busy && <p>{selected?'This request is no longer in the inbox.':filter?'No messages with this status.':'No messages yet.'}</p>}
      {messages?.length > 0 && <ol className="call-records">{messages.map(message => {
        const contact = inboxReplyContact(message.callback);
        return <li key={message.id} ref={message.id===selected ? selectedCard : undefined} tabIndex={message.id===selected ? -1 : undefined}>
          <div className="call-record-heading">
            <strong>{message.name}{message.test && ' · Private test'}</strong>
            <time dateTime={new Date(message.savedAt).toISOString()}>
              {new Date(message.savedAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
            </time>
          </div>
          <div className="call-record-message">
            {message.source==='website-preview' && <p><strong>{visitorRequestTypes[message.type]?.label || 'Website request'}</strong> · Shared preview</p>}
            {message.callback && <small>{message.callback}</small>}
            <p style={{whiteSpace:'pre-wrap'}}>{message.text}</p>
          </div>
          <div className="mia-inbox-controls">
            <label>Status<select aria-label={'Status for '+message.name} value={message.status} disabled={busy}
              onChange={event=>changeStatus(message,event.target.value)}>
              {Object.entries(inboxStatuses).map(([value,label]) => <option key={value} value={value}>{label}</option>)}
            </select></label>
            {contact && replying !== message.id && <button type="button" onClick={()=>{setReplying(message.id);setRemoving('');}}>Reply</button>}
          </div>
          {contact && replying === message.id && <InboxReply key={message.id} message={message} contact={contact} onClose={()=>setReplying('')}/>}
          {removing === message.id ? <div className="agent-chips">
            <button type="button" disabled={busy} onClick={() => remove(message.id)}>Delete message</button>
            <button type="button" disabled={busy} onClick={() => setRemoving('')}>Keep message</button>
          </div> : <button type="button" disabled={busy} onClick={() => {setRemoving(message.id);setReplying('');}}>Remove message</button>}
        </li>;
      })}</ol>}
      {next && <button type="button" disabled={busy} onClick={showOlder}>Show older messages</button>}
    </>}
  </section>;
}
