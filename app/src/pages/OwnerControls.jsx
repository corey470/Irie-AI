import React,{useEffect,useRef,useState} from 'react';
import {StripePanel,stripeLabels} from './StripePanel.jsx';
import {post} from '../lib/api.js';
import {firstCustomerCampaign} from '../../shared/signupCampaign.js';

const date=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'});
export const stamp=ms=>ms?date.format(ms)+' ET':'—';
const money=(cents,currency)=>Number.isInteger(cents)&&currency==='usd'?'$'+(cents/100).toFixed(2):'—';
const title=s=>s?s[0].toUpperCase()+s.slice(1).replaceAll('_',' '):'—';
const commands={
  pauseSignup:['Pause signups','Stops new registrations. Existing members can still sign in.'],
  resumeSignup:['Resume signups','Anyone can register again.'],
  pauseBuilds:['Pause builds','Stops new website builds for everyone. Existing drafts stay editable. Work in progress can finish.'],
  resumeBuilds:['Resume builds','Members can start website builds again unless individually restricted.'],
  flag:['Flag for review','Adds this account to Needs review. Access stays the same.'],
  clear:['Clear flag','Removes the manual review flag. Payment issues stay visible.'],
  suspend:['Suspend account','Signs out all devices, blocks login and public sites, and permanently revokes preview links. Drafts are kept. Stripe subscriptions and charges are unchanged.'],
  restore:['Restore account','Allows sign-in again. Eligible published sites can return. Revoked links stay invalid.'],
  signOut:['Sign out all devices','Ends all current customer sessions. They can sign in again.'],
  blockShares:['Disable sharing','Permanently revokes existing preview links and prevents new ones.'],
  allowShares:['Allow sharing','The member can create fresh preview links. Old links stay invalid.'],
  blockBuilds:['Block builds','Prevents new website builds. The member can still edit saved drafts.'],
  allowBuilds:['Allow builds','Removes this member’s build restriction. System pauses still apply.'],
  credits:['Add build credits','Adds free template credits immediately. This does not charge the member or enable paid AI.',[10,25,50]],
  extend:['Extend membership','Adds site access after the later of today, paid access or the current extension. No change to Stripe renewal dates or paid AI. Beta restrictions still apply.',[7,30,90]],
  endExtension:['End extension','Ends complimentary access now. Paid access and billing stay unchanged.'],
};

export function Confirm({pending,close,done,expired}) {
  const {action,row,revision}=pending;
  const [label,info,choices]=commands[action];
  const [value,setValue]=useState(choices?.[0]);
  const [reason,setReason]=useState('');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const ref=useRef();
  useEffect(()=>{const d=ref.current;d.showModal();return ()=>d.close();},[]);
  async function submit(e){
    e.preventDefault();
    if(busy || error)return;
    setBusy(true);
    try {
      await post('/api/admin/change',{member:row?.id || null,action,revision,value,reason});
      done(label+' · '+(row?.email || 'All customers'));
    } catch(e) {
      if(e.status===401)return expired();
      setError(e.status?e.message:'Could not confirm the result. Refresh and check the audit log.');
      setBusy(false);
    }
  }
  return <dialog ref={ref} aria-labelledby="action-title" className="adm-confirm" onCancel={e=>{e.preventDefault();if(!busy)close();}}>
    <form onSubmit={submit}>
      <div className="adm-kicker">Confirm change</div>
      <h2 id="action-title">{label}</h2><b>{row?.email || 'All customers'}</b><p>{info}</p>
      {choices && <label>{action==='extend'?'Days to add':'Credits to add'}
        <select value={value} onChange={e=>setValue(Number(e.target.value))}>{choices.map(n=><option key={n}>{n}</option>)}</select>
      </label>}
      {action==='extend' && <p>{title(row.access.extendPlan)} through {stamp(Math.max(pending.asOf,row.access.billing.paidUntil,row.access.extension?.until || 0)+value*86400000)}</p>}
      <label>Reason for the audit log<input autoFocus required minLength={4} maxLength={250} value={reason} placeholder="Keep private details out" onChange={e=>setReason(e.target.value)}/></label>
      {error && <p role="alert">{error}</p>}
      <div className="adm-buttons"><button type="button" disabled={busy} onClick={close}>Cancel</button>
        <button className="solid" disabled={busy || !!error || reason.trim().length<4}>{busy?'Saving…':'Confirm '+label.toLowerCase()}</button></div>
    </form>
  </dialog>;
}

