import { api } from '../../lib/api.js';
import { visibleSite } from '../../../shared/siteEdits.js';
import React, { useEffect, useState } from 'react';
import SiteRenderer from '../../components/SiteRenderer.jsx';
import WebsitePreviewFrame from '../../components/WebsitePreviewFrame.jsx';
import { Link, useQuery } from '../../lib/router.jsx';
import { useSession } from '../../lib/session.jsx';
import { siteStarter, starterExample } from '../../../shared/websiteStudio.js';
import NotFound from '../NotFound.jsx';
import { projectEntry } from '../../lib/projectEntry.js';

function StarterPage({id}) {
  const [site, setSite] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    api('/api/starters/' + id, {signal: controller.signal})
      .then(({site}) => setSite(site))
      .catch(() => {
        if (!controller.signal.aborted) setSite(visibleSite(starterExample(id)));
      });
    return () => controller.abort();
  }, [id]);
  return site ? <SiteRenderer site={site} /> : <p role="status">Opening preview…</p>;
}

export default function StudioStarter({ id }) {
  const { user } = useSession();
  const kind=useQuery().get('kind')==='both'?'both':'website';
  const gallery = useQuery().get('gallery') === '1';
  const starter = siteStarter(id);
  const [mobile, setMobile] = useState(() => window.matchMedia('(max-width: 780px)').matches);
  if (!starter) return <NotFound />;

  if (!gallery) return <StarterPage key={id} id={id} />;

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
        <Link to={projectEntry(user, { kind, start: starter.id })} className="studio-primary">
          {starter.hasSampleDraft ? 'Use this template' : 'Use this layout'}
        </Link>
      </header>
      <div className="irie-starter-frame">
        <WebsitePreviewFrame src={`/starter/${starter.id}`} mobile={mobile} />
      </div>
    </main>
  );
}
