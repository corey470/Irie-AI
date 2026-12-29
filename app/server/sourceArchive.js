import {specialDesign,specialCss} from '../shared/specialDesign.js';
import {canCompose} from '../shared/components.js';
import {publicAsset} from './pageCapture.js';
import { artCss } from '../shared/layoutTree.js';
import { componentFiles } from './componentSource.js';
import { directionCss } from '../shared/artDirection.js';
import { usesCatalogGuide } from '../shared/getDesignBuildPlan.js';
import { visitorNextStep } from '../shared/visitorNextStep.js';
import { templateById } from '../shared/templates.js';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { zipSync, strToU8 } from 'fflate';

const read = path => fs.readFileSync(new URL('../' + path, import.meta.url));
const json = value => strToU8(JSON.stringify(value, null, 2) + '\n');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

// Ship the static React renderer and its production runtime, never the app server,
// account, research records, conversation, provider configuration or build log.
export function sourceArchive(site, html) {
  const files = { 'index.html':strToU8(html) };
  files['licenses/awesome-design-md.txt'] = publicAsset('licenses/awesome-design-md.txt');
  const editable = canCompose(site);
  const native=specialDesign(site);
  if(native){
    const css=specialCss(site.design.special);
    const marker='<style id="irie-region-styles">';
    const page=css?html.replace(marker+css+'</style>',''):html;
    files['src/page.html']=strToU8(page);
    files['src/regions.css']=strToU8(css);
    files['build.mjs']=read('server/portable/special.mjs');
  }
  if (editable) {
    const { catalog, catalogVersion, layout, type, edition, servicesLayout, headline, intro, action,
      destination, link, secondary, serviceDetails, business, kicker, highContrast, compact } = site.design;
    const { name, city, address, phone, hours, services, photo } = business;
    const { sections, booking, example, animation, meta, riseCalendar, media } = site;
    const page = { sections, booking, example, animation, meta, riseCalendar, media,
      ...(visitorNextStep(site) || usesCatalogGuide(site) ? {generation:{model:site.generation.model}} : {}),
      design:{ rideJourneyPhotos:site.design.rideJourneyPhotos, presentation:site.design.presentation, templateArt:site.design.templateArt, frame:site.design.frame, pageOrder:site.design.pageOrder, palette:site.design.palette, art:site.design.art, components:site.design.components, direction:site.design.direction, catalog, catalogVersion, layout, type, edition, servicesLayout, headline, intro, action,
        destination, link, secondary, serviceDetails, kicker, highContrast, compact,
        brandBoard:site.design.brandBoard,heroSample:site.design.heroSample,
        business:{name, city, address, phone, hours, services, photo, chapter:business.chapter} } };
    const assets = new Map();
    // Preserve MIME types for the offline renderer. Never resolve user-supplied paths.
    files['site.json'] = strToU8(JSON.stringify(page, (key, value) => {
      if (typeof value !== 'string' || !/^data:(image|video)\/[a-z0-9]+;base64,/i.test(value)) return value;
      if (!assets.has(value)) {
        const [prefix, data] = value.split(',');
        const file = 'assets/' + (assets.size + 1) + '.' + prefix.split('/')[1].split(';')[0];
        files[file] = Buffer.from(data, 'base64');
        assets.set(value, { file, prefix });
      }
      return { $asset:assets.get(value).file };
    }, 2));
    files['assets.json'] = json(Object.fromEntries([...assets.values()].map(a => [a.file,a.prefix])));
    files['src/direction.css'] = strToU8([directionCss(site.design.direction),artCss(site.design.art)].filter(Boolean).join('\n'));
    if (site.design.art?.fontData) files['licenses/InstrumentSerif-OFL.txt']=publicAsset('fonts/instrument-serif/OFL.txt');
    for (const [file,content] of Object.entries(componentFiles(site.design.components))) files[file] = strToU8(content);
    for (const file of ['pageOutline','layoutTree','components','artDirection','brandBoard','designedPage','catalogOpenings','heroMedia','photoLibrary','riseCalendar','riseCalendarView','catalogBlocks','projectShowcase','sitePresentation','getDesignBuildPlan','importedGuide','scratchComposition','visitorRequests','visitorNextStep','rideJourney','rideJourneyData','rideJourneyRuntime','rideJourneyStyle']) {
      files['src/' + file + '.js'] = read('shared/' + file + '.js');
    }
    files['src/templates.js'] = strToU8('export const templateById = () => (' + JSON.stringify({ theme:templateById(catalog).theme }) + ');\n');
    // Use just the runtime files needed for static rendering. Keep the upstream licenses.
    for (const name of ['react', 'react-dom']) {
      const dir = 'node_modules/' + name + '/';
      const version = JSON.parse(read(dir + 'package.json')).version;
      files[dir+'package.json'] = json({ name, version, main:'index.js' });
      files[dir+'LICENSE'] = read(dir+'LICENSE');
      files[dir+'index.js'] = read(dir+'cjs/'+name+'.production.js');
    }
    files['node_modules/react-dom/server.js'] = read('node_modules/react-dom/cjs/react-dom-server-legacy.node.production.js');
    files['package.json'] = json({ private:true, type:'module', scripts:{ build:'node build.mjs' } });
    files['build.mjs'] = read('server/portable/build.mjs');
  }
  files['README.md'] = strToU8('# Irie website\n\nOpen index.html to preview the page.\n\n' + (editable
    ? 'Edit site.json for content, src/components for rewritten sections and their CSS, src/direction.css for project styles and src/designedPage.js or src/catalogBlocks.js for components. From this directory run node build.mjs with Node 22 to regenerate index.html. The production React runtime is included. No install or login is required. Keep the node_modules folder. Replace local media in assets using the same format.\n'
    : native ? 'Edit src/page.html and src/regions.css. Run node build.mjs to regenerate index.html. Keep the existing motion scripts, asset licenses and attribution.\n' : 'This page uses a specialized renderer. Edit the HTML, styles and scripts directly in index.html.\n') +
    '\nExternal media and links can require an internet connection. Hosting, agent services and provider credentials are excluded. Confirm media rights before distribution.\n');
  files['manifest.json'] = json({ format:1, mode:editable ? 'react-source' : native?'document-source':'static-html',
    files:Object.fromEntries(Object.entries(files).map(([path, bytes]) => [path,digest(bytes)])) });
  return Buffer.from(zipSync(files, {level:3}));
}
