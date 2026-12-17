import { freeBeta } from '../../lib/beta.js';
import React, { useEffect, useState } from 'react';
import { Link } from '../../lib/router.jsx';
import { api } from '../../lib/api.js';
import Workspace from '../../components/Workspace.jsx';
import '../../styles/website-builder.css';

import { monthActivity, usageMonth } from '../../../shared/usage.js';

const colors = ['#79b5f5','#b6a0f4','#71c7ae','#edaf70'];
const format = n => n.toLocaleString(undefined, {maximumFractionDigits:2});

function Activity({ charges }) {
  const current = usageMonth(Date.now());
  const [month, setMonth] = useState(current);
  const months = [...new Set([current, ...charges.map(c => usageMonth(c.at))])].sort().reverse();
  const {total, days, active, busiest, categories} = monthActivity(charges, month);
  return <section className="irie-usage-section ws-usage">
    <header><h2>Credit usage</h2>
      <select aria-label="Usage month" value={month} onChange={e => setMonth(e.target.value)}>
        {months.map(m => <option value={m} key={m}>{new Date(m + '-01T12:00:00').toLocaleDateString(undefined, {month:'long', year:'numeric'})}</option>)}
      </select>
    </header>
    {busiest ? <>
      <p>{format(total)} credits · {active} {active === 1 ? 'day' : 'days'} used · Busiest day {busiest.date.toLocaleDateString()} ({format(busiest.total)})</p>
      <ol aria-label="Credits spent by day">{days.map(({date, total, parts}, i) => {
        const label = date.toLocaleDateString() + ' · ' + format(total) + ' credits ' +
          [...parts].map(([name, amount]) => name + ' ' + format(amount)).join(', ');
        return <li key={i} title={label} aria-label={label}>
          {categories.map(([name], j) => <span key={name} style={{background:colors[j % colors.length],height:((parts.get(name) || 0) / busiest.total * 100) + '%'}} />)}
          {i % 5 === 0 && <small>{i + 1}</small>}
        </li>;
      })}</ol>
      {categories.map(([name, amount], i) => <div key={name}><i style={{background:colors[i % colors.length]}} />{name}
        <span>{format(amount / total * 100)}%</span> {format(amount)} credits</div>)}
    </> : <p>No credits spent this month.</p>}
  </section>;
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
  return (
    <Workspace active="usage" studio>
      <section className="irie-workspace-page">
        <header><h1>Usage</h1>{freeBeta ? <Link className="studio-secondary" to="/usage">Workspace guide</Link> : <Link className="studio-secondary" to="/settings#billing">Plan and billing</Link>}</header>
        {error ? <p role="alert" className="studio-error">{error}</p> : null}
        {!data && !error ? <p className="studio-note" role="status">Loading usage…</p> : null}
        {data ? <>
          <dl className="irie-usage-totals">
            <div><dt>Credits available</dt><dd>{data.credits}</dd></div>
            <div><dt>Builds completed</dt><dd>{data.totals.builds}</dd></div>
            <div><dt>{freeBeta?'Projects with agents':'Published projects'}</dt><dd>{freeBeta?data.totals.agents:data.totals.published}</dd></div>
          </dl>
          <Activity charges={data.charges || []} />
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
