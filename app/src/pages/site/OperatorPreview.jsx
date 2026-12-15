import React, { useEffect, useRef, useState } from 'react';
import { api } from '../../lib/api.js';
import MiaCallPanel from './MiaCallPanel.jsx';
import '../../styles/operator-businesses.css';

export default function OperatorPreview({ previewKey, live = false }) {
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const [talkOpen, setTalkOpen] = useState(false);
  const siteFrame = useRef(null);
  useEffect(() => {
    const controller = new AbortController();
    api('/api/operator/' + (live ? 'live-site/' : 'preview/') + previewKey, { signal: controller.signal }).then(setPreview).catch(err => {
      if (!controller.signal.aborted) setError(err.status === 401 ? 'Sign in to open this private draft.' : err.message);
    });
    return () => controller.abort();
  }, [previewKey, live]);
  const jackie = preview?.jackie;
  useEffect(() => {
    if (!jackie) return;
    const openJackie = event => {
      if (event.source === siteFrame.current?.contentWindow && event.origin === 'null' && event.data === 'open-jackie-practice') {
        window.location.assign(jackie);
      }
    };
    window.addEventListener('message', openJackie);
    return () => window.removeEventListener('message', openJackie);
  }, [jackie]);
  if (!preview) return <main className="operator-page"><p role={error ? 'alert' : 'status'}>{error || 'Opening website preview…'}</p></main>;
  return <main className="operator-preview">
    {live ? <header className="sr-only">{preview.name}</header> : <header>
      {preview.name} · Website preview · {jackie ? 'Practice pickup orders' : 'Practice appointments'}
      {jackie && <a className="operator-voice-link" href={jackie} rel="noreferrer">Talk to Jackie</a>}
    </header>}
    <iframe ref={siteFrame} title={preview.name + ' website'} src={preview.site} sandbox="allow-scripts" referrerPolicy="no-referrer" />
    {preview.mia && <MiaCallPanel endpoint={preview.mia} businessName={preview.name} settings={{ demoOnly: !live, embedded: true, calendarUrl: preview.calendarUrl }} open={talkOpen} setOpen={setTalkOpen} launcher />}
  </main>;
}
