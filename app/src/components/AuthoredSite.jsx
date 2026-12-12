import React from 'react';
import { insertRiseCalendar } from '../../shared/riseCalendar.js';

export default function AuthoredSite({ site, template }) {
  return <iframe title={site.meta?.title || site.brand?.name || 'Website'}
    sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
    srcDoc={insertRiseCalendar(template.render(site, { frame: true }), site)}
    style={{ display: 'block', width: '100%', height: '100dvh', border: 0, background: template.background }} />;
}
