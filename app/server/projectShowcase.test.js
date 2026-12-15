import test from 'node:test';
import assert from 'node:assert/strict';
import {SITE_STARTERS,starterExample} from '../shared/websiteStudio.js';
import {visibleSite,editableSite,editSite} from '../shared/siteEdits.js';
import {approvedShowcase} from '../shared/showcaseExamples.js';
import {curatedStarter} from './curatedStarters.js';
import {designWebsite} from './websiteDesign.js';
import {reviewHtml} from './pageCapture.js';

const work=site=>site.sections.find(s=>s.type==='showcase');
test('every starter has an editable interactive chapter and an offline export',()=>{
  const modes=new Set(),guides=new Set();
  for(const {id,hasSampleDraft} of SITE_STARTERS) {
    assert(hasSampleDraft,id);
    const site=curatedStarter(id),section=work(site);
    assert(section.items.length>1 && section.rhythm.inset>0,id);
    modes.add(section.mode);
    guides.add(section.guide);
    const patch=editableSite(site);
    const edits=work(patch);
    edits.items.reverse();
    edits.items[0].name='Changed & saved';
    edits.items[0].image='https://example.invalid/ignored.jpg';
    const updated=editSite(site,patch);
    assert.equal(work(updated).items[0].image,section.items.at(-1).image,id);
    const html=reviewHtml(updated);
    assert(html.includes('Changed &amp; saved') && html.includes('id="showcase"'),id);
    assert(!html.includes('example.invalid') && !/<img[^>]*src="\//.test(html),id);
    edits.hidden=true;
    if(patch.secondary?.destination==='showcase')patch.secondary.destination='hide';
    const hidden=visibleSite(editSite(site,patch));
    assert(!work(hidden) && !reviewHtml(hidden).includes('Changed &amp; saved'),id);
    edits.items[0].source=edits.items[1].source;
    assert.throws(()=>editSite(site,patch),/project list/);
  }
  assert(modes.size>=10);
  assert.equal(guides.size,7);
});

test('a client portfolio requires approved material and only named project images qualify',async()=>{
  const asset={kind:'image',content:'project',url:'https://example.test/garden.jpg',title:'Garden pavilion'};
  const material={assets:[asset,asset,{...asset,url:'file:///tmp/file'},{...asset,url:'https://example.test/a.jpg',title:''}]};
  assert.equal(approvedShowcase('folio',material,asset.url),null);
  const facts={name:'Oak Studio',description:'Residential design',sourceMaterial:material};
  const build=approved=>designWebsite('test',{...facts,sourceMaterialApproved:approved},{model:'irie-template',animation:2,start:'folio'});
  assert(!work(await build(false)));
  const site=await build(true);
  assert.equal(work(site).items.length,1);
  assert.equal(work(site).items[0].image,asset.url);
  // A separate, untitled approved image can still appear in the normal gallery.
  assert.deepEqual(site.sections.find(s=>s.type==='gallery').photos,['https://example.test/a.jpg']);
  assert(!reviewHtml(site).includes(work(starterExample('folio')).items[0].story));
  assert.doesNotThrow(()=>editSite(site,editableSite(site)));
});
