import {test} from 'node:test';
import assert from 'node:assert/strict';
import {zipSync,strToU8} from 'fflate';
import {importGuide,mapGuide} from '../src/lib/importGuide.js';
import {approvedGuide,guideStyle} from '../shared/importedGuide.js';
import {designWebsite} from './websiteDesign.js';
import {exportSiteHtml} from '../shared/exportSite.js';

const header=`---
colors:
  canvas: "#fafaf0"
  ink: "#102030"
  accent: "#ffbb00"
typography:
  display-hero:
    fontFamily: Georgia
    fontWeight: 400
    letterSpacing: -0.03em
rounded:
  sm: 2px
spacing:
  section-gap: 136px between sections on desktop
---
Private note`;
const zip=files=>new File([zipSync(files)],'style.zip');

test('A design ZIP reads only the guide and uses business copy in the export',async()=>{
  const guide=mapGuide(await importGuide(zip({'folder/DESIGN.md':strToU8(header),'server.js':strToU8('throw Error()')})));
  assert.equal(guide.gap,136);
  assert.equal(guideStyle(guide)['--paper'],'#fafaf0');
  const site=await designWebsite('test',{name:'Orbit Clay',description:'Pottery studio',services:['Ceramics','Kiln hire']},{model:'irie-template',start:'original',animation:1});
  site.design.importedGuide=guide;
  const html=exportSiteHtml(site);
  assert.ok(html.includes('data-guide="'+guide.layout+'"') && html.includes('Orbit Clay') && !html.includes('Private note'));
  assert.match(html,/--guide-space:136px/);
  assert.equal(guide.layout,'auto');
  assert.ok(html.includes('data-composition="exhibit"'));
});

test('An approved brief keeps its tokens on different business compositions',async()=>{
  const source=header.replace('fontFamily: Georgia','fontFamily: "Georgia, serif"')
    .replace('sm: 2px','sm: 0.5rem');
  const guide=mapGuide(await importGuide(new File([source],'DESIGN.md')));
  assert.equal(guide.family,'Georgia');
  assert.equal(guide.radius,8);
  const build=async facts=>{
    const site=await designWebsite('test',facts,{model:'irie-template',start:'original',animation:1});
    site.design.importedGuide=guide;
    return exportSiteHtml(site);
  };
  const exhibit=await build({name:'Orbit Clay',description:'Pottery studio',services:['Ceramics','Kiln hire']});
  const menu=await build({name:'Counter Cafe',description:'A neighborhood cafe',services:['Smash burgers','French fries']});
  assert.match(exhibit,/data-composition="exhibit"/);
  assert.match(menu,/data-composition="counter-menu"/);
  for(const page of [exhibit,menu]) {
    assert.match(page,/--paper:#fafaf0;--ink:#102030;--accent:#ffbb00/);
    assert.ok(page.includes('--radius:8px') && page.includes('--guide-space:136px'));
    assert.doesNotMatch(page,/Private note/);
  }
});
test('Reject unsafe styles, low contrast, multiple guides and oversized entries',async()=>{
  const g=mapGuide(await importGuide(new File([header],'DESIGN.md')));
  assert.ok(g);
  for(const change of [{family:'x;url(example)'},{ink:g.paper},{layout:'__proto__'},{gap:5000},{tracking:'0px'}])assert.equal(approvedGuide({...g,...change}),null);
  await assert.rejects(importGuide(zip({'DESIGN.md':strToU8(header),'a/DESIGN.md':strToU8(header)})));
  await assert.rejects(importGuide(zip({'DESIGN.md':new Uint8Array(524289)})));
  await assert.rejects(importGuide(zip({'index.html':strToU8(header)})));
  await assert.rejects(importGuide(new File([header.replace('ink:', 'ink: &ink 2\n  other: *ink\n  more:')],'DESIGN.md')));
});
