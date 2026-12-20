import React, { useEffect, useState } from 'react';
import { estimateFields } from '../../shared/estimateRequest.js';
import { api } from '../lib/api.js';

export default function PrivateEstimateInbox({ endpoint }) {
  const [requests, setRequests] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    async function refresh() {
      try {
        const result = await api(endpoint, { signal: controller.signal });
        if (!controller.signal.aborted) {
          setRequests(result.requests);
          setError('');
        }
      } catch {
        if (!controller.signal.aborted) setError('Could not load estimate requests. Retrying…');
      }
    }
    refresh();
    const timer = setInterval(refresh, 3000);
    return () => { controller.abort(); clearInterval(timer); };
  }, [endpoint]);

  return (
    <section className="private-estimates" aria-label="Estimate requests">
      <h2>Estimate requests</h2>
      <p>Owner-only preview of what the business would receive. Nothing is sent.</p>
      {error && <p role="alert">{error}</p>}
      {requests === null && !error && <p role="status">Loading estimate requests…</p>}
      {requests?.length === 0 && <p role="status">Mia will save your first request here after you confirm it aloud.</p>}
      {requests?.map(({ id, savedAt, details, source }) => (
        <article key={id} className="private-estimate-record">
          <header>
            <h3>Interior painting estimate</h3>
            {source === 'guest' && <p>Guest demo</p>}
            <time dateTime={new Date(savedAt).toISOString()}>{new Date(savedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</time>
          </header>
          <dl>
            {Object.entries(estimateFields).map(([field, label]) => details[field] && (
              <React.Fragment key={field}><dt>{label}</dt><dd>{details[field]}</dd></React.Fragment>
            ))}
          </dl>
        </article>
      ))}
    </section>
  );
}
