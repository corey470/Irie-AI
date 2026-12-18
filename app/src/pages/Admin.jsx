import React, {useEffect, useState} from 'react';
import {api,post} from '../lib/api.js';
import {Confirm,History,Member,Rules,SystemBar} from './OwnerControls.jsx';
import {firstCustomerCampaign} from '../../shared/signupCampaign.js';
import {Logo} from '../components/Ui.jsx';
import '../styles/admin.css';

const tz='America/New_York';
const dates=new Intl.DateTimeFormat('en-US',{timeZone:tz,month:'short',day:'numeric',year:'numeric'});
const times=new Intl.DateTimeFormat('en-US',{timeZone:tz,hour:'numeric',minute:'2-digit'});
const pct=(n,total)=>total?Math.round(n*100/total)+'%':'—';
const defaultView={days:0,filter:'all',sort:'new',page:1,search:'',campaign:''};
const groups=[['all','Everyone'],['review','Needs review'],['suspended','Suspended'],['waiting','No builds'],['built','Built'],['returned','Returned']];

function Header({exit}) {
  return <header className="adm-head">
    <div><Logo /><span className="adm-owner-badge">Owner</span></div>
    {exit ? <button onClick={exit}>Sign out</button> : <a href="/">Back to IRiE AI ↗</a>}
  </header>;
}

function Gate({open,notice}) {
  const [challenge,setChallenge]=useState(false);
  const [email,setEmail]=useState('');
  const [code,setCode]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState(notice);
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);setError('');
    try {
      if (challenge) {
        await post('/api/admin/verify',{code});
        setCode('');open();
      } else {
        await post('/api/admin/request',{email});
        setChallenge(true);
      }
    } catch(e) {
      if (e.status===401) {setChallenge(false);setCode('');}
      setError(e.message);
    } finally {setBusy(false);}
  }
  return <><Header/><form className="adm-card adm-gate" onSubmit={submit}>
    <div className="adm-kicker">Private dashboard</div>
    <h1>{challenge?'Check your inbox':'Owner sign-in'}</h1>
    <p>{challenge?'If the address matches the owner inbox, you’ll receive an eight-digit code. It expires in 10 minutes.':'Enter your owner email to receive a one-time code. Customer accounts cannot access this dashboard.'}</p>
    {challenge ? <label>Sign-in code<input key="code" autoFocus inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{8}" required maxLength={8} value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,''))}/></label>
      : <label>Owner email<input key="email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)}/></label>}
    {error && <p role="alert">{error}</p>}
    <button className="adm-primary" disabled={busy}>{busy?'Please wait…':challenge?'Open dashboard':'Send code'}</button>
    {challenge && <button type="button" disabled={busy} onClick={()=>{setChallenge(false);setError('');setCode('');}}>Use another email or request a new code</button>}
  </form></>;
}

function Summary({totals:t,filter,select}) {
  const cards=[
    ['all','Signups',t.accounts,'Unique accounts'],
    ['built','Built a website',t.built,t.accounts?pct(t.built,t.accounts)+' of signups':'No signups yet'],
    ['returned','Came back',t.returned,t.eligible?pct(t.returned,t.eligible)+' of '+t.eligible+' eligible':'No accounts 24h old'],
  ];
  return <div className="adm-metrics">
    {cards.map(([key,label,value,detail])=><button key={key} className={'adm-card adm-metric '+key}
      aria-pressed={filter===key} onClick={()=>select(key)}>
      <span>{label}</span><strong>{value.toLocaleString()}</strong><small>{detail}</small>
    </button>)}
  </div>;
}

function DateCell({at,label}) {
  return <div className="adm-date" data-label={label}>{at?<time dateTime={new Date(at).toISOString()}>{dates.format(at)}<small>{times.format(at)}</small></time>:'—'}</div>;
}