export function History({items}) {
  return items.length?<div className="adm-history">{items.map((item,i)=><article key={i}>
    <div><b>{commands[item.action]?.[0] || stripeLabels[item.action] || item.action}{item.days?' · '+item.days+' days':''}{item.credits?' · '+item.credits:''}</b>
    <small>{stamp(item.at)}</small></div>
    {item.stripeMode && <p>{item.stripeMode} · {item.outcome}{item.amount?' · '+money(item.amount,'usd'):''}{item.newDate?' · '+new Date(item.newDate).toISOString().slice(0,10)+' UTC':''}</p>}
    <p>{item.target} · {item.reason}</p>
    <small>By {item.actor}{item.until?' · Through '+stamp(item.until):''}{item.sessions!=null?' · Sessions ended '+item.sessions:''}{item.links!=null?' · Links revoked '+item.links:''}</small>
  </article>)}</div>:<p className="adm-note">No owner changes recorded yet.</p>;
}

function Control({action,onAction}) {
  return <button className={action==='suspend'?'danger':''} onClick={()=>onAction(action)}>{commands[action][0]}</button>;
}

export function SystemBar({system:s,onAction,showRules}) {
  return <div className="adm-card adm-system">
    {[['Signups',s.signupPaused,'Signup'],['Website builds',s.buildsPaused,'Builds']].map(([label,paused,key])=>
      <div key={key}><div><small>{label}</small><b className={paused?'warn':'good'}>{paused?'Paused':'Open'}</b></div>
        <Control onAction={onAction} action={(paused?'resume':'pause')+key}/></div>)}
    <div><div><small>Billing &amp; paid AI</small><b>{s.freeBeta?'On hold':'Plan rules apply'}</b></div>
      <button onClick={showRules}>Paywall rules</button></div>
  </div>;
}

export function Rules({system:s}){
  const rules=[
    ['New accounts',s.signupPaused?'Paused':'Open','New members start with 50 build credits.'],
    ['Website builds',s.buildsPaused?'Paused':'Credit balance','Motion settings set the cost. A first build uses 6, 10 or 18 credits. A rebuild uses 3, 5 or 9.'],
    ['Editing & previews','Included','Members can edit drafts. You can disable sharing or block new builds per member.'],
    ['Checkout & renewals',s.freeBeta?'Checkout locked':'Stripe', 'Only verified Stripe updates change payment status. Billing changes require separate Stripe controls.'],
    ['Publishing',s.freeBeta?'Locked':'Membership required','Starter allows 1 live site, Plus allows 5, and Pro has no site cap.'],
    ['Paid AI',s.freeBeta?'Locked':'Paid plan & budget','Free credits and membership extensions cannot activate paid generation.'],
    ['Extensions','Owner only','Extend a previously paid plan by 7, 30 or 90 days. Time runs from the latest access date or today. The beta hold takes priority.']
  ];
  return <section className="adm-card adm-rules">{rules.map(([name,state,description])=><div key={name}><b>{name}</b><span>{state}</span><p>{description}</p></div>)}</section>;
}

