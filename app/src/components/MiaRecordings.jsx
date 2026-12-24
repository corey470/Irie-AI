import React, {useEffect,useState} from 'react';
import {api} from '../lib/api.js';

export default function MiaRecordings({project,onProject,dirty}) {
  const [library,setLibrary]=useState(null);
  const [slot,setSlot]=useState('welcome');
  const [audio,setAudio]=useState('');
  const [script,setScript]=useState(null);
  const [confirmed,setConfirmed]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const path='/api/projects/'+project.id+'/recordings';
  const line=library?.lines.find(item=>item.id===slot) || library?.lines[0];
  const stale=library?.saved.filter(id=>!library.lines.some(item=>item.id===id && item.audio)) || [];

  function clear() {
    setAudio('');
    setConfirmed(false);
    setError('');
  }

  const [opened,setOpened]=useState(false);
  useEffect(()=>{
    if(opened && !dirty && library?.updatedAt!==project.updatedAt) run('GET');
  },[opened,dirty,project.updatedAt]);

  async function choose(file) {
    clear();
    if (!file) return;
    if (file.size>384000 || !file.name.toLowerCase().endsWith('.mp3'))
      return setError('Choose an MP3 up to 30 seconds and 384 KB.');
    setBusy(true);
    try {
      const bytes=new Uint8Array(await file.arrayBuffer());
      let binary='';
      for (let i=0;i<bytes.length;i+=8192) binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
      setAudio(btoa(binary));
    } catch {setError('Could not open the selected file.');}
    finally {setBusy(false);}
  }

  async function run(method, id) {
    setBusy(true);
    setError('');
    try {
      const body=method==='GET'?undefined:{slot:id,updatedAt:library.updatedAt,
        ...(method==='PUT'?{key:line.key,confirmed,mp3:audio,script:script ?? line.script}:{})};
      const saved=await api(path,{method,body});
      setLibrary(saved);
      setScript(null);
      clear();
      if(method!=='GET')onProject({...project,updatedAt:saved.updatedAt});
    } catch (failure) {setError(failure.message);}
    finally {setBusy(false);}
  }
  return <details className="mia-clips" onToggle={event=>{
    setOpened(event.currentTarget.open);
  }}>
    <summary>Recorded replies {library && ' · '+library.lines.filter(row=>row.audio).length+' ready'}</summary>
    <p>Add your business’s voice to Mia. Upload a greeting or a reply for a matching question. Other answers stay in text.</p>
    {library && !library.lines.length && <p>Set the agent’s name to Mia and save the draft first.</p>}
    {library && <fieldset disabled={busy || dirty}>
      {line && <>
        <label>Business answer
          <select value={line.id} onChange={event=>{clear();setScript(null);setSlot(event.target.value);}}>
            {library.lines.map(item=><option key={item.id} value={item.id}>{item.label}{item.audio?' · Recorded':''}</option>)}
          </select>
        </label>
        {library.locked ? <blockquote>{line.script}</blockquote> : <label>Words Mia will say
          <textarea rows={3} maxLength={550} value={script ?? line.script}
            onChange={e=>{setScript(e.target.value);setConfirmed(false);}}/>
        </label>}
        <small>Start with your website’s answer or write it in your own words. Match the recording exactly. This text goes on the shared site.</small>
        {line.audio && <><audio key={line.audio} controls preload="none" src={line.audio} aria-label="Saved recording"/>
          <button type="button" onClick={()=>run('DELETE',line.id)}>Remove recording</button></>}
        {library.locked ? <small>Stop sharing before changing recordings. Removing a clip takes it off the shared link.</small> : <>
          <label>Choose MP3 · Up to 30 seconds, 384 KB
            <input key={line.id+line.version} type="file" accept="audio/mpeg,.mp3" onChange={e=>choose(e.target.files[0])}/>
          </label>
          {audio && <>
            <audio controls src={'data:audio/mpeg;base64,'+audio} aria-label="Check selected recording"/>
            <label><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> I have permission to share this recording and it matches the answer above. Anyone with a preview link that includes Mia can hear it.</label>
            <button type="button" className="agent-save" disabled={!confirmed || !(script ?? line.script).trim()} onClick={()=>run('PUT',line.id)}>{line.audio?'Replace recording':'Save recording'}</button>
          </>}
        </>}
      </>}
      {stale.map(id=><button key={id} type="button" onClick={()=>run('DELETE',id)}>Remove outdated clip · {id}</button>)}
      <small>If the business or answer changes, the old clip stops playing. Review the site preview to hear Mia.</small>
    </fieldset>}
    {dirty && <p>Save your changes before adding recordings.</p>}
    {error && <p role="alert">{error} <button type="button" onClick={()=>run('GET')}>Refresh answers</button></p>}
  </details>;
}
