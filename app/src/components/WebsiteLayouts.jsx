import React from 'react';
import { Link } from '../lib/router.jsx';
import { useSession } from '../lib/session.jsx';
import { customerWorkspace } from '../lib/beta.js';
import { projectEntry } from '../lib/projectEntry.js';
import { SITE_STARTERS } from '../../shared/websiteStudio.js';

import { starterShowcase } from '../../shared/showcaseExamples.js';
import WebsitePreviewFrame from './WebsitePreviewFrame.jsx';

const groups = {
  'All templates': null,
  'Project stories': ['portfolio','posters','ledger'],
  'Collections': ['spread','sequence','plans','flavours','lens'],
  'Itineraries & schedules': ['timeline','route','schedule'],
  'Demos & checklists': ['demo','checklist'],
};
const starters = SITE_STARTERS.map(starter => ({...starter, work:starterShowcase(starter.id)}));
const layouts = Object.fromEntries(Object.entries(groups).map(([name, modes]) =>
  [name, starters.filter(({work}) => !modes || modes.includes(work.mode))]));

export default function WebsiteLayouts({kind=customerWorkspace ? 'both' : 'website'}) {
  const [group, setGroup] = React.useState('All templates');
  const { user } = useSession();
  return (
    <>
    <div className="irie-layout-filters" role="group" aria-label="Filter website layouts">
      {Object.entries(layouts).map(([name, list]) =>
        <button key={name} type="button" aria-pressed={group===name} onClick={()=>setGroup(name)}>
          {name} <span>{list.length}</span>
        </button>)}
    </div>
    <div className="irie-layout-grid">
      {layouts[group].map((starter) => {
        const preview = `/starter/${starter.id}?gallery=1&kind=${kind}`;
        return (
          <article className="irie-layout-card" key={starter.id}>
            <Link to={preview} aria-label={`Preview ${starter.label}`}>
              <div className="ws-layout-preview" inert><WebsitePreviewFrame src={'/starter/' + starter.id} mobile={false} lazy /></div>
            </Link>
            <div className="irie-layout-copy">
              <h3>{starter.label}</h3>
              <small>{starter.work.nav} · {starter.work.heading}</small>
              <p>{starter.detail}{starter.needsPhoto ? ' Add a business photo when you customize it.' : ''}</p>
              <div className="irie-actions">
                <Link to={preview} className="studio-secondary" aria-label={`Open ${starter.label} preview`}>Preview</Link>
                <Link to={projectEntry(user, { kind, start: starter.id })} className="studio-primary">Use {starter.label}</Link>
              </div>
            </div>
          </article>
        );
      })}
    </div>
    </>
  );
}
