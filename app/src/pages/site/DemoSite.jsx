import React, { useEffect, useMemo } from 'react';
import { Link } from '../../lib/router.jsx';
import SiteRenderer from '../../components/SiteRenderer.jsx';
import DentalDemo from './DentalDemo.jsx';
import { SHOWCASE_BY_ID, demoSiteFor } from '../../../shared/showcase.js';
import { templateById } from '../../../shared/templates.js';

// A full-page demo of one template, rendered by the real generator.
// No app chrome: the visitor is looking at the site as a customer would.
export default function DemoSite({ id }) {
  const entry = SHOWCASE_BY_ID[id];
  const site = useMemo(() => (entry ? demoSiteFor(id) : null), [entry, id]);

  useEffect(() => {
    if (!site) return undefined;
    const previous = document.title;
    document.title = site.meta?.title || entry.title;
    return () => {
      document.title = previous;
    };
  }, [site, entry]);

  if (!entry || !site) {
    return (
      <div className="flex min-h-screen items-center justify-center px-6 text-center">
        <div>
          <h1 className="text-2xl font-semibold">That demo is not here.</h1>
          <p className="mt-2 text-sm text-muted-foreground">Pick one from the template gallery.</p>
          <Link to="/templates" className="mt-6 inline-flex h-10 items-center rounded-full bg-foreground px-5 text-sm text-background">
            All templates
          </Link>
        </div>
      </div>
    );
  }

  const template = templateById(entry.templateId);
  const kind = entry.kind === 'talking' ? 'both' : 'website';

  if (entry.id === 'tonys-dental') return <DentalDemo entry={entry} />;

  return (
    <div className="demo-page">
      <SiteRenderer site={site} brand={site.brand} showTalk={false} />

      <div className="demo-float" role="region" aria-label="Demo controls">
        <div className="demo-float-meta">
          <span className="demo-float-dot" aria-hidden="true" />
          <span className="demo-float-label">Live preview</span>
          <span className="demo-float-title">{entry.title}</span>
          <span className="demo-tag">{template?.label || entry.templateId}</span>
          <span className="demo-tag">{entry.kind === 'talking' ? 'Talking' : 'Website'}</span>
        </div>
        <Link to="/templates" className="demo-float-back">
          All templates
        </Link>
        <Link to={`/signup?kind=${kind}&template=${entry.templateId}`} className="demo-float-use">
          Use this template
        </Link>
      </div>
    </div>
  );
}
