import assert from 'node:assert/strict';
import test from 'node:test';
import { readDesignDirection, selectVisualDirection, visualDirections } from './designDirections.js';

test('DESIGN.md tokens are loaded and directions require supporting material', () => {
  const portfolio = visualDirections.find(direction => direction.id === 'portfolio');
  const editorial = visualDirections.find(direction => direction.id === 'editorial');
  assert.equal(portfolio.tokens.fontFamily, 'system');
  assert.equal(editorial.tokens.fontFamily, 'Georgia');
  assert.notEqual(portfolio.tokens.sectionSpacing, editorial.tokens.sectionSpacing);
  assert.equal(selectVisualDirection('portfolio', { portfolio: true }).id, 'portfolio');
  assert.equal(selectVisualDirection('portfolio', { booking: true }).id, 'service');
  assert.equal(selectVisualDirection('editorial', { venue: false }).id, 'studio');
  assert.throws(() => readDesignDirection('invalid', portfolio.markdown.replace('6.5vw', 'url(example)')), /Invalid DESIGN.md/);
});
