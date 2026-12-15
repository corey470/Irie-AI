import {styledDocument} from '../../shared/specialDesign.js';
import React from 'react';
import { insertRiseCalendar } from '../../shared/riseCalendar.js';

export default function AuthoredSite({ site, template }) {
  return <iframe title={site.meta?.title || site.brand?.name || 'Website'}
    sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
    srcDoc={insertRiseCalendar(styledDocument(template.render(site, { frame: true }),site.design), site)}
    style={{ display: 'block', width: '100%', height: '100dvh', border: 0, background: template.background }} />;
}
