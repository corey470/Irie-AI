import React, { useEffect, useId, useRef, useState } from 'react';
import { Link } from '../../lib/router.jsx';
import { speak, speechAvailable, stopSpeaking } from '../../lib/speech.js';
import DentalHeroFilm from './DentalHeroFilm.jsx';
import '../../styles/dental-demo.css';

const SERVICES = [
  ['Dental checkup', 'An exam, a conversation about what we find, and time for your questions.'],
  ['Teeth cleaning', 'Routine cleaning and a chance to check in on your dental care.'],
  ['Whitening consultation', 'Talk through your options and find out what an appointment involves.'],
];

const TIMES = ['Monday at 9:00 a.m.', 'Monday at 10:30 a.m.'];
const GREETING = 'Hi, I’m Mia. What can I help you with today?';
const ANSWER = 'We offer whitening consultations. Here are two sample openings for Monday.';

function Waveform() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <path d="M4 10v4m4-7v10m4-13v16m4-13v10m4-7v4" />
    </svg>
  );
}

export default function DentalDemo({ entry }) {
  const { name, city, hoursText } = entry.business;
  const buildUrl = `/signup?kind=both&template=${entry.templateId}`;
  const panelId = useId();
  const panelTitle = useId();
  const launcher = useRef(null);
  const heading = useRef(null);
  const conversation = useRef(null);
  const nextAction = useRef(null);
  const services = useRef(null);
  const [open, setOpen] = useState(false);
  const [asked, setAsked] = useState(false);
  const [time, setTime] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [voice, setVoice] = useState(false);
  const [voiceError, setVoiceError] = useState(false);
  const confirmation = `Your sample whitening consultation is set for ${time}`;
  const latestReply = confirmed ? confirmation : asked ? ANSWER : GREETING;

  useEffect(() => {
    if (open) heading.current?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    if (open && conversation.current) conversation.current.scrollTop = conversation.current.scrollHeight;
  }, [open, asked, time, confirmed]);

  useEffect(() => {
    nextAction.current?.focus({ preventScroll: true });
  }, [asked, confirmed]);

  useEffect(() => () => stopSpeaking(), []);

  useEffect(() => {
    const prefersStill = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (prefersStill.matches || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.dataset.revealed = 'true';
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.25 });
    services.current.querySelectorAll('[data-dental-reveal]').forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  function readReply(reply) {
    setVoiceError(false);
    speak(reply, { voiceId: 'brynne', onError: () => setVoiceError(true) });
  }

  function closeTalk() {
    stopSpeaking();
    setVoice(false);
    setOpen(false);
    launcher.current?.focus();
  }

  function restart() {
    setAsked(false);
    setTime('');
    setConfirmed(false);
    if (voice) readReply(GREETING);
  }

  return (
    <div className="dental-demo">
      <div className="dental-preview">
        <Link to="/templates">All templates</Link>
        <span>Irie AI demo</span>
        <Link to={buildUrl}>Build your own <span aria-hidden="true">↗</span></Link>
      </div>

      <header className="dental-nav dental-wrap">
        <a className="dental-wordmark" href="#clinic">{name}</a>
        <nav aria-label="Clinic">
          <a href="#services">Services</a>
          <a href="#hours">Hours</a>
        </nav>
        <button type="button" className="dental-button dental-nav-action" onClick={() => setOpen(true)}>Book a demo visit</button>
      </header>

      <main id="clinic">
        <section aria-labelledby="dental-title">
          <div className="dental-intro dental-wrap">
            <h1 id="dental-title">Gentle dentistry.<br />Room to breathe.</h1>
            <div className="dental-intro-copy">
              <p>Checkups, cleanings and whitening in {city}. Start with a question, or choose a time that works for you.</p>
              <button type="button" className="dental-button" onClick={() => setOpen(true)}>Try a demo appointment <span aria-hidden="true">↗</span></button>
            </div>
          </div>
          <DentalHeroFilm suspended={open} />
        </section>

        <section id="services" className="dental-services dental-wrap" ref={services} aria-labelledby="dental-services-title">
          <div className="dental-services-intro">
            <h2 id="dental-services-title">Care for your smile.</h2>
            <figure className="dental-services-photo" data-dental-reveal>
              <img src="/showcase/tonys-shade-guide.webp" width="1100" height="733" loading="lazy" decoding="async" alt="A porcelain tooth shade guide on the clinic’s stone counter" />
            </figure>
          </div>
          <dl>
            {SERVICES.map(([name, description]) => (
              <div className="dental-service-row" data-dental-reveal key={name}>
                <dt>{name}</dt>
                <dd>{description}</dd>
              </div>
            ))}
          </dl>
        </section>

        <footer id="hours" className="dental-hours">
          <div className="dental-wrap">
            <h2>Office hours</h2>
            <p>{hoursText} · {city}, Texas</p>
            <p className="dental-demo-note">{name} is a fictional clinic for this Irie AI demo.</p>
          </div>
        </footer>
      </main>

      <div className="dental-talk" onKeyDown={(event) => {
        if (open && event.key === 'Escape') closeTalk();
      }}>
        {open ? (
          <section id={panelId} className="dental-panel" aria-labelledby={panelTitle}>
            <header>
              <span className="dental-talk-icon"><Waveform /></span>
              <div>
                <h2 id={panelTitle} ref={heading} tabIndex={-1}>Mia, the receptionist</h2>
                <p>Guided demo · Sample appointments</p>
              </div>
              <button className="dental-close" type="button" aria-label="Close conversation" onClick={closeTalk}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
              </button>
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
        ) : null}
        <button className="dental-launcher" ref={launcher} type="button" aria-expanded={open} aria-controls={open ? panelId : undefined} onClick={() => open ? closeTalk() : setOpen(true)}>
          <span className="dental-talk-icon"><Waveform /></span> Talk to Mia
        </button>
      </div>
    </div>
  );
}
