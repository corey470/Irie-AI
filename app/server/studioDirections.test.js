import test from 'node:test';
import assert from 'node:assert/strict';
import {SITE_STARTERS, starterExample} from '../shared/websiteStudio.js';
import {allBindings} from '../shared/components.js';
import {editorialTemplates} from '../shared/catalogOpenings.js';
import {localComposition} from './studioDirections.js';
import {buildPage} from './pageDesign.js';

test('two distinct, valid structures for every editable starter, even with changed media', async () => {
  for (const {id} of SITE_STARTERS) {
    const site = starterExample(id),
      slots = allBindings(site);
    if (!slots.hero) continue;
    const a = localComposition(site, slots, false, false, false);
    const b = localComposition(site, slots, true, false, false);
    assert.notDeepEqual(a.spec.trees, b.spec.trees, id);
    assert.equal(a.spec.remix, editorialTemplates.includes(id), id);
    const changed = structuredClone(site);
    changed.design.business.photo = '';
    changed.design.headline =
      'A longer headline for an independent studio working with families and businesses';
    changed.sections = changed.sections.filter((s) => s.type !== 'gallery');
    for (const alternate of [true, false]) {
      const {plan, spec} = localComposition(changed, allBindings(changed), alternate, false, false);
      assert(!spec.order.includes('gallery'));
      const candidate = await buildPage(changed, plan, undefined, null, spec.keepOpening, spec);
      assert.equal(candidate.design.headline, changed.design.headline);
      assert.deepEqual(candidate.sections, changed.sections);
    }
  }
});

test('locking any catalog opening preserves its theme and never remixes it', async () => {
  for (const id of editorialTemplates) {
    const site = starterExample(id);
    for (const alternate of [false, true]) {
      const {plan, spec} = localComposition(site, allBindings(site), alternate, true, false);
      assert(spec.keepOpening && !spec.remix);
      const candidate = await buildPage(site, plan, undefined, null, true, spec);
      assert.equal(candidate.design.components.hero, undefined);
      assert.equal(candidate.design.art.remix, undefined);
      assert.equal(candidate.design.direction.custom, undefined);
    }
  }
});

test('launch keeps its authored opening as one of two options', () => {
  const site = starterExample('launch');
  const slots = allBindings(site);
  const lead = localComposition(site, slots, false, false, false);
  const alternate = localComposition(site, slots, true, false, false);
  assert(lead.spec.keepOpening);
  assert(!lead.spec.trees.hero);
  assert(alternate.spec.trees.hero);
  assert(!alternate.spec.keepOpening);
});

test('new demo photos and offline guide settings survive composition without changing client slots', async () => {
  for (const id of ['crosshaven','encore','hously','stillpoint','hugo']) {
    const site=starterExample(id);
    assert.equal(site.design.business.photo,'/site-images/'+id+'/example.jpg');
    const {spec}=localComposition(site,allBindings(site),false,false,false);
    assert.ok(spec.styles.hero.rhythm.inset>0);
    assert.ok(allBindings(site).hero.includes('photo'));
    site.design.business.photo='';
    assert.ok(!allBindings(site).hero.includes('photo'));
  }
});
