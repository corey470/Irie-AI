import {useEffect,useRef,useState} from 'react';
import {arrangements} from '../../shared/importedGuide.js';
import {importGuide,mapGuide} from '../lib/importGuide.js';
import {api} from '../lib/api.js';

export default function GuidePicker({guide,change,onReading,compact=false,preview}) {
  const serial=useRef(0);
  const code=useRef(null);
  const input=useRef(null);
  const [error,setError]=useState('');
  const [reading,setReading]=useState(false);
  const [candidate,setCandidate]=useState(null);
  const [reference,setReference]=useState(null);
  const [url,setUrl]=useState('');
  const request=useRef(null);
  useEffect(()=>()=>{ serial.current++; request.current?.abort(); onReading(false); },[onReading]);
  async function read(getGuide, fallback) {
    const id=++serial.current;
    request.current?.abort();
    const controller=new AbortController();
    request.current=controller;
    setReading(true);
    onReading(true);
    setError('');
    setCandidate(null);
    setReference(null);
    try {
      const result=await getGuide(controller.signal);
      if(!result.guide) throw new Error();
      if(id===serial.current) {
        setCandidate(result.guide);
        setReference(result.source ? result : null);
      }
    } catch (error) {
      if(id===serial.current) {
        setError(error.status ? error.message : fallback);
        onReading(false);
      }
    } finally {
      if(id===serial.current) {request.current=null;setReading(false);}
    }
  }
  function choose(event) {
    const file=event.target.files[0];
    event.target.value='';
    if(file) void read(async()=>({guide:mapGuide(await importGuide(file))}),
      'Check the DESIGN.md header for readable background, text and accent colors. Use one guide per ZIP (16 MB maximum).');
  }
  function generate() {
    if(!url.trim() || reading) return;
    void read(signal=>api('/api/website-guide',{method:'POST',body:{url:url.trim()},signal}), 'Irie couldn’t read this website. Try again.');
  }
  function clearCandidate() {
    setCandidate(null);
    setReference(null);
    onReading(false);
  }
  const style=candidate || guide;
  useEffect(()=>{
    preview?.(candidate);
    return ()=>preview?.(null);
  },[candidate,preview]);
  if (compact) return <div className="first-guide">
    <div className="first-bar">
      {style ? <strong className="guide-name">{candidate ? 'Review style' : 'Style applied'}</strong>
        : <label htmlFor="guide-address">Design reference <span>(optional)</span></label>}
      <button type="button" className="first-upload" onClick={()=>input.current.click()} disabled={reading}>
        <svg viewBox="0 0 20 20" width="15" height="15" stroke="currentColor" fill="none" strokeWidth="1.6" aria-hidden="true"><path d="M10 13V2M5 7l5-5 5 5M3 12v5h14v-5"/></svg>
        Import DESIGN.md or ZIP
      </button>
      <input type="file" hidden aria-label="Use your own DESIGN.md or GetDesign ZIP" ref={input} accept=".md,.zip" onChange={choose}/>
    </div>
    {!style && <div className="first-url">
      <input id="guide-address" type="text" inputMode="url" aria-label="Website URL for a design guide"
        value={url} maxLength={600} placeholder="Paste a website URL" onChange={e=>{setUrl(e.target.value);setError('')}}
        onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();generate();}}}/>
      <button type="button" onClick={generate} disabled={reading || !url.trim()} aria-label="Generate design guide">{reading?'Reading…':'Generate guide'}</button>
    </div>}
    {error && <small role="alert">{error}</small>}
    {style && <div className="guide-choice">
      <div className="first-bar">
        <div aria-label="Background, text and accent colors" className="first-swatches">{[style.paper,style.ink,style.accent].map((c,i)=>
          <span key={i} style={{backgroundColor:c}} title={c} aria-label={c}/>)}</div>
        <span className="first-family">{style.family}</span>
        <select aria-label="Page layout" value={style.layout} onChange={e=>(candidate ? setCandidate : change)({...style,layout:e.target.value})}>
          {Object.entries(arrangements).map(([id,label])=><option key={id} value={id}>{label}</option>)}
        </select>
      </div>
      <div className="first-bar">
        {candidate ? <>
          <button type="button" className="first-apply" onClick={()=>{change(candidate);clearCandidate();}}>Use this design guide</button>
          <button type="button" onClick={clearCandidate}>Cancel guide</button>
        </> : <button type="button" onClick={()=>change(null)}>Remove imported style</button>}
        {reference && <button type="button" aria-haspopup="dialog" onClick={()=>code.current.showModal()}>Review DESIGN.md</button>}
      </div>
      {reference && <dialog className="first-dialog guide-source" ref={code} aria-label="Generated DESIGN.md">
        <div className="first-bar"><strong>DESIGN.md</strong>
          <a download="DESIGN.md" href={'data:text/markdown;charset=utf-8,'+encodeURIComponent(reference.markdown)}>Download DESIGN.md</a>
          <button type="button" aria-label="Close design guide" onClick={()=>code.current.close()}>×</button>
        </div>
        <small>{reference.source}</small>
        {reference.defaults.length>0 && <p>Default values: {reference.defaults.join(', ')}.</p>}
        <pre tabIndex={0}>{reference.markdown}</pre>
      </dialog>}
    </div>}
  </div>;
  return <div className="irie-stack">
    <label className="studio-field">Use your own DESIGN.md or GetDesign ZIP
      <input type="file" accept=".md,.zip" onChange={choose}/>
    </label>
    <label className="studio-field">Website URL for a design guide
      <input type="text" inputMode="url" value={url} maxLength={600} placeholder="yourbusiness.com"
        onChange={event=>setUrl(event.target.value)}
        onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();generate();}}}/>
    </label>
    <button type="button" className="studio-secondary" onClick={generate} disabled={reading || !url.trim()}>Generate design guide</button>
    {reading && <small role="status">Reading design…</small>}
    {error && <small role="alert">{error}</small>}
    {style && <>
      <div className="client-swatches" aria-label="Background, text and accent colors">{[style.paper,style.ink,style.accent].map((color,i)=>
        <span key={i}><i style={{backgroundColor:color}}/>{color}</span>)}</div>
      <label className="studio-field">Page layout
        <select value={style.layout} onChange={e=>(candidate ? setCandidate : change)({...style,layout:e.target.value})}>
          {Object.entries(arrangements).map(([id,label])=><option key={id} value={id}>{label}</option>)}
        </select>
      </label>
      <small>{style.family} with a local fallback · {style.gap}px section spacing.</small>
      {reference && <details>
        <summary>Review generated DESIGN.md</summary>
        <small>Source: {reference.source}</small>
        {reference.defaults.length > 0 && <p>Irie supplied {reference.defaults.join(', ')} where it couldn’t measure a value.</p>}
        <pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{reference.markdown}</pre>
        <a download="DESIGN.md" href={'data:text/markdown;charset=utf-8,'+encodeURIComponent(reference.markdown)}>Download DESIGN.md</a>
      </details>}
      {candidate ? <div className="irie-actions">
        <button type="button" className="studio-secondary" onClick={()=>{change(candidate);clearCandidate();}}>Use this design guide</button>
        <button type="button" className="irie-quiet" onClick={clearCandidate}>Cancel guide</button>
      </div> : <button type="button" className="irie-quiet" onClick={()=>change(null)}>Remove imported style</button>}
    </>}
  </div>;
}
