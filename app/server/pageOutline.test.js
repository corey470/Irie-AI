import test from 'node:test';
import assert from 'node:assert/strict';
import { SITE_STARTERS } from '../shared/websiteStudio.js';
import { editableSite, editSite, visibleSite } from '../shared/siteEdits.js';
import { curatedStarter } from './curatedStarters.js';
import { contentRevision, restoreContent } from './contentHistory.js';
import { reviewPage, reviewHtml, publicAsset } from './pageCapture.js';
import { verifySource } from './verifySource.js';

const section=(site,type)=>site.sections.find(s=>s.type===type);
const work=site=>section(site,'showcase');
const gallery=site=>section(site,'gallery');
const jpeg='data:image/jpeg;base64,'+publicAsset('/site-images/hugo/example.jpg').toString('base64');

test('render the selected page order, menu and footer on all editable starters',async()=>{
  let flexible=0;
  for (const {id} of SITE_STARTERS) {
    const site=curatedStarter(id);
    const draft=editableSite(site);
    if(draft.frame) {
      draft.frame.brand='Studio & Co';
      draft.frame.labels.showcase='In focus';
      draft.frame.footer='Studio address';
    }
    if(draft.pageOrder) { draft.pageOrder.reverse(); flexible++; }
    if(draft.release) draft.release.offer='Filmmaking optics';
    if('footerNote' in draft) draft.footerNote='Studio address';
    const updated=editSite(site,draft);
    const html=reviewHtml(updated);
    assert(html.includes('Studio address'),id);
    if(draft.frame) assert(html.includes('Studio &amp; Co'),id);
    if(draft.release) assert(html.includes('Filmmaking optics'),id);
    if(draft.pageOrder) {
      assert(html.includes('In focus'),id);
      const positions=draft.pageOrder.filter(k=>!section(draft,k).hidden).map(k=>html.indexOf('id="'+k+'"'));
      assert(positions.every((pos,i)=>pos>=0 && (!i || pos>positions[i-1])),id);
    }
    await verifySource(reviewPage(updated),html);
  }
  assert.equal(flexible,21);
});

test('reject fabricated sections, duplicates and foreign image references',()=>{
  const site=curatedStarter('bistro');
  const draft=editableSite(site);
  for(const pageOrder of [[],['gallery'],draft.pageOrder.map(()=> 'services'),[...draft.pageOrder,'other']])
    assert.throws(()=>editSite(site,{...draft,pageOrder}),/order/);
  for(const cover of ['https://sample.invalid/image','/secret','data:image/svg+xml;base64,ABCD','data:image/jpeg;base64,'+'x'.repeat(480001)])
    assert.throws(()=>editSite(site,{...draft,cover}),/photo/);
  work(draft).items[0].replacement='https://sample.invalid/image';
  assert.throws(()=>editSite(site,draft),/photo/);
});

test('removed images and labels stay out of visitor data and HTML',()=>{
  const site=curatedStarter('bistro'),draft=editableSite(site);
  draft.frame={brand:'Private brand',footer:'Private footer',hideMenu:true,hideFooter:true,labels:{showcase:'Private entry'}};
  work(draft).hidden=true;
  const edited=editSite(site,draft);
  assert.equal(edited.design.frame.labels.showcase,'Private entry');
  assert.doesNotMatch(JSON.stringify(visibleSite(edited)),/Private /);
  assert.doesNotMatch(reviewHtml(edited),/Private |id="showcase"/);
});

test('photo changes follow entries across ordering, removals and multi-step restores',async()=>{
  const site=curatedStarter('bistro');
  const patch=editableSite(site);
  patch.cover=jpeg;
  work(patch).items.reverse();
  work(patch).items[0].replacement=jpeg;
  gallery(patch).photos={[gallery(patch).order[0]]:jpeg};
  const one=editSite(site,patch);
  assert.equal(work(one).items[0].image,jpeg);
  assert.equal(gallery(visibleSite(one)).photos[0],jpeg);
  const second=editableSite(one);
  work(second).items.pop();
  const two=editSite(one,second);
  const history=[{id:'one',...contentRevision(one,two)},{id:'original',...contentRevision(site,one)}];
  const restored=restoreContent(two,history,'original');
  assert.equal(restored.design.business.photo,site.design.business.photo);
  assert.deepEqual(work(restored).items,work(site).items);
  assert.deepEqual(gallery(restored).photos,gallery(site).photos);
  assert.deepEqual(work(restoreContent(two,history,'one')).items,work(one).items);
  await verifySource(reviewPage(one),reviewHtml(one));
});
