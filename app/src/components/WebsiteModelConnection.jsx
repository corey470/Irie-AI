import React, { useState } from 'react';
import { api } from '../lib/api.js';

export default function WebsiteModelConnection({ onConnected, onCancel, focusKey = false }) {
  const [apiKey, setApiKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function connect(event) {
    event.preventDefault();
    if (busy || !apiKey.trim()) return;
    setBusy(true);
    setError('');
    try {
      const connection = await api('/api/llm/website-connection', {
        method: 'PUT', body: { apiKey },
      });
      setApiKey('');
      onConnected(connection);
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="irie-model-connect irie-stack" onSubmit={connect} aria-label="Connect a build model">
      <p>Connect an Anthropic, OpenAI, or OpenRouter API key with access to a supported build model.</p>
      <label className="studio-field">API key
        <input type="password" value={apiKey} onChange={(event) => setApiKey(event.target.value)}
          autoComplete="off" autoCapitalize="off" spellCheck={false} maxLength={520}
          placeholder="Paste your API key" autoFocus={focusKey} disabled={busy} required />
      </label>
      <div className="irie-actions">
        <button className="studio-primary" type="submit" disabled={busy || !apiKey.trim()}>
          {busy ? 'Checking model access…' : 'Verify and connect'}
        </button>
        {onCancel ? <button className="studio-secondary" type="button" onClick={onCancel} disabled={busy}>Cancel</button> : null}
      </div>
      {error ? <p className="studio-error" role="alert">{error}</p> : null}
    </form>
  );
}
