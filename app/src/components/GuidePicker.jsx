import {useEffect,useRef,useState} from 'react';
import {arrangements} from '../../shared/importedGuide.js';
import {importGuide,mapGuide} from '../lib/importGuide.js';

export default function GuidePicker({guide,change,onReading}) {
  const serial=useRef(0);
  const [error,setError]=useState('');
  const [reading,setReading]=useState(false);
  const [candidate,setCandidate]=useState(null);
  useEffect(()=>()=>{ serial.current++; onReading(false); },[onReading]);
  async function choose(event) {
    const file=event.target.files[0];
    event.target.value='';
    if(!file)return;
    const id=++serial.current;
    setReading(true);
    onReading(true);
    setError('');
    setCandidate(null);
    try {
      const {display,...style}=await importGuide(file);
      const values=mapGuide({...style,display});
      if(!values) throw Error();
      if(id===serial.current) setCandidate(values);
    } catch {
      if(id===serial.current) {
        setError('Check the DESIGN.md header for readable background, text and accent colors. Use one guide per ZIP (16 MB maximum).');
        onReading(false);
      }
    } finally {
      if(id===serial.current) setReading(false);
    }
  }
  const style=candidate || guide;
  return <div className="irie-stack">
    <label className="studio-field">Use your own DESIGN.md or GetDesign ZIP
      <input type="file" accept=".md,.zip" onChange={choose}/>
    </label>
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
      {candidate ? <div className="irie-actions">
        <button type="button" className="studio-secondary" onClick={()=>{change(candidate);setCandidate(null);onReading(false);}}>Use this design guide</button>
        <button type="button" className="irie-quiet" onClick={()=>{setCandidate(null);onReading(false);}}>Cancel import</button>
      </div> : <button type="button" className="irie-quiet" onClick={()=>change(null)}>Remove imported style</button>}
    </>}
  </div>;
}
