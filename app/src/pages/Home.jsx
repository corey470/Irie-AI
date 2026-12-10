import React, { useState } from 'react';
import MiaAppointmentDemo from '../components/MiaAppointmentDemo.jsx';
import { Link, useRouter } from '../lib/router.jsx';
import { projectEntry } from '../lib/projectEntry.js';
import { useSession } from '../lib/session.jsx';
import DentalHeroFilm from './site/DentalHeroFilm.jsx';
import '../styles/home.css';

const CLINIC = '/demo/tonys-dental';
const ASTRA_SITE = '/irie-transportation-preview.html';

function Arrow({ diagonal = false }) {
  return (
    <svg className="home-arrow" width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d={diagonal ? 'M5 15 15 5M6 5h9v9' : 'M3 10h13m-5-5 5 5-5 5'} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Brand() {
  return (
    <Link to="/" className="home-brand" aria-label="Irie AI home">
      <img src="/irie-icon.svg" alt="" width="29" height="29" />
      <span>Irie AI</span>
    </Link>
  );
}

function BuildLink({ to, children = 'Build your website' }) {
  return <Link className="home-cta" to={to}>{children}<Arrow /></Link>;
}

function HomeProjectStart({ user }) {
  const { navigate } = useRouter();
  const [kind, setKind] = useState('both');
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
    navigate(projectEntry(user, { kind, source: url }));
  }

  return (
    <section id="start" className="home-start" aria-labelledby="home-start-title">
      <div className="home-wrap home-start-inner">
        <div>
          <h2 id="home-start-title">Bring your business website.</h2>
          <p className="home-description">Start with its address, or add the business details in the builder.</p>
        </div>
        <form onSubmit={openProject}>
          <fieldset>
            <legend className="sr-only">What to build</legend>
            <div className="home-kind">
              {[
                ['both', 'Talking website'],
                ['website', 'Website'],
                ['agent', 'AI receptionist'],
              ].map(([id, label]) => (
                <label key={id}><input name="kind" type="radio" value={id} checked={kind === id} onChange={() => setKind(id)} /><span>{label}</span></label>
              ))}
            </div>
          </fieldset>
          <label htmlFor="home-source">Business website <span>Optional</span></label>
          <div className="home-source">
            <input id="home-source" value={source} onChange={(event) => { setSource(event.target.value); setError(''); }}
              inputMode="url" autoCapitalize="off" spellCheck={false} maxLength={600} placeholder="example.com"
              aria-invalid={Boolean(error)} aria-describedby={error ? 'home-source-error' : undefined} />
            <button className="home-cta" type="submit">Continue <Arrow /></button>
          </div>
          {error ? <p id="home-source-error" role="alert">{error}</p> : null}
        </form>
      </div>
    </section>
  );
}

export default function Home() {
  const { user } = useSession();
  const start = projectEntry(user, { kind: 'both' });
  return (
    <div className="irie-home">
      <a className="home-skip" href="#main">Skip to content</a>
      <header className="home-header">
        <div className="home-wrap home-header-row">
          <Brand />
          <nav className="home-nav" aria-label="Main navigation">
            <a href="#demo">Try the demo</a>
            <Link to="/templates">Templates</Link>
            <Link to="/pricing">Pricing</Link>
          </nav>
          <div className="home-account">
            <Link to={user ? '/projects' : '/login'}>{user ? 'Projects' : 'Sign in'}</Link>
            <Link to={start} className="home-header-cta">Start a site<Arrow /></Link>
          </div>
        </div>
      </header>

      <main id="main">
        <section className="home-wrap home-hero" aria-labelledby="home-title">
          <div className="home-hero-copy">
            <p className="home-label">Websites with a receptionist</p>
            <h1 id="home-title">Your website<br />answers.<br /><em>Customers book.</em></h1>
            <p className="home-description">Turn a business website into a place customers can ask questions and book an appointment, even when you’re with someone else.</p>
            <div className="home-actions">
              <a className="home-cta" href="#start">Build your website<Arrow /></a>
              <a className="home-text-link" href="#demo">Try Mia <Arrow /></a>
            </div>
          </div>
          <div className="home-feature">
            <div className="home-feature-media">
              <DentalHeroFilm />
              <div className="home-clinic-label">Tony’s Dental</div>
            </div>
            <Link to={CLINIC} className="home-feature-caption">
              <span>See the clinic’s talking website</span>
              <Arrow diagonal />
            </Link>
          </div>
        </section>

        <HomeProjectStart user={user} />

        <section id="demo" className="home-demo-band" aria-labelledby="home-demo-title">
          <div className="home-wrap home-demo">
            <div className="home-demo-copy">
              <p className="home-label">Try a guided appointment</p>
              <h2 id="home-demo-title">Meet Mia at<br className="home-desktop-break" /> the front desk.</h2>
              <p className="home-description">Ask about whitening, choose an opening, and confirm a sample visit. This is what booking can feel like on your site.</p>
              <Link to={CLINIC} className="home-text-link">Visit the full clinic demo <Arrow diagonal /></Link>
            </div>
            <div className="home-appointment">
              <MiaAppointmentDemo />
            </div>
          </div>
        </section>

        <section id="how-it-works" className="home-wrap home-how" aria-labelledby="home-how-title">
          <div className="home-how-copy">
            <h2 id="home-how-title">Start with the site<br className="home-desktop-break" /> you already have.</h2>
            <ol className="home-steps">
              <li><strong>Bring in your business.</strong><p>Paste your existing website and review the services and contact details Irie finds.</p></li>
              <li><strong>Shape the draft with Astra.</strong><p>Choose how much motion you want and preview the result on desktop and phone.</p></li>
              <li><strong>Give visitors a way to book.</strong><p>Add your booking page, or connect Cal.com for appointment scheduling through your receptionist.</p></li>
            </ol>
          </div>
          <figure className="home-case">
            <a href={ASTRA_SITE} className="home-case-image" aria-label="Open the Astra-generated Irie Transportation site">
              <img src="/showcase/irie-transportation-astra.webp" alt="The Astra-generated Irie Transportation homepage with an airport and cruise transfer headline" width="1000" height="690" loading="lazy" decoding="async" />
            </a>
            <figcaption>
              <div><strong>Irie Transportation</strong><span>Generated with GPT-6.2 Astra</span></div>
              <a className="home-text-link" href={ASTRA_SITE}>Open example <Arrow diagonal /></a>
            </figcaption>
          </figure>
        </section>

        <section className="home-close" aria-labelledby="home-close-title">
          <div className="home-wrap home-close-inner">
            <h2 id="home-close-title">Give the next customer<br className="home-desktop-break" /> a place to book.</h2>
            <BuildLink to={start} />
          </div>
        </section>
      </main>

      <footer className="home-wrap home-footer">
        <Brand />
        <nav aria-label="Footer">
          <Link to="/pricing">Pricing</Link>
          <Link to="/templates">Templates</Link>
          <Link to="/integrations">Integrations</Link>
          <Link to="/ai-receptionist-builder">Phone agents</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
        </nav>
      </footer>
    </div>
  );
}
