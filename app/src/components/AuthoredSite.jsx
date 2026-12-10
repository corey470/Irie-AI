import React from 'react';

export default function AuthoredSite({ site, template }) {
  return <iframe title={site.meta?.title || site.brand?.name || 'Website'}
    sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
    srcDoc={template.render(site, { frame: true })}
    style={{ display: 'block', width: '100%', height: '100dvh', border: 0, background: template.background }} />;
}
