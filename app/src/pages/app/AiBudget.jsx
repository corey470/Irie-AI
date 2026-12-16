import React, {useEffect, useState} from 'react';
import {api} from '../../lib/api.js';

const fields = [
  ['daily','Requests per day'], ['monthly','Requests per month'],
  ['falPerCall','fal per request ($)'], ['falMonthly','fal per month ($)']
];
const usd = cents => '$'+(cents/100).toFixed(2);
const display = (key, amount) => key.startsWith('fal') ? (amount/100).toFixed(2) : String(amount);
const format = limits => Object.fromEntries(fields.map(([key])=>[key,display(key,limits[key])]));

export default function AiBudget({plan}) {
  const [state,setState] = useState(null);
  const [values,setValues] = useState({});
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  const [notice,setNotice] = useState('');
  useEffect(()=>{
    let active=true;
    setState(null);
    api('/api/ai-budget').then(data=>{
      if (!active) return;
      setState(data);
      setValues(format(data.limits));
      if (location.hash==='#ai-budget') requestAnimationFrame(()=>document.getElementById('ai-budget')?.scrollIntoView());
    }).catch(e=>{if(active) setError(e.message);});
    return ()=>{active=false;};
  },[plan]);
  async function save(disable) {
    setBusy(true);
    setError('');
    setNotice('');
    const body=Object.fromEntries(fields.map(([key])=>[key,disable ? 0 :
      key.startsWith('fal') ? Math.round(Number(values[key])*100) : Number(values[key])]));
    try {
      const data=await api('/api/ai-budget',{method:'PUT',body});
      setState(data);
      setValues(format(data.limits));
      setNotice('Limits saved.');
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  const {limits,usage,max} = state || {};
  const enabled = Boolean(limits?.monthly && limits?.daily);
  return <section id="ai-budget" className="mt-6 scroll-mt-24 rounded-2xl border border-border bg-card p-5 text-sm">
    <h2 className="text-lg font-semibold">AI spending limits</h2>
    {state?.plan==='free' ? <p className="mt-2">The free beta includes template previews and manual edits. <a className="underline" href="#billing">Choose a paid plan</a> to use AI with your own provider.</p> :
      state && <>
        <p className="mt-2 font-medium">{enabled ? 'AI enabled' : 'AI off'} · {usage.today} requests today · {usage.requests} this month</p>
        <p className="mt-1">fal estimates reserved this month · {usd(usage.falCents)} of {usd(limits.falMonthly)}</p>
        <p className="mt-3 text-muted-foreground">Set both request limits to enable generation with your own provider. Mia chat, speech synthesis, retries and each step of a design review count. Limits reset at midnight UTC each day and on the first of the month.</p>
        <form className="mt-4" onSubmit={e=>{e.preventDefault();save(false);}}>
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map(([key,label])=><label key={key} className="min-w-0">
              <span className="font-medium">{label}</span> <span className="text-xs text-muted-foreground">max {display(key,max[key])}</span>
              <input name={key} type="number" required min="0" disabled={busy} max={display(key,max[key])}
                step={key.startsWith('fal')?'0.01':'1'} value={values[key]} className="mt-1 block w-full rounded-lg border border-border bg-background px-3 py-2 text-base"
                onChange={e=>{setValues({...values,[key]:e.target.value});setNotice('');}}/>
            </label>)}
          </div>
          <p className="mt-3 text-muted-foreground">Zero in either fal field blocks fal. We reserve complete estimates in advance, rounded up to the cent. Timeouts still count. Higher reported costs increase the reserve. Unpriced requests are blocked. Your provider sets the final charge. Other providers have request limits only. Retell calls are billed separately.</p>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <button className="rounded-lg bg-foreground px-4 py-2 font-medium text-background" disabled={busy}>Save limits</button>
            {enabled && <button type="button" className="underline" disabled={busy} onClick={()=>save(true)}>Turn off AI</button>}
            <span role="status">{notice}</span>
          </div>
        </form>
      </>}
    {error && <p role="alert" className="mt-2">{error}</p>}
  </section>;
}
