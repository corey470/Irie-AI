import test from 'node:test';
import assert from 'node:assert/strict';
import {previewCounts,recordReturn} from './freePreview.js';

test('report only counts new accounts and distinct completed website builds',()=>{
  const users=['one','two','tester','older'].map((id,i)=>({id,email:id+(i===2?'@example.invalid':'@example.org'),
    createdAt:i===3?'2026-12-14':'2026-12-16'}));
  const events=users.flatMap(({id:userId})=>[
    {kind:'signup',userId,detail:{entry:userId==='one'?'quick':'other'}},
    ...[1,2].map(()=>({kind:'build',userId,detail:{kind:userId==='two'?'agent':'both'}}))]);
  const projects=[{userId:'one',site:{},shareToken:true},{userId:'two',site:{example:true},shareToken:true}];
  let saves=0;
  for(const hours of [0,23,24,49])recordReturn(users[0],()=>saves++,Date.parse(users[0].createdAt)+3600000*hours);
  assert.equal(saves,1);
  const summary=previewCounts({users,events,projects},Date.parse('2026-12-16'));
  assert.deepEqual(summary.all,{signups:2,builtWebsite:1,activePreviewLink:1,reopenedWorkspaceAfter24h:1});
  assert.deepEqual(summary.startFree,{...summary.all,signups:1});
});
