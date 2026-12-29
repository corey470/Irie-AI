// npm run build first. No customer account, Stripe or email provider is used.
// --ollama asks the local Gemma model to answer the same question twice.
import {chromium} from 'playwright-core';
import {unzipSync} from 'fflate';
import assert from 'node:assert/strict';
import net from 'node:net';
import {mkdtempSync,readFileSync,symlinkSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {randomBytes,randomUUID} from 'node:crypto';
import {once} from 'node:events';

const run=mkdtempSync(join(tmpdir(),'irie-journey-'));
const original=process.cwd();
const dist=resolve(process.env.IRIE_TEST_DIST || 'dist');
const beta=process.argv.includes('--beta');
const v1=process.argv.includes('--v1');
const customerWorkspace=beta || v1;
const useModel=process.argv.includes('--ollama');
assert(!(beta && v1) && !(customerWorkspace && useModel));
for (const key of Object.keys(process.env)) {
  if (/^(?:IRIE_|STRIPE_|LLM_|FAL_|RESEND_|OPENAI_|ANTHROPIC_)/.test(key)) delete process.env[key];
}
Object.assign(process.env,{IRIE_DATA_KEY:randomBytes(32).toString('base64'),IRIE_AI_BIND_HOST:'127.0.0.1',PORT:'0',IRIE_HOSTED_PREVIEW:'1',
  IRIE_PUBLIC_ORIGIN:'https://example.invalid',IRIE_RECOVERY_FROM:'noreply@example.invalid',RESEND_API_KEY:randomUUID(),
  STRIPE_PRICE_STARTER_MONTHLY:'fixture'});
if (beta) {
  Object.assign(process.env,{IRIE_LAUNCH_HOLD:'1',IRIE_FREE_BETA:'1',IRIE_TRUST_PROXY:'1'});
}
if (v1) process.env.IRIE_V1_WORKSPACE='1';
if (useModel) Object.assign(process.env,{LLM_PROVIDER:'ollama',LLM_MODEL:'gemma3:4b',LLM_BASE_URL:'http://127.0.0.1:11434'});
const http=fetch;
let email,server,browser,syntheticKey;
const unexpectedOrigins=new Set();
globalThis.fetch=async (url,init)=>{
  if (url==='https://api.resend.com/emails') {
    email=JSON.parse(init.body);
    return {ok:true};
  }
  const {origin,pathname}=new URL(url);
  if (useModel && origin==='http://127.0.0.1:11434') return http(url,init);
  if (syntheticKey && origin==='https://openrouter.ai' && !init?.method &&
      ['/api/v1/models','/api/v1/endpoints/zdr'].includes(pathname)) return Response.json({data:[]});
  if (syntheticKey && origin==='https://api.retellai.com' && init?.headers?.authorization===`Bearer ${syntheticKey}`) {
    if (init.method==='GET' && pathname==='/list-voices') return Response.json([]);
    if (init.method==='POST' && ['/v2/list-agents','/v2/list-phone-numbers'].includes(pathname))
      return Response.json({items:[],has_more:false});
  }
  unexpectedOrigins.add(origin);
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
  const {takeMiaMessage}=await import('../server/miaMessages.js');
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
  const limits={daily:2,monthly:4,falPerCall:25,falMonthly:75};
  if (beta) {
    const canonical=await http(origin+'/signup',{headers:{'x-forwarded-host':'irie-ai.coreysteward.com'},redirect:'manual'});
    assert.equal(canonical.headers.get('location'),'https://ai.irielaunch.com/signup');
    const {requireAI}=await import('../server/aiBudget.js');
    user.billing={plan:'pro',subscription:'fixture',live:false,paidUntil:Date.now()+60000};
    user.aiBudget={limits};
    assert.throws(()=>requireAI(user.id),{code:'ai_plan'});
    for (const plan of ['starter','credits','portal']) assert.equal((await call('plan',{plan})).status,503);
    for (const route of ['billing','fal/models','keys/saved','retell/status']) assert.equal((await call(route)).status,503);
    assert.equal((await call('fal/connection',{},'PUT')).status,503);
    assert.equal((await call('ai-budget',limits,'PUT')).status,503);
    assert.equal((await call(path+'/mia/share-demo',{})).status,503);
    assert.equal((await call('projects',{kind:'agent'})).status,503);
    assert.equal((await call(path+'/deploy',{})).status,503);
    assert.equal((await call('session')).user.plan,'free');
    delete user.billing;
    delete user.aiBudget;
  } else assert.equal((await call('ai-budget',limits,'PUT')).status,402);
  for(const endpoint of ['llm/test','templates/design','tts/speak',path+'/media',path+'/research',path+'/talk',
    path+'/design-site',path+'/redesign','operator/businesses/example/research']) {
    const result=await call(endpoint,{model:'fal:fixture',component:'page',reviewer:'fal'});
    assert.equal(result.code,beta?'free_beta':'ai_plan',endpoint);
    assert.equal(result.status,beta?503:402);
  }
  if (!beta) assert.equal((await call('ai-budget')).usage.requests,0);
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
  assert.equal((await call(path+'/publish',{})).status,beta?503:402);
  if (beta) {
    const rehearsal={name:'June',role:'assistant',tone:'Warm',business:'Studio',services:'MCO from $150 for New Smyrna Beach pickups',note:'Private rehearsal only'};
    const standalone=await call('projects',{kind:'agent',rehearsal});
    const agentPath='projects/'+standalone.project.id;
    assert.equal((await call(agentPath+'/share',{})).status,503);
    const consent={includeDemo:true,updatedAt:standalone.project.updatedAt};
    assert.equal((await call(agentPath+'/share',{...consent,updatedAt:'stale'})).status,409);
    const approved=await call(agentPath+'/share',consent);
    assert.equal(approved.status,200);
    const sample=await call('preview/'+approved.share.token,null,'GET',true);
    assert.equal(sample.demo.name,'June');
    assert.equal(sample.demo.note,undefined);
    assert.equal(sample.agent,null);
    assert(!JSON.stringify(sample).includes('Private rehearsal only'));
    await call(agentPath+'/share',null,'DELETE');
    assert.equal((await call('preview/'+approved.share.token,null,'GET',true)).status,404);
    assert.equal((await call(agentPath+'/rehearsal',{rehearsal,updatedAt:'stale'},'PATCH')).status,409);
    assert.equal((await call(agentPath+'/rehearsal',{rehearsal},'PATCH',true)).status,401);
    const attached=await call(path+'/web-agent',{sourceId:standalone.project.id});
    assert.equal(attached.project.kind,'both');
    const draft=await call(path+'/draft');
    assert.equal(draft.rehearsal.business,'Juniper Junction');
    assert.equal(draft.rehearsal.name,'June');
    assert.equal(draft.rehearsal.note,'');
    assert.equal(attached.project.business.name,'Juniper Junction');
    assert.equal(attached.project.linkedAgent.business,undefined);
    assert.equal(attached.project.linkedAgent.id,standalone.project.id);
    assert.equal((await call(agentPath,null,'DELETE')).status,409);
    assert.equal((await call(path+'/rehearsal',{rehearsal,updatedAt:attached.project.updatedAt},'PATCH')).status,409);
    const reviewed = await call(path+'/share');
    const callsPath=path+'/call-rehearsal';
    const agentCalls=agentPath+'/call-rehearsal';
    assert.equal((await call(agentCalls,{})).status,403);
    assert.equal((await call(callsPath,null,'GET',true)).status,401);
    const renamed={...rehearsal,business:'Juniper Junction',name:'Mia',role:'receptionist',appointments:'book-and-cancel',transferTarget:'Front desk',takeMessages:true};
    const updatedAgent=await call(agentPath+'/rehearsal',{rehearsal:renamed,updatedAt:standalone.project.updatedAt},'PATCH');
    assert.equal(updatedAgent.status,200);
    assert.equal(updatedAgent.project.linkedWebsites[0].id,project.id);
    const linkedDraft=await call(path+'/draft');
    assert.equal(linkedDraft.rehearsal.name,'Mia');
    assert.equal(linkedDraft.rehearsal.services,renamed.services);
    assert.equal(linkedDraft.rehearsal.note,'');
    assert.equal((await call(path)).project.linkedAgent.business.services[0],renamed.services);
    assert.equal(linkedDraft.rehearsal.appointments,'book-and-cancel');
    assert.equal(linkedDraft.rehearsal.business,'Juniper Junction');
    assert.equal(linkedDraft.rehearsal.transferTarget,'Front desk');
    assert.equal(linkedDraft.rehearsal.takeMessages,true);
    const callTest=async()=> (await call(callsPath,{})).call;
    const transfer=(id,outcome)=>call(callsPath,{id,action:'transfer',outcome},'PATCH');
    const leaveMessage=(id,callback)=>call(callsPath,{id,action:'message',message:{
      name:'Test visitor',callback,text:'Please call about the private rehearsal quote.',
    }},'PATCH');
    const firstCall=await callTest();
    assert.equal((await callTest()).id,firstCall.id);
    const other=store.createUser({name:'Other',email:randomUUID()+'@example.invalid',password:randomUUID()});
    const ownCookie=cookie;
    cookie=ownCookie.split('=')[0]+'='+store.createSession(other.id);
    assert.equal((await call(callsPath)).status,404);
    assert.equal((await call(callsPath,{id:firstCall.id,action:'end'},'PATCH')).status,404);
    cookie=ownCookie;
    assert.equal((await call(callsPath,{id:firstCall.id},'DELETE')).status,409);
    assert.equal((await transfer(firstCall.id,'answered')).call.outcome,'transferred');
    assert.equal((await leaveMessage(firstCall.id,'+1 202 555 0107')).status,409);
    const missed=await callTest();
    assert.equal((await transfer(missed.id,'no-answer')).call.endedAt,null);
    assert.equal((await leaveMessage(missed.id,'invalid')).status,400);
    const message=await leaveMessage(missed.id,'+1 202 555 0107');
    assert.equal(message.call.outcome,'message-taken');
    assert.equal((await leaveMessage(missed.id,'+1 202 555 0107')).status,409);
    const inbox=await call(agentCalls);
    assert.equal(inbox.calls.length,2);
    const record=inbox.calls.find(row=>row.id===missed.id);
    assert.equal(record.transfer.outcome,'no-answer');
    assert.equal(record.projectId,project.id);
    assert.match(record.message.text,/private rehearsal quote/);
    assert(!JSON.stringify((await call(path+'/draft'))).includes(record.message.text));
    assert.equal((await call(path+'/share',{includeDemo:true,updatedAt:reviewed.updatedAt})).status,409);
    const testCalendar=path+'/appointment-test';
    const { slots }=await call(testCalendar);
    const booking=await call(testCalendar,{start:slots[0]});
    assert.equal(booking.status,200);
    assert.equal((await call(testCalendar,{id:booking.booking.id},'DELETE')).status,200);
    assert((await call(testCalendar)).slots.includes(slots[0]));
    const refreshed=await call(path);
    const snapshot=await call(path+'/share',{includeDemo:true,updatedAt:refreshed.project.updatedAt});
    assert.equal(snapshot.status,200);
    const disabled=await call(agentPath+'/rehearsal',{rehearsal:{...renamed,appointments:'off',transferTarget:'',takeMessages:false},updatedAt:updatedAgent.project.updatedAt},'PATCH');
    assert.equal(disabled.status,200);
    assert.equal((await call(testCalendar)).status,403);
    const savedDemo=await call('preview/'+snapshot.share.token,null,'GET',true);
    assert.equal(savedDemo.demo.appointments,'book-and-cancel');
    assert.equal(savedDemo.demo.note,undefined);
    assert.equal(savedDemo.demo.transferTarget,undefined);
    assert.equal(savedDemo.demo.takeMessages,undefined);
    assert(!JSON.stringify(savedDemo).includes(record.message.text));
    const blocked=await callTest();
    assert.equal((await transfer(blocked.id,'no-answer')).status,403);
    assert.equal((await leaveMessage(blocked.id,'+1 202 555 0107')).status,403);
    assert.equal((await call(callsPath,{id:blocked.id,action:'end'},'PATCH')).call.outcome,'completed');
    assert.equal((await call(agentCalls,{id:missed.id},'DELETE')).status,200);
    assert(!(await call(callsPath)).calls.some(row=>row.id===missed.id));
    await call(path+'/share',null,'DELETE');
    const current=await call(path);
    const unlinked=await call(path+'/web-agent',{unlink:true,updatedAt:current.project.updatedAt});
    assert.equal(unlinked.project.linkedAgent,null);
    assert.equal(unlinked.project.rehearsal.appointments,'off');
    const link=await call(path+'/share',{});
    const guest=await call('preview/'+link.share.token,null,'GET',true);
    assert(!guest.agent && !guest.rehearsal && !guest.voiceDemo && !guest.demo);
    assert.equal((await call(path+'/share',{includeDemo:true,updatedAt:attached.project.updatedAt})).status,409);
    await call(path+'/share',null,'DELETE');
    assert.equal((await call('session')).user.credits,44);
  }
  console.log('Passed signup, build, edits, sharing, ZIP, sandbox booking and free plan checks');

  if (!beta) {
    user.billing={customer:'customer',live:false};
    const sub={id:'subscription',customer:'customer',livemode:false,status:'active',latest_invoice:{status:'paid',amount_paid:2000},
      items:{data:[{price:{id:'fixture',currency:'usd',unit_amount:2000,recurring:{interval:'month',interval_count:1}},
        quantity:1,current_period_start:Math.floor(Date.now()/1000)-10,current_period_end:Math.floor(Date.now()/1000)+600}]}};
    applySubscription(user,sub);
    applySubscription(user,sub);
    assert.equal(user.credits,444);
    assert.equal((await call('llm/test',{})).code,'ai_off');
    assert.equal((await call('ai-budget',{...limits,daily:11},'PUT')).status,400);
    assert.deepEqual((await call('ai-budget',limits,'PUT')).limits,limits);
    if(useModel) {
      const {setUserSettings}=await import('../server/llm.js');
      setUserSettings(user.id,{provider:'ollama',baseUrl:'http://127.0.0.1:11434',model:'gemma3:4b',enabled:true});
    }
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
    // The selected layout can feature a service in its headline.
    const republished=await read();
    assert.match(second.project.site.design.headline,/Cedar Counter|Poppy rolls/);
    assert.equal(republished.site.design.headline,second.project.site.design.headline);
    assert.match(JSON.stringify(republished.site),/Cedar Counter/);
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

  }
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
  const context=await browser.newContext({viewport:{width:390,height:844}});
  await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  await context.addCookies([{url:origin,name:cookie.split('=')[0],value:cookie.split('=')[1]}]);
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.name));
  page.setDefaultTimeout(9000);
  // New visitors can build without entering payment or provider credentials.
  for (const width of [390,1440]) {
    const fresh=await browser.newContext({viewport:{width,height:900}});
    const external=[];
    await fresh.route('**/*',route=>{
      const url=new URL(route.request().url());
      if (url.origin===origin && !url.pathname.includes('/api/plan') && !url.pathname.includes('/api/fal')) return route.continue();
      external.push(url.hostname);return route.abort();
    });
    const visit=await fresh.newPage();
    visit.setDefaultTimeout(10000);
    visit.on('pageerror',e=>errors.push(e.name));
    await visit.goto(origin+'/');
    const shot=async name=>{
      await visit.evaluate(()=>document.fonts.ready);
      if(process.env.QA) await visit.screenshot({path:join(process.env.QA,name+width+'.png')});
      assert(await visit.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' overflow');
    };
    const begin=customerWorkspace?visit.getByRole('button',{name:'Start project'}):visit.locator('.home-actions').getByRole('link',{name:'Build my talking website'});
    await begin.waitFor();
    await shot('home');
    if(customerWorkspace) {
      const gallery=visit.locator('.home-gallery');
      await gallery.scrollIntoViewIfNeeded();
      await gallery.getByRole('button',{name:'Agents',exact:true}).press('Enter');
      await gallery.locator('audio').waitFor({state:'attached'});
      assert.equal(await gallery.locator('option').count(),8);
      await gallery.locator('audio').evaluate(a=>a.play().then(()=>a.pause()));
      await shot('gallery');
      await gallery.getByRole('button',{name:'Talking websites'}).click();
      await gallery.locator('select').selectOption('bistro');
      assert.equal(await gallery.locator('option').count(),23);
      await gallery.frameLocator('iframe').locator('h1').first().waitFor();
      assert.match(await gallery.getByText('Build with Mia',{exact:false}).getAttribute('href'),/kind=both&start=bistro/);
      await shot('layouts');
    }
    if(customerWorkspace) await visit.getByLabel('Describe your business').fill('We serve fresh pancakes.');
    await begin.click();
    await visit.waitForURL(customerWorkspace?'**/signup?kind=both&quick=1&idea=*':'**/signup?quick=1&kind=both');
    const customer=randomUUID()+'@example.invalid';
    const password=randomUUID();
    await visit.locator('input[autocomplete=name]').fill('Demo Customer');
    await visit.locator('input[type=email]').fill(customer);
    await visit.locator('input[type=password]').fill(password);
    await visit.getByRole('button',{name:'Create account'}).click();
    await visit.waitForURL(customerWorkspace?'**/projects/new?kind=both&quick=1&idea=*':'**/projects/new?kind=both&quick=1');
    if(customerWorkspace) assert.equal(await visit.getByLabel('What do you offer?').inputValue(),'We serve fresh pancakes.');
    const selector=visit.getByLabel('Website layout');
    assert.equal(await selector.locator('option').count(),24);
    await selector.selectOption('bistro');
    await visit.getByLabel('Next layout').click();
    assert.notEqual(await selector.inputValue(),'bistro');
    await visit.getByLabel('Previous layout').click();
    assert.equal(await selector.inputValue(),'bistro');
    await visit.getByLabel('Business name').fill('Juniper Grill');
    await visit.getByLabel('What do you offer?').fill('A neighborhood bistro serving smash burgers, hand-cut fries and shakes for weekend brunch.');
    assert.deepEqual(await visit.locator('.first-offers li').allTextContents(),['smash burgers','hand-cut fries','shakes']);
    await visit.getByRole('button',{name:'Edit list'}).click();
    await visit.getByLabel(/Offerings · one per line/).fill('Smash burgers: two patties\nHand-cut fries\nVanilla shakes');
    const matches=visit.locator('.first-photos img');
    assert.deepEqual(await matches.evaluateAll(items=>items.map(i=>i.getAttribute('src')).slice(0,4)),
      ['/site-images/bistro/hero.webp','/site-images/bistro/1.webp','/library/sliders.webp','/library/shake.webp']);
    await visit.getByLabel('City (optional)').fill('Orlando');
    await visit.frameLocator('.first-frame iframe').locator('h1').first().waitFor();
    await visit.getByText('Brand colors and direction',{exact:true}).click();
    await visit.getByLabel('Primary color',{exact:true}).fill('#763151');
    await visit.getByLabel('Supporting color',{exact:true}).fill('#F1E4DA');
    await visit.getByLabel('Visual brief',{exact:true}).fill('Private studio styling reference');
    await visit.getByText('Brand colors and direction',{exact:true}).click();
    await shot('first');
    const result=visit.waitForResponse(r=>r.url().endsWith('/design-site'),{timeout:45000});
    await visit.getByRole('button',{name:'Build my preview'}).click();
    const built=await result;
    assert.equal(built.status(),200);
    const {project,credits}=await built.json();
    assert.equal(project.name,'Juniper Grill');
    assert.equal(credits,44);
    assert.equal(project.site.generation.model,'Template layout');
    assert.equal(project.site.design.brandBoard.primary,'#763151');
    assert.equal(project.site.design.brandBoard.secondary,'#f1e4da');
    assert.equal(project.site.design.headline,'Weekend brunch');
    assert.deepEqual(project.site.design.serviceDetails[0],{name:'Smash burgers',detail:'two patties'});
    assert.equal(project.site.design.serviceDetails[2].name,'Vanilla shakes');
    assert(project.site.sections.some(s=>s.type==='gallery' && s.photos.length));
    assert(project.site.sections.some(s=>s.type==='showcase' && s.mode==='spread'));
    await visit.waitForURL('**/projects/'+project.id+'?view=preview');
    await visit.frameLocator('.website-builder-frame iframe').first().getByText('Juniper Grill',{exact:false}).first().waitFor();
    await shot('editor');
    await visit.reload();
    await visit.frameLocator('.website-builder-frame iframe').first().getByText('Juniper Grill',{exact:false}).first().waitFor();
    const owner=store.findUserByEmail(customer);
    assert.equal(owner.plan,'free');
    assert(store.db_().events.some(e=>e.userId===owner.id && e.kind==='signup' && e.detail.entry==='quick'));
    assert(!owner.billing);
    assert.equal(store.db_().projects.filter(x=>x.userId===owner.id).length,1);
    assert(!external.some(host=>/fal\.|stripe\./.test(host)));
    if (customerWorkspace) {
      assert.equal(project.kind,'both');
      const preview=visit.frameLocator('.website-builder-frame iframe').first();
      // Observe native playback in the actual builder iframe, including detached Audio objects.
      await preview.locator('body').evaluate(()=>{
        window.miaGreetings=[];
        const play=HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play=function(...args){
          if (this instanceof HTMLAudioElement) window.miaGreetings.push(this);
          return play.apply(this,args);
        };
      });
      await preview.getByRole('button',{name:'Try Mia'}).click();
      await preview.getByRole('button',{name:'Mute Mia',exact:true}).waitFor();
      await preview.locator('body').evaluate(async()=>{
        const [clip]=window.miaGreetings;
        if(window.miaGreetings.length!==1 || !clip.src.includes('/audio/hero/mia.mp3'))
          throw Error('Expected one Mia greeting on first tap');
        if(!clip.currentTime) await new Promise((resolve,reject)=>{
          const timer=setTimeout(()=>reject(Error('The greeting did not play')),3500);
          clip.addEventListener('timeupdate',()=>{clearTimeout(timer);resolve()},{once:true});
        });
        if(!(clip.currentTime>0))throw Error('Mia’s greeting did not advance');
      });
      await preview.getByRole('button',{name:'Services',exact:true}).click();
      await preview.locator('.agent-log').getByText(/Vanilla shakes/).waitFor();
      assert(await preview.locator('body').evaluate(()=>window.miaGreetings.length===1 && window.miaGreetings[0].paused));
      await shot('talk');
      if(width===390)await visit.getByRole('button',{name:'Builder',exact:true}).click();
      await visit.getByLabel('Message the builder').fill('Change the headline to Brunch by the bay');
      await visit.getByLabel('Send message').click();
      await visit.getByText('Apply edit',{exact:true}).waitFor();
      await shot('chat');
      await visit.getByText('Apply edit',{exact:true}).click();
      await preview.getByText('Brunch by the bay',{exact:false}).first().waitFor();
      await visit.reload();
      await preview.getByText('Brunch by the bay',{exact:false}).first().waitFor();
      await visit.locator('.agent-open').click();
      await visit.getByLabel('Agent name').fill('June');
      await visit.getByLabel('What should visitors know?').fill('Private note for testing');
      await visit.getByRole('button',{name:'Save agent'}).click();
      await visit.getByText('Saved to this draft').waitFor();
      await visit.reload();
      await visit.getByLabel('Agent name').waitFor();
      assert.equal(await visit.getByLabel('Agent name').inputValue(),'June');
      const inbox=visit.getByRole('region',{name:'Mia message inbox'});
      await inbox.getByRole('button',{name:'Open inbox'}).click();
      await inbox.getByText('No messages yet.').waitFor();
      const savedProject=store.projectById(project.id);
      const messageSession={miaMessages:{record:{id:randomUUID()},pending:new Map(),test:true}};
      const practiceMessage='Please call me about a menu for eight.';
      const caller={call_type:'web_call',transcript_object:[{role:'user',content:'I want to leave a message.'}]};
      const sendMessage=(action,args)=>takeMiaMessage(savedProject,messageSession,action,caller,args);
      const queued=sendMessage('prepare_staff_message',{name:'Taylor QA',callback:'taylor@example.invalid',message:practiceMessage});
      assert.equal(queued.status,'awaiting_confirmation');
      const confirmation={confirmation_id:queued.confirmation_id,confirmed:true};
      assert.equal(sendMessage('save_staff_message',confirmation).status,'confirmation_required');
      caller.transcript_object.push({role:'user',content:'Yes, please save it.'});
      assert.equal(sendMessage('save_staff_message',confirmation).status,'saved');
      await inbox.getByRole('button',{name:'Refresh messages'}).click();
      await inbox.getByText('Taylor QA · Private test',{exact:true}).waitFor();
      await inbox.getByText(practiceMessage,{exact:true}).waitFor();
      await inbox.scrollIntoViewIfNeeded();
      await shot('inbox');
      await inbox.getByRole('button',{name:'Remove message'}).click();
      await inbox.getByRole('button',{name:'Delete message'}).click();
      await inbox.getByText('No messages yet.').waitFor();
      assert.deepEqual(savedProject.miaMessages,[]);
      await visit.getByRole('link',{name:'Back to website'}).click();
      await preview.getByRole('button',{name:'Try June'}).waitFor();
      if(beta) assert.equal(await visit.getByRole('button',{name:/^Publish(?: website)?$/}).count(),0);
      const demoLink=async({standalone=false,agentName='June',service=/Vanilla shakes/,evidence='sharedSite',privateText='Private note for testing'}={})=>{
        await visit.getByRole('button',{name:standalone?'Share agent demo':'Share & export',exact:true}).click();
        const consent=visit.getByRole('checkbox',{name:/Include a scripted demo/});
        await consent.waitFor();
        assert(!await consent.isChecked());
        await consent.check();
        await visit.getByRole('button',{name:'Get preview link'}).click();
        const link=await visit.getByLabel('Preview link').inputValue();
        assert.equal(new URL(link).origin,origin);
        const publicContext=await browser.newContext({viewport:{width,height:900}});
        try{
          await publicContext.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
          const viewer=await publicContext.newPage();
          viewer.setDefaultTimeout(11000);
          const endpoint=link.replace('/preview/','/api/preview/');
          const response=await publicContext.request.get(endpoint);
          const data=await response.json();
          assert(!data.agent && !data.voiceDemo && !data.rehearsal && data.demo);
          assert(!JSON.stringify(data).includes(privateText));
          await viewer.goto(link);
          if(!standalone)await viewer.getByRole('button',{name:'Try '+agentName}).click();
          await viewer.getByRole('button',{name:'Services',exact:true}).click();
          await viewer.locator('.agent-log').getByText(service).waitFor();
          await viewer.getByRole('button',{name:'Book a visit'}).click();
          await viewer.getByRole('button',{name:'Tuesday at 10 AM'}).click();
          await viewer.getByText(/No appointment was made/).waitFor();
          assert(await viewer.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
          if(process.env.QA)await viewer.screenshot({path:join(process.env.QA,evidence+width+'.png')});
          await visit.getByRole('button',{name:'Stop sharing'}).click();
          await visit.getByRole('button',{name:'Get preview link'}).waitFor();
          assert.equal((await publicContext.request.get(endpoint)).status(),404);
          await visit.getByRole('dialog').getByRole('button',{name:'Close',exact:true}).click();
        }finally{await publicContext.close()}
      };
      await demoLink();
      await visit.locator('.ws-open-settings').click();
      await visit.getByText('Content',{exact:true}).first().waitFor();
      await visit.goto(origin+'/projects');
      await visit.locator('.ws-home').getByText('Juniper Grill',{exact:false}).first().waitFor();
      await visit.getByText('Agent templates · Mia voice samples',{exact:true}).waitFor();
      await shot('projects');
      await visit.getByRole('button',{name:'Use the Salon booking template'}).click();
      await visit.getByLabel('Business name').fill('Blue Salon');
      await visit.getByText('Use sample services').click();
      await visit.getByLabel('Hours',{exact:true}).fill('Monday to Friday');
      await visit.getByText('Create agent',{exact:true}).click();
      await visit.waitForURL(/projects\/prj_/);
      await visit.getByRole('button',{name:'Hours',exact:true}).click();
      await visit.locator('.agent-log').getByText('Monday to Friday').waitFor();
      await shot('agent');
      await visit.getByText('Book a visit',{exact:true}).click();
      await visit.getByText('See test times',{exact:true}).click();
      await visit.getByText('Confirm test appointment',{exact:true}).click();
      await visit.getByText(/Test appointment confirmed/).waitFor();
      await demoLink({standalone:true,service:/Haircuts/,evidence:'sharedAgent'});
      const sourceAgentUrl=visit.url();
      const sourceAgentId=new URL(sourceAgentUrl).pathname.split('/').at(-1);
      await visit.getByText('Build a site from this agent',{exact:true}).click();
      assert.equal(await visit.getByLabel('Business name').inputValue(),'Blue Salon');
      assert.equal(await visit.getByLabel('Hours (optional)').inputValue(),'Monday to Friday');
      assert.equal(await visit.getByLabel('Project type').inputValue(),'both');
      await shot('handoff');
      const [linkedBuild]=await Promise.all([
        visit.waitForResponse(r=>r.url().endsWith('/design-site') && r.request().method()==='POST',{timeout:60000}),
        visit.getByRole('button',{name:'Build my preview'}).click(),
      ]);
      assert.equal(linkedBuild.status(),200);
      const {project:linkedSite}=await linkedBuild.json();
      assert.equal(linkedSite.linkedAgent.id,sourceAgentId);
      await visit.waitForURL('**/projects/'+linkedSite.id+'?view=preview');
      const linkedSiteUrl=visit.url();
      await visit.frameLocator('.website-builder-frame iframe').first().getByRole('button',{name:'Try Mia'}).waitFor();

      // A source edit must reach the website without rebuilding it or exposing internal notes.
      await visit.goto(sourceAgentUrl);
      await visit.getByRole('heading',{name:'Linked websites'}).waitFor();
      assert.equal(new URL(await visit.locator('.agent-links').getByRole('link',{name:'Blue Salon',exact:true}).getAttribute('href'),origin).pathname,
        '/projects/'+linkedSite.id);
      const privateNote='Private client handoff note';
      await visit.getByLabel('Agent name').fill('Robin');
      await visit.getByLabel('Hours',{exact:true}).fill('Sunday 10 to 3');
      await visit.getByLabel('What should visitors know?').fill(privateNote);
      await visit.getByRole('button',{name:'Save agent'}).click();
      await visit.getByText('Saved to this draft').waitFor();
      await visit.goto(linkedSiteUrl);
      const linkedPreview=visit.frameLocator('.website-builder-frame iframe').first();
      await linkedPreview.getByRole('button',{name:'Try Robin'}).click();
      await linkedPreview.getByRole('button',{name:'Hours',exact:true}).click();
      await linkedPreview.locator('.agent-log').getByText('Sunday 10 to 3').waitFor();
      await shot('linkedAgent');

      // Test a fresh login rather than relying on the previous page or an open iframe.
      await fresh.clearCookies();
      await visit.goto(linkedSiteUrl);
      await visit.waitForURL(url=>url.pathname==='/login' && url.searchParams.get('project')===linkedSite.id &&
        url.searchParams.get('view')==='preview');
      await visit.locator('input[type=email]').fill(customer);
      await visit.locator('input[type=password]').fill(password);
      await visit.getByRole('button',{name:'Log in'}).click();
      await visit.waitForURL(linkedSiteUrl);
      await linkedPreview.getByRole('button',{name:'Try Robin'}).waitFor();
      await visit.getByRole('button',{name:'Share & export',exact:true}).click();
      const websiteShare=visit.getByRole('dialog');
      assert(!await websiteShare.getByRole('checkbox',{name:/Include a scripted demo/}).isChecked());
      await websiteShare.getByRole('button',{name:'Get preview link'}).click();
      await websiteShare.getByText(/Website only/).waitFor();
      const websiteLink=await websiteShare.getByLabel('Preview link').inputValue();
      const anonymousPreview=await browser.newContext();
      try {
        const address=websiteLink.replace('/preview/','/api/preview/');
        const response=await anonymousPreview.request.get(address);
        assert.equal(response.status(),200);
        const page=await response.json();
        assert(page.site && !page.demo && !page.agent);
        await websiteShare.getByRole('button',{name:'Stop sharing'}).click();
        await websiteShare.getByRole('button',{name:'Get preview link'}).waitFor();
        assert.equal((await anonymousPreview.request.get(address)).status(),404);
      } finally {await anonymousPreview.close();}
      await websiteShare.getByRole('button',{name:'Close',exact:true}).click();
      await demoLink({agentName:'Robin',service:/Haircuts/,evidence:'linkedClient',privateText:privateNote});
      await visit.getByRole('button',{name:'Share & export',exact:true}).click();
      const dialog=visit.getByRole('dialog');
      const download=visit.waitForEvent('download');
      await dialog.getByRole('link',{name:'Download website ZIP',exact:true}).click();
      const files=unzipSync(readFileSync(await (await download).path()));
      const exportPath=await dialog.getByRole('link',{name:'Download HTML',exact:true}).getAttribute('href');
      const html=await fresh.request.get(origin+exportPath);
      assert.equal(html.status(),200);
      assert.deepEqual(Buffer.from(files['index.html']),await html.body());
      assert.match(Buffer.from(files['index.html']).toString(),/Blue Salon/);
      assert.doesNotMatch(Buffer.from(files['index.html']).toString(),/Private client handoff note|Internal office hours/);
      const outsider=await browser.newContext();
      try {
        assert.equal((await outsider.request.get(origin+exportPath)).status(),401);
        const account=await outsider.request.post(origin+'/api/auth/signup',{data:{
          email:randomUUID()+'@example.invalid',password:randomUUID(),
        }});
        assert.equal(account.status(),200);
        for (const endpoint of [exportPath,
          '/api/projects/'+linkedSite.id+'/draft',
          '/api/projects/'+linkedSite.id+'/share',
          '/api/projects/'+sourceAgentId,
        ]) assert.equal((await outsider.request.get(origin+endpoint)).status(),404);
      } finally {await outsider.close();}
      await dialog.getByRole('button',{name:'Close',exact:true}).click();
      if (v1) {
        const publish=async () => {
          await visit.getByRole('button',{name:'Publish website',exact:true}).click();
          const review=visit.getByRole('dialog',{name:'Review website publication'});
          const posted=visit.waitForResponse(r=>r.url().endsWith('/api/projects/'+linkedSite.id+'/publish'));
          await review.getByRole('button',{name:'Publish website pages',exact:true}).click();
          const response=await posted;
          assert.deepEqual(response.request().postDataJSON(),{mode:'website'});
          return response;
        };
        assert.equal((await publish()).status(),402);
        owner.billing={live:false,plan:'starter',subscription:'local-fixture',paidUntil:Date.now()+60000};
        await visit.reload();
        const published=await publish();
        assert.equal(published.status(),200);
        const {url,project:publicProject}=await published.json();
        assert.equal(publicProject.publishedKind,'website');
        assert.equal(new URL(url).origin,origin);
        assert.equal(new URL(url).pathname,'/s/'+publicProject.slug);
        const publicSite=await browser.newContext({viewport:{width,height:900}});
        try {
          await publicSite.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
          const visitor=await publicSite.newPage();
          const publicPath=origin+'/api/sites/'+publicProject.slug;
          const visitorResponse=await publicSite.request.get(publicPath);
          assert.equal(visitorResponse.status(),200);
          const visitorData=await visitorResponse.json();
          assert.equal(visitorData.agent,null);
          assert.equal(visitorData.project.kind,'website');
          await visitor.goto(url);
          await visitor.getByText('Blue Salon',{exact:false}).first().waitFor();
          assert.equal(await visitor.getByRole('button',{name:/Talk to|Try Robin/}).count(),0);
          assert.equal((await publicSite.request.post(publicPath+'/talk',{data:{message:'Hello'}})).status(),404);
          if(process.env.QA)await visitor.screenshot({path:join(process.env.QA,'publishedWebsite'+width+'.png')});
          assert.equal((await fresh.request.post(origin+'/api/projects/'+linkedSite.id+'/unpublish',{data:{}})).status(),200);
          assert.equal((await publicSite.request.get(publicPath)).status(),404);
        } finally {
          delete owner.billing;
          await publicSite.close();
        }
      }
      await visit.goto(origin+'/projects/new?kind=assistant');
      assert.equal(await visit.getByLabel('Role',{exact:true}).inputValue(),'assistant');
      assert.equal(await visit.getByText('Book a visit',{exact:true}).count(),0);
      assert.equal(owner.credits,38);
      assert.equal(external.length,0);
      if (beta) {
        await visit.goto(origin+'/projects/keys');
        await visit.getByText('Models and media',{exact:true}).waitFor();
        assert.equal(await visit.locator('input').count(),0);
        await visit.goto(origin+'/pricing');
        await visit.getByText('What you can build').waitFor();
        assert.equal(await visit.getByText('Get Starter').count(),0);
      }
      await visit.goto(origin+'/templates');
      await visit.locator('.irie-layout-card').first().waitFor();
      assert.equal(await visit.locator('.irie-layout-card').count(),23);
      await visit.getByRole('button',{name:'Agents',exact:true}).click();
      assert.equal(await visit.locator('.agent-template').count(),8);
      await visit.getByRole('button',{name:'Websites',exact:true}).click();
      const actions=visit.locator('.irie-layout-card a.studio-primary');
      assert.equal(await actions.count(),23);
      const unreadable=await actions.evaluateAll(links=>{
        const luminance=rgb=>rgb.match(/[0-9]+/g).slice(0,3).reduce((sum,value,i)=>{
          const c=Number(value)/255;
          return sum+[.2126,.7152,.0722][i]*(c<=.04045 ? c/12.92 : ((c+.055)/1.055)**2.4);
        },0);
        return links.filter(link=>{
          const style=getComputedStyle(link);
          const a=luminance(style.color), b=luminance(style.backgroundColor);
          return !link.innerText.trim() || (Math.max(a,b)+.05)/(Math.min(a,b)+.05)<4.5;
        }).map(link=>link.textContent);
      });
      assert.deepEqual(unreadable,[], 'Low contrast template actions at '+width);
      await actions.first().click();
      assert.equal(await visit.getByLabel('Project type').inputValue(),'website');
      await visit.getByLabel('Website layout').waitFor();
      await fresh.close();
      console.log('Passed '+(beta?'held':'V1')+' signup, linked agent and site, private handoff, ZIP, saved projects and gallery at',width);
      continue;
    }
    await visit.goto(origin+'/settings#ai-budget');
    const budget=visit.locator('#ai-budget');
    await budget.getByText('Choose a paid plan').waitFor();
    assert.equal(await budget.locator('input').count(),0);
    owner.billing={live:false,plan:'starter',subscription:'fixture',paidUntil:Date.now()+60000};
    await visit.reload();
    await budget.locator('input[name=daily]').waitFor();
    for (const [name,value] of Object.entries({daily:'4',monthly:'30',falPerCall:'0.25',falMonthly:'2'}))
      await budget.locator('[name='+name+']').fill(value);
    await budget.getByText('Save limits').click();
    await budget.getByText('Limits saved.').waitFor();
    await visit.reload();
    await budget.getByText('Turn off AI').waitFor();
    assert.equal(await budget.locator('input[name=falMonthly]').inputValue(),'2.00');
    await budget.scrollIntoViewIfNeeded();
    await shot('budget');
    await budget.getByText('Turn off AI').click();
    await budget.getByText('Limits saved.').waitFor();
    assert.equal(owner.aiBudget.limits.daily,0);
    assert(!owner.aiBudget.usage.requests);
    await fresh.close();
    console.log('Passed first free signup, template, draft and reload at',width);
  }
  if (!beta) {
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
    // Exercise the real checkout form with a stubbed destination. Never send a customer to Stripe here.
    await page.route('**/api/billing',route=>route.fulfill({json:{enabled:true,live:false,prices:{starter:['yearly'],plus:[],pro:[]}}}));
    let submitted;
    await page.route('**/api/plan',route=>{
      submitted=route.request().postDataJSON();
      return route.fulfill({status:400,json:{error:'Review test'}});
    });
    await page.reload();
    await page.getByRole('button',{name:'Choose Starter'}).click();
    const form=page.locator('#billing form');
    assert((await form.innerText()).includes('$192.00 per year'));
    await form.locator('[name=street]').fill('400 S Orange Ave');
    await form.locator('[name=city]').fill('Orlando');
    await form.locator('[name=state]').selectOption('FL');
    await form.locator('[name=zip]').fill('32801');
    await form.locator('[name=location]').check();
    await form.getByText('Continue to Stripe').click();
    assert.equal(submitted,undefined);
    await form.locator('[name=consent]').check();
    await form.getByText('Continue to Stripe').click();
    await page.getByText('Review test',{exact:true}).waitFor();
    assert.equal(submitted.amount,19200);
    assert.equal(submitted.address.country,'US');
    assert.equal(submitted.interval,'yearly');
    assert(submitted.consent && submitted.confirmLocation);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    console.log('Passed mobile yearly checkout, amount, location and unchecked consent checks');
    for (const width of [390,1440]) {
      await page.setViewportSize({width,height:900});
      for (const path of ['privacy','terms','usage','integrations','pricing']) {
        await page.goto(origin+'/'+path);
        await page.locator('h1').first().waitFor();
        const body=await page.locator('body').innerText();
        assert(!/Google Sheets|Firecrawl|Vercel Analytics|referral credits|15\+ instant/i.test(body));
        if (['terms','privacy'].includes(path)) assert(body.includes('Corey Steward') && !body.includes('Nassau County'));
        if (['terms','usage','pricing'].includes(path)) assert(body.includes('50 U.S. states') && body.includes('Manage subscription in Stripe'));
        if (path==='privacy') {
          for (const text of ['Retell','Cal.com','OpenRouter','20 per project','seven days','encrypted recovery backups','irieai@irielaunch.com']) assert(body.includes(text));
          assert(await page.locator('article a[href="mailto:irieai@irielaunch.com"]').count());
        }
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),path+' overflow '+width);
      }
    }
    console.log('Passed phone and desktop privacy, terms, usage, integrations and pricing checks');
    await page.setViewportSize({width:390,height:844});
    const marker=syntheticKey=randomUUID();
    const {writeProtected}=await import('../server/protectedData.js');
    for (const [id,provider] of [['llm','openai'],['retell','retell'],['tts','elevenlabs'],['calendar','calcom']]) {
      writeProtected('data/'+id+'-settings.json',{[user.id]:{provider,apiKey:marker,enabled:false}});
    }
    writeProtected('data/fal-connections/'+user.id+'.json',{apiKey:marker});
    assert.equal((await call('keys/saved',null,'GET',true)).status,401);
    const flags=await call('keys/saved');
    assert.deepEqual(flags,{llm:true,retell:true,tts:true,calendar:true,status:200});
    page.on('dialog',d=>d.accept());
    await page.goto(origin+'/projects/keys');
    for(const name of ['Remove model key','Remove Retell key','Remove speech key','Remove Cal.com key','Disconnect fal']) {
      const button=page.getByRole('button',{name,exact:true});
      await button.click();
      await button.waitFor({state:'detached'});
    }
    assert.deepEqual(await call('keys/saved'),{llm:false,retell:false,tts:false,calendar:false,status:200});
    assert.equal((await call('fal/connection')).connected,false);
    console.log('Passed removal of all five synthetic provider keys from the phone workspace');
  }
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
  assert.deepEqual([...unexpectedOrigins],[], 'Unexpected outbound request origins');
  console.log('Passed recovery form, session revocation and login checks');
} finally {
  net.Server.prototype.listen=listen;
  if(browser) await browser.close();
  if(server) await new Promise(resolve=>server.close(resolve));
  process.chdir(original);
  rmSync(run,{recursive:true,force:true});
}
