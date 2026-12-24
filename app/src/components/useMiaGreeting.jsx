import React, { useEffect, useRef, useState } from 'react';
import { sharedMiaSample } from '../lib/miaAgentSamples.js';

// Only user gestures start the recording. Never open a microphone or a call here.
export function useMiaGreeting(name) {
  const player = useRef(null);
  const [status, setStatus] = useState('idle');
  const enabled = name?.trim().toLowerCase() === 'mia';

  function pause() {
    const audio = player.current;
    player.current = null;
    audio?.pause();
  }

  function stop() {
    pause();
    setStatus('idle');
  }

  useEffect(() => pause, [name]);

  function play() {
    if (!enabled) return;
    stop();
    const audio = new Audio(sharedMiaSample.audio);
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

  const playing = status === 'playing';
  const control = enabled && <div className="mia-greeting">
    <button type="button" onClick={playing ? stop : play}>{playing ? 'Mute Mia' : 'Hear Mia'}</button>
    {status === 'blocked' && <small role="status">Audio unavailable. Tap Hear Mia to retry.</small>}
  </div>;
  return {play, stop, control};
}

export function useWebsiteMia(name) {
  const [request, setRequest] = useState(null);
  const greeting = useMiaGreeting(name);

  function open(question = '') {
    if (request) greeting.stop();
    else greeting.play();
    setRequest(previous => ({question, id:(previous?.id || 0) + 1}));
  }

  function close() {
    greeting.stop();
    setRequest(null);
  }

  return {request, open, close, greeting};
}
