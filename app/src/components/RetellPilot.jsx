import React, {useEffect, useRef, useState} from 'react';
import { api, post } from '../lib/api.js';

const path='/api/retell-pilot';
const transferNames={
  'browser-unavailable':'Phone transfer unavailable in this browser test',
  started:'Transfer started',
  bridged:'Staff answered',
  cancelled:'Transfer cancelled',
};
function PilotCall({row,onRefresh}) {
  const stamp=row.startedAt || row.endedAt;
  return <li>
    <div className="call-record-heading">
      <strong>{row.status} · {row.channel==='phone_call' ? 'Phone call' : 'Browser call'}</strong>
      {stamp && <time dateTime={new Date(stamp).toISOString()}>{new Date(stamp).toLocaleString([], {dateStyle:'medium',timeStyle:'short'})}</time>}
    </div>
    {Number.isFinite(row.durationMs) && <small>{Math.round(row.durationMs/1000)} seconds</small>}
    {row.transfer && <p>{transferNames[row.transfer]}</p>}
    {row.messagePrepared && <p>Waiting for spoken confirmation</p>}
    {row.message && <div className="call-record-message">
      <strong>{row.message.name}</strong>
      {row.message.callback && <small>{row.message.callback}</small>}
      <p>{row.message.text}</p>
    </div>}
    {!row.endedAt && <button type="button" className="studio-secondary" onClick={()=>onRefresh(row.id)}>Refresh Retell status</button>}
  </li>;
}

export default function RetellPilot(){
  const [pilot,setPilot]=useState(null);
  const [state,setState]=useState('ready');
  const [error,setError]=useState('');
  const [consent,setConsent]=useState(false);
  const voice=useRef(null);
  const stillHere=useRef(false);
  const busy=state==='starting'||state==='live';

  useEffect(()=>{
    if(location.hostname!=='stage-irie-ai.coreysteward.com') return;
    stillHere.current=true;
    const controller=new AbortController();
    function load(){
      api(path,{signal:controller.signal}).then(data=>{if(!controller.signal.aborted)setPilot(data)}).catch(()=>{});
    }
    load();
    const timer=setInterval(load,3000);
    return ()=>{
      stillHere.current=false;
      controller.abort();
      clearInterval(timer);
      voice.current?.stopCall();
    };
  },[]);

  async function start(){
    if(!consent||busy)return;
    setConsent(false);
    setError('');
    setState('starting');
    try{
      const {RetellWebClient}=await import('retell-client-js-sdk');
      if(!stillHere.current)return;
      const options=await post(path+'/start',{});
      if(!stillHere.current)return;
      const client=new RetellWebClient();
      voice.current=client;
      client.on('call_started',()=>{if(stillHere.current)setState('live')});
      client.on('call_ready',()=>{client.startAudioPlayback().catch(()=>{})});
      client.on('call_ended',()=>{
        if(stillHere.current){
          setState('ended');
          void refresh(options.callId,true);
        }
      });
      client.on('error',()=>{if(stillHere.current){setState('ended');setError('Retell ended the browser call.')}});
      await client.startCall(options);
      if(!stillHere.current)client.stopCall();
    }catch(cause){
      if(stillHere.current){setState('ended');setError(cause.message);}
    }
  }

  async function refresh(id,waitForEnd=false){
    setError('');
    try{
      for(let attempt=0;attempt<(waitForEnd?4:1)&&stillHere.current;attempt++){
        if(attempt)await new Promise(resolve=>setTimeout(resolve,2000));
        if(!stillHere.current)return;
        const response=await post(path+'/refresh',{id});
        if(stillHere.current)setPilot(await api(path));
        if(response.call?.endedAt)break;
      }
    }catch{
      if(stillHere.current&&!waitForEnd)setError('Could not refresh this call from Retell.');
    }
  }
  if(!pilot)return null;
  return <section className="call-rehearsal" aria-label="Private Retell pilot">
    <h2>Private Retell pilot</h2>
    <p>{pilot.business} · Staging</p>
    <p>Use fictional details. Confirm any message aloud before Mia saves it.</p>
    <p>{pilot.phoneConfigured ? 'The private staging phone line takes messages.' : 'Phone routing is disabled. Browser callers can leave a message.'}</p>
    {!busy ? <>
      <label className="agent-function-check"><input type="checkbox" checked={consent}
        onChange={event=>setConsent(event.target.checked)}/> Use my microphone for this private test</label>
      <button type="button" className="studio-primary" disabled={!consent} onClick={start}>Start private Retell call</button>
    </> : <button type="button" className="studio-secondary" disabled={state==='starting'} onClick={()=>voice.current?.stopCall()}>End private call</button>}
    {state!=='ready' && <p role="status">{state==='starting' ? 'Connecting to Retell…' : state==='live' ? 'Connected to Mia' : 'Private call ended'}</p>}
    {error && <p role="alert">{error}</p>}
    <h3>Retell call log</h3>
    {pilot.calls.length ? <ol className="call-records">{pilot.calls.map(row=><PilotCall key={row.id} row={row} onRefresh={refresh}/>)}</ol> :
      <p>No private Retell calls yet.</p>}
  </section>;
}
