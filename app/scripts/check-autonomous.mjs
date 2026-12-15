// Offline renderer coverage for autonomous compositions, with no model calls.
import assert from 'node:assert/strict';
import {starterExample} from '../shared/websiteStudio.js';
import {editorialTemplates} from '../shared/catalogOpenings.js';
import {allBindings} from '../shared/components.js';
import {composition, contentProfile} from '../server/composition.js';
import {buildPage} from '../server/pageDesign.js';
import {createReviewBrowser, inspectHtml} from '../server/designReview.js';
import {reviewHtml, reviewPage} from '../server/pageCapture.js';
import {verifySource} from '../server/verifySource.js';

const browser = await createReviewBrowser();
try {
  for (const [i, id] of editorialTemplates.entries()) {
    const original = starterExample(id);
    const slots = allBindings(original);
    const order = original.sections
      .filter((s) => !s.hidden)
      .map((s) => s.type)
      .reverse();
    const heroes = [
      'row(46,pad(title,intro,actions),photo)',
      'coverLeft(title,intro,actions,photo)',
      'stack(title,row(62,photo,pad(intro,actions)))',
      'coverRight(title,intro,actions,photo)',
      'coverCenter(title,intro,actions,photo)',
      'narrow(title,intro,actions)',
    ];
    const plan = {
      order,
      heroFit: i ? 'cover' : 'contain',
      galleryFit: 'contain',
      font: i % 2 ? 'editorial' : 'modern',
      ink: '#262315',
      paper: '#f9f7ee',
      accent: '#ab3810',
      radius: 6,
      space: 24,
      gap: 18,
      focus: 50,
      horizon: 50,
      photoHeight: 40,
      fullWidth: 'hero',
      services: i % 2 ? 'grid' : 'list',
      sections: Object.fromEntries(
        Object.entries(slots).map(([k, b]) => [
          k,
          {
            layout:
              k === 'hero'
                ? heroes[i]
                : k === 'footer'
                  ? 'ink(row(42,stack(identity,note),stack(action,top)))'
                  : k === 'services'
                    ? 'row(32,title,items)'
                    : 'pad(' + b.join(',') + ')',
            size: k === 'hero' ? 64 : 40,
            weight: 500,
          },
        ])
      ),
    };
    const profile = contentProfile(original, slots);
    const spec = composition(plan, slots, order, profile);
    const site = await buildPage(original, plan, undefined, null, false, spec);
    const html = reviewHtml(site);
    const screens = await inspectHtml(html, undefined, browser, 'page');
    for (const row of screens) {
      assert.deepEqual(row.issues, [], id + ' ' + row.width + ' ' + row.issues.join(','));
      assert(row.capture.maskVersion === 1 && !row.capture.unavailable);
      assert.deepEqual(row.capture.pieces.slice(1, -1), order);
    }
    await verifySource(reviewPage(site), html);
    const saved = structuredClone(plan);
    saved.sections.hero.layout = 'original';
    const body = composition(saved, slots, order, profile);
    assert(body.keepOpening);
    const retained = await buildPage(original, saved, undefined, null, true, body);
    const retainedHtml = reviewHtml(retained);
    assert.match(retainedHtml, /data-opening="true"/);
    await verifySource(reviewPage(retained), retainedHtml);
    if (id === 'katachi') {
      const page = await browser.newPage();
      try {
        await page.route('**/*', (route) => route.abort());
        await page.setContent(retainedHtml);
        for (const width of [320, 390, 600, 768, 820, 1024, 1440]) {
          await page.setViewportSize({width, height: width < 760 ? 844 : 900});
          const visibleAction = await page
            .locator('.designed-hero .designed-cta')
            .first()
            .evaluate((el) => el.getBoundingClientRect().bottom <= innerHeight);
          assert(visibleAction, 'Collection action below initial viewport at ' + width);
          await page.locator('.ir-plates label:nth-child(2) .ir-thumb').click({timeout: 4000});
          assert(await page.locator('.ir-plates label:nth-child(2) figure').isVisible());
          assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
          await page.locator('.ir-plates input:checked').press('ArrowLeft');
          assert(await page.locator('.ir-plates label:first-child figure').isVisible());
        }
      } finally {
        await page.close();
      }
    }
    console.log('PASS', id, order.join(' / '));
  }
} finally {
  await browser.close();
}
