import React, { useEffect } from 'react';
import { Link, useRouter } from '../../lib/router.jsx';
import { useSession } from '../../lib/session.jsx';
import { projectEntry } from '../../lib/projectEntry.js';
import Workspace from '../../components/Workspace.jsx';
import WebsiteLayouts from '../../components/WebsiteLayouts.jsx';
import { AGENT_TEMPLATES } from '../../../shared/templates.js';
import { RiseCalendar } from '../../../shared/riseCalendarView.js';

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
          <p className="app-sub">Choose a website layout, section, or agent preset.</p>
        </div>
      </header>
      <section className="irie-layout-section" aria-labelledby="website-layouts">
        <h2 id="website-layouts">Website layouts</h2>
        <WebsiteLayouts catalog />
      </section>
      <section className="irie-layout-section" aria-labelledby="website-sections">
        <h2 id="website-sections">Website sections</h2>
        <article className="irie-layout-card">
          <div className="irie-layout-copy">
            <h3>Rise calendar</h3>
            <p>Add a month view that links to your site’s booking page.</p>
            <div className="irie-actions">
              <Link to={projectEntry(user, { calendar: 'rise' })} className="studio-primary">Use Rise calendar</Link>
            </div>
            <details>
              <summary>Preview Rise calendar</summary>
              <RiseCalendar preview />
            </details>
          </div>
        </article>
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
