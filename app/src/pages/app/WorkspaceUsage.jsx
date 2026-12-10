import React, { useEffect, useState } from 'react';
import { Link } from '../../lib/router.jsx';
import { api } from '../../lib/api.js';
import Workspace from '../../components/Workspace.jsx';
import '../../styles/website-builder.css';

function chartFor(events) {
  const daily = new Map();
  for (const event of events) {
    if (event.kind !== 'credits' || !(event.detail?.amount < 0) || !event.at) continue;
    const date = new Date(event.at).toLocaleDateString();
    daily.set(date, (daily.get(date) || 0) - event.detail.amount);
  }
  return [...daily].reverse();
}

const names = {
  signup: 'Account created', build: 'Build completed', publish: 'Published a project',
  duplicate: 'Duplicated a project', credits: 'Credits spent', plan: 'Plan changed',
};

export default function WorkspaceUsage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api('/api/usage')
      .then((result) => { if (active) setData(result); })
      .catch((error) => { if (active) setError(error.message); });
    return () => { active = false; };
  }, []);
  const daily = chartFor(data?.events || []);
  const maximum = Math.max(1, ...daily.map(([, value]) => value));
  const latestTotal = daily.reduce((sum, [, value]) => sum + value, 0);
  return (
    <Workspace active="usage" studio>
      <section className="irie-workspace-page">
        <header><h1>Usage</h1><Link className="studio-secondary" to="/settings#billing">Plan and billing</Link></header>
        {error ? <p role="alert" className="studio-error">{error}</p> : null}
        {!data && !error ? <p className="studio-note" role="status">Loading usage…</p> : null}
        {data ? <>
          <dl className="irie-usage-totals">
            <div><dt>Credits available</dt><dd>{data.credits}</dd></div>
            <div><dt>Builds completed</dt><dd>{data.totals.builds}</dd></div>
            <div><dt>Published projects</dt><dd>{data.totals.published}</dd></div>
          </dl>
          <section className="irie-usage-section">
            <h2>Credits in recent activity</h2>
            {daily.length ? <>
              <p>{latestTotal} spent across the credit records shown here.</p>
              <ul className="irie-usage-bars">
                {daily.map(([date, value]) => <li key={date}>
                  <span>{date}</span><meter min="0" max={maximum} value={value} aria-label={`${value} credits spent on ${date}`} /><strong>{value}</strong>
                </li>)}
              </ul>
            </> : <p>Completed builds will appear here when they use credits.</p>}
          </section>
          <section className="irie-usage-section">
            <h2>Recent activity</h2>
            {data.events.length ? <ul className="irie-usage-log">
              {data.events.map((event) => <li key={event.id}>
                <div><strong>{names[event.kind] || event.kind}</strong>
                  {event.kind === 'credits' ? <span>{Math.abs(event.detail.amount)} credits</span> : null}
                  {event.kind === 'build' && event.detail?.model ? <span>{event.detail.model}</span> : null}</div>
                <time dateTime={event.at}>{new Date(event.at).toLocaleString()}</time>
              </li>)}
            </ul> : <p>No activity recorded yet.</p>}
          </section>
        </> : null}
      </section>
    </Workspace>
  );
}
