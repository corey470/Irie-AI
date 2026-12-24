import {recordedAnswer} from '../../shared/miaReplyLibrary.js';
import React, { useEffect, useRef, useState } from 'react';
import { sharedMiaSample } from '../lib/miaAgentSamples.js';

// Only user gestures start the recording. Never open a microphone or a call here.
export function useMiaGreeting(name) {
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

  function play(src=sharedMiaSample.audio) {
    if (!enabled) return;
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

  function toggle() {
    if(status==='playing') {
      muted.current=true;
      pause();
      setStatus('idle');
    } else {
      muted.current=false;
      play(lastClip.current || sharedMiaSample.audio);
    }
  }

  const playing = status === 'playing';
  const control = enabled && <div className="mia-greeting">
    <button type="button" onClick={toggle}>{playing ? 'Mute Mia' : 'Hear Mia'}</button>
    {status === 'blocked' && <small role="status">Audio unavailable. Tap Hear Mia to retry.</small>}
  </div>;
  return {play, stop, control, replay:src=>{muted.current=false;play(src);}};
}

export function useWebsiteMia(name,profile) {
  const [request, setRequest] = useState(null);
  const greeting = useMiaGreeting(name);

  function open(question = '') {
    const clip=question && profile ? recordedAnswer(profile,question).audio : null;
    if (clip) greeting.play(clip);
    else if (request) greeting.stop();
    else greeting.play(profile?.intro?.audio || profile?.recordings?.find(line=>line.id==='welcome')?.audio);
    setRequest(previous => ({question, id:(previous?.id || 0) + 1}));
  }

  function close() {
    greeting.stop();
    setRequest(null);
  }

  return {request, open, close, greeting};
}
