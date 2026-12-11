import assert from 'node:assert/strict';
import test from 'node:test';
import { collectWebsiteSources, describeWebsitePage, sourceAttribution } from './websiteSources.js';

const origin = 'https://bookstore.example';
const page = (path, html) => describeWebsitePage(`<html><body>${html}</body></html>`, origin + path);

test('an events-based venue keeps its official visitor routes and original scenery', async () => {
  const home = page('/', `
    <title>Pine &amp; Paper</title>
    <a href="/catalog/">Bookstore</a><a href="/events/">Events</a>
    <a href="/directions">Map &amp; Directions</a><a href="/history/">Our Story</a>
    <a href="https://external.example/checkout">Order online</a>
    <div class="product"><img src="/shirt.jpg" width="1200" height="900" alt="Storefront T-shirt"></div>
    <footer><p>12 Pine Street<br>Newark, NJ 07102</p></footer>
  `);
  const sources = new Map([
    ['/catalog/', page('/catalog/', '<h1>Books we carry</h1>')],
    ['/events/', page('/events/', '<h1>Upcoming readings</h1>')],
    ['/directions', page('/directions/', '<h1>Map &amp; Directions</h1>')],
    ['/history/', page('/history/', '<a href="/tour/">Bookstore Tour</a>')],
    ['/tour/', page('/tour/', `<h1>Visit the shop</h1>
      <img src="/shop.jpg" width="1600" height="1000" alt="Inside the shop">
      <img src="/archive.jpg" width="1600" height="1000" alt="Original storefront circa 1954">
    `)],
  ]);
  const result = await collectWebsiteSources(home, async link => {
    const found = sources.get(new URL(link).pathname);
    assert.ok(found);
    return found;
  });
  assert.deepEqual(result.links.map(link => [link.action, link.verified, new URL(link.url).pathname]), [
    ['browse', true, '/catalog/'], ['events', true, '/events/'], ['visit', true, '/directions/'], ['tour', true, '/tour/'],
  ]);
  assert.equal(sourceAttribution('12 Pine Street Newark, NJ 07102', result.pages), origin + '/');
  assert.deepEqual(result.assets.map(a => a.content), ['place', 'archive', 'catalog']);
});
