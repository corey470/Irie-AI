import ProductGallery from '../components/ProductGallery.jsx';
import {ProjectStart} from '../components/ProjectStart.jsx';
import {Logo} from '../components/Ui.jsx';
import { customerWorkspace, freeBeta } from '../lib/beta.js';
import { supportLink } from '../lib/support.js';
import React, { useEffect, useRef, useState } from 'react';
import MiaAppointmentDemo, { Waveform } from '../components/MiaAppointmentDemo.jsx';
import TalkingWebsiteDemos from '../components/TalkingWebsiteDemos.jsx';
import { Link, useQuery, useRouter } from '../lib/router.jsx';
import { captureSignupCampaign } from '../lib/signupCampaign.js';
import { operatorEntry } from '../lib/projectEntry.js';
import { useSession } from '../lib/session.jsx';
import DentalHeroFilm from './site/DentalHeroFilm.jsx';
import '../styles/home.css';

const CLINIC = '/demo/tonys-dental';

function Arrow({ diagonal = false }) {
  return (
    <svg className="home-arrow" width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d={diagonal ? 'M5 15 15 5M6 5h9v9' : 'M3 10h13m-5-5 5 5-5 5'} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Brand() {
  return (
    <Link to="/" className="home-brand" aria-label="Irie AI home">
      <Logo withWord={false} />
      <img className="home-brand-wordmark" src="/irie-voice-wordmark.webp" alt="" width="264" height="87" />
    </Link>
  );
}

export function BuildLink({ to, children = 'Add a business' }) {
  return <Link className="home-cta" to={to}>{children}<Arrow /></Link>;
}

function HomeProjectStart({ user }) {
  const { navigate } = useRouter();
  const [source, setSource] = useState('');
  const [error, setError] = useState('');

  function openProject(event) {
    event.preventDefault();
    const value = source.trim();
    let url;
    if (value) {
      try {
        const address = new URL(value.includes('://') ? value : `https://${value}`);
        if (!['http:', 'https:'].includes(address.protocol) || !address.hostname.includes('.') || address.username || address.password) throw new Error();
        url = address.href;
      } catch {
        setError('Enter a public business website, such as example.com.');
        return;
      }
    }
    navigate(operatorEntry(user, { source: url }));
  }

  return (
    <section id="start" className="home-start" aria-labelledby="home-start-title">
      <div className="home-wrap home-start-inner">
        <div>
          <h2 id="home-start-title">Building for a client?</h2>
          <p className="home-description">Import their existing website into your client workspace.</p>
        </div>
        <form onSubmit={openProject}>
          <label htmlFor="home-source">Business website</label>
          <div className="home-source">
            <input id="home-source" value={source} onChange={(event) => { setSource(event.target.value); setError(''); }}
              required inputMode="url" autoCapitalize="off" spellCheck={false} maxLength={600} placeholder="example.com"
              aria-invalid={Boolean(error)} aria-describedby={error ? 'home-source-error' : undefined} />
            <button className="home-cta" type="submit">Add business <Arrow /></button>
          </div>
          {error ? <p id="home-source-error" role="alert">{error}</p> : null}
        </form>
      </div>
    </section>
  );
}

export default function Home() {
  const { user } = useSession();
  const query = useQuery();
  const dialog = useRef(null);
  const miaTrigger = useRef(null);
  const heroVoice = useRef(null);
  const inlineVoice = useRef(null);
  const [miaOpen, setMiaOpen] = useState(false);
  useEffect(() => { if (!user) captureSignupCampaign(query); }, [query, user]);
  const start = user ? '/projects/new?quick=1' : '/signup?quick=1';

  function openMia(event) {
    miaTrigger.current = event.currentTarget;
    dialog.current.showModal();
    inlineVoice.current.mute();
    heroVoice.current.start();
    setMiaOpen(true);
  }

  function closeMia() {
    heroVoice.current.mute();
    setMiaOpen(false);
    miaTrigger.current?.focus({ preventScroll: true });
  }

  return (
    <div className="irie-home">
      <a className="home-skip" href="#main">Skip to content</a>
      <header className="home-header">
        <div className="home-wrap home-header-row">
          <Brand />
          <nav className="home-nav" aria-label="Main navigation">
            <a href="#demo-gallery">Demos</a>
            <Link to="/templates">Templates</Link>
            <Link to={freeBeta ? '/#how-it-works' : '/pricing'}>{freeBeta ? 'How it works' : 'Pricing'}</Link>
          </nav>
          <div className="home-account">
            <Link to={user ? '/projects' : '/login'}>{user ? 'My projects' : 'Sign in'}</Link>
            <Link to={start} className="home-header-cta">{user ? 'New project' : 'Start building'}<Arrow /></Link>
          </div>
        </div>
      </header>

      <main id="main">
        <section className="home-wrap home-hero" aria-labelledby="home-title">
          <div className="home-hero-copy">
            <p className="home-label">{customerWorkspace ? 'Websites · AI receptionists · Assistants' : 'Websites for local businesses'}</p>
            <h1 id="home-title">Build Your First{' '}<em>Talking Website.</em></h1>
            <p className="home-description">{customerWorkspace ? 'Build a site from one of 23 templates. Give Mia your business details and practice answering questions, booking a visit, or taking a message.' : 'Start with a template and your business details. Add Mia to answer visitors’ questions and help them book appointments.'}</p>
            {customerWorkspace && <ProjectStart/>}
            <div className="home-actions">
              {!customerWorkspace && <BuildLink to={start}>{user ? 'Build a new site' : 'Start free'}</BuildLink>}
              <button type="button" className="home-text-link" aria-haspopup="dialog" aria-controls="home-mia" onClick={openMia}>
                {customerWorkspace ? 'Try Mia without signing up' : 'Try Mia'} <Arrow />
              </button>
              {customerWorkspace && <Link className="home-text-link" to="/templates">View templates <Arrow /></Link>}
            </div>
            <p className="home-free-note">{freeBeta ? 'No card needed. Share a preview link or download your website. Live voice, hosted publishing and paid AI are paused.' : <>{user ? 'Build a private preview with your credits.' : '50 template credits. No card needed.'} AI generation and publishing require a paid plan.</>}</p>
          </div>
          <div className="home-feature">
            <div className="home-feature-media">
              <DentalHeroFilm suspended={miaOpen} />
              <div className="home-clinic-label">Tony’s Dental</div>
              <button type="button" className="home-mia-trigger" aria-haspopup="dialog" aria-controls="home-mia" onClick={openMia}>
                <span className="home-mia-wave"><Waveform /></span>
                <span>Tap to talk to Mia<small>Recorded demo</small></span>
              </button>
            </div>
            <Link to={CLINIC} className="home-feature-caption">
              <span>See the clinic’s talking website</span>
              <Arrow diagonal />
            </Link>
          </div>
        </section>

        {customerWorkspace ? <ProductGallery user={user}/> : <HomeProjectStart user={user} />}

        <section id="demo" className="home-demo-band" aria-labelledby="home-demo-title">
          <div className="home-wrap home-demo">
            <div className="home-demo-copy">
              <p className="home-label">Try a guided appointment</p>
              <h2 id="home-demo-title">Meet Mia at<br className="home-desktop-break" /> the front desk.</h2>
              <p className="home-description">Ask about whitening, hear Mia’s recorded replies, and confirm a sample visit on the practice calendar.</p>
              <Link to={CLINIC} className="home-text-link">Visit the full clinic demo <Arrow diagonal /></Link>
            </div>
            <div className="home-appointment">
              <MiaAppointmentDemo voiceControlsRef={inlineVoice} />
            </div>
          </div>
        </section>

        <section id="how-it-works" className="home-wrap home-how" aria-labelledby="home-how-title">
          <div className="home-how-copy">
            <h2 id="home-how-title">{customerWorkspace?'From idea to conversation.':'From prospect to client.'}</h2>
            {customerWorkspace ? <ol className="home-steps">
              <li><strong>Start with a template.</strong><p>Build a website, set up an agent, or create a website with Mia.</p></li>
              <li><strong>Try your receptionist.</strong><p>Give Mia your services and hours. Rehearse questions, bookings, cancellations and messages.</p></li>
              <li><strong>Share your work.</strong><p>Send a website preview with or without Mia’s scripted demo, or download your site.</p></li>
            </ol> : <ol className="home-steps">
              <li><strong>Add a business.</strong><p>Save its website, review what it offers, and keep a follow-up date.</p></li>
              <li><strong>Build a talking preview.</strong><p>Pick a GetDesign.md template and give Mia the business’s details and test calendar.</p></li>
              <li><strong>Send the owner a link.</strong><p>Let them try Mia for a week, then keep the site and conversations together when they become a client.</p></li>
            </ol>}
          </div>
          <TalkingWebsiteDemos />
        </section>

        <section className="home-close" aria-labelledby="home-close-title">
          <div className="home-wrap home-close-inner">
            <h2 id="home-close-title">{customerWorkspace ? 'What will you build?' : 'Build a demo for your next prospect.'}</h2>
            {customerWorkspace ? <BuildLink to={start}>{user ? 'New project' : 'Start building'}</BuildLink> : <BuildLink to={operatorEntry(user)} />}
          </div>
        </section>
      </main>

      <dialog className="home-mia-dialog" id="home-mia" ref={dialog} aria-label="Mia at Tony’s Dental" onClose={closeMia}>
        <MiaAppointmentDemo voiceControlsRef={heroVoice} onClose={() => dialog.current.close()} />
      </dialog>

      <footer className="home-wrap home-footer">
        <Brand />
        <nav aria-label="Footer">
          <Link to={freeBeta ? '/#how-it-works' : '/pricing'}>{freeBeta ? 'How it works' : 'Pricing'}</Link>
          <Link to="/templates">Templates</Link>
          {!freeBeta && <Link to="/integrations">Integrations</Link>}
          {!freeBeta && <Link to="/ai-receptionist-builder">Phone agents</Link>}
          <a href={supportLink}>Support</a>
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
        </nav>
      </footer>
    </div>
  );
}
