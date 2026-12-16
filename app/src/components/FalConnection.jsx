import React, { useEffect, useState } from 'react';
import { api } from '../lib/api.js';

export default function FalConnection() {
  const [status, setStatus] = useState(null);
  const [replacing, setReplacing] = useState(false);
  const [key, setKey] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api('/api/fal/connection').then((value) => { if (active) setStatus(value); }).catch((reason) => {
      if (active) { setStatus({ connected: false }); setError(reason.message); }
    });
    return () => { active = false; };
  }, []);

  async function disconnect() {
    if (!window.confirm('Remove the saved fal key? This cannot cancel jobs already sent to fal.')) return;
    setSaving(true);
    setError('');
    try {
      setStatus(await api('/api/fal/connection', {method:'DELETE'}));
      setKey('');
    } catch (reason) {
      setError(reason.message);
    } finally { setSaving(false); }
  }

  async function connect(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      setStatus(await api('/api/fal/connection', { method: 'PUT', body: { apiKey: key } }));
      setKey('');
      setReplacing(false);
    } catch (reason) {
      setError(reason.message);
    } finally { setSaving(false); }
  }

  return (
    <div className="irie-stack">
      {!status ? <p role="status">Checking fal connection…</p> : null}
      {status?.connected && !replacing ? (
        <div className="irie-stack">
          <p role="status">fal API key connected.</p>
          <button type="button" className="studio-secondary" disabled={saving} onClick={() => setReplacing(true)}>Replace fal API key</button>
          <button type="button" className="studio-secondary" disabled={saving} onClick={disconnect}>Disconnect fal</button>
        </div>
      ) : status ? (
        <form className="irie-stack" onSubmit={connect}>
          <p>Create a dedicated key with the <strong>API</strong> preset. Connecting checks the key without running a model.</p>
          <a className="irie-quiet" href="https://fal.ai/dashboard/keys" target="_blank" rel="noreferrer">Open fal API keys ↗</a>
          <label className="studio-field">fal API key
            <input type="password" value={key} onChange={(event) => setKey(event.target.value)} autoComplete="off" spellCheck={false} maxLength={512} required />
          </label>
          <div className="irie-actions">
            <button type="submit" className="studio-primary" disabled={saving || !key.trim()}>{saving ? 'Checking key…' : 'Verify and connect'}</button>
            {replacing ? <button type="button" className="studio-secondary" onClick={() => { setReplacing(false); setKey(''); setError(''); }}>Cancel</button> : null}
          </div>
        </form>
      ) : null}
      {error ? <p role="alert">{error}</p> : null}
    </div>
  );
}
