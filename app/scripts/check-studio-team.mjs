// Offline catalog and design-loop acceptance test. Run from app/ with Chromium installed.
import assert from 'node:assert/strict';
import {starterExample} from '../shared/websiteStudio.js';
import {editorialTemplates} from '../shared/catalogOpenings.js';
import {createReviewBrowser, inspectHtml} from '../server/designReview.js';
import {reviewHtml, reviewPage} from '../server/pageCapture.js';
import {improvePage} from '../server/pageDesign.js';
import {verifySource} from '../server/verifySource.js';

const browser = await createReviewBrowser();
const inspect = (site, signal) => inspectHtml(reviewHtml(site), signal, browser, 'page');
const shapes = new Set();
try {
  for (const id of editorialTemplates) {
    const site = starterExample(id);
    const before = await inspect(site);
    assert(
      before.every((s) => !s.issues.length && s.capture.maskVersion === 1 && !s.capture.unavailable),
      id
    );
    shapes.add(before.map((s) => s.capture.placement).join('/'));
    await verifySource(reviewPage(site), reviewHtml(site));
    const run = {};
    const {candidate} = await improvePage(
      site,
      {reviewer: 'explore'},
      {run, inspect: (s, signal) => (s === site ? before : inspect(s, signal))}
    );
    assert.equal(new Set(run.iterations.map((entry) => entry.option)).size, 2);
    assert.equal(run.iterations.filter((e) => e.selected).length, 1);
    assert(!run.modelCalls);
    assert.deepEqual(candidate.sections, site.sections);
    assert.deepEqual(candidate.design.business, site.design.business);
    await verifySource(reviewPage(candidate), reviewHtml(candidate));
    const kept = await improvePage(
      site,
      {reviewer: 'explore', keepOpening: true},
      {inspect: (s, signal) => (s === site ? before : inspect(s, signal))}
    );
    assert(!kept.candidate.design.components.hero);
    assert(reviewHtml(kept.candidate).includes('data-opening="true"'));
    await verifySource(reviewPage(kept.candidate), reviewHtml(kept.candidate));
    console.log('PASS', id, run.placement, 'and preserved opening');
  }
  assert.equal(shapes.size, 6);
  const mono = await browser.newPage({viewport: {width: 390, height: 844}});
  await mono.route('**/*', (route) => route.abort());
  await mono.setContent(reviewHtml(starterExample('mono')));
  const colors = await mono.locator('.designed-services li').first().evaluate((item) => [
    getComputedStyle(item).color,
    getComputedStyle(item, '::before').color,
    getComputedStyle(item.querySelector('p')).color,
  ]);
  assert.equal(new Set(colors).size, 1, 'Mono numbers and descriptions should use the model name color');
  await mono.close();
  const contact = starterExample('stillness');
  contact.design.intro = 'Email hello@example.test or call 212-555-0123.';
  const captures = await inspect(contact);
  assert(captures.every((s) => s.capture.maskCount >= 2));
  console.log('PASS six responsive compositions and contact masking');
} finally {
  await browser.close();
}
