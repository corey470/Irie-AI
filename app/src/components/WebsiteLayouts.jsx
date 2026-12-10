import React from 'react';
import { Link } from '../lib/router.jsx';
import { useSession } from '../lib/session.jsx';
import { projectEntry } from '../lib/projectEntry.js';
import { SITE_STARTERS } from '../../shared/websiteStudio.js';

export default function WebsiteLayouts() {
  const { user } = useSession();
  return (
    <div className="irie-layout-grid">
      {SITE_STARTERS.filter(({ hasSampleDraft }) => hasSampleDraft).map((starter) => {
        const preview = `/starter/${starter.id}?gallery=1`;
        return (
          <article className="irie-layout-card" key={starter.id}>
            <Link to={preview} aria-label={`Preview ${starter.label}`}>
              <img src={`/showcase/irie-layout-${starter.id}.webp`} alt="" width="900" height="562" loading="lazy" />
            </Link>
            <div className="irie-layout-copy">
              <h3>{starter.label}</h3>
              <p>{starter.detail}{starter.needsPhoto ? ' Add a business photo when you customize it.' : ''}</p>
              <div className="irie-actions">
                <Link to={preview} className="studio-secondary" aria-label={`Open ${starter.label} preview`}>Preview</Link>
                <Link to={projectEntry(user, { start: starter.id })} className="studio-primary">Use {starter.label}</Link>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
