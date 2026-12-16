// npm run build first. No customer account, Stripe or email provider is used.
// --ollama asks the local Gemma model to answer the same question twice.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import net from 'node:net';
import {mkdtempSync,symlinkSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import {once} from 'node:events';

const run=mkdtempSync(join(tmpdir(),'irie-journey-'));
const original=process.cwd();
const dist=resolve(process.env.IRIE_TEST_DIST || 'dist');
const useModel=process.argv.includes('--ollama');
for (const key of Object.keys(process.env)) {
  if (/^(?:IRIE_|STRIPE_|LLM_|FAL_|RESEND_|OPENAI_|ANTHROPIC_)/.test(key)) delete process.env[key];
}
Object.assign(process.env,{IRIE_AI_BIND_HOST:'127.0.0.1',PORT:'0',IRIE_HOSTED_PREVIEW:'1',
  IRIE_PUBLIC_ORIGIN:'https://example.invalid',IRIE_RECOVERY_FROM:'noreply@example.invalid',RESEND_API_KEY:randomUUID(),
  STRIPE_PRICE_STARTER_MONTHLY:'fixture'});
if (useModel) Object.assign(process.env,{LLM_PROVIDER:'ollama',LLM_MODEL:'gemma3:4b',LLM_BASE_URL:'http://127.0.0.1:11434'});
const http=fetch;
let email,server,browser;
globalThis.fetch=async (url,init)=>{
  if (url==='https://api.resend.com/emails') {
    email=JSON.parse(init.body);
    return {ok:true};
  }
  if (useModel && new URL(url).origin==='http://127.0.0.1:11434') return http(url,init);
  throw Error('Unexpected provider during launch check');
};
const listen=net.Server.prototype.listen;
try {
  symlinkSync(dist,join(run,'dist'));
  process.chdir(run);
  net.Server.prototype.listen=function(...args){server=this;return listen.apply(this,args);};
  await import('../server/index.js');
  net.Server.prototype.listen=listen;
  if(!server.listening) await once(server,'listening');
  const origin='http://127.0.0.1:'+server.address().port;
  const store=await import('../server/store.js');
  const {applySubscription}=await import('../server/billing.js');
  const {editableSite}=await import('../shared/siteEdits.js');
  const {agentContext}=await import('../server/agent-context.js');
  const {publishedView}=await import('../server/publication.js');
  let cookie;
  const call=async(path,body,method=body?'POST':'GET',visitor=false)=>{
    const r=await http(origin+'/api/'+path,{method,headers:{'content-type':'application/json',...(!visitor && cookie?{cookie}:{})},
      body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(90000)});
    if(path==='auth/signup')cookie=r.headers.get('set-cookie').split(';')[0];
    if (r.headers.get('content-type')?.includes('event-stream')) {
      const events=(await r.text()).split('\n').filter(s=>s.startsWith('data: ')).map(s=>JSON.parse(s.slice(6)));
      return events.find(e=>e.type==='done')?.reply || '';
    }
    return {...await r.json(),status:r.status};
  };
  const address=randomUUID()+'@example.invalid';
  const sign=await call('auth/signup',{email:address,password:randomUUID()});
  assert.equal(sign.user.credits,50);
  assert.equal((await call('plan',{plan:'pro'})).status,503);
  const user=store.db_().users[0];
  const {project}=await call('projects',{kind:useModel?'both':'website',studio:{start:'bistro'}});
  const path='projects/'+project.id;
  async function build(name,services,hoursText){
    await call(path+'/facts',{name,mode:'from-scratch',services,description:'A neighborhood cafe.',city:'Austin',hoursText},'PATCH');
    const result=await call(path+'/design-site',{model:'irie-template',animation:1,templatePhoto:true});
    assert.equal(result.status,200);
    return result;
  }
  const first=await build('Juniper Junction',['Lemon pancakes','Fresh bread'],'Monday 8 am to 4 pm');
  assert.equal(first.credits,44);
  const changes=editableSite(first.project.site);
  changes.headline='Breakfast at Juniper Junction';
  const edit=await call(path+'/content',{updatedAt:first.project.updatedAt,changes},'PATCH');
  assert.equal(edit.status,200);
  const {share}=await call(path+'/share',{});
  assert.equal((await call('preview/'+share.token,null,'GET',true)).site.design.headline,changes.headline);
  await call(path+'/share',null,'DELETE');
  assert.equal((await call('preview/'+share.token,null,'GET',true)).status,404);
  const zip=await http(origin+'/api/'+path+'/export?format=zip',{headers:{cookie}});
  assert.equal(Buffer.from(await zip.arrayBuffer()).subarray(0,2).toString(),'PK');
  const slots=async()=>(await call(path+'/appointment-test')).slots;
  const start=(await slots())[0];
  assert.equal((await call(path+'/appointment-test',{start})).status,200);
  assert(!(await slots()).includes(start));
  assert.equal((await call(path+'/publish',{})).status,402);
  console.log('Passed signup, build, edits, sharing, ZIP, sandbox booking and free plan checks');

  user.billing={customer:'customer',live:false};
  const sub={id:'subscription',customer:'customer',livemode:false,status:'active',latest_invoice:{status:'paid',amount_paid:2000},
    items:{data:[{price:{id:'fixture',currency:'usd',unit_amount:2000,recurring:{interval:'month',interval_count:1}},
      quantity:1,current_period_start:Math.floor(Date.now()/1000)-10,current_period_end:Math.floor(Date.now()/1000)+600}]}};
  applySubscription(user,sub);
  applySubscription(user,sub);
  assert.equal(user.credits,444);
  const live=await call(path+'/publish',{});
  assert.equal(live.status,200);
  const slug='sites/'+live.project.slug;
  const read=()=>call(slug,null,'GET',true);
  const copy=(await call(path+'/duplicate',{})).project;
  assert.equal((await call('projects/'+copy.id+'/publish',{})).status,409);
  const second=await build('Cedar Counter',['Poppy rolls','Salads'],'Friday 9 am to 2 pm');
  assert.equal(second.credits,441);
  assert.equal((await read()).site.design.headline,changes.headline);
  const answer=async()=>call(slug+'/talk',{message:'Which days are you open and what food do you serve?'},'POST',true);
  if (useModel) {
    assert.match(agentContext(publishedView(store.siteBySlug(live.project.slug))).system,/Lemon pancakes/);
    assert.match(second.project.agent.greeting,/Cedar Counter/);
    const before=await answer();
    console.log('Published answer before republish',before.slice(0,190));
    assert.match(before,/monday/i);
    assert.match(before,/bread|pancake/i);
    assert.doesNotMatch(before,/salad|friday/i);
  }
  assert.equal((await call(path+'/publish',{})).status,200);
  assert.equal((await read()).site.design.headline,'Cedar Counter');
  if (useModel) {
    const after=await answer();
    console.log('Published answer after republish',after.slice(0,190));
    assert.match(after,/friday/i);
    assert.match(after,/poppy|salad/i);
    assert.doesNotMatch(after,/bread|monday/i);
  }
  applySubscription(user,{...sub,status:'canceled'});
  applySubscription(user,sub);
  assert.equal((await read()).status,404);
  assert.equal((await call(slug+'/talk',{message:'hello'},'POST',true)).status,404);
  console.log('Passed subscription fixture, publish, limit, republish and cancellation checks');

  browser=await chromium.launch({executablePath:process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
  const context=await browser.newContext({viewport:{width:390,height:844}});
  await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  await context.addCookies([{url:origin,name:cookie.split('=')[0],value:cookie.split('=')[1]}]);
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.name));
  page.setDefaultTimeout(9000);
  // Hold the first session check until we know all three plans are safe.
  let releaseSession;
  const sessionReady=new Promise(resolve=>{releaseSession=resolve;});
  await page.route('**/api/session',async route=>{
    await sessionReady;
    await route.continue();
  });
  try {
    await page.goto(origin+'/pricing');
    await page.getByText('Yearly',{exact:false}).first().click();
    for (const plan of ['Starter','Plus','Pro']) {
      const choice=page.getByText('Get '+plan,{exact:true});
      assert(await choice.isDisabled());
      assert.equal(await choice.getAttribute('href'),null);
    }
  } finally {releaseSession();}
  await page.getByRole('link',{name:'Get Starter'}).waitFor();
  await page.getByText('Get Starter',{exact:true}).click();
  await page.waitForURL('**/settings?plan=starter&interval=yearly#billing');
  await page.locator('#billing').getByText(/Billing is unavailable/).waitFor();
  assert.equal(await page.locator('#billing select').inputValue(),'yearly');
  await page.goto(origin+'/forgot-password');
  await page.locator('input[type=email]').fill(address);
  await page.locator('button[type=submit]').click();
  await page.getByText('Check your inbox.').waitFor();
  const fragment=email.text.split('/reset-password')[1].split('\n')[0];
  await page.goto(origin+'/reset-password'+fragment);
  const password=randomUUID();
  const inputs=page.locator('input[type=password]');
  await inputs.first().fill(password);
  await inputs.last().fill(password);
  assert(!page.url().includes('token'));
  await page.locator('button[type=submit]').click();
  await page.waitForURL('**/login');
  assert(!(await call('session')).user);
  assert.equal((await call('auth/login',{email:address,password})).status,200);
  assert.equal(errors.length,0);
  console.log('Passed phone pricing, recovery form, session revocation and login checks');
} finally {
  net.Server.prototype.listen=listen;
  if(browser) await browser.close();
  if(server) await new Promise(resolve=>server.close(resolve));
  process.chdir(original);
  rmSync(run,{recursive:true,force:true});
}
