import { customerWorkspace } from '../lib/beta.js';
import React, {useState} from 'react';
import {useSession} from '../lib/session.jsx';
import {projectEntry} from '../lib/projectEntry.js';
import {AGENT_TEMPLATES} from '../../shared/templates.js';
import WebsiteLayouts from '../components/WebsiteLayouts.jsx';
import MiaVoiceSample from '../components/MiaVoiceSample.jsx';
import {miaAgentSamples} from '../lib/miaAgentSamples.js';
import { Link } from '../lib/router.jsx';

export default function Templates() {
  const {user}=useSession();
  const [product,setProduct]=useState(customerWorkspace?'both':'website');
  return (
    <div className="irie-public-layouts">
      <header className="irie-layout-heading">
        <h1>{customerWorkspace?'Templates':'Website layouts'}</h1>
        {customerWorkspace && <div className="start-options catalog-options">
          {Object.entries({both:'Talking websites',agent:'Agents',website:'Websites'}).map(([id,label])=>
            <button key={id} aria-pressed={product===id} onClick={()=>setProduct(id)}>{label}</button>)}
        </div>}
        <p>{product==='agent'?'Choose a starting point. Give your agent a greeting and try customer questions in private.':
          product==='both'?'Choose a layout. Mia will use the business details you add to your draft.':'Try each template at desktop and phone widths.'}</p>
      </header>
      {product==='agent' ? <div className="irie-layout-grid">{AGENT_TEMPLATES.map((agent,i)=>
        <article className="irie-layout-card" key={agent.id}>
          <div className="irie-layout-copy agent-template">
            <span className="agent-orb" style={{filter:'hue-rotate('+i*47+'deg)'}}/>
            <h3>{agent.label}</h3>
            {miaAgentSamples[agent.id] && <MiaVoiceSample sample={miaAgentSamples[agent.id]} label={'Mia voice sample for '+agent.label}/>}
            <div className="irie-actions"><Link className="studio-primary" to={projectEntry(user,{kind:'agent',agent:agent.id})}>Try {agent.label}</Link></div>
          </div>
        </article>)}</div> : <WebsiteLayouts kind={product}/>}
      <section className="irie-layout-example">
        <h2>See a talking website in use</h2>
        <p>Try a sample appointment with Mia on the Tony’s Dental demo.</p>
        <Link to="/demo/tonys-dental" className="studio-secondary">Open clinic demo ↗</Link>
      </section>
    </div>
  );
}
