import React, { useEffect, useState } from 'react';
import Workspace from '../../components/Workspace.jsx';
import WebsiteModelConnection from '../../components/WebsiteModelConnection.jsx';
import FalConnection from '../../components/FalConnection.jsx';
import CalendarConnection from '../../components/CalendarConnection.jsx';
import { api } from '../../lib/api.js';
import { Link } from '../../lib/router.jsx';
import '../../styles/website-builder.css';

export default function WorkspaceKeys() {
  const [connections, setConnections] = useState({});
  const [removing, setRemoving] = useState('');
  const [error, setError] = useState('');
  const [replaceKey, setReplaceKey] = useState(false);

  useEffect(() => {
    let active = true;
    const checks = [
      ['saved', '/api/keys/saved'],
      ['model', '/api/llm/status?purpose=website'],
      ['retell', '/api/retell/status'],
    ];
    for (const [id, url] of checks) {
      api(url).then((status) => {
        if (active) setConnections((current) => ({ ...current, [id]: status }));
      }).catch(() => {
        if (active) setConnections((current) => ({ ...current, [id]: { unavailable: true } }));
      });
    }
    return () => { active = false; };
  }, []);

  function removeButton(id, label) {
    if (!connections.saved?.[id]) return null;
    async function remove() {
      if (!window.confirm('Remove the saved ' + label + ' connection for this account? Projects that use it may stop working. Provider billing continues separately.')) return;
      setRemoving(id);
      setError('');
      try {
        await api('/api/' + id + '/settings', {method:'DELETE'});
        setConnections(current => ({
          ...current, saved:{...current.saved,[id]:false},
          ...(id === 'llm' ? {model:{connected:false}} : {}),
          ...(id === 'retell' ? {retell:{connected:false}} : {}),
        }));
      } catch (reason) { setError(reason.message); }
      finally { setRemoving(''); }
    }
    return <button type="button" className="studio-secondary" disabled={Boolean(removing)} onClick={remove}>
      {removing === id ? 'Removing…' : 'Remove ' + label + ' key'}
    </button>;
  }

  const model = connections.model;
  const retell = connections.retell;
  return (
    <Workspace active="keys" studio>
      <section className="irie-workspace-page">
        <header><h1>Keys</h1><p>Connect your website models, media tools, phone agents, and calendar.</p></header>
        {error && <p role="alert">{error}</p>}
        {connections.saved?.unavailable && <p role="alert">Could not read saved keys. Refresh to try again.</p>}
        <div className="irie-connection-grid">
          <section id="models">
            <h2>Website models</h2>
            <div className="irie-model-status">
              {model?.connected ? (
                <p role="status">{model.models.map(({ label }) => label).join(', ')} available through {model.providerLabel}.</p>
              ) : null}
              {!model ? <p role="status">Checking model access…</p> : null}
              {model?.unavailable ? <p>Could not check the existing connection.</p> : null}
              {model && (!model.connected || replaceKey) ? (
                <WebsiteModelConnection
                  onConnected={(status) => {
                    setConnections((current) => ({ ...current, model: status, saved:{...current.saved,llm:true} }));
                    setReplaceKey(false);
                  }}
                  onCancel={replaceKey ? () => setReplaceKey(false) : undefined}
                />
              ) : null}
            </div>
            {model?.connected && !replaceKey ? <button type="button" className="studio-secondary" onClick={() => setReplaceKey(true)}>Replace API key</button> : null}
            {!replaceKey && removeButton('llm', 'model')}
          </section>
          <section id="fal">
            <h2>fal design and media models</h2>
            <p>Use your account for website writing, screenshot reviews and media generation. Each model request can use fal credits.</p>
            <FalConnection />
          </section>
          <section>
            <h2>Retell AI</h2>
            <p>{retell?.connected ? 'Retell account connected' : retell?.unavailable ? 'Could not check the connection' : retell ? 'Connect an account to deploy phone agents' : 'Checking Retell…'}</p>
            <Link to="/settings#keys" className="studio-secondary">Retell settings</Link>
            {removeButton('retell', 'Retell')}
          </section>
          <section id="calendar">
            <h2>Appointments</h2>
            <CalendarConnection key={String(connections.saved?.calendar)} onSaved={saved => setConnections(current => ({
              ...current,saved:{...current.saved,calendar:saved},
            }))} />
            {removeButton('calendar', 'Cal.com')}
          </section>
          {connections.saved?.tts && <section>
            <h2>Speech</h2>
            <Link to="/settings" className="studio-secondary">Voice settings</Link>
            {removeButton('tts', 'speech')}
          </section>}
        </div>
        <div className="irie-workspace-link"><Link to="/settings">Open all account settings ↗</Link></div>
      </section>
    </Workspace>
  );
}
