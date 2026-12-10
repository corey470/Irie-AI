import React, { useEffect, useId, useRef, useState } from 'react';
import { speak, speechAvailable, stopSpeaking } from '../lib/speech.js';
import '../styles/dental-demo.css';

const TIMES = ['Monday at 9:00 a.m.', 'Monday at 10:30 a.m.'];
const GREETING = 'Hi, I’m Mia. What can I help you with today?';
const ANSWER = 'We offer whitening consultations. Here are two sample openings for Monday.';

export function Waveform() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <path d="M4 10v4m4-7v10m4-13v16m4-13v10m4-7v4" />
    </svg>
  );
}

export default function MiaAppointmentDemo({ panelId, onClose, hidden = false }) {
  const panelTitle = useId();
  const heading = useRef(null);
  const conversation = useRef(null);
  const nextAction = useRef(null);
  const [asked, setAsked] = useState(false);
  const [time, setTime] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [voice, setVoice] = useState(false);
  const [voiceError, setVoiceError] = useState(false);
  const confirmation = `Your sample whitening consultation is set for ${time}`;
  const latestReply = confirmed ? confirmation : asked ? ANSWER : GREETING;

  useEffect(() => {
    if (!hidden && panelId) heading.current?.focus({ preventScroll: true });
    if (hidden) {
      stopSpeaking();
      setVoice(false);
    }
  }, [hidden, panelId]);

  useEffect(() => {
    if (conversation.current) conversation.current.scrollTop = conversation.current.scrollHeight;
  }, [asked, time, confirmed]);

  useEffect(() => {
    if (asked || confirmed) nextAction.current?.focus({ preventScroll: true });
  }, [asked, confirmed]);

  useEffect(() => () => stopSpeaking(), []);

  function readReply(reply) {
    setVoiceError(false);
    speak(reply, { voiceId: 'brynne', onError: () => setVoiceError(true) });
  }

  function restart() {
    setAsked(false);
    setTime('');
    setConfirmed(false);
    if (voice) readReply(GREETING);
    requestAnimationFrame(() => nextAction.current?.focus({ preventScroll: true }));
  }

  return (
    <section id={panelId} className="dental-panel" hidden={hidden} aria-labelledby={panelTitle}>
      <header>
        <span className="dental-talk-icon"><Waveform /></span>
        <div>
          <h2 id={panelTitle} ref={heading} tabIndex={-1}>Mia, the receptionist</h2>
          <p>Guided demo · Sample appointments</p>
        </div>
        {onClose ? (
          <button className="dental-close" type="button" aria-label="Close conversation" onClick={onClose}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
          </button>
        ) : null}
      </header>
      <div className="dental-conversation" ref={conversation} role="log" aria-label="Demo transcript">
        <p><span className="sr-only">Mia: </span>{GREETING}</p>
        {asked && <><p className="dental-visitor"><span className="sr-only">You: </span>Do you offer whitening consultations?</p><p><span className="sr-only">Mia: </span>{ANSWER}</p></>}
        {confirmed && <p className="dental-confirmation"><span className="sr-only">Mia: </span>{latestReply} This time is for the demo only.</p>}
      </div>
      <div className="dental-options">
        {confirmed ? (
          <button className="dental-option" ref={nextAction} type="button" onClick={restart}>Start over</button>
        ) : !asked ? (
          <button className="dental-option" ref={nextAction} type="button" onClick={() => {
            setAsked(true);
            if (voice) readReply(ANSWER);
          }}>Ask about whitening</button>
        ) : (
          <>
            <div className="dental-times" aria-label="Sample openings" role="group">
              {TIMES.map((slot, index) => (
                <button className="dental-option" ref={index === 0 ? nextAction : undefined} key={slot} type="button" aria-pressed={time === slot} onClick={() => setTime(slot)}>{slot}</button>
              ))}
            </div>
            <button className="dental-button" type="button" disabled={!time} onClick={() => {
              setConfirmed(true);
              if (voice) readReply(confirmation);
            }}>Confirm sample appointment</button>
          </>
        )}
        {speechAvailable() && (
          <button className="dental-audio" type="button" aria-pressed={voice} onClick={() => {
            setVoice(!voice);
            if (voice) stopSpeaking();
            else readReply(latestReply);
          }}><Waveform /> {voice ? 'Mute Mia' : 'Hear Mia'}</button>
        )}
        {voiceError && <p className="dental-audio-error" role="status">Audio is unavailable. You can read the conversation above.</p>}
      </div>
    </section>
  );
}
