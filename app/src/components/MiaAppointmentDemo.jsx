import React, { useEffect, useId, useImperativeHandle, useRef, useState } from 'react';
import { greeting, openings, whitening } from '../lib/dentalDemoScript.js';
import '../styles/dental-demo.css';

export function Waveform() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <path d="M4 10v4m4-7v10m4-13v16m4-13v10m4-7v4" />
    </svg>
  );
}

export default function MiaAppointmentDemo({ panelId, onClose, hidden = false, voiceControlsRef }) {
  const panelTitle = useId();
  const heading = useRef(null);
  const conversation = useRef(null);
  const nextAction = useRef(null);
  const playing = useRef(null);
  const [asked, setAsked] = useState(false);
  const [opening, setOpening] = useState(null);
  const [confirmed, setConfirmed] = useState(false);
  const [voice, setVoice] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [voiceError, setVoiceError] = useState(false);
  const latestReply = confirmed ? opening.confirmation : asked ? whitening : greeting;

  function stopAudio() {
    const audio = playing.current;
    playing.current = null;
    audio?.pause();
    setSpeaking(false);
  }

  function mute() {
    stopAudio();
    setVoice(false);
  }

  useImperativeHandle(voiceControlsRef, () => ({
    start() {
      resetConversation();
      setVoice(true);
      // Stay in the opener's click handler so mobile browsers grant playback.
      readReply(greeting);
    },
    mute,
  }));

  useEffect(() => {
    if (!hidden && panelId) heading.current?.focus({ preventScroll: true });
    if (hidden) {
      mute();
      setVoiceError(false);
    }
  }, [hidden, panelId]);

  useEffect(() => {
    if (conversation.current) conversation.current.scrollTop = conversation.current.scrollHeight;
  }, [asked, opening, confirmed]);

  useEffect(() => {
    if (asked || confirmed) nextAction.current?.focus({ preventScroll: true });
  }, [asked, confirmed]);

  useEffect(() => () => {
    const audio = playing.current;
    playing.current = null;
    audio?.pause();
  }, []);

  function readReply(reply) {
    stopAudio();
    setVoiceError(false);
    const audio = new Audio(reply.audio);
    playing.current = audio;
    function onError() {
      if (playing.current !== audio) return;
      stopAudio();
      setVoice(false);
      setVoiceError(true);
    }
    audio.addEventListener('error', onError, { once: true });
    audio.addEventListener('playing', () => {
      if (playing.current === audio) setSpeaking(true);
    });
    audio.addEventListener('ended', () => {
      if (playing.current === audio) setSpeaking(false);
    });
    audio.play().catch(onError);
  }

  function resetConversation() {
    setAsked(false);
    setOpening(null);
    setConfirmed(false);
  }

  function restart() {
    resetConversation();
    if (voice) readReply(greeting);
    requestAnimationFrame(() => nextAction.current?.focus({ preventScroll: true }));
  }

  return (
    <section id={panelId} className="dental-panel" hidden={hidden} aria-labelledby={panelTitle}>
      <header>
        <span className="dental-talk-icon" data-speaking={speaking}><Waveform /></span>
        <div>
          <h2 id={panelTitle} ref={heading} tabIndex={panelId ? -1 : undefined}>Mia, the receptionist</h2>
          <p>Recorded replies · Sample appointments</p>
        </div>
        {onClose ? (
          <button className="dental-close" type="button" aria-label="Close conversation" onClick={onClose}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
          </button>
        ) : null}
      </header>
      <div className="dental-conversation" ref={conversation} role="log" aria-label="Demo transcript">
        <p><span className="sr-only">Mia: </span>{greeting.text}</p>
        {asked && <><p className="dental-visitor"><span className="sr-only">You: </span>Do you offer whitening consultations?</p><p><span className="sr-only">Mia: </span>{whitening.text}</p></>}
        {confirmed && <p className="dental-confirmation"><span className="sr-only">Mia: </span>{latestReply.text}</p>}
      </div>
      <div className="dental-options">
        {confirmed ? (
          <button className="dental-option" ref={nextAction} type="button" onClick={restart}>Start over</button>
        ) : !asked ? (
          <button className="dental-option" ref={nextAction} type="button" onClick={() => {
            setAsked(true);
            if (voice) readReply(whitening);
          }}>Ask about whitening</button>
        ) : (
          <>
            <div className="dental-times" aria-label="Sample openings" role="group">
              {openings.map((slot, index) => (
                <button className="dental-option" ref={index === 0 ? nextAction : undefined} key={slot.label} type="button" aria-pressed={opening === slot} onClick={() => setOpening(slot)}>{slot.label}</button>
              ))}
            </div>
            <button className="dental-button" type="button" disabled={!opening} onClick={() => {
              setConfirmed(true);
              if (voice) readReply(opening.confirmation);
            }}>Confirm sample appointment</button>
          </>
        )}
        <button className="dental-audio" type="button" aria-pressed={voice} onClick={() => {
          setVoice(!voice);
          if (voice) stopAudio();
          else readReply(latestReply);
        }}><Waveform /> {voice ? 'Mute Mia' : 'Hear Mia'}</button>
        {voiceError && <p className="dental-audio-error" role="status">Audio is unavailable. You can read the conversation above.</p>}
      </div>
    </section>
  );
}
