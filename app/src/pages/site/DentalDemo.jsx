import React, { useEffect, useId, useRef, useState } from 'react';
import { Link } from '../../lib/router.jsx';
import { useSession } from '../../lib/session.jsx';
import { projectEntry } from '../../lib/projectEntry.js';
import MiaAppointmentDemo, { Waveform } from '../../components/MiaAppointmentDemo.jsx';
import DentalHeroFilm from './DentalHeroFilm.jsx';
import '../../styles/dental-demo.css';

const SERVICES = [
  ['Dental checkup', 'An exam, a conversation about what we find, and time for your questions.'],
  ['Teeth cleaning', 'Routine cleaning and a chance to check in on your dental care.'],
  ['Whitening consultation', 'Talk through your options and find out what an appointment involves.'],
];

export default function DentalDemo({ entry }) {
  const { name, city, hoursText } = entry.business;
  const { user } = useSession();
  const buildUrl = projectEntry(user, { kind: 'both' });
  const panelId = useId();
  const voice = useRef(null);
  const opener = useRef(null);
  const services = useRef(null);
  const [open, setOpen] = useState(false);

  function openTalk(event) {
    if (open) return;
    opener.current = event.currentTarget;
    voice.current.start();
    setOpen(true);
  }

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

  function closeTalk() {
    voice.current.mute();
    setOpen(false);
    opener.current?.focus({ preventScroll: true });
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
        <button type="button" className="dental-button dental-nav-action" onClick={openTalk}>Book a demo visit</button>
      </header>

      <main id="clinic">
        <section aria-labelledby="dental-title">
          <div className="dental-intro dental-wrap">
            <h1 id="dental-title">Gentle dentistry.<br />Room to breathe.</h1>
            <div className="dental-intro-copy">
              <p>Checkups, cleanings and whitening in {city}. Start with a question, or choose a time that works for you.</p>
              <button type="button" className="dental-button" onClick={openTalk}>Try a demo appointment <span aria-hidden="true">↗</span></button>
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
        <MiaAppointmentDemo panelId={panelId} onClose={closeTalk} hidden={!open} voiceControlsRef={voice} />
        <button className="dental-launcher" type="button" aria-expanded={open} aria-controls={panelId} onClick={open ? closeTalk : openTalk}>
          <span className="dental-talk-icon"><Waveform /></span> Talk to Mia
        </button>
      </div>
    </div>
  );
}
