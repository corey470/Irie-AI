// Local rehearsal only. No production mail, provider requests or customer data.
import {chromium} from 'playwright-core';
import {mkdtempSync,rmSync,symlinkSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {randomBytes,randomUUID} from 'node:crypto';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import net from 'node:net';

const root=mkdtempSync(join(tmpdir(),'irie-owner-'));
const cwd=process.cwd(),dist=resolve(process.env.IRIE_TEST_DIST || 'dist');
for(const key of Object.keys(process.env)) if(/^(IRIE_|STRIPE_|RESEND_|FAL_|LLM_)/.test(key)) delete process.env[key];
const owner='owner@example.invalid';
Object.assign(process.env,{IRIE_PUBLIC_ORIGIN:'https://example.invalid',IRIE_RECOVERY_FROM:'noreply@example.invalid',
  IRIE_ADMIN_EMAIL:owner,IRIE_LAUNCH_HOLD:'1',IRIE_FREE_BETA:'1',IRIE_HOSTED_PREVIEW:'1',RESEND_API_KEY:randomUUID(),
  IRIE_AI_BIND_HOST:'127.0.0.1',PORT:'0',IRIE_DATA_KEY:randomBytes(32).toString('base64')});
let browser,server,code;
const listen=net.Server.prototype.listen;
globalThis.fetch=async(url,init)=>{
  if(url!=='https://api.resend.com/emails') {process.exitCode=1;throw Error('Outbound request blocked');}
  const message=JSON.parse(init.body);
  assert.deepEqual(message.to,[owner]);
  code=message.text.match(/\b\d{8}\b/)[0];
  return {ok:true};
};
try{
  symlinkSync(dist,join(root,'dist'));process.chdir(root);
  net.Server.prototype.listen=function(...args){server=this;return listen.apply(this,args);};
  await import('../server/index.js');
  net.Server.prototype.listen=listen;
  if(!server.listening) await once(server,'listening');
  const url='http://127.0.0.1:'+server.address().port;
  const {db_,persistNow}=await import('../server/store.js');
  const db=db_();
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
  const page=await browser.newPage({viewport:{width:1366,height:950}});
  page.setDefaultTimeout(7000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.name));
  await page.route('**/*',async route=>{
    const u=new URL(route.request().url());
    if(u.origin!==process.env.IRIE_PUBLIC_ORIGIN)return route.abort();
    const response=await route.fetch({url:url+u.pathname+u.search,maxRedirects:0});
    return route.fulfill({response});
  });
  const shot=async name=>{
    await page.evaluate(()=>document.fonts.ready);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' horizontal overflow');
    if(process.env.QA) await page.screenshot({path:join(process.env.QA,'admin-'+name+'.png')});
  };
  const response=await page.goto(process.env.IRIE_PUBLIC_ORIGIN+'/admin');
  assert.match(response.headers()['cache-control'],/no-store/);
  await page.getByLabel('Owner email').waitFor();
  await shot('signin');
  await page.getByLabel('Owner email').fill(owner);
  await page.getByText('Send code').click();
  await page.getByLabel('Sign-in code').waitFor();
  await page.getByLabel('Sign-in code').fill(code);
  await page.getByText('Open dashboard').click();
  await page.getByRole('heading',{name:'No signups yet'}).waitFor();
  await shot('empty');
  // Exercise actual signup, build and return tracking in the temporary store.
  const customer=await browser.newContext();
  const call=async(path,data,method=data?'POST':'GET')=>{
    const r=await customer.request.fetch(url+'/api/'+path,{data,method});
    assert.equal(r.status(),200,path);
    return r.json();
  };
  const login={email:'sample@example.org',password:randomUUID()};
  const signed=await call('auth/signup',login);
  assert(!signed.user.workspaceActivity);
  const u=db.users[0];
  assert.equal(u.workspaceActivity.days,1);
  const {project}=await call('projects',{kind:'website',studio:{start:'bistro',manual:true}});
  const path='projects/'+project.id;
  const saved=await call(path+'/facts',{mode:'from-scratch',name:'Juniper Cafe',services:['Coffee'],updatedAt:project.updatedAt},'PATCH');
  await call(path+'/design-site',{model:'irie-template',animation:1,templatePhoto:true,updatedAt:saved.project.updatedAt});
  await call('auth/logout',{});
  u.createdAt=new Date(Date.now()-90000000).toISOString();
  await call('auth/login',login);
  assert(u.returnedToProjects);
  assert(!(await call('session')).user.workspaceActivity);
  await page.getByText('Refresh').click();
  await page.getByText(login.email,{exact:true}).waitFor();
  assert.equal(await page.locator('.adm-person .yes').count(),1);
  assert.equal(await page.locator('.adm-person .adm-built b').textContent(),'1 site');
  await customer.close();
  db.users=[];db.projects=[];db.sessions=[];db.events=[];

  const now=Date.now(),hours=n=>now-n*3600000;
  const names=['Maya Cole','Julian Park','Tessa Brooks','Nico Cruz','Avery Reed','Elena Ruiz','Rae James','Elliot Gray'];
  for(let i=0;i<25;i++){
    const name=names[i] || 'Example '+i;
    const id='fixture'+i;
    const email=name.replace(' ','.').toLowerCase()+'@example.org';
    const age=i<2 ? 3+i*10 : 24*i;
    const returned=i>=2 && i%3!==0;
    const time=hours(i?i:0.5);
    const workspaceActivity={days:returned?3:1,lastAt:returned?time:hours(age-0.25),firstReturnAt:returned?time:null};
    db.users.push({name,email,id,createdAt:new Date(hours(age)).toISOString(),workspaceActivity,returnedToProjects:returned});
    if(i%4===0)continue;
    db.projects.push({kind:'website',userId:id,site:{}});
    if(i%3===0) continue;
    for(let j=0;j<1+i%3;j++) db.events.push({userId:id,kind:'build',detail:{kind:'website',project:'site'+Math.floor(j/2)},at:new Date(hours(age-0.1)).toISOString()});
  }
  persistNow();
  await page.getByText('Refresh').click();
  await page.getByText('Maya Cole',{exact:true}).waitFor();
  await shot('people');
  await page.getByText('Next',{exact:true}).click();
  await page.getByText('Example 24',{exact:true}).waitFor();
  await page.getByText('Previous',{exact:true}).click();
  await page.getByText('Tessa Brooks',{exact:true}).click();
  await page.getByText('First website build').waitFor();
  await shot('detail');
  await page.getByLabel('Find a customer').fill('tessa.brooks');
  await page.getByText('1 customer · Times in Eastern').waitFor();
  assert.equal(await page.locator('.adm-person').count(),1);
  await page.setViewportSize({width:390,height:900});
  await shot('phone');
  await page.getByRole('button',{name:'No builds',exact:true}).click();
  await page.getByText('No matching customers').waitFor();
  await page.getByText('Show all signups').click();
  await page.getByText('Maya Cole',{exact:true}).waitFor();
  await page.getByLabel('Signup period').selectOption('7');
  await page.getByText('7 customers · Times in Eastern').waitFor();
  await page.getByRole('button',{name:'Returned',exact:true}).click();
  await page.getByText('3 customers · Times in Eastern').waitFor();
  await page.getByLabel('Sort customers').selectOption('websites');
  await page.reload();
  await page.getByText('Customer activity').waitFor();
  await page.getByRole('button',{name:'Sign out'}).click();
  await page.getByLabel('Owner email').waitFor();
  await page.reload();
  await page.getByLabel('Owner email').waitFor();
  assert.equal(errors.length,0);
  console.log('PASS isolated owner login, zero state, customer search, signup dates, returns, details, pagination, mobile, reload and sign-out');
} finally {
  net.Server.prototype.listen=listen;
  if(browser)await browser.close();
  if(server) await new Promise(done=>{server.close(done);server.closeAllConnections();});
  process.chdir(cwd);
  rmSync(root,{recursive:true,force:true});
}
