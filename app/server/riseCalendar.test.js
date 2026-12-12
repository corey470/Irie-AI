import assert from 'node:assert/strict';
import test from 'node:test';
import { exportSiteHtml } from '../shared/exportSite.js';
import { riseCalendarMarkup, withRiseCalendar } from '../shared/riseCalendar.js';
import { normaliseStudio, starterExample } from '../shared/websiteStudio.js';

test('Rise calendar remains optional and uses the selected site’s booking link', () => {
  const sample = starterExample('launch');
  const url = 'https://example.org/visit?service=consultation&ref=website';
  const draft = withRiseCalendar(sample, normaliseStudio({ riseCalendar: true, booking: url }));
  assert.equal(sample.riseCalendar, undefined);
  assert.equal(draft.riseCalendar.booking, url);
  assert.deepEqual(withRiseCalendar(draft, normaliseStudio({ riseCalendar: false })), sample);
  assert.equal(withRiseCalendar(sample, { riseCalendar: true, booking: 'javascript:alert(1)' }).riseCalendar.booking, '');
  const document = exportSiteHtml(draft);
  assert.match(document, /service=consultation&amp;ref=website/);
  assert.equal(document.match(/aria-label="Appointment calendar"/g)?.length, 1);
  assert.ok(document.indexOf('aria-label="Appointment calendar"') < document.lastIndexOf('<footer'));
  assert.match(document, /data-rise-nav/);
  assert.match(document, /board.addEventListener/);
  assert.doesNotMatch(riseCalendarMarkup({ hours: '<img src=x>' }), /<img/);
});
