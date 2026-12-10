import React, { useState } from 'react';
import SiteRenderer from '../../components/SiteRenderer.jsx';
import WebsitePreviewFrame from '../../components/WebsitePreviewFrame.jsx';
import { Link, useQuery } from '../../lib/router.jsx';
import { useSession } from '../../lib/session.jsx';
import { siteStarter, starterExample } from '../../../shared/websiteStudio.js';
import NotFound from '../NotFound.jsx';
import { projectEntry } from '../../lib/projectEntry.js';

export default function StudioStarter({ id }) {
  const { user } = useSession();
  const gallery = useQuery().get('gallery') === '1';
  const starter = siteStarter(id);
  const [mobile, setMobile] = useState(() => window.matchMedia('(max-width: 780px)').matches);
  if (!starter) return <NotFound />;

  if (!gallery) return <SiteRenderer site={starterExample(id)} />;

  return (
    <main className="irie-starter-preview">
      <header className="irie-starter-toolbar">
        <div className="irie-starter-title">
          <Link to={user ? '/projects/templates' : '/templates'}>← All templates</Link>
          <h1>{starter.label}</h1>
        </div>
        <div className="studio-switch" role="group" aria-label="Preview viewport">
          <button type="button" aria-pressed={!mobile} onClick={() => setMobile(false)}>Desktop</button>
          <button type="button" aria-pressed={mobile} onClick={() => setMobile(true)}>Mobile</button>
        </div>
        <Link to={projectEntry(user, { start: starter.id })} className="studio-primary">
          {starter.hasSampleDraft ? 'Use this template' : 'Use this layout'}
        </Link>
      </header>
      <div className="irie-starter-frame">
        <WebsitePreviewFrame src={`/starter/${starter.id}`} mobile={mobile} />
      </div>
    </main>
  );
}
