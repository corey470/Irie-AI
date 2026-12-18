import React, {useState} from 'react';
import {useRouter} from '../lib/router.jsx';
import {useSession} from '../lib/session.jsx';
import '../styles/platform.css';

export const choices=[['both','Talking website'],['agent','AI receptionist'],['website','Website'],['assistant','AI assistant']];
// Keep the business description out of links, browser history and logs.
let pending;
export function useBrief(id){
  const [brief]=useState(()=>id && id===pending?.id ? pending.text : '');
  React.useEffect(()=>{ pending=null; },[]);
  return brief;
}
export function ProjectStart(){
  const {navigate}=useRouter(),{user}=useSession();
  const [kind,setKind]=useState('both');
  const [brief,setBrief]=useState('');
  return <form className="project-start" onSubmit={e=>{
    e.preventDefault();pending=brief.trim() ? {id:crypto.randomUUID(),text:brief.trim()} : null;
    navigate((user?'/projects/new':'/signup')+'?kind='+kind+'&quick=1'+(pending?'&idea='+pending.id:''));
  }}>
    <div className="start-options">{choices.map(([id,label])=><button key={id} type="button" aria-pressed={id===kind} onClick={()=>setKind(id)}>{label}</button>)}</div>
    <div className="start-line"><textarea aria-label="Describe your business" rows="2" maxLength={450}
      placeholder={kind==='website'?'A bakery selling sourdough and pastries in Tampa…':'A salon offering haircuts and color, open Tuesday to Saturday…'}
      value={brief} onChange={e=>setBrief(e.target.value)}/>
      <button type="submit" aria-label="Start project">Start project →</button></div>
    <small>{kind==='both'?'Build your site and practice a visitor conversation with Mia.':kind==='agent'?'Set up a standalone receptionist and rehearse questions, appointments and messages.':kind==='website'?'Choose a layout, edit the page and share a preview.':'Set up a standalone assistant to answer questions about your business.'}</small>
  </form>;
}