export function Member({row:r,system:s,onAction,close,reload,expired}) {
  const ref=useRef();
  useEffect(()=>{const d=ref.current;d.showModal();return ()=>d.close();},[]);
  const a=r.access,b=a.billing,i=b.invoice;
  const buttons=(...actions)=><div className="adm-buttons">{actions.filter(Boolean).map(key=><Control key={key} action={key} onAction={onAction}/>)}</div>;
  const facts=items=><dl className="adm-facts">{items.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
  return <dialog ref={ref} className="adm-member" aria-labelledby="member-title" onCancel={e=>{e.preventDefault();close();}}>
    <header><div><div className="adm-kicker">Member controls</div><h2 id="member-title">{r.name || r.email}</h2><small>{r.email}</small></div><button onClick={close}>Close</button></header>
    <section>
      <h3>Access <span className={a.suspended?'warn':'good'}>{a.suspended?'Suspended':'Active'}{a.flagged?' · Flagged':''}</span></h3>
      {facts([['Membership',s.freeBeta?'Free beta':title(a.plan)],['Build credits',a.credits],['New builds',a.suspended || s.buildsPaused || a.buildsBlocked?'Blocked':a.credits?'Credit balance applies':'Out of credits'],['Preview sharing',a.suspended || a.sharesBlocked?'Blocked':r.shares+' active links']])}
      {buttons(a.flagged?'clear':'flag',!a.suspended && 'signOut',a.suspended?'restore':'suspend')}
      {buttons(a.buildsBlocked?'allowBuilds':'blockBuilds',a.sharesBlocked?'allowShares':'blockShares',s.freeBeta && !a.suspended && 'credits')}
    </section>
    <section>
      <h3>Payment &amp; membership <span className={a.issue?'warn':''}>{a.payment}</span></h3>
      {facts([['Stripe subscription',b.status?title(b.status):b.paidUntil?'Recorded':'None recorded'],['Plan',[title(b.plan),b.interval].filter(Boolean).join(' · ')],
        ['Paid through',stamp(b.paidUntil)],['Extension through',stamp(a.extension?.until)],...(b.deferredUntil?[['Deferred until',stamp(b.deferredUntil)]]:[]),
        ...(i?[['Latest invoice',title(i.status)],['Paid / outstanding',money(i.paid,i.currency)+' / '+money(i.due,i.currency)],['Payment date',stamp(i.paidAt)]]:[]),
        ...(b.synced?[['Last Stripe update',stamp(b.synced)]]:[])])}
      {r.invoices.length>0 && <details><summary>Recent invoices</summary>{r.invoices.map((item,j)=><p key={j}>{stamp(item.at)} · {title(item.status)} · {money(item.paid,item.currency)} paid · {money(item.due,item.currency)} due</p>)}</details>}
      {r.creditOrders.length>0 && <details><summary>Recent credit purchases</summary>{r.creditOrders.map((o,j)=><p key={j}>{stamp(o.at)} · {o.credits} credits · {money(o.amount,'usd')} before tax · {o.reversed} credits reversed</p>)}</details>}
      {b.cancelAtEnd && <p>Cancellation scheduled at the end of paid access.</p>}
      <p>{s.freeBeta?'Checkout, publishing and paid AI are on hold. ':''}{a.extendPlan?'Extensions affect site access only. Stripe billing stays unchanged.':'Membership extensions require a previously paid plan.'}</p>
      {buttons(a.extendPlan && !a.suspended && 'extend',a.extension && 'endExtension')}
    </section>
    <StripePanel key={r.id} row={r} mode={s.stripeMode} reload={reload} expired={expired}/>
    <section><h3>Websites &amp; activity</h3>
      {r.sites.map((p,j)=><p key={j}>{p.name} · {p.status}</p>)}
      {facts([['Signed up',stamp(r.joined)],['Last visit',stamp(r.lastVisit)],['First website build',stamp(r.firstBuild)],['Latest build',stamp(r.lastBuild)],['First return after 24h',r.firstReturn?stamp(r.firstReturn):r.returned?'Date unavailable':'—'],['Workspace days',r.visitDays],['Signup path',r.campaign===firstCustomerCampaign.id?firstCustomerCampaign.label:r.quick?'Start free':'Other'],['Saved websites',r.drafts]])}
    </section>
    <section><h3>Recent owner actions</h3><History items={r.history}/></section>
  </dialog>;
}
