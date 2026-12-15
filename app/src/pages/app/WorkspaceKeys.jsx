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
  const [replaceKey, setReplaceKey] = useState(false);

  useEffect(() => {
    let active = true;
    const checks = [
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

  const model = connections.model;
  const retell = connections.retell;
  return (
    <Workspace active="keys" studio>
      <section className="irie-workspace-page">
        <header><h1>Keys</h1><p>Connect your website models, media tools, phone agents, and calendar.</p></header>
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
                    setConnections((current) => ({ ...current, model: status }));
                    setReplaceKey(false);
                  }}
                  onCancel={replaceKey ? () => setReplaceKey(false) : undefined}
                />
              ) : null}
            </div>
            {model?.connected && !replaceKey ? <button type="button" className="studio-secondary" onClick={() => setReplaceKey(true)}>Replace API key</button> : null}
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
          </section>
          <section id="calendar">
            <h2>Appointments</h2>
            <CalendarConnection />
          </section>
        </div>
        <div className="irie-workspace-link"><Link to="/settings">Open all account settings ↗</Link></div>
      </section>
    </Workspace>
  );
}
