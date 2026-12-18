import AgentStudio from '../../components/AgentStudio.jsx';
import {useBrief,choices} from '../../components/ProjectStart.jsx';
import { customerWorkspace } from '../../lib/beta.js';
import React, { useEffect, useState } from 'react';
import { Link, useQuery, useRouter } from '../../lib/router.jsx';
import { api, post } from '../../lib/api.js';
import { GETDESIGN_SETUP_PATH, projectQuery } from '../../lib/projectEntry.js';
import { useSession } from '../../lib/session.jsx';
import FirstSite from './FirstSite.jsx';
import Workspace from '../../components/Workspace.jsx';
import { AGENT_TEMPLATES } from '../../../shared/templates.js';
import WebsitePreviewFrame from '../../components/WebsitePreviewFrame.jsx';
import { siteStarter } from '../../../shared/websiteStudio.js';
import '../../styles/website-builder.css';

const products = [
  { id: 'website', label: 'Website', description: 'Design a site for a business.' },
  { id: 'both', label: 'Talking website', description: 'Design a site with Mia and booking.' },
  { id: 'agent', label: 'AI receptionist', description: 'Set up a standalone phone agent.' },
];

export default function NewProject() {
  const { navigate } = useRouter();
  const query = useQuery();
  const { user, ready } = useSession();
  const presetAgent = AGENT_TEMPLATES.find((item) => item.id === query.get('agent'));
  const starter = siteStarter(query.get('start'));
  const riseCalendar = query.get('calendar') === 'rise';
  const source = query.get('source') || '';
  const requested = query.get('kind');
  const entry = projectQuery(query);
  const [kind, setKind] = useState(presetAgent ? 'agent' : products.some(({ id }) => id === requested) ? requested : 'both');
  const [agentId, setAgentId] = useState(presetAgent?.id || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (ready && !user) navigate(`/login${entry}`);
  }, [ready, user, navigate, entry]);

  async function create(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const agent = AGENT_TEMPLATES.find(({ id }) => id === agentId);
    const params = new URLSearchParams();
    if (query.get('prompt')) params.set('prompt', query.get('prompt'));
    if (kind === 'agent' && source) params.set('source', source);
    try {
      const { project } = await post('/api/projects', {
        kind,
        ...(kind === 'agent'
          ? { agentPreset:agent?.id, name:agent?.label, templateId: agent?.template, business: { industry: agent?.industry } }
          : { studio: { start: starter?.id, source, riseCalendar } }),
      });
      navigate(`/projects/${project.id}${params.size ? '?' + params : ''}`);
    } catch (error) {
      setError(error.message);
      setBusy(false);
    }
  }

  const from=customerWorkspace && requested==='both' && query.get('fromAgent');
  const [sourceAgent,setSourceAgent]=useState(null);
  useEffect(()=>{
    if(!from || !user)return;
    if(!/^prj_[\w-]{12}$/.test(from)){setError('Choose a saved agent in Projects.');return;}
    let live=true;
    setError('');
    api('/api/projects/'+encodeURIComponent(from)).then(({project})=>{
      if(project?.kind!=='agent' || !project.rehearsal)throw Error();
      if(live)setSourceAgent(project);
    }).catch(()=>{if(live)setError('This agent is unavailable. Open Projects to choose another.')});
    return ()=>{live=false};
  },[from,user?.id]);
  const initialBrief=useBrief(query.get('idea'));
  if (!user) return null;
  if (customerWorkspace) {
    const selected=presetAgent?'agent':choices.some(([id])=>id===requested)?requested:'both';
    if (['agent','assistant'].includes(selected)) return <Workspace active="new">
      <AgentStudio key={selected+(presetAgent?.id||'')} brief={initialBrief} preset={presetAgent} role={selected==='assistant'?'assistant':'receptionist'} />
    </Workspace>;
    if(from && from!==sourceAgent?.id)return <Workspace><p>{error||'Opening saved agent…'}</p></Workspace>;
    const agent=from?sourceAgent:null;
    const recommended=agent && AGENT_TEMPLATES.find(t=>t.id===agent.agentPreset)?.template;
    return <FirstSite key={[selected,from,starter?.id].join(':')} sourceAgent={agent} starter={starter || siteStarter(recommended)} initialBrief={initialBrief} kind={selected}/>;
  }
  if ( query.get('quick') === '1') return <FirstSite starter={starter} />;
  return (
    <Workspace active="editor" studio>
      <section className="irie-entry">
        <div className="irie-entry-body">
          <h1>What are you building?</h1>
          {starter && kind !== 'agent' ? <p className="irie-entry-layout">Starting layout: <strong>{starter.label}</strong></p> : null}
          {riseCalendar && kind !== 'agent' ? <p className="irie-entry-layout">Website section <strong>Rise calendar</strong></p> : null}
          <form onSubmit={create}>
            <fieldset className="irie-entry-options">
              <legend className="sr-only">Project type</legend>
              {products.map(({ id, label, description }) => (
                <label key={id}>
                  <input type="radio" name="kind" value={id} checked={id === kind} onChange={() => setKind(id)} />
                  <span><strong>{label}</strong><small>{description}</small></span>
                </label>
              ))}
            </fieldset>
            {kind === 'agent' ? <label className="studio-field irie-entry-agent">Business type
              <select value={agentId} onChange={(event) => setAgentId(event.target.value)}>
                <option value="">Choose later</option>
                {AGENT_TEMPLATES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
              </select>
            </label> : null}
            <div className="irie-actions">
              <button type="submit" className="studio-primary" disabled={busy}>{busy ? 'Opening…' : kind === 'agent' ? 'Open agent setup' : 'Open builder'}</button>
              <Link to="/projects">Cancel</Link>
            </div>
            {error ? <p role="alert" className="studio-error">{error}</p> : null}
          </form>
          <Link to={GETDESIGN_SETUP_PATH} className="irie-quiet">Use a GetDesign template ↗</Link>
        </div>
        {kind !== 'agent' ? <div className="irie-entry-sample">
          {starter ? (
            <Link to={`/starter/${starter.id}?gallery=1`}><div className="ws-layout-preview" inert><WebsitePreviewFrame src={'/starter/' + starter.id} mobile={false} /></div><span>Preview {starter.label} ↗</span></Link>
          ) : (
            <Link to="/demo/tonys-dental"><img src="/showcase/tonys-dental-preview.webp" alt="" /><span>Tony’s Dental example ↗</span></Link>
          )}
        </div> : null}
      </section>
    </Workspace>
  );
}
