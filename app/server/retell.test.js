import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {randomBytes,randomUUID} from 'node:crypto';

test('a new customer can save and reload a voice without leaking or replacing credentials on failure', async t => {
  const cwd = process.cwd();
  const scratch = mkdtempSync(join(tmpdir(),'retell-onboarding-'));
  process.env.IRIE_DATA_KEY = randomBytes(32).toString('base64');
  process.chdir(scratch);
  t.after(()=>{process.chdir(cwd);rmSync(scratch,{recursive:true,force:true});});
  const {saveVerifiedRetell,retellStatus,getRetellSettings,clearRetellSettings} = await import('./retell.js');
  const key = randomUUID();
  const rejected = randomUUID();
  t.mock.method(globalThis,'fetch',async (url,init)=>{
    if(init.headers.authorization!=='Bearer '+key) return Response.json({message:rejected},{status:401});
    if(new URL(url).pathname==='/list-voices') return Response.json([
      {voice_id:'first',voice_name:'One'},{voice_id:'chosen',voice_name:'Two'}
    ]);
    return Response.json({items:[],has_more:false});
  });
  assert.equal((await retellStatus('new')).connected,false);
  const first = await saveVerifiedRetell('new',{apiKey:key});
  assert.equal(first.voiceId,'');
  assert.equal(first.voices.length,2);
  assert(!JSON.stringify(first).includes(key));
  assert.equal((await saveVerifiedRetell('new',{voiceId:'chosen'})).voiceId,'chosen');
  assert.equal((await retellStatus('new')).voiceId,'chosen');
  assert.equal((await retellStatus('other')).connected,false);
  const bad = await saveVerifiedRetell('new',{apiKey:rejected});
  assert.equal(bad.connected,false);
  assert(!JSON.stringify(bad).includes(rejected));
  assert.equal((await saveVerifiedRetell('new',{voiceId:'unknown'})).connected,false);
  assert.equal(getRetellSettings('new').apiKey,key);
  assert.equal((await retellStatus('new')).voiceId,'chosen');
  clearRetellSettings('new');
  assert.equal((await retellStatus('new')).connected,false);
});
