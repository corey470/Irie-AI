import React,{useState} from 'react';
import {post} from '../lib/api.js';

export const stripeLabels={
  refund:'Refund payment',cancelNow:'Cancel immediately',cancelAtEnd:'Cancel at renewal',
  resumeRenewal:'Restore renewal',moveRenewal:'Change billing date'
};
const usd=n=>'$'+(n/100).toFixed(2);
const utc=ms=>new Date(ms).toISOString().slice(0,10);

export function StripePanel({row,mode,reload,expired}){
  const [snapshot,setSnapshot]=useState(null);
  const [form,setForm]=useState(null);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [error,setError]=useState('');
  const [review,setReview]=useState(false);
  const a=form?.action;
  const cents=/^\d+(\.\d{1,2})?$/.test(form?.amount)?Math.round(Number(form.amount)*100):0;
  const valid=form && form.reason.trim().length>=4 && (a!=='refund' || (cents>0 && cents<=form.payment.remaining)) &&
    (a!=='moveRenewal' || (form.date>=snapshot.minDate && form.date<=snapshot.maxDate));
  function start(action,payment){
    setForm({action,payment,reason:'',amount:payment?(payment.remaining/100).toFixed(2):'',date:''});
    setReview(false);setError('');setMessage('');
  }
  async function request(change=false){
    if(busy)return;
    setBusy(true);setError('');setMessage('');
    try {
      const payload=change?{action:a,reason:form.reason,revision:snapshot.revision,
        ...(a==='refund'?{payment:form.payment.key,amount:cents}:{}),
        ...(a==='moveRenewal'?{newDate:form.date}:{})}:{action:'inspect'};
      const result=await post('/api/admin/stripe',{member:row.id,...payload});
      if(change){
        setMessage(stripeLabels[a]+' · '+result.outcome+(a==='refund'?' · '+usd(cents):''));
        setSnapshot(null);setForm(null);reload();
      } else setSnapshot(result);
    } catch(e) {
      if(e.status===401)return expired();
      setSnapshot(null);setForm(null);setError(e.status?e.message:'Connection lost. Check Stripe and the audit log before retrying.');
      reload();
    } finally {setBusy(false);}
  }
  return <section className="adm-stripe">
    <h3>Stripe controls <span>{mode || 'Locked'}</span></h3>
    {!mode?<p>Refunds, subscription changes and billing dates are locked while owner billing is on hold.</p>:
    !row.access.billing.linked?<p>No linked Stripe customer.</p>:<>
      {error && <p role="alert">{error}</p>}
      {message && <p className="good" role="status">{message}</p>}
      {!form && <div className="adm-buttons"><button disabled={busy} onClick={()=>request()}>{busy?'Checking Stripe…':snapshot?'Refresh Stripe':'Review Stripe payments'}</button></div>}
      {snapshot && !form && <>
        <p>{snapshot.status==='none'?'No subscription':snapshot.status.replaceAll('_',' ')}
          {snapshot.end>0 && snapshot.canCancel && ' · '+(snapshot.scheduled?'Ends ':'Renews ')+utc(snapshot.end)+' UTC'}</p>
        {snapshot.canCancel && <div className="adm-buttons">
          {snapshot.minDate && <button onClick={()=>start('moveRenewal')}>Change billing date</button>}
          {!snapshot.scheduled && <button onClick={()=>start('cancelAtEnd')}>Cancel at renewal</button>}
          {snapshot.canResume && <button onClick={()=>start('resumeRenewal')}>Restore renewal</button>}
          <button className="danger" onClick={()=>start('cancelNow')}>Cancel immediately</button>
        </div>}
        <h4>Recent payments</h4>
        {snapshot.payments.length===0 && <p>No eligible payments found.</p>}
        {snapshot.payments.map(p=><div className="adm-charge" key={p.key}>
          <div><b>{p.type} · {usd(p.amount)}</b><small>{utc(p.at)} UTC · {usd(p.refunded)} refunded</small></div>
          {p.remaining>0?<button onClick={()=>start('refund',p)}>Refund up to {usd(p.remaining)}</button>:<small>Fully refunded</small>}
        </div>)}
      </>}
      {form && <form onSubmit={e=>{e.preventDefault();if(!valid || busy)return;if(!review)setReview(true);else request(true);}}>
        <b>{stripeLabels[a]} · {row.email}</b>
        {a==='refund' && <><p>{form.payment.type} · {utc(form.payment.at)} UTC · {usd(form.payment.remaining)} available. The subscription stays unchanged.</p>
          <label>Refund amount (USD)<input inputMode="decimal" value={form.amount} disabled={review} onChange={e=>setForm({...form,amount:e.target.value})}/></label></>}
        {a==='moveRenewal' && <><p>Current renewal {utc(snapshot.end)} UTC. Extra days are free. Stripe starts a trial with no proration. Paid AI access is not extended.</p>
          <label>New billing date (UTC)<input type="date" required min={snapshot.minDate} max={snapshot.maxDate} value={form.date} disabled={review} onChange={e=>setForm({...form,date:e.target.value})}/></label></>}
        {a==='cancelNow' && <p>Ends this subscription now. This cannot be undone. No automatic refund or final invoice. Separate access grants remain.</p>}
        {a==='cancelAtEnd' && <p>Ends the subscription on {utc(snapshot.end)} UTC. No refund will be issued.</p>}
        {a==='resumeRenewal' && <p>Removes scheduled cancellation. Automatic billing resumes on {utc(snapshot.end)} UTC.</p>}
        <label>Reason for Stripe action<input required minLength={4} maxLength={250} disabled={review} value={form.reason} onChange={e=>setForm({...form,reason:e.target.value})}/></label>
        {review && <p role="status">{mode} · {stripeLabels[a]} {a==='refund'?usd(cents):form.date}</p>}
        <div className="adm-buttons"><button disabled={busy} type="button" onClick={()=>review?setReview(false):setForm(null)}>Back</button>
          <button disabled={!valid || busy} className={review?'danger':'solid'}>{busy?'Submitting…':review?'Confirm '+mode.toLowerCase()+' change':'Review change'}</button></div>
      </form>}
    </>}
  </section>;
}
