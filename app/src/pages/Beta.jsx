import React from 'react';
import { Link } from '../lib/router.jsx';
import { useSession } from '../lib/session.jsx';
import { supportLink } from '../lib/support.js';
import { Brand, BuildLink } from './Home.jsx';

export function BetaPage({children}) {
  const {user}=useSession();
  return <div className="irie-home">
    <header className="home-header">
      <div className="home-wrap home-header-row">
        <Brand />
        <nav className="home-nav" aria-label="Main navigation">
          <Link to="/templates">Templates</Link>
          <Link to="/usage">Free beta</Link>
        </nav>
        <div className="home-account">
          <Link to={user ? '/projects' : '/login'}>{user ? 'My projects' : 'Sign in'}</Link>
          <Link className="home-header-cta" to={user ? '/projects/new?quick=1' : '/signup?quick=1'}>{user ? 'New site' : 'Start free'}</Link>
        </div>
      </div>
    </header>
    <main>{children}</main>
    <footer className="home-wrap home-footer">
      <Brand />
      <nav aria-label="Footer">
        <Link to="/templates">Templates</Link>
        <Link to="/usage">Free beta</Link>
        <a href={supportLink}>Support</a>
        <Link to="/privacy">Privacy</Link>
        <Link to="/terms">Terms</Link>
      </nav>
    </footer>
  </div>;
}

export function BetaInfo() {
  const {user}=useSession();
  return <BetaPage>
    <article className="mx-auto max-w-2xl space-y-6 px-6 py-20">
      <p className="home-label">IRiE AI · Free beta</p>
      <h1 className="text-4xl font-semibold">What you can build for free</h1>
      <p>Choose from 23 website templates. Add your business details, edit the page, then share a preview link or download your website. Anyone with the link can view the draft until you turn sharing off.</p>
      <p>You get 50 IRiE credits once. Your first preview uses 6. You can keep editing saved drafts when your credits run out.</p>
      <p>No card or subscription is required. Paid AI generation, live agents, publishing and billing are paused. We won’t enroll you in a paid plan.</p>
      <BuildLink to={user ? '/projects/new?quick=1' : '/signup?quick=1'}>{user ? 'Build a new site' : 'Start free'}</BuildLink>
    </article>
  </BetaPage>;
}
