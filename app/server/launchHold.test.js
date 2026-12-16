import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createServer} from 'node:net';

test('production hold serves the announcement and health only, leaving the signed webhook route in place',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'launch-hold-'));
  const listener=createServer().listen(0,'127.0.0.1');
  await once(listener,'listening');
  const {port}=listener.address();
  await new Promise(resolve=>listener.close(resolve));
  const child=spawn(process.execPath,[fileURLToPath(new URL('./index.js',import.meta.url))],{
    cwd:dir,env:{IRIE_DATA_KEY:randomBytes(32).toString('base64'),PATH:process.env.PATH,HOME:dir,IRIE_LAUNCH_HOLD:'1',IRIE_HOSTED_PREVIEW:'1',
      IRIE_AI_BIND_HOST:'127.0.0.1',PORT:String(port),IRIE_PUBLIC_ORIGIN:'https://billing.example.org',
      IRIE_STRIPE_SANDBOX_KEY:'fixture',STRIPE_WEBHOOK_SECRET:'fixture'},
    stdio:'ignore',
  });
  t.after(async()=>{
    if(child.exitCode===null && !child.signalCode) {
      const ended=once(child,'exit');
      child.kill();
      await ended;
    }
    rmSync(dir,{recursive:true,force:true});
  });
  const get=(path,method='GET')=>fetch('http://127.0.0.1:'+port+path,{method});
  let health;
  for(let i=0;i<100 && !health;i++){
    try {health=await get('/api/health');}catch{await new Promise(done=>setTimeout(done,75));}
  }
  assert.equal(health?.status,200);
  const page=await get('/');
  assert.match(page.headers.get('x-robots-tag'),/noindex/);
  assert.match(await page.text(),/Opening soon/);
  for(const path of ['/projects','/api/session','/api/billing','/index.html','/api/health/extra'])
    assert.equal((await get(path)).status,503);
  for(const path of ['/api/auth/signup','/api/plan','/api/auth/forgot'])
    assert.equal((await get(path,'POST')).status,503);
  assert.equal((await get('/api/billing/webhook','POST')).status,400);
});
