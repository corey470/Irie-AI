import React, { useEffect, useRef, useState } from 'react';
import WebsitePreviewFrame from './WebsitePreviewFrame.jsx';
import MiaCallPanel from '../pages/site/MiaCallPanel.jsx';

const voiceSettings = { demoOnly: true, estimatePreview: true };

export default function PrivateDraftDemo({ id, name, voice, mobile = false, reload = 0 }) {
  const frame = useRef(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!voice) return;
    function onMessage(event) {
      if (event.source === frame.current?.contentWindow && event.origin === 'null' &&
          event.data === 'irie:private-draft-voice') setOpen(true);
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [voice]);

  const endpoint = `/api/projects/${encodeURIComponent(id)}/draft`;
  return <>
    <WebsitePreviewFrame src={`${endpoint}?view=private-demo&r=${reload}${voice ? '&voice=1' : ''}`} mobile={mobile}
      responsive sandbox="allow-scripts allow-forms" iframeRef={frame} />
    {voice && <MiaCallPanel endpoint={endpoint + '/voice'} businessName={name} settings={voiceSettings}
      open={open} setOpen={setOpen} launcher={false} />}
  </>;
}
