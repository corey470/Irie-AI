import React, { useEffect, useState } from 'react';
import Workspace from '../../components/Workspace.jsx';
import CalendarConnection from '../../components/CalendarConnection.jsx';
import { api } from '../../lib/api.js';
import { Link } from '../../lib/router.jsx';
import '../../styles/website-builder.css';

export default function WorkspaceKeys() {
  const [connections, setConnections] = useState({});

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
        <header><h1>Connections</h1><p>Link the accounts that write sites, answer calls and schedule appointments.</p></header>
        <div className="irie-connection-grid">
          <section>
            <h2>Website models</h2>
            <p>{model?.connected ? model.models[0]?.label + ' is available' : model?.unavailable ? 'Could not check the connection' : model ? 'Connect OpenAI or OpenRouter' : 'Checking model access…'}</p>
            <Link to="/settings#models" className="studio-secondary">Model settings</Link>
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
