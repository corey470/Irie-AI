import {useEffect,useRef,useState} from 'react';
import {createMiaSession,resting} from '../../shared/mia/session.js';
import {browserSpeech} from '../../shared/mia/browser.js';

const guidance={
  silent:'I didn’t catch any words. Try again or type your answer.',
  denied:'Microphone access is off. Allow it in browser settings or type here.',
  unavailable:'The microphone is unavailable. You can type instead.',
  interrupted:'Listening stopped before the answer was clear. Please retry or type it.',
  offline:'Speech recognition lost its connection. Try again when connected or type here.',
  playback:'Audio could not play. Check the words on screen and try again.',
  response:'The answer took too long or failed. Please try again.',
};

export function useMiaSession(respond,onReply,panel={current:null}){
  const [state,setState]=useState(resting);
  const [audio,setAudio]=useState({mic:false,voice:false});
  const engine=useRef(null);
  const handlers=useRef({respond,onReply});
  useEffect(()=>{handlers.current={respond,onReply}},[respond,onReply]);
  useEffect(()=>{
    const drivers=browserSpeech(window);
    setAudio({mic:!!drivers.listen,voice:!!drivers.speak});
    const session=createMiaSession({...drivers,notify:setState,
      respond:(...args)=>handlers.current.respond(...args),
      onReply:(...args)=>handlers.current.onReply(...args)});
    engine.current=session;
    function stop(){
      if (!['idle','paused','complete'].includes(session.state.phase))session.pause();
    }
    function visibility(){if(document.hidden)stop()}
    function collapsed(e){
      if (e.target===panel.current && !e.target.open) stop();
    }
    document.addEventListener('toggle',collapsed,true);
    document.addEventListener('visibilitychange',visibility);
    document.addEventListener('freeze',stop);
    window.addEventListener('pagehide',stop);
    return ()=>{
      engine.current=null;
      session.dispose();
      document.removeEventListener('toggle',collapsed,true);
      document.removeEventListener('visibilitychange',visibility);
      document.removeEventListener('freeze',stop);
      window.removeEventListener('pagehide',stop);
    };
  },[]);
  const idle=['idle','paused','complete'].includes(state.phase);
  return {engine,audio,idle,...state,message:guidance[state.error]};
}
