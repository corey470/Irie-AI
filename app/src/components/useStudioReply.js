import {useEffect,useRef,useState} from 'react';
import {api} from '../lib/api.js';
import {recordingLines} from '../../shared/miaReplyLibrary.js';

export function useStudioReply(projectId,profile,turn,greeting){
  const [state,setState]=useState(null);
  const player=useRef(greeting);
  player.current=greeting;
  useEffect(()=>{
    if(!projectId || !turn)return;
    const line=recordingLines(profile).find(l=>l.question && (profile.recordings?.find(c=>c.id===l.id)?.text || l.text)===turn.answer);
    let active=true, url;
    const controller=new AbortController();
    function fallback(){
      if(!active)return;
      setState({turn,label:turn.audio?'Local reply · Saved recording':'Local reply · Text'});
      if(turn.audio)player.current?.play(turn.audio);
    }
    if(!line || turn.unanswered || turn.clarification || navigator.onLine===false){
      fallback();
      return;
    }
    setState({turn,label:'Checking with Voice Studio…'});
    const timer=setTimeout(()=>controller.abort(),8000);
    api('/api/projects/'+projectId+'/studio-reply',{method:'POST',body:{line:line.id},signal:controller.signal})
      .then(data=>{
        if(!active)return;
        if(data?.source!=='studio' || data.answer!==turn.answer || !data.audio)return fallback();
        const bytes=Uint8Array.from(atob(data.audio),ch=>ch.charCodeAt(0));
        url=URL.createObjectURL(new Blob([bytes],{type:'audio/wav'}));
        setState({turn,label:'Voice Studio · Approved reply',audio:url});
        player.current?.play(url);
      }).catch(fallback).finally(()=>clearTimeout(timer));
    return ()=>{
      active=false;
      controller.abort();
      clearTimeout(timer);
      if(url)URL.revokeObjectURL(url);
    };
  },[projectId,turn]);
  if(!projectId)return null;
  return state?.turn===turn&&turn ? state : {label:'Voice Studio · Approved questions only'};
}
