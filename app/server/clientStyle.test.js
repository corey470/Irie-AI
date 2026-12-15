import test from 'node:test';
import assert from 'node:assert/strict';
import {zipSync,strToU8} from 'fflate';
import {clientArchive} from '../src/lib/clientArchive.js';
import {clientStyle} from '../shared/clientStyle.js';
import {SITE_STARTERS} from '../shared/websiteStudio.js';
import {curatedStarter} from './curatedStarters.js';
import {visibleSite} from '../shared/siteEdits.js';

test('read only supported client presentation roles from a DTCG export',()=>{
  const value=$value=>({$value});
  const result=clientStyle({
    color:{primary:value('#613aff'),background:value('#fff'),bad:value('url(x)')},
    fontFamily:{display:value(['Test Sans']),body:value('<script>')},
    spacing:{md:value('12px'),bad:value('2px;display:none')}, $description:'ignore'
  });
  assert.deepEqual(result,{colors:{primary:'#613aff',background:'#fff'},fonts:{display:'Test Sans'},spacing:{md:'12px'},corners:{}});
  assert.throws(()=>clientStyle({color:{primary:value('#bad')}}));
});

test('static export keeps nested pages and drops only the enclosing folder',()=>{
  const index=strToU8('<h1>Hello</h1>');
  const archive=zipSync({'client/index.html':index,'client/about/index.html':index,'client/media/logo.svg':index});
  assert.deepEqual(clientArchive(archive).map(f=>f.name),['index.html','about/index.html','media/logo.svg']);
  for (const filename of ['../outside.js','src/server.js','package.json','DESIGN.md','/oops.html','__proto__'])
    assert.throws(()=>clientArchive(zipSync({'index.html':index,[filename]:index})),filename);
  assert.throws(()=>clientArchive(zipSync({'app.js':index})));
  assert.throws(()=>clientArchive(zipSync({'index.html':index,'x.txt':new Uint8Array(16*1024*1024)})),/15 MB/);
});

test('every gallery starter is a fresh copy of an editable local composition',()=>{
  assert.equal(curatedStarter('missing'),null);
  assert.equal(SITE_STARTERS.length,23);
  for(const {id} of SITE_STARTERS) {
    const site=curatedStarter(id);
    assert(site.design.special || site.design.components?.footer, id);
    site.design.headline='edited';
    assert.notEqual(curatedStarter(id).design.headline,'edited');
    assert(!visibleSite(site).sections.some(s=>s.hidden));
  }
});
