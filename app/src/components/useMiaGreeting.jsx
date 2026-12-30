import {greetingClip,conversationReply} from '../../shared/miaReplyLibrary.js';
import React, { useEffect, useRef, useState } from 'react';
import { sharedMiaSample } from '../lib/miaAgentSamples.js';

// Only user gestures start the recording. Never open a microphone or a call here.
export function useMiaGreeting(name, sample=sharedMiaSample.audio, recordings) {
  const player = useRef(null);
  const [status, setStatus] = useState('idle');
  const muted = useRef(false);
  const lastClip = useRef(null);
  const enabled = name?.trim().toLowerCase() === 'mia';

  function pause() {
    const audio = player.current;
    player.current = null;
    audio?.pause();
  }

  function stop() {
    lastClip.current=null;
    pause();
    setStatus('idle');
  }

  useEffect(() => pause, [name]);

  // A phone can suspend audio mid-reply. Keep the replay target and mute
  // preference, but let the visitor decide when to start playing again.
  useEffect(()=>{
    if (!enabled) return;
    function quiet(){
      if (!player.current) return;
      pause();
      setStatus('idle');
    }
    function visibility(){if(document.hidden)quiet()}
    document.addEventListener('visibilitychange',visibility);
    document.addEventListener('freeze',quiet);
    window.addEventListener('pagehide',quiet);
    return ()=>{
      document.removeEventListener('visibilitychange',visibility);
      document.removeEventListener('freeze',quiet);
      window.removeEventListener('pagehide',quiet);
    };
  },[enabled]);

  function play(src=sample) {
    if (!enabled || !src) return;
    pause();
    lastClip.current=src;
    if (muted.current) return;
    const audio = new Audio(src);
    player.current = audio;
    setStatus('playing');
    function finish(next) {
      if (player.current !== audio) return;
      pause();
      setStatus(next);
    }
    audio.onended = () => finish('idle');
    audio.onerror = () => finish('blocked');
    // Call play before the tap handler returns, including on mobile Safari.
    audio.play().catch(() => finish('blocked'));
  }

  // Never restart sound in the background. Repoint the last replay target
  // when its immutable recording URL is replaced or withdrawn.
  const prior=useRef(recordings);
  useEffect(()=>{
    const clip=prior.current?.find(row=>row.audio===lastClip.current);
    prior.current=recordings;
    if (clip) lastClip.current=recordings?.find(row=>row.id===clip.id)?.audio || null;
  },[recordings]);

  function toggle() {
    if(status==='playing') {
      muted.current=true;
      pause();
      setStatus('idle');
    } else {
      muted.current=false;
      play(lastClip.current || sample);
    }
  }

  const playing = status === 'playing';
  const control = enabled && (sample || lastClip.current) && <div className="mia-greeting">
    <button type="button" onClick={toggle}>{playing ? 'Mute Mia' : 'Hear Mia'}</button>
    {status === 'blocked' && <small role="status">Audio unavailable. Tap Hear Mia to retry.</small>}
  </div>;
  return {play, stop, control, replay:src=>{muted.current=false;play(src);}};
}

export function useWebsiteMia(name,profile,studioPilot=false) {
  const [request, setRequest] = useState(null);
  // A generic voice sample must not contradict a saved, text-only greeting.
  const greeting = useMiaGreeting(name,profile?.greeting ? null : sharedMiaSample.audio,profile?.recordings);
  const intro=greetingClip(profile);

  function open(question = '') {
    const clip=question && profile ? conversationReply(profile,question).audio : null;
    if (question && studioPilot) greeting.stop();
    else if (clip) greeting.play(clip);
    else if (request) greeting.stop();
    else greeting.play(intro?.audio);
    setRequest(previous => ({question, id:(previous?.id || 0) + 1}));
  }

  function close() {
    greeting.stop();
    setRequest(null);
  }

  return {request, open, close, greeting};
}
