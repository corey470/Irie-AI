import {specialDesign,specialTargets} from '../../shared/specialDesign.js';
import React, {useState} from 'react';
import {pageProgram} from '../../shared/pageProgram.js';
import {componentNames,componentSlots,allBindings} from '../../shared/components.js';

export function RewriteForm({site,model,localVision,brief,setBrief,request,back,locked}) {
  const special=specialDesign(site);
  const names=special?specialTargets(site):componentNames;
  const bindings=special?names:allBindings(site);
  const keys=['page',...Object.keys(bindings)];
  const [target,setTarget]=useState('page');
  const [edit,setEdit]=useState(false);
  const [code,setCode]=useState(pageProgram);
  const [context,setContext]=useState(true);
  const canCrop=Boolean(!special && site.design.catalog && componentSlots(site)[target]);
  const full=!canCrop || context || edit;
  const name=target==='page'?'Whole page':names[target];
  const [choice,setChoice]=useState('');
  const reviewer=edit?'metrics':choice || (localVision?'local':'metrics');
  const [allowed,setAllowed]=useState(false);
  const remote=reviewer==='connected';
  return <form className="ws-proposal ws-rewrite" onSubmit={event=>{
    event.preventDefault();
    request(remote?model:undefined,{component:full?'page':target,target:full && target!=='page'?target:undefined,
      program:edit?code:undefined,reviewer,shareScreens:remote && allowed});
  }}>
    <p>Choose what Irie can change. It will compare desktop and phone screenshots before you decide whether to apply the design.</p>
    <fieldset><legend>Design scope</legend>
      {keys.map(key=><button type="button" key={key} aria-pressed={key===target} onClick={()=>{setTarget(key);setAllowed(false);}}>{key==='page'?'Whole page':names[key]}</button>)}
    </fieldset>
    {special && <p>Irie adjusts typography, spacing and image framing. It preserves the original structure and controls. The offline check uses still frames and cannot play video or rotate a 3D model.</p>}
    {!special && target==='page' && <p>Review section order, type, color, image placement and spacing across the page.</p>}
    {target!=='page' && <p>Only the {name.toLowerCase()} layout can change. Irie keeps your content and links.</p>}
    {canCrop && !edit && <label className="irie-media-check">
      <input type="checkbox" checked={context} onChange={e=>{setContext(e.target.checked);setAllowed(false);}} />
      Review the full page and write a custom layout. Clear to compare only this section with preset layouts.
    </label>}
    {!special && <details className="ws-code" open={edit} onToggle={e=>{setEdit(e.currentTarget.open);setAllowed(false);}}>
      <summary>Edit layout code</summary>
      {edit && <>
        <p>Each section receives its name and content slots. Use every slot once. Code runs in isolation with local checks.</p>
        <details><summary>Available slots</summary>
          {Object.entries(bindings).filter(([k])=>target==='page'||target===k).map(([key,slots])=>
            <p key={key}><strong>{key}</strong> · {slots.join(', ')}</p>)}
        </details>
        <textarea aria-label="Layout code" spellCheck={false} maxLength={7000} value={code} rows={11} onChange={e=>setCode(e.target.value)}/>
        <button type="button" className="irie-quiet" onClick={()=>setCode(pageProgram)}>Reset code</button>
      </>}
    </details>}
    {!edit && <label className="studio-field">Reviewer
      <select value={reviewer} onChange={e=>{setChoice(e.target.value);setAllowed(false);}}>
        {localVision && <option value="local">Gemma 3 · Local vision</option>}
        <option value="metrics">Local screen measurements</option>
        {model && <option value="connected">{model} · Connected vision</option>}
      </select>
    </label>}
    {reviewer!=='metrics' && <label className="studio-field">Design goal (optional)
      <textarea maxLength={600} rows={3} value={brief} onChange={e=>setBrief(e.target.value)}
        placeholder="Make the next step easier to find on a phone" />
    </label>}
    {remote ? <label className="irie-media-check"><input type="checkbox" checked={allowed} onChange={e=>setAllowed(e.target.checked)}/>
      Send {full?'full-page screenshots':'screenshots of this section'}, measurements and my goal to {model}. Up to three provider calls may incur fees.</label>
      : <p>{reviewer==='local'?'The vision model reviews the screenshots on this host.':'Irie uses spacing, contrast, button positions and image detail. No language model is involved.'} No Irie credits required.</p>}
    <div className="irie-actions">
      <button className="studio-primary" disabled={locked || (remote && !allowed) || (edit && !code.trim())}>{edit?'Test layout code':'Improve '+name.toLowerCase()}</button>
      <button type="button" className="irie-quiet" onClick={back} disabled={locked}>Cancel</button>
    </div>
  </form>;
}

export function ComponentEvidence({project}) {
  const [width,setWidth]=useState(1440);
  const {id,comparison}=project.proposal;
  const page=comparison.key==='page';
  const root='/api/projects/'+project.id+'/redesign/'+id+'/screens/'+width+'/';
  return <div className="ws-evidence">
    <h3>{page?'Full page':componentNames[comparison.key]} · {comparison.passes===2?'Revised once':'First pass'}</h3>
    <p>{comparison.description}</p>
    <div className="ws-compare">
      {[1440,390].map(w=><button key={w} aria-pressed={width===w} onClick={()=>setWidth(w)}>{w===1440?'Desktop capture':'Phone capture'}</button>)}
    </div>
    <div className="ws-captures" data-full={page}>
      {['before','after'].map(side=><a key={side} href={root+side} target="_blank" rel="noreferrer">
        <img src={root+side} alt={side+' screenshot at '+width+' pixels'} />{side==='before'?'Before':'After'} ↗
      </a>)}
    </div>
    <details><summary>Review notes</summary>
      <p>{comparison.observation}</p>
      <p>{comparison.review}</p>
      {comparison.corrections?.map((message,i)=><p key={i}>{message}</p>)}
    </details>
    {comparison.program && <details className="ws-code"><summary>Reviewed layout code</summary>
      <pre>{comparison.program}</pre>
    </details>}
    {comparison.measurement && <p className="ws-metric">{comparison.measurement}</p>}
  </div>;
}