function Person({row:r,open,beta}) {
  const a=r.access;
  const initials=(r.name || r.email).split('@')[0].split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();
  const status=r.returned?'Returned':r.eligible?'No return yet':'Under 24h';
  return <li className="adm-person">
    <button className="adm-line" aria-haspopup="dialog" onClick={open}>
      <span className="adm-who"><span className="adm-avatar" aria-hidden="true">{initials}</span>
        <span><b>{r.name || r.email}</b><small>{r.email}</small></span></span>
      <span data-label="Access"><b className={a.suspended || a.flagged?'warn':''}>{a.suspended?'Suspended':a.flagged?'Flagged':beta?'Free beta':a.plan}</b><small>{a.buildsBlocked?'Builds blocked':a.sharesBlocked?'Sharing off':a.credits+' credits'}</small></span>
      <span data-label="Payment" className={a.issue?'warn':''}>{a.payment}{a.extension && <small>Extended</small>}</span>
      <span className="adm-built" data-label="Websites">{r.websites ? <span><b>{r.websites} {r.websites===1?'site':'sites'}</b><small>{r.builds} {r.builds===1?'build':'builds'}</small></span> : r.drafts?'Draft only':'No builds'}</span>
      <DateCell at={r.lastVisit} label="Last visit"/>
      <span className="adm-return" data-label="Return"><span className={r.returned?'yes':r.eligible?'no':'early'}>{status}</span></span>
      <span className="adm-more">Manage ›</span>
    </button>
  </li>;
}

