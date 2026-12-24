import React, { useEffect, useState } from 'react';
import { visitorRequestTypes } from '../../shared/visitorRequests.js';
import { api } from '../lib/api.js';

export default function MiaMessageInbox({ projectId }) {
  const endpoint = '/api/projects/' + encodeURIComponent(projectId) + '/mia-messages';
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(null);
  const [next, setNext] = useState(null);
  const [full, setFull] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState('');
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    setError('');
    setBusy(true);
    api(endpoint, { signal: controller.signal })
      .then(result => { setMessages(result.messages); setNext(result.next); setFull(result.full); })
      .catch(failure => { if (!controller.signal.aborted) setError(failure.message); })
      .finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [endpoint, open, refresh]);

  async function showOlder() {
    setBusy(true);
    setError('');
    try {
      const result = await api(endpoint + '?before=' + encodeURIComponent(next));
      setMessages(previous => [...previous, ...result.messages]);
      setNext(result.next);
      setFull(result.full);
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
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  return <section className="call-rehearsal" aria-label="Mia message inbox">
    <div className="agent-functions-title">
      <h2>Mia inbox</h2>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? 'Hide inbox' : 'Open inbox'}</button>
    </div>
    {open && <>
      <p>Messages and website requests that visitors confirmed with Mia.</p>
      {full && <p role="status">The inbox is full. Remove a message to receive new ones.</p>}
      <button type="button" disabled={busy} onClick={() => setRefresh(value => value + 1)}>Refresh messages</button>
      {error && <p role="alert">{error}</p>}
      {busy && !messages && <p role="status">Loading messages…</p>}
      {messages?.length === 0 && <p>No messages yet.</p>}
      {messages?.length > 0 && <ol className="call-records">{messages.map(message => <li key={message.id}>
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
        {removing === message.id ? <div className="agent-chips">
          <button type="button" disabled={busy} onClick={() => remove(message.id)}>Delete message</button>
          <button type="button" disabled={busy} onClick={() => setRemoving('')}>Keep message</button>
        </div> : <button type="button" disabled={busy} onClick={() => setRemoving(message.id)}>Remove message</button>}
      </li>)}</ol>}
      {next && <button type="button" disabled={busy} onClick={showOlder}>Show older messages</button>}
    </>}
  </section>;
}
