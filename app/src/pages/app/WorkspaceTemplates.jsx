import React, { useEffect } from 'react';
import { Link, useRouter } from '../../lib/router.jsx';
import { useSession } from '../../lib/session.jsx';
import { projectEntry } from '../../lib/projectEntry.js';
import Workspace from '../../components/Workspace.jsx';
import WebsiteLayouts from '../../components/WebsiteLayouts.jsx';
import { AGENT_TEMPLATES } from '../../../shared/templates.js';

export default function WorkspaceTemplates() {
  const { user, ready } = useSession();
  const { navigate } = useRouter();
  useEffect(() => {
    if (ready && !user) navigate('/login');
  }, [ready, user, navigate]);

  if (!user) return null;
  return (
    <Workspace active="templates">
      <header className="app-head">
        <div>
          <h1 className="app-title">Templates</h1>
          <p className="app-sub">Choose a website layout or an agent preset.</p>
        </div>
      </header>
      <section className="irie-layout-section" aria-labelledby="website-layouts">
        <h2 id="website-layouts">Website layouts</h2>
        <WebsiteLayouts />
      </section>
      <section className="irie-layout-section" aria-labelledby="agent-presets">
        <h2 id="agent-presets">Agent presets</h2>
        <div className="irie-agent-presets">
          {AGENT_TEMPLATES.map((agent) => (
            <Link key={agent.id} className="studio-secondary" to={projectEntry(user, { kind:'agent', agent:agent.id })}>{agent.label}</Link>
          ))}
        </div>
      </section>
    </Workspace>
  );
}
