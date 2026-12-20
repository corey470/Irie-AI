import React, { useEffect, useRef, useState } from 'react';
import WebsitePreviewFrame from './WebsitePreviewFrame.jsx';
import MiaCallPanel from '../pages/site/MiaCallPanel.jsx';
import PrivateEstimateInbox from './PrivateEstimateInbox.jsx';
import PrivateDraftInvite from './PrivateDraftInvite.jsx';

const voiceSettings = { demoOnly: true, estimatePreview: true };

export default function PrivateDraftDemo({ id, name, voice, guest = false, mobile = false, reload = 0 }) {
  const frame = useRef(null);
  const [open, setOpen] = useState(false);
  const [startRequest, setStartRequest] = useState(null);
  const [tab, setTab] = useState('preview');

  useEffect(() => {
    if (!voice) return;
    function onMessage(event) {
      if (event.source !== frame.current?.contentWindow || event.origin !== 'null') return;
      if (event.data === 'irie:private-draft-voice') {
        setOpen(true);
        return;
      }
      if (event.data?.type !== 'irie:private-draft-voice-start' || !['general', 'estimate', 'color'].includes(event.data.topic)) return;
      setOpen(true);
      setStartRequest({ topic: event.data.topic });
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [voice]);

  const endpoint = guest ? `/api/guest-preview/${id}` : `/api/projects/${id}/draft`;
  const page = guest ? endpoint + '/html' : endpoint;
  const switchTab = (next) => setTab(current => current === next ? 'preview' : next);
  return (
    <div className="private-draft-demo">
      {voice && !guest && <div className="private-draft-tools">
        <button type="button" className="studio-secondary" aria-pressed={tab === 'estimates'} onClick={() => switchTab('estimates')}>
          {tab === 'estimates' ? 'Back to preview' : 'Estimate requests'}
        </button>
        <button type="button" className="studio-secondary" aria-pressed={tab === 'share'} onClick={() => switchTab('share')}>
          {tab === 'share' ? 'Back to preview' : 'Share private demo'}
        </button>
      </div>}
      {guest && <p className="private-draft-guest-note">Private demo · Confirmed estimates stay in the owner’s project.</p>}
      <div className="private-draft-content" hidden={tab !== 'preview'}>
        <WebsitePreviewFrame src={`${page}?view=private-demo&r=${reload}${voice ? '&voice=1' : ''}`} mobile={mobile}
          responsive sandbox="allow-scripts allow-forms" iframeRef={frame} />
      </div>
      {tab === 'estimates' && <PrivateEstimateInbox endpoint={endpoint + '/estimates'} />}
      {tab === 'share' && <PrivateDraftInvite endpoint={endpoint + '/invite'} />}
      {voice && <MiaCallPanel endpoint={endpoint + '/voice'} businessName={name} settings={voiceSettings}
        open={open} setOpen={setOpen} launcher={false} startRequest={startRequest} />}
    </div>
  );
}
