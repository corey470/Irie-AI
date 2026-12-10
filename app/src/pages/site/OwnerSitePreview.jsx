import React, { useEffect, useState } from 'react';
import SiteRenderer from '../../components/SiteRenderer.jsx';
import { api } from '../../lib/api.js';
import { TalkWidget } from './PublishedSite.jsx';

export default function OwnerSitePreview({ id }) {
  const [draft, setDraft] = useState(null);
  const [talkOpen, setTalkOpen] = useState(false);
  const [error, setError] = useState('');
  const site = draft?.site;

  useEffect(() => {
    let active = true;
    api(`/api/projects/${encodeURIComponent(id)}/draft`)
      .then((value) => { if (active) setDraft(value); })
      .catch((error) => { if (active) setError(error.message); });
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    if (!site) return;
    const previous = document.title;
    document.title = `${site.meta?.title || site.brand?.name || 'Website'} · Draft preview`;
    return () => { document.title = previous; };
  }, [site]);

  if (site) return <>
    <SiteRenderer site={site} brand={site.brand} showTalk={false} />
    {draft.agent ? <TalkWidget agent={draft.agent} brand={site.brand} projectId={id} open={talkOpen} setOpen={setTalkOpen} /> : null}
  </>;
  return (
    <main className="grid min-h-screen place-items-center bg-background px-6 text-sm text-muted-foreground" role="status">
      {error || 'Loading website preview…'}
    </main>
  );
}
