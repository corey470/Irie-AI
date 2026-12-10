import React from 'react';
import SiteRenderer from '../../components/SiteRenderer.jsx';
import { Link, useQuery } from '../../lib/router.jsx';
import { useSession } from '../../lib/session.jsx';
import { siteStarter } from '../../../shared/websiteStudio.js';
import NotFound from '../NotFound.jsx';
import { projectEntry } from '../../lib/projectEntry.js';

export default function StudioStarter({ id }) {
  const { user } = useSession();
  const gallery = useQuery().get('gallery') === '1';
  const starter = siteStarter(id);
  if (!starter) return <NotFound />;

  return <>
    {gallery ? <div className="irie-starter-toolbar">
      <Link to={user ? '/projects/templates' : '/templates'}>All layouts</Link>
      <strong>{starter.label}</strong>
      <Link to={projectEntry(user, { start: starter.id })} className="studio-primary">Use this layout</Link>
    </div> : null}
    <SiteRenderer site={{
      animation: 1,
      design: {
        ...starter.design, edition: 'studio',
        headline: 'Make room for better dental care.',
        intro: 'Cleanings, consultations and restorative care in a light-filled Austin practice.',
        business: {
          name: 'Tony’s Dental', city: 'Austin', phone: '', address: '', hours: '',
          services: ['Routine cleaning', 'Cosmetic consultation', 'Restorative dentistry'],
          photo: '/showcase/tonys-treatment-room.webp',
        },
      },
      sections: [{ type: 'services', heading: 'Plan your next visit' }],
    }} />
  </>;
}
