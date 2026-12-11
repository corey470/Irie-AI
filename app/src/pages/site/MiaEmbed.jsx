import React, { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { Link } from '../../lib/router.jsx';
import MiaCallPanel from './MiaCallPanel.jsx';

export default function MiaEmbed({ projectId, token }) {
  const endpoint = token ? `/api/mia/embed/${encodeURIComponent(projectId)}/${encodeURIComponent(token)}`
    : `/api/mia/private/${encodeURIComponent(projectId)}`;
  const [settings, setSettings] = useState(null);
  const [error, setError] = useState('');
  const [signIn, setSignIn] = useState(false);
  const [open, setOpen] = useState(true);

  useEffect(() => {
    let active = true;
    api(endpoint).then((result) => {
      if (active) setSettings(result);
    }).catch((failure) => {
      if (!active) return;
      if (!token && failure.status === 401) setSignIn(true);
      else setError(failure.message);
    });
    return () => { active = false; };
  }, [endpoint, token]);

  return <main className="mia-embed">
    {signIn ? <Link className="mia-primary" to={`/login?mia=${encodeURIComponent(projectId)}`}>Sign in to talk to Mia</Link>
      : settings ? <MiaCallPanel endpoint={endpoint} businessName={settings.businessName} settings={settings}
      open={open} setOpen={setOpen} /> : <p role={error ? 'alert' : 'status'}>{error || 'Opening Mia…'}</p>}
  </main>;
}
