import React, { useEffect, useState } from 'react';
import PrivateDraftDemo from '../../components/PrivateDraftDemo.jsx';
import { api } from '../../lib/api.js';

export default function GuestDraftPreview({ id }) {
  const [session, setSession] = useState(null);
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const token = window.location.hash.slice(1);
    const options = token ? { method: 'POST', body: { token } } : {};
    api(`/api/guest-preview/${id}/session`, { ...options, signal: controller.signal })
      .then(value => {
        if (controller.signal.aborted) return;
        if (token) window.history.replaceState(window.history.state, '', window.location.pathname);
        setSession(value);
      })
      .catch(() => { if (!controller.signal.aborted) setUnavailable(true); });
    return () => controller.abort();
  }, [id]);

  if (unavailable) return <main className="mia-access">
    <h1>Private demo unavailable</h1>
    <p>Open the original invitation link or ask the project owner for a new one.</p>
  </main>;
  if (!session) return <main className="mia-access" role="status">Opening private demo…</main>;
  return <main style={{ height: '100dvh' }}><PrivateDraftDemo id={id} name={session.name} voice guest /></main>;
}
