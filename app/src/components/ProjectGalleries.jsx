import { customerWorkspace, freeBeta } from '../lib/beta.js';
import React, { useEffect, useRef, useState } from 'react';
import { AGENT_TEMPLATES } from '../../shared/templates.js';
import { miaAgentSamples } from '../lib/miaAgentSamples.js';
import WebsitePreviewFrame from './WebsitePreviewFrame.jsx';
import { Dialog, Icon, ProjectMark } from './WorkspaceTools.jsx';

const presets = [
  ['hvac', 'Plumbing & HVAC line', 'Service', ['housecall-pro.svg','google-sheets.png']],
  ['salon', 'Salon booking', 'Booking', ['square.png']],
  ['law', 'Law firm intake', 'Intake', ['googlecalendar.png','hubspot.png']],
  ['business', 'AI agency demo line', 'Sales', ['cal-com.png','hubspot.png']],
];
const websites = [['mono','Modular home builder'],['terra','Forest conservation'],['katachi','Furniture studio'],['fizz','Energy drink brand'],['essence','Fine dining']];
const talkingSites = [['spacex','Space Company'],['stillness','Meditation app'],['optimus','AI agency']];

function Shelf({ title, children, agents }) {
  const row = useRef(null);
  const [edges, setEdges] = useState([true, true]);
  useEffect(() => {
    const el = row.current;
    const measure = () => setEdges([el.scrollLeft <= 1, el.scrollLeft + el.clientWidth >= el.scrollWidth - 1]);
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    el.addEventListener('scroll', measure);
    return () => { observer.disconnect(); el.removeEventListener('scroll', measure); };
  }, []);
  return <section aria-label={title} className="ws-section">
    <header><h2>{title}</h2>
      {!(edges[0] && edges[1]) && <div className="ws-pager">
        {['prev', 'next'].map((name, i) => <button type="button" className="ws-icon" key={name} disabled={edges[i]}
          aria-label={(i ? 'More ' : 'Back through ') + title}
          onClick={() => row.current.scrollBy({ left: (i ? 1 : -1) * (row.current.firstElementChild.offsetWidth + 12),
            behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })}>
          <Icon name={name} size={14} /></button>)}
      </div>}
    </header>
    <div className={'ws-shelf' + (agents ? ' ws-presets' : '')} ref={row}>{children}</div>
  </section>;
}

export default function ProjectGalleries({ create, busy, error }) {
  const [preview, setPreview] = useState(null);
  const [playing, setPlaying] = useState('');
  const [audioError, setAudioError] = useState(false);
  const player = useRef(null);
  useEffect(() => {
    const el = player.current;
    return () => el.pause();
  }, []);
  function listen(id) {
    const el = player.current;
    el.pause();
    setAudioError(false);
    if (playing === id) { setPlaying(''); return; }
    el.src = miaAgentSamples[id].audio;
    setPlaying(id);
    el.play().catch(e => {
      if (e.name !== 'AbortError') { setPlaying(''); setAudioError(true); }
    });
  }


  return <>
    <Shelf title={customerWorkspace?"Agent templates · Mia voice samples":"Agent Templates"} agents>
      {presets.map(([id, label, tag, icons], i) => {
        const preset = AGENT_TEMPLATES.find(item => item.id === id);
        return <article key={id} className="ws-agent">
          <button disabled={busy} aria-label={'Use the ' + label + ' template'}
            onClick={() => create({ kind: 'agent', name: label, agentPreset:id, industry: preset.industry, templateId: preset.template, business: { industry: preset.industry } })}>
            <span className="ws-art"><ProjectMark color={i} project={{kind:'agent'}} /><small>{tag}</small></span>
            <strong>{label}</strong><span>{customerWorkspace?{salon:'Practice a new client visit.',law:'Try a first inquiry.',hvac:'Rehearse a repair request.',business:'Test your business introduction.'}[id]:preset.blurb}</span>
          </button>
          <footer>{!freeBeta && icons.map(icon => <img key={icon} width="16" height="16" src={'/logos/' + icon} alt={icon.split('.')[0]} />)}
            {miaAgentSamples[id] && <button type="button" aria-pressed={playing === id} onClick={() => listen(id)}>
              {playing === id ? 'Ⅱ Stop' : '▶ Listen'}
            </button>}
          </footer>
        </article>;
      })}
    </Shelf>
    <audio ref={player} onEnded={() => setPlaying('')} />
    {audioError && <p role="alert">Couldn’t play this recording. Try again.</p>}
    {['website','both'].map(kind => {
      const talking = kind === 'both';
      const layouts = kind === 'both' ? talkingSites : websites;
      return <Shelf key={kind} title={talking ? 'AI Talking Website Templates' : 'Website Templates'}>
        {layouts.map(([id, title], i) => {
          const color = (i + (talking ? 4 : 1)) % 6;
          return <button className="ws-template" key={id} aria-label={title} onClick={() => {
            player.current.pause(); setPlaying(''); setPreview({ id, kind, title, color });
          }}>
            <span className="ws-poster">
              <span inert><WebsitePreviewFrame src={'/starter/' + id} mobile={false} /></span>
              {talking && <span className="ws-mia"><ProjectMark color={color} project={{kind:'agent'}} />Mia</span>}
              <span className="ws-hover">Preview</span>
            </span>
            <span><ProjectMark color={color} />{title}</span>
          </button>;
        })}
      </Shelf>;
    })}
    {preview && <Dialog label={preview.title} close={() => setPreview(null)} className="ws-template-dialog">
      <header>
        <ProjectMark color={preview.color} />
        <div><h2>{preview.title}</h2><p>{preview.kind === 'both' ? 'Talking website · Try Mia in your draft' : 'Website'}</p></div>
        <button type="button" className="ws-primary" disabled={busy} onClick={() => create({ kind:customerWorkspace ? preview.kind : 'website', studio:{ start:preview.id } })}>
          {busy ? 'Opening…' : 'Use template'}
        </button>
        <button type="button" className="ws-icon" aria-label="Close" onClick={() => setPreview(null)}><Icon name="close" /></button>
      </header>
      {error && <p role="alert">{error}</p>}
      <iframe title={preview.title + ' preview'} src={'/starter/' + preview.id} />
    </Dialog>}
  </>;
}
