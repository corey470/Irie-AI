import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {randomBytes,randomUUID} from 'node:crypto';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

const dir = fs.mkdtempSync(join(tmpdir(),'irie-key-test-'));
const original = process.cwd();
const secret = () => randomBytes(32).toString('base64');
const active = secret();
function run(mode, key, prior, apply = false) {
  const args = [fileURLToPath(new URL('./migrateData.js',import.meta.url)),mode];
  if (apply) args.push('--apply');
  const result = spawnSync(process.execPath,args,{cwd:dir,encoding:'utf8',
    env:{IRIE_DATA_KEY:key,IRIE_PREVIOUS_DATA_KEY:prior}});
  return result.status === 0;
}

test('protected storage',async t=>{
  process.chdir(dir);
  process.env.IRIE_DATA_KEY=active;
  t.after(()=>{process.chdir(original); fs.rmSync(dir,{recursive:true,force:true});});
  const {readProtected,writeProtected,checkStorage}=await import('./protectedData.js');
  const llm=await import('./llm.js');
  const user='usr_fixture';
  const marker=randomUUID();
  const file='data/llm-settings.json';
  const fal='data/fal-connections/'+user+'.json';
  const records={
    [file]:{[user]:{provider:'openai',apiKey:marker}},
    'data/db.json':{users:[{id:user}],sessions:[],projects:[]},
    'data/tts-settings.json':{[user]:{apiKey:marker}},
    'data/retell-settings.json':{[user]:{apiKey:marker}},
    'data/calendar-settings.json':{[user]:{apiKey:marker}},
    'data/transportation-mia.json':{agentId:user,token:marker},
    'data/calendar-sandbox.json':{bookings:[{id:marker}]},
    ['data/calendar-sandbox-'+randomUUID()+'.json']:{bookings:[]},
    [fal]:{apiKey:marker},
  };
  fs.mkdirSync('data/fal-connections',{recursive:true});
  for(const [file,data] of Object.entries(records)) fs.writeFileSync(file,JSON.stringify(data));
  await t.test('refuses plaintext, dry runs, preflights all stores and resumes migration',()=>{
    assert.throws(()=>llm.setUserSettings(user,{model:'changed'}));
    assert(!run('verify',active));
    assert(run('migrate',active));
    fs.writeFileSync(fal,'{');
    assert(!run('migrate',active,undefined,true));
    assert.equal(fs.readFileSync(file,'utf8'),JSON.stringify(records[file]));
    fs.writeFileSync(fal,JSON.stringify(records[fal]));
    writeProtected(file,records[file]);
    assert(run('migrate',active,undefined,true));
    assert(run('verify',active));
    assert.equal(checkStorage({legacy:true,apply:true}).rewritten,0);
    for (const [file,expected] of Object.entries(records)) {
      assert.equal(fs.statSync(file).mode & 0o777,0o600);
      assert(!fs.readFileSync(file).includes(marker));
      assert.deepEqual(readProtected(file),expected);
    }
  });
  await t.test('fresh nonces and authenticated paths, tamper detection and invalid keys',()=>{
    const first=fs.readFileSync(file);
    writeProtected(file,records[file]);
    const raw=fs.readFileSync(file);
    assert(!raw.equals(first));
    for(const value of [undefined,'bad',secret()]) assert(!run('verify',value));
    for(const index of [0,5,17,raw.length-1]) {
      const broken=Buffer.from(raw);
      broken[index]^=1;
      fs.writeFileSync(file,broken);
      assert.throws(()=>llm.clearUserSettings(user));
      assert(fs.readFileSync(file).equals(broken));
    }
    fs.writeFileSync(file,raw);
    const other='data/fal-connections/second.json';
    fs.copyFileSync(fal,other);
    assert.throws(()=>checkStorage());
    fs.unlinkSync(other);
    fs.writeFileSync(file+'.tmp',marker);
    assert(!run('verify',active));
    fs.unlinkSync(file+'.tmp');
  });
  await t.test('rotates mixed generations, rejects old key and restores earlier backup',()=>{
    const before=fs.readFileSync(file);
    const next=secret();
    process.env.IRIE_DATA_KEY=next;
    writeProtected(fal,records[fal]);
    assert(!run('rotate',next,secret(),true));
    assert(run('rotate',next,active));
    assert(run('rotate',next,active,true));
    assert(run('verify',next));
    assert(!run('verify',active));
    for (const [f,value] of Object.entries(records)) assert.deepEqual(readProtected(f),value);
    fs.writeFileSync(file,before);
    process.env.IRIE_DATA_KEY=active;
    assert.equal(llm.getUserSettings(user).apiKey,marker);
    process.env.IRIE_DATA_KEY=next;
    assert(run('rotate',next,active,true));
  });
  await t.test('prevents key reuse across providers and suppresses reflected provider errors',async t=>{
    t.mock.method(globalThis,'fetch',async(url,opts)=>{
      if (new URL(url).hostname==='api.openai.com') {
        assert(opts.headers.authorization?.includes(marker));
        return Response.json({error:{message:marker}},{status:401});
      }
      assert(!JSON.stringify(opts).includes(marker));
      assert.equal(opts.redirect,'error');
      return Response.json({data:[]});
    });
    await llm.listModelsDetailed(user,{provider:'openrouter'});
    await llm.listModelsDetailed(user,{provider:'openai',baseUrl:'https://example.invalid'});
    await assert.rejects(llm.listModelsDetailed(user,{provider:'openai'}),e=>e.status===401&&!e.message.includes(marker));
    llm.setUserSettings(user,{provider:'openrouter'});
    assert(!llm.getUserSettings(user).apiKey);
    const {disconnectFal,falStatus}=await import('./fal.js');
    assert(falStatus(user).connected);
    disconnectFal(user);
    assert(!falStatus(user).connected);
    assert(!fs.existsSync(fal));
  });
  await t.test('restores a session after restart and enforces expiry on server',async()=>{
    // Provider modules now import the store before the migration fixture is written.
    const db=await import('./store.js?afterMigration');
    assert.equal(db.findUser(user).id,user);
    const token=db.createSession(user);
    db.persistNow();
    assert(!fs.readFileSync('data/db.json').includes(token));
    const restarted=await import('./store.js?restart');
    assert.equal(restarted.sessionUser(token).id,user);
    restarted.db_().sessions[0].createdAt-=db.sessionLifetime;
    assert.equal(restarted.sessionUser(token),null);
  });
});
