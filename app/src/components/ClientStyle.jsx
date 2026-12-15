import React, {useRef, useState} from 'react';
import {clientStyle} from '../../shared/clientStyle.js';

// Token files are licensed to the operator. Read locally, never send to Irie's
// database, model routes or reusable starter gallery.
export default function ClientStyle({style, onChange}) {
  const [error,setError] = useState('');
  const current=useRef(0);
  async function load(event) {
    const revision=++current.current;
    const [file]=event.target.files;
    event.target.value='';
    setError('');
    onChange(null);
    if(!file)return;
    try {
      if (file.size>512*1024) throw new Error();
      const data=clientStyle(JSON.parse(await file.text()));
      if (current.current===revision) onChange(data);
    } catch {
      if (current.current===revision) setError('Choose a GetDesign DTCG JSON file up to 512 KB with at least two colors.');
    }
  }
  return <fieldset className="getdesign-panel irie-stack">
    <legend>GetDesign Pro · Client style</legend>
    <p>Use your own GetDesign connection to add colors, type and spacing to this client’s brief. The file stays in this tab. Changing projects clears it.</p>
    <label className="studio-field">Design tokens (optional)
      <input type="file" accept=".json,application/json" onChange={load}/>
    </label>
    {error && <p className="studio-error" role="alert">{error}</p>}
    {style && <>
      <div className="client-swatches">{Object.entries(style.colors).slice(0,8).map(([name,color])=>
        <span key={name}><i style={{backgroundColor:color}}/>{name} <small>{color}</small></span>)}</div>
      <p role="status">{Object.keys(style.colors).length} colors · {Object.keys(style.fonts).length} type styles · {Object.keys(style.spacing).length} spacing values</p>
      <button type="button" className="irie-quiet" onClick={()=>onChange(null)}>Remove client style</button>
    </>}
    <details>
      <summary>Get a design file with Codex</summary>
      <p>In Codex, ask your connected GetDesign tool to export a design as DTCG JSON. Choose the design slug from the search results. Save the token file privately.</p>
      <p>For the local Irie checkout, run these commands in the app folder. Replace the example name and filename for each client.</p>
      <pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>npm run getdesign:client -- search aerotime{'\n'}npm run getdesign:client -- export aerotime ~/Downloads/client-design.json</pre>
    </details>
  </fieldset>;
}
