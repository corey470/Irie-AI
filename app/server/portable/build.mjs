import { RIDE_JOURNEY_SCRIPT } from './src/rideJourney.js';
import { hasRideJourney } from './src/rideJourneyData.js';
import { components } from './src/components/index.js';
// Included inside the downloaded website source. Run from the extracted project root.
import fs from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server.js';
import { DesignedPage, DESIGNED_PAGE_CSS } from './src/designedPage.js';
import { heroVideoScript } from './src/heroMedia.js';
import { SITE_PRESENTATION_RUNTIME, showsPresentation } from './src/sitePresentation.js';
import { insertRiseCalendar } from './src/riseCalendar.js';

const assets = JSON.parse(fs.readFileSync('assets.json', 'utf8'));
const site = JSON.parse(fs.readFileSync('site.json', 'utf8'), (_, value) => {
  if (!value?.$asset) return value;
  const file = value.$asset;
  if (!/^assets\/\d+\.[a-z0-9]+$/i.test(file) || !Object.hasOwn(assets,file)) throw Error('Invalid asset');
  return assets[file] + ',' + fs.readFileSync(file).toString('base64');
});
const esc = s => String(s || '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  .replaceAll('"','&quot;');
const stylesheet = ['src/direction.css',...Object.values(components).map(view=>'src/components/'+view.name+'.css')]
  .map(file=>fs.readFileSync(file,'utf8')).filter(Boolean).join('\n');
const markup = renderToStaticMarkup(createElement(DesignedPage, {site,includeStyles:false,components,stylesheet}));
const video = site.media?.video ? `<script>${heroVideoScript}</script>` : '';
const presentation = showsPresentation(site) ? `<script>${SITE_PRESENTATION_RUNTIME}</script>` : '';
const ride = hasRideJourney(site) ? `<script>${RIDE_JOURNEY_SCRIPT}</script>` : '';
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(site.meta?.title)}</title><meta name="description" content="${esc(site.meta?.description)}"><style>body{margin:0}${DESIGNED_PAGE_CSS}</style></head><body>${markup}${video}${presentation}${ride}</body></html>`;
fs.writeFileSync('index.html', insertRiseCalendar(html,site));
