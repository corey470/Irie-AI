import React, { useEffect, useRef, useState } from 'react';
import WebsitePreviewFrame from './WebsitePreviewFrame.jsx';
import MiaCallPanel from '../pages/site/MiaCallPanel.jsx';
import PrivateEstimateInbox from './PrivateEstimateInbox.jsx';

const voiceSettings = { demoOnly: true, estimatePreview: true };

export default function PrivateDraftDemo({ id, name, voice, mobile = false, reload = 0 }) {
  const frame = useRef(null);
  const [open, setOpen] = useState(false);
  const [startRequest, setStartRequest] = useState(null);
  const [showRequests, setShowRequests] = useState(false);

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

  const endpoint = `/api/projects/${encodeURIComponent(id)}/draft`;
  return (
    <div className="private-draft-demo">
      {voice && <div className="private-draft-tools">
        <button type="button" className="studio-secondary" aria-pressed={showRequests} onClick={() => setShowRequests(value => !value)}>
          {showRequests ? 'Back to preview' : 'Estimate requests'}
        </button>
      </div>}
      <div className="private-draft-content" hidden={voice && showRequests}>
        <WebsitePreviewFrame src={`${endpoint}?view=private-demo&r=${reload}${voice ? '&voice=1' : ''}`} mobile={mobile}
          responsive sandbox="allow-scripts allow-forms" iframeRef={frame} />
      </div>
      {voice && showRequests && <PrivateEstimateInbox endpoint={endpoint + '/estimates'} />}
      {voice && <MiaCallPanel endpoint={endpoint + '/voice'} businessName={name} settings={voiceSettings}
        open={open} setOpen={setOpen} launcher={false} startRequest={startRequest} />}
    </div>
  );
}
