import React,{useState} from 'react';
import {Link} from '../lib/router.jsx';
import {projectEntry} from '../lib/projectEntry.js';
import WebsitePreviewFrame from './WebsitePreviewFrame.jsx';
import {AGENT_TEMPLATES} from '../../shared/templates.js';
import {SITE_STARTERS} from '../../shared/websiteStudio.js';
import {miaAgentSamples} from '../lib/miaAgentSamples.js';
import MiaVoiceSample from './MiaVoiceSample.jsx';

const layouts=SITE_STARTERS.filter(s=>s.hasSampleDraft);
const examples={
  salon:'Book a haircut',hvac:'Request a repair',law:'Ask about a consultation',
  dental:'Plan a checkup',medspa:'Explore treatments',restaurant:'Find opening hours',
  vet:'Schedule a visit',business:'Ask about services'
};
export default function ProductGallery({user}){
  const [kind,setKind]=useState('agent');
  const [preset,setPreset]=useState('salon');
  const [layout,setLayout]=useState('stillness');
  const agent=kind==='agent';
  const items=agent?AGENT_TEMPLATES:layouts;
  const selected=items.find(x=>x.id===(agent?preset:layout))||items[0];
  const sample=miaAgentSamples[selected.id];
  const choose=agent?setPreset:setLayout;
  const index=items.indexOf(selected);
  const step=by=>choose(items[(index+by+items.length)%items.length].id);
  return <section className="home-wrap home-gallery" aria-labelledby="gallery-title">
    <div className="gallery-heading">
      <h2 id="gallery-title">Try a template</h2>
      <div className="start-options">{[['agent','Agents'],['both','Talking websites'],['website','Websites']].map(([id,title])=>
        <button key={id} type="button" aria-pressed={kind===id} onClick={()=>setKind(id)}>{title}</button>)}</div>
    </div>
    <div className="gallery-stage">
      <div className="gallery-controls">
        <div className="gallery-switch"><button aria-label="Previous example" onClick={()=>step(-1)}>←</button>
          <span>{index+1} / {items.length}</span><button aria-label="Next example" onClick={()=>step(1)}>→</button></div>
        <label>Choose {agent?'an agent':'a layout'}
          <select value={selected.id} onChange={e=>choose(e.target.value)}>{items.map(item=>
            <option key={item.id} value={item.id}>{item.label}</option>)}</select>
        </label>
        <Link className="home-cta" to={projectEntry(user,agent?{kind,agent:preset}:{kind,start:layout})}>
          {agent?'Set up this agent':kind==='both'?'Build with Mia':'Use this layout'} ↗</Link>
        <Link className="home-text-link" to="/templates">Browse all templates</Link>
      </div>
      {agent?<div className="gallery-agent" aria-live="polite">
        <div className="gallery-voices">{[-1,0,1].map(by=>
          by ? <button key={by} className="agent-orb" aria-label={items[(index+by+items.length)%items.length].label}
            aria-pressed={false} onClick={()=>step(by)} style={{filter:'hue-rotate('+((index+by+items.length)%items.length)*45+'deg)'}}/>
            : <span key={by} className="agent-orb" aria-hidden="true" style={{filter:'hue-rotate('+index*45+'deg)'}}/>)}</div>
        <strong>{examples[selected.id]}</strong>
        {sample?
          <MiaVoiceSample key={selected.id} sample={sample} label={'Mia voice sample for '+selected.label}/>:
          <p>Try scripted replies with your own business details.</p>}
      </div>:<div className="gallery-layout">
        <WebsitePreviewFrame src={'/starter/'+selected.id} mobile={false}/>
        {kind==='both' && <span>+ Mia receptionist</span>}
      </div>}
    </div>
  </section>;
}
