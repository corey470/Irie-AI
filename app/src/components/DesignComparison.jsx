import {allBindings} from '../../shared/components.js';
import {specialDesign} from '../../shared/specialDesign.js';
import { ComponentEvidence, RewriteForm } from './ComponentReview.jsx';
import React, {useState} from 'react';
import {colors, directionOptions, labels, readBrief} from '../../shared/artDirection.js';

export default function DesignComparison({project,brief,setBrief,model,localVision,falDesign,selected,locked,request,decide,compare,version,back}) {
  const [rewrite,setRewrite] = useState(false);
  const [useModel,setUseModel] = useState(false);
  const proposal = project.proposal;
  if (proposal) return <div className="ws-proposal">
    <p>Switch between versions to compare them. Applying changes updates only your draft.</p>
    <div className="ws-compare">
      {['draft','proposal'].map(v=><button key={v} aria-pressed={version===v} onClick={()=>compare(v)}>
        {v==='draft'?'Current draft':'Proposed design'}</button>)}
    </div>
    {proposal.comparison && <ComponentEvidence project={project} />}
    {proposal.comparison?.key==='page' && <div className="irie-actions">
      <button className="studio-primary" disabled={locked} onClick={()=>decide('apply')}>Apply to draft</button>
      <button className="studio-secondary" disabled={locked} onClick={()=>decide('discard')}>Discard proposal</button>
    </div>}
    <dl>{proposal.changes.map(({key,label,from,to})=><div key={key}>
      <dt>{label}</dt><dd>{from} <span>→</span> <strong>{to}</strong></dd>
    </div>)}</dl>
    {!proposal.comparison && proposal.repairs.map(text=><p key={text}>{text}</p>)}
    <h3>Screen checks</h3>
    {proposal.checks.map(({width,visual})=><div key={width} className="ws-screen">
      <strong>{width > 760 ? 'Desktop' : 'Phone'} · {width}px</strong>
      <span>✓ Passed</span>
      <p>{[...(visual?.verified||[]),visual?.contrast && 'Headline '+visual.contrast+'∶1'].filter(Boolean).join(' · ')}</p>
      {visual?.photo === 'offline' && <p>Check the external media in the preview.</p>}
    </div>)}
    {proposal.source && <div className="ws-screen">
      <strong>Source ZIP</strong><span>✓ Rebuilt</span>
      <p>The rebuilt HTML matches the export. <a download href={`/api/projects/${project.id}/export?format=zip&proposal=${proposal.id}`}>Download source</a></p>
    </div>}
    {proposal.comparison?.key!=='page' && <div className="irie-actions">
      <button className="studio-primary" disabled={locked} onClick={()=>decide('apply')}>Apply to draft</button>
      <button className="studio-secondary" disabled={locked} onClick={()=>decide('discard')}>Discard proposal</button>
    </div>}
    <button className="irie-quiet" disabled={locked} onClick={back}>Back to builder</button>
  </div>;

  if(specialDesign(project.site)) return <RewriteForm falDesign={falDesign} selected={selected} site={project.site} model={model} localVision={localVision} brief={brief} setBrief={setBrief}
    request={request} locked={locked} back={back} />;
  const options = directionOptions(project.site);
  let active = {};
  let warning = '';
  try { active = readBrief(brief); }
  catch (error) { warning = error.message; }
  function toggle(key,value) {
    const next = {...active,[key]:active[key]===value ? undefined : value};
    setBrief(Object.entries(next).map(([k,v])=>options[k]?.[v]).filter(Boolean).join(', '));
  }
  return <>
    <div className="ws-compare ws-mode">
      <button aria-pressed={!rewrite} onClick={()=>setRewrite(false)}>Style choices</button>
      <button aria-pressed={rewrite===true} onClick={()=>setRewrite(true)}>Auto improve</button>
      {allBindings(project.site).hero && <button aria-pressed={rewrite==='auto'} onClick={()=>setRewrite('auto')}>Autonomous</button>}
    </div>
    {rewrite ? <RewriteForm key={String(rewrite)} autonomous={rewrite==='auto'} falDesign={falDesign} selected={selected} site={project.site} model={model} localVision={localVision} brief={brief} setBrief={setBrief}
      request={request} locked={locked} back={back} /> : <form className="ws-proposal"  onSubmit={e=>{e.preventDefault();request(useModel ? model : undefined);}}>
    <p>Keep the words, links and business details. Try a different look in a private preview.</p>
    {!useModel && Object.entries(options).map(([key,values])=>Object.keys(values).length>0 &&
      <fieldset key={key}><legend>{labels[key]}</legend>
        {Object.entries(values).map(([value,label])=><button key={value} type="button"
          aria-pressed={active[key]===value} onClick={()=>toggle(key,value)}>
          {key==='palette' && <i style={{background:colors[value][0],borderColor:colors[value][2]}}/>}{label}
        </button>)}
      </fieldset>)}
    <label className="studio-field">Design brief
      <textarea rows={3} maxLength={600} value={brief} onChange={e=>setBrief(e.target.value)}
        placeholder="Try a midnight palette with sans serif headings and service cards" />
    </label>
    {model && <label className="irie-media-check"><input type="checkbox" checked={useModel}
      onChange={e=>setUseModel(e.target.checked)} />Interpret with {model}</label>}
    <p>{useModel ? 'Your model receives the brief and layout options. Provider fees may apply.' :
      warning || 'Only highlighted choices apply. Local checks use no credits.'}</p>
    <div className="irie-actions">
      <button className="studio-primary" disabled={locked || !brief.trim() || (!useModel && !Object.keys(active).length)}>Preview changes</button>
      <button className="irie-quiet" type="button" disabled={locked} onClick={back}>Cancel</button>
    </div>
  </form>}
  </>;
}
