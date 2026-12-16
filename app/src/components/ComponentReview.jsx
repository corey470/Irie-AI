import { freeBeta } from '../lib/beta.js';
import {defaultAuthor,defaultJudge,isFalModel} from '../../shared/studioModels.js';
import {Link} from '../lib/router.jsx';
import {specialDesign,specialTargets} from '../../shared/specialDesign.js';
import React, {useState} from 'react';
import {pageProgram} from '../../shared/pageProgram.js';
import {componentNames,componentSlots,allBindings} from '../../shared/components.js';

export function RewriteForm({autonomous=false,site,model,falDesign,selected,localVision,brief,setBrief,request,back,locked}) {
  const special=specialDesign(site);
  const names=special?specialTargets(site):componentNames;
  const bindings=special?names:allBindings(site);
  const keys=['page',...Object.keys(bindings)];
  const [target,setTarget]=useState('page');
  const [keep,setKeep]=useState(site.design.catalogVersion===3);
  const [edit,setEdit]=useState(false);
  const [code,setCode]=useState(pageProgram);
  const [context,setContext]=useState(true);
  const canCrop=Boolean(!special && site.design.catalog && componentSlots(site)[target]);

  const name=target==='page'?'Whole page':names[target];
  const [choice,setChoice]=useState('');
  const reviewer=autonomous?(choice || 'explore'):edit?'metrics':choice || (localVision?'local':'metrics');
  const [allowed,setAllowed]=useState(false);
  const team=reviewer==='fal';
  const explore=reviewer==='explore';
  const full=team || explore || !canCrop || context || edit;
  const routes=falDesign?.routes || [];
  const eligible=routes.filter(r=>r.eligible);
  const [authorId,setAuthor]=useState(isFalModel(selected)?selected.slice(4):'auto');
  const [judgeId,setJudge]=useState(defaultJudge);
  const [effort,setEffort]=useState('verify');
  const recommended=!autonomous && target==='page'?defaultAuthor:'anthropic/claude-opus-5.5';
  const author=eligible.find(r=>r.id===(authorId==='auto'?recommended:authorId)) || eligible[0];
  const judges=eligible.filter(r=>r.family!==author?.family);
  const judge=judges.find(r=>r.id===judgeId) || judges[0];
  const verify=autonomous || effort==='verify';
  const remote=reviewer==='connected'||team;
  const blocked=locked || (remote && !allowed) || (edit && !code.trim()) || (team && (!author || (verify && !judge)));
  const change=setter=>e=>{setter(e.target.value);setAllowed(false);};
  return <form className="ws-proposal ws-rewrite" onSubmit={event=>{
    event.preventDefault();
    if(blocked)return;
    request(reviewer==='connected'?model:undefined,{
      ...((team||explore)&&target==='page'?{keepOpening:!autonomous && keep}:{}),
      ...(team?{author:author.id,judge:verify?judge.id:undefined,effort:autonomous?'autonomous':effort}:{}),component:full?'page':target,target:full && target!=='page'?target:undefined,
      program:edit?code:undefined,reviewer,shareScreens:remote && allowed});
  }}>
    {autonomous ? <div className="ws-autonomy">
      <h3>Rethink the whole page</h3>
      <p>Irie can replace the opening, reorder sections, and change type, colors and image framing. Irie keeps your words, links and media.</p>
      <label className="studio-field">Design method
        <select value={reviewer} onChange={change(setChoice)}>
          <option value="explore">Local agent · No credits</option>
          {eligible.length>0 && <option value="fal">fal · Paid model review</option>}
        </select>
      </label>
      {team && <p>The designer uses up to three rounds of desktop and phone feedback. A second model must confirm a win in both viewing orders. You decide whether to apply it.</p>}
    </div> : <>
    <p>Choose what Irie can change. It will compare desktop and phone screenshots before you decide whether to apply the design.</p>
    <fieldset><legend>Design scope</legend>
      {keys.map(key=><button type="button" key={key} aria-pressed={key===target} onClick={()=>{setTarget(key);setAllowed(false);}}>{key==='page'?'Whole page':names[key]}</button>)}
    </fieldset>
    {special && <p>Irie adjusts typography, spacing and image framing. It preserves the original structure and controls. The offline check uses still frames and cannot play video or rotate a 3D model.</p>}
    {!special && target==='page' && <p>Review section order, type, color, image placement and spacing across the page.</p>}
    {target!=='page' && <p>Only the {name.toLowerCase()} layout can change. Irie keeps your content and links.</p>}
    {canCrop && !edit && !team && !explore && <label className="irie-media-check">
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
    {!edit && <label className="studio-field">Design method
      <select value={reviewer} onChange={e=>{setChoice(e.target.value);setAllowed(false);}}>
        {localVision && <option value="local">Gemma 3 · Local vision</option>}
        <option value="metrics">Local screen measurements</option>
        <option value="explore">Compare two designs locally</option>
        {eligible.length>0 && <option value="fal">Design with fal</option>}
        {model && <option value="connected">{model} · Connected vision</option>}
      </select>
    </label>}
    </>}
    {!freeBeta && !edit && !explore && !eligible.length && <p>{falDesign?.connected?'No eligible fal routes available.':'Connect fal to use separate design and review models.'} <Link to="/projects/keys#fal">{falDesign?.connected?'Check fal connection':'Connect fal'}</Link></p>}
    {!autonomous && !special && (team || explore) && target==='page' && <label className="irie-media-check">
      <input type="checkbox" checked={keep} onChange={e=>{setKeep(e.target.checked);setAllowed(false)}}/>
      Keep this opening and its theme. Redesign the sections below it.
    </label>}
    {team && eligible.length>0 && <div className="ws-team">
      <label className="studio-field">Designer
        <select value={authorId==='auto'?'auto':author?.id||''} onChange={change(setAuthor)}>
          <option value="auto">Auto · {eligible.find(r=>r.id===recommended)?.label || eligible[0]?.label}</option>
          {routes.map(r=><option key={r.id} value={r.id} disabled={!r.eligible}>{r.label}{!r.eligible?' · Routing unavailable':''}</option>)}
        </select>
      </label>
      {!autonomous && <fieldset><legend>Review effort</legend>
        <button type="button" aria-pressed={!verify} onClick={()=>{setEffort('explore');setAllowed(false)}}>Explore</button>
        <button type="button" aria-pressed={verify} onClick={()=>{setEffort('verify');setAllowed(false)}}>Verify</button>
      </fieldset>}
      {verify && <label className="studio-field">Independent reviewer
        <select value={judge?.id||''} onChange={change(setJudge)}>
          {!judges.length && <option value="">No independent reviewer available</option>}
          {judges.map(r=><option key={r.id} value={r.id}>{r.label}</option>)}
        </select>
      </label>}
      {!autonomous && <p>{verify?'Irie checks two designs, then asks the reviewer to compare the strongest one against your draft twice, in opposite orders.':'Irie checks both designs in a browser and shows the strongest passing option for your review.'}</p>}
    </div>}
    {reviewer!=='metrics' && !explore && <label className="studio-field">Design goal (optional)
      <textarea maxLength={600} rows={3} value={brief} onChange={e=>{setBrief(e.target.value);setAllowed(false)}}
        placeholder="Make the next step easier to find on a phone" />
    </label>}
    {remote ? (!team || (author && (!verify || judge))) && <label className="irie-media-check"><input type="checkbox" checked={allowed} onChange={e=>setAllowed(e.target.checked)}/>
      {team?<>Send my goal, measurements{autonomous?', screenshots and review feedback':' and screenshots'} to {author?.label} ({author?.tag}){verify && judge?' and '+judge.label+' ('+judge.tag+')':''}, via fal and OpenRouter. Screenshots may include private content. Up to {autonomous?'9 calls and 34 image inputs':verify?'3 calls and 10 image inputs':'1 call and 2 image inputs'} may use my fal credits. Provider safety retention may apply.</>:<>Send {full?'full-page screenshots':'screenshots of this section'}, measurements and my goal to {model}. Up to three provider calls may incur fees.</>}</label>
      : explore?<p>Irie builds two options locally and checks the fit on both screens. No model calls or credits.</p>: <p>{reviewer==='local'?'The vision model reviews the screenshots on this host.':'Irie uses spacing, contrast, button positions and image detail. No language model is involved.'} No Irie credits required.</p>}
    <div className="irie-actions">
      <button className="studio-primary" disabled={blocked}>{autonomous?(team?'Start paid redesign':'Compare layouts locally'):edit?'Test layout code':'Improve '+name.toLowerCase()}</button>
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
    <h3>{page?'Full page':componentNames[comparison.key]} · {comparison.round?'Round '+comparison.round+' of '+comparison.passes:comparison.passes===2?'Revised once':'First pass'}</h3>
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
