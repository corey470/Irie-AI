import {useEffect,useRef,useState} from 'react';
import {arrangements} from '../../shared/importedGuide.js';
import {importGuide,mapGuide} from '../lib/importGuide.js';

export default function GuidePicker({guide,change,onReading}) {
  const serial=useRef(0);
  const [error,setError]=useState('');
  const [reading,setReading]=useState(false);
  useEffect(()=>()=>{ serial.current++; onReading(false); },[onReading]);
  async function choose(event) {
    const file=event.target.files[0];
    event.target.value='';
    if(!file)return;
    const id=++serial.current;
    setReading(true);
    onReading(true);
    setError('');
    change(null);
    try {
      const {display,...style}=await importGuide(file);
      const values=mapGuide({...style,display});
      if(!values) throw Error();
      if(id===serial.current) change(values);
    } catch {
      if(id===serial.current) setError('Check the DESIGN.md header for readable background, text and accent colors. Use one guide per ZIP (16 MB maximum).');
    } finally {
      if(id===serial.current){setReading(false);onReading(false);}
    }
  }
  return <div className="irie-stack">
    <label className="studio-field">Use your own DESIGN.md or GetDesign ZIP
      <input type="file" accept=".md,.zip" onChange={choose}/>
    </label>
    {reading && <small role="status">Reading design…</small>}
    {error && <small role="alert">{error}</small>}
    {guide && <>
      <div className="client-swatches">{[guide.paper,guide.ink,guide.accent].map((color,i)=>
        <span key={i}><i style={{backgroundColor:color}}/>{color}</span>)}</div>
      <label className="studio-field">Page layout
        <select value={guide.layout} onChange={e=>change({...guide,layout:e.target.value})}>
          {Object.entries(arrangements).map(([id,label])=><option key={id} value={id}>{label}</option>)}
        </select>
      </label>
      <small>{guide.family} with a local fallback · {guide.gap}px section spacing. Only approved style settings are saved with the build. Photos come from your business brief.</small>
      <button type="button" className="irie-quiet" onClick={()=>change(null)}>Remove imported style</button>
    </>}
  </div>;
}
