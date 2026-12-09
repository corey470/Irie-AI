import React, { useEffect, useState } from 'react';
import { Link } from '../../lib/router.jsx';
import { api } from '../../lib/api.js';
import Workspace from '../../components/Workspace.jsx';
import { Badge, Spinner } from '../../components/Ui.jsx';

const LABEL = {
  signup: 'Account created',
  build: 'Built a site or agent',
  publish: 'Published a project',
  duplicate: 'Duplicated a project',
  plan: 'Changed plan',
  'reset-password': 'Reset a password',
};

export default function WorkspaceUsage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    api('/api/usage')
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <Workspace active="usage">
      <header className="app-head">
        <div>
          <h1 className="app-title">Usage</h1>
          <p className="app-sub">What this account has built, published and spent. Recorded, not estimated.</p>
        </div>
        <div className="app-head-actions">
          {data ? <Badge tone={data.plan === 'free' ? 'neutral' : 'good'}>{data.plan} plan</Badge> : null}
          <Link to="/settings#billing" className="app-new-btn">
            Plan and billing
          </Link>
        </div>
      </header>

      {error ? <p className="app-error">{error}</p> : null}
      {!data && !error ? (
        <div className="app-loading">
          <Spinner />
        </div>
      ) : null}

      {data ? (
        <>
          <div className="ws-stats">
            {[
              ['Credits left', data.credits],
              ['Projects', data.totals.projects],
              ['Published', data.totals.published],
              ['Builds', data.totals.builds],
            ].map(([label, value]) => (
              <div key={label} className="ws-stat">
                <p className="ws-stat-value">{value}</p>
                <p className="ws-stat-label">{label}</p>
              </div>
            ))}
          </div>

          <section className="app-demos" aria-labelledby="ws-activity">
            <div className="app-demos-head">
              <div>
                <h2 id="ws-activity">Recent activity</h2>
                <p>The last things this account did, newest first.</p>
              </div>
            </div>
            {data.events.length === 0 ? (
              <div className="app-empty" style={{ marginTop: 16 }}>
                <div>
                  <h2>Nothing recorded yet</h2>
                  <p>Build a project and its events appear here.</p>
                </div>
              </div>
            ) : (
              <div className="ws-table">
                <div className="ws-row ws-row-head">
                  <span>Event</span>
                  <span>Detail</span>
                  <span>When</span>
                </div>
                {data.events.map((e, i) => (
                  <div key={`${e.kind}-${i}`} className="ws-row">
                    <span className="text-foreground">{LABEL[e.kind] || e.kind}</span>
                    <span className="truncate text-muted-foreground">
                      {e.detail?.template || e.detail?.slug || e.detail?.plan || e.detail?.project || '—'}
                    </span>
                    <span className="tabular-nums text-muted-foreground">
                      {e.at ? new Date(e.at).toLocaleString() : '—'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="app-shelf">
            <div className="app-demos-head">
              <div>
                <h2>What uses credits</h2>
                <p>Builds and rebuilds are charged; previews, exports and publishes are not.</p>
              </div>
              <Link to="/usage" className="app-demos-link">
                Limits and refunds
              </Link>
            </div>
          </section>
        </>
      ) : null}
    </Workspace>
  );
}
