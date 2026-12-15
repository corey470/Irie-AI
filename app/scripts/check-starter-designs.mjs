// Run without accounts or API keys. Optional paths name existing preview folders.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {SITE_STARTERS, starterExample} from '../shared/websiteStudio.js';
import {createReviewBrowser, inspectHtml} from '../server/designReview.js';
import {curatedStarter} from '../server/curatedStarters.js';
import {improvePage} from '../server/pageDesign.js';
import {reviewHtml, reviewPage} from '../server/pageCapture.js';
import {verifySource} from '../server/verifySource.js';

const widths = [320, 390, 600, 768, 820, 1024, 1440];
const browser = await createReviewBrowser();
const root = process.argv[2];
const failures = [];
async function check(id) {
  const site = starterExample(id);
  let html;
  if (root) html = fs.readFileSync(path.join(root, id, 'preview.html'), 'utf8');
  else {
    const inspect = (s) => inspectHtml(reviewHtml(s), undefined, browser, 'page');
    const {candidate} = await improvePage(
      site,
      {reviewer: 'explore', component: 'page', keepOpening: false},
      {inspect}
    );
    html = reviewHtml(candidate);
    // Avoid including embedded assets in an assertion failure.
    assert(html === reviewHtml(curatedStarter(id)), id + ' selected a different option from the gallery');
    await verifySource(reviewPage(candidate), html);
  }
  const page = await browser.newPage({offline: true, javaScriptEnabled: false, reducedMotion: 'reduce'});
  const results = [];
  try {
    await page.route('**/*', (r) => r.abort());
    await page.setContent(html);
    for (const width of widths) {
      await page.setViewportSize({width, height: width < 760 ? 844 : 900});
      const result = await page.evaluate(async () => {
        window.scrollTo({top: 0, left: 0, behavior: 'instant'});
        const errors = [];
        for (const image of document.images) image.loading = 'eager';
        await Promise.all(
          [...document.images].map((i) => i.decode().catch(() => errors.push('image decode')))
        );
        await document.fonts.ready;
        if (document.documentElement.scrollWidth > innerWidth + 1) errors.push('horizontal overflow');
        for (const el of document.querySelectorAll('h1,h2,h3,p,li,summary,a,dt,dd,button')) {
          const r = el.getBoundingClientRect();
          if (!r.height || !r.width) continue;
          // Decorative chapter connectors in Open Road extend past the
          // heading box. Check real text rectangles independently.
          const range = document.createRange();
          range.selectNodeContents(el);
          if (
            r.left < -2 ||
            r.right > innerWidth + 2 ||
            [...range.getClientRects()].some((x) => x.width > 0 && (x.left < -2 || x.right > innerWidth + 2))
          )
            errors.push('bounds ' + el.tagName);
        }
        for (const link of document.querySelectorAll('a[href^="#"]'))
          if (!document.getElementById(link.hash.slice(1))) errors.push('missing anchor');
        const a = document.querySelector('.designed-hero .designed-cta');
        const box = a?.getBoundingClientRect();
        if (a) {
          if (box.bottom > innerHeight || box.height < 44) errors.push('action position');
          if (!a.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)))
            errors.push('obstructed action');
          const style = getComputedStyle(a);
          let surface = a.parentElement;
          while (surface && getComputedStyle(surface).backgroundColor === 'rgba(0, 0, 0, 0)')
            surface = surface.parentElement;
          if (
            surface &&
            style.backgroundColor === getComputedStyle(surface).backgroundColor &&
            (style.borderColor === style.backgroundColor ||
              style.borderColor === 'rgba(0, 0, 0, 0)' ||
              !parseFloat(style.borderWidth))
          )
            errors.push('button blends into panel');
        }
        const gallery = document.querySelector('.ir-plates label:nth-child(2)');
        if (gallery) {
          gallery.querySelector('.ir-thumb').click();
          if (!gallery.querySelector('input').checked || !gallery.querySelector('figure').offsetHeight)
            errors.push('gallery');
        }
        return {width: innerWidth, action: box?.bottom, errors: [...new Set(errors)]};
      });
      results.push(result);
    }
  } finally {
    await page.close();
  }
  if (root) fs.writeFileSync(path.join(root, id, 'widths.json'), JSON.stringify(results, null, 2));
  const issues = results.filter((r) => r.errors.length);
  assert.deepEqual(issues, [], JSON.stringify(issues));
}
try {
  for (const {id} of SITE_STARTERS) {
    try {
      await check(id);
      console.log('PASS', id);
    } catch (error) {
      failures.push(id);
      console.error('FAIL', id, error.message.slice(0, 320));
    }
  }
} finally {
  await browser.close();
}
assert.deepEqual(failures, []);
