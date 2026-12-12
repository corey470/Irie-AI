import React, { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import MiaCallPanel from './MiaCallPanel.jsx';
import '../../styles/operator-businesses.css';

export default function OperatorPreview({ previewKey, live = false }) {
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const [talkOpen, setTalkOpen] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    api('/api/operator/' + (live ? 'live-site/' : 'preview/') + previewKey, { signal: controller.signal }).then(setPreview).catch(err => {
      if (!controller.signal.aborted) setError(err.status === 401 ? 'Sign in to open this private draft.' : err.message);
    });
    return () => controller.abort();
  }, [previewKey, live]);
  if (!preview) return <main className="operator-page"><p role={error ? 'alert' : 'status'}>{error || 'Opening website preview…'}</p></main>;
  return <main className="operator-preview">
    {live ? <header className="sr-only">{preview.name}</header> : <header>{preview.name} · Website preview · Practice appointments</header>}
    <iframe title={preview.name + ' website'} src={preview.site} sandbox="allow-scripts" referrerPolicy="no-referrer" />
    {preview.mia && <MiaCallPanel endpoint={preview.mia} businessName={preview.name} settings={{ demoOnly: !live, embedded: true, calendarUrl: preview.calendarUrl }} open={talkOpen} setOpen={setTalkOpen} launcher />}
  </main>;
}
