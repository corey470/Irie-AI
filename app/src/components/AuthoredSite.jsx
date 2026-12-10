import React from 'react';
import { renderSignalBloom } from '../../shared/authored/signalBloom.js';

export default function AuthoredSite({ site }) {
  return <iframe title={site.meta?.title || site.brand?.name || 'Website'}
    sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
    srcDoc={renderSignalBloom(site, { frame: true })}
    style={{ display: 'block', width: '100%', height: '100dvh', border: 0, background: '#050505' }} />;
}