export default function Admin() {
  const [auth,setAuth]=useState('loading');
  const [view,setView]=useState(defaultView);
  const [term,setTerm]=useState('');
  const [data,setData]=useState(null);
  const [revision,refresh]=useState(0);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [tab,setTab]=useState('Members');
  const [selected,select]=useState(null);
  const [pending,confirm]=useState(null);
  const [saved,setSaved]=useState('');
  const member=data?.rows.find(r=>r.id===selected);
  const act=(action,row=null)=>{setSaved('');confirm({action,row,revision:(row?.access || data.system).revision,asOf:data.asOf});};
  const change=patch=>setView(v=>({...v,page:1,...patch}));
  const reload=()=>refresh(i=>i+1);
  const lock=()=>{select(null);confirm(null);setSaved('');setTab('Members');setAuth('locked');setData(null);setView(defaultView);setTerm('');};
  useEffect(()=>{
    document.title='Owner dashboard · IRiE AI';
    const timer=setInterval(()=>{if(!document.hidden) reload();},60000);
    const hide=()=>{setData(null);select(null);confirm(null);setSaved('');};
    const restore=()=>{if (!document.hidden) reload();};
    window.addEventListener('pagehide',hide);
    document.addEventListener('visibilitychange',restore);
    window.addEventListener('pageshow',restore);
    return ()=>{clearInterval(timer);window.removeEventListener('pagehide',hide);document.removeEventListener('visibilitychange',restore);window.removeEventListener('pageshow',restore);};
  },[]);
  useEffect(()=>{
    const id=setTimeout(()=>setView(v=>v.search===term?v:{...v,search:term,page:1}),250);
    return ()=>clearTimeout(id);
  },[term]);
  useEffect(()=>{
    if (auth==='locked' || auth==='exiting') return;
    const controller=new AbortController();
    setBusy(true);
    api('/api/admin/report',{method:'POST',body:view,signal:controller.signal}).then(result=>{
      if (controller.signal.aborted) return;
      if(selected && !result.rows.some(row=>row.id===selected))select(null);
      setData(result);setError('');setAuth('open');
    }).catch(e=>{
      if (controller.signal.aborted) return;
      if (e.status===401) {setError(auth==='open'?'Your session expired. Sign in again.':'');lock();}
      else {setData(null);setError(e.message);}
    }).finally(()=>{if (!controller.signal.aborted) setBusy(false);});
    return ()=>controller.abort();
  },[view,revision,auth]);
  async function signOut(){
    setAuth('exiting');setData(null);setError('');
    try {await post('/api/admin/logout',{});lock();}
    catch {setAuth('open');setError('Sign-out failed. Check your connection and try again.');}
  }
  return <main className="adm"><div className="adm-wrap">
    {auth==='locked'?<Gate notice={error} open={()=>{setError('');setAuth('loading');}}/>:<>
      <Header exit={auth==='open'?signOut:null}/>
      {!data ? <div className="adm-gate" role="status">{error || 'Loading activity…'}{error && <button onClick={reload}>Retry</button>}</div> : <>
        <div className="adm-title"><div><div className="adm-kicker">{data.system.freeBeta?'Free beta':'Owner'}</div><h1>Member management</h1></div>
          <div className="adm-actions">
            {tab==='Members' && <select aria-label="Signup period"  value={view.days} onChange={e=>change({days:Number(e.target.value)})}>
              <option value={0}>All signups</option><option value={7}>Joined in last 7 days</option><option value={30}>Joined in last 30 days</option>
            </select>}
            {tab==='Members' && <select aria-label="Signup campaign" value={view.campaign} onChange={e=>change({campaign:e.target.value})}>
              <option value="">All campaigns</option><option value={firstCustomerCampaign.id}>{firstCustomerCampaign.label}</option>
            </select>}
            <button onClick={reload} disabled={busy}>{busy?'Updating…':'Refresh'}</button>
          </div>
        </div>
        <SystemBar system={data.system} onAction={act} showRules={()=>setTab('Paywall')}/>
        <nav className="adm-tabs">{['Members','Paywall','Audit log'].map(t=><button key={t} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t}</button>)}</nav>
        {saved && <div role="status" className="adm-saved">Saved · {saved}<button onClick={()=>setSaved('')}>Dismiss</button></div>}
        {tab==='Paywall'?<Rules system={data.system}/>:tab==='Audit log'?<section className="adm-card adm-log">
          <History items={data.history}/>
          {data.logPages>1 && <div className="adm-bottom">
            <button disabled={data.logPage===1} onClick={()=>change({logPage:data.logPage-1})}>Newer</button>
            {data.logPage} / {data.logPages}
            <button disabled={data.logPage===data.logPages} onClick={()=>change({logPage:data.logPage+1})}>Older</button></div>}
        </section>:<>
        <Summary totals={data.totals} filter={view.filter} select={filter=>change({filter})}/>
        <div className="adm-meta"><span>{view.filter==='test'?'Test accounts only · Excluded from normal signup totals':'Returns count from 24 hours after signup. Test accounts are excluded.'}</span><span>Updated {times.format(data.asOf)} ET · Every minute</span></div>
        <section aria-label="Customer list" className="adm-card adm-list" aria-busy={busy}>
          <div className="adm-toolbar">
            <div className="adm-filters">{groups.map(([key,label])=><button key={key} aria-pressed={view.filter===key} onClick={()=>change({filter:key})}>{label}</button>)}</div>
            <div className="adm-actions">
              <select aria-label="More filters" value={groups.some(([key])=>key===view.filter)?'':view.filter} onChange={e=>change({filter:e.target.value || 'all'})}>
                <option value="">More filters</option><option value="payment">Payment issues</option><option value="extended">Extensions</option><option value="test">Test accounts</option>
              </select>
              <input type="search" aria-label="Find a customer" placeholder="Search name or email" maxLength={254} value={term} onChange={e=>setTerm(e.target.value)}/>
              <select aria-label="Sort customers" value={view.sort} onChange={e=>change({sort:e.target.value})}>
                <option value="new">Newest first</option><option value="active">Recent activity</option><option value="websites">Most websites</option>
              </select>
            </div>
          </div>
          <div className="adm-line adm-labels" aria-hidden="true"><span>Customer</span><span>Access</span><span>Payment</span><span>Websites</span><span>Last visit</span><span>Return</span></div>
          {data.count ? <ul>{data.rows.map(r=><Person key={r.id} row={r} open={()=>{setSaved('');select(r.id);}} beta={data.system.freeBeta}/>)}</ul>:
            <div className="adm-empty">{data.totals.accounts || view.days || view.campaign || view.filter==='test' ? <><h2>No matching customers</h2><button onClick={()=>{setTerm('');setView(defaultView);}}>Show all signups</button></>:
              <><h2>No signups yet</h2><p>Select a member to manage access, preview links and build credits.</p><a href="/signup?quick=1">View signup page ↗</a></>}</div>}
          <div className="adm-bottom"><span role="status">{data.count} {data.count===1?'customer':'customers'} · Times in Eastern</span>
            {data.pages>1 && <div><button disabled={data.page<=1} onClick={()=>change({page:data.page-1})}>Previous</button>
              {data.page} / {data.pages}<button disabled={data.page>=data.pages} onClick={()=>change({page:data.page+1})}>Next</button></div>}
          </div>
        </section>
        <details className="adm-help"><summary>How activity is counted</summary>
          <p>Choose a signup period to follow those accounts through today. Only completed builds count. Rebuilds count toward builds only. Deleting a project keeps its build history. Template samples and unfinished drafts do not count.</p>
          <p>Visits include signup, sign-in, opening the workspace, starting a project, saving content and finishing a site. Visits are recorded to the minute. Public preview views don’t count. A dash means there is no recorded activity. Earlier visits may lack timestamps.</p>
        </details>
        </>}
        {member && <Member reload={reload} expired={lock} row={member} system={data.system} onAction={action=>act(action,member)} close={()=>select(null)}/>}
        {pending && <Confirm pending={pending} close={()=>confirm(null)} done={message=>{confirm(null);select(null);setSaved(message);reload();}} expired={()=>{setError('Your session expired. Sign in again.');lock();}}/>}
      </>}
    </>}
  </div></main>;
}
