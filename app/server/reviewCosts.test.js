import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewCosts,reviewCostLabel} from '../shared/reviewCosts.js';

test('local review cost is separate from internal credits and unrelated builds',()=>{
  assert.equal(reviewCostLabel({reviewer:'explore',cost:12}),'Local review · $0.00 fal');
  for (const reviewer of ['connected','fal',undefined]) assert.equal(reviewCosts({reviewer,cost:12}),null);
});
test('fal reports include all rounds and do not treat missing charges as free',()=>{
  const run={reviewer:'fal',modelCalls:[.01,.02,0].map(cost=>({usage:{cost}}))};
  assert.deepEqual(reviewCosts(run),{calls:3,reportedUSD:.03,unknown:0});
  run.modelCalls.push({status:'pending'},{status:'incomplete',usage:{cost:.00121}},{usage:{cost:null}});
  assert.equal(reviewCostLabel(run),'6 fal calls · $0.031210 reported · 2 unknown');
  assert.equal(reviewCostLabel({reviewer:'fal',visionCalls:1}),'1 fal call · Cost unknown');
});
