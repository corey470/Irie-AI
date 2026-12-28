import {BusinessInterview} from './components/MiaHandbook.jsx';
import Workspace from './components/Workspace.jsx';
import RetellPilot from './components/RetellPilot.jsx';
import {Link} from './lib/router.jsx';
import { freeBeta } from './lib/beta.js';
import { BetaInfo, BetaPage } from './pages/Beta.jsx';
import React from 'react';
import { RouterProvider, useRouter } from './lib/router.jsx';
import { SessionProvider } from './lib/session.jsx';
import { MIA_CALL_HISTORY_PATH } from './lib/projectEntry.js';

import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';

import Businesses from './pages/app/Businesses.jsx';
import OperatorPreview from './pages/site/OperatorPreview.jsx';
import Home from './pages/Home.jsx';
import Templates from './pages/Templates.jsx';
import DemoSite from './pages/site/DemoSite.jsx';
import { TALKING_WEBSITE_DEMOS } from '../shared/showcase.js';
import SharedPreview from './pages/site/SharedPreview.jsx';
import OwnerSitePreview from './pages/site/OwnerSitePreview.jsx';
import GuestDraftPreview from './pages/site/GuestDraftPreview.jsx';
import MiaEmbed from './pages/site/MiaEmbed.jsx';
import TransportationMia from './pages/site/TransportationMia.jsx';
import StudioStarter from './pages/site/StudioStarter.jsx';
import About from './pages/marketing/About.jsx';
import Integrations from './pages/marketing/Integrations.jsx';
import Pricing from './pages/marketing/Pricing.jsx';
import Privacy from './pages/marketing/Privacy.jsx';
import Terms from './pages/marketing/Terms.jsx';
import Usage from './pages/marketing/Usage.jsx';
import ReceptionistBuilder from './pages/marketing/ReceptionistBuilder.jsx';
import RetellBuilder from './pages/marketing/RetellBuilder.jsx';
import WebsiteBuilder from './pages/marketing/WebsiteBuilder.jsx';
import TalkingWebsites from './pages/marketing/TalkingWebsites.jsx';

import Login from './pages/auth/Login.jsx';
import Signup from './pages/auth/Signup.jsx';
import ForgotPassword from './pages/auth/ForgotPassword.jsx';
import ResetPassword from './pages/auth/ResetPassword.jsx';

import Projects from './pages/app/Projects.jsx';
import NewProject from './pages/app/NewProject.jsx';
import GetDesignSetup from './pages/app/GetDesignSetup.jsx';
import Builder from './pages/app/Builder.jsx';
import Settings from './pages/app/Settings.jsx';
import TemplateDesigner from './pages/app/TemplateDesigner.jsx';
import WorkspaceTemplates from './pages/app/WorkspaceTemplates.jsx';
import WorkspaceUsage from './pages/app/WorkspaceUsage.jsx';
import WorkspaceKeys from './pages/app/WorkspaceKeys.jsx';
import MiaCallHistory from './pages/app/MiaCallHistory.jsx';
import PublishedSite from './pages/site/PublishedSite.jsx';
import NotFound from './pages/NotFound.jsx';

function Marketing({ children }) {
  if (freeBeta) return <BetaPage>{children}</BetaPage>;
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

function Routes({ path }) {
  switch (path) {
    case '/':
      return <Home />;
    case '/templates':
      return <Marketing><Templates /></Marketing>;
    case '/about':
      return <Marketing><About /></Marketing>;
    case '/integrations':
      return <Marketing><Integrations /></Marketing>;
    case '/pricing':
      return <Marketing><Pricing /></Marketing>;
    case '/privacy':
      return <Marketing><Privacy /></Marketing>;
    case '/terms':
      return <Marketing><Terms /></Marketing>;
    case '/usage':
      return <Marketing><Usage /></Marketing>;
    case '/ai-receptionist-builder':
      return <Marketing><ReceptionistBuilder /></Marketing>;
    case '/retell-ai-builder':
      return <Marketing><RetellBuilder /></Marketing>;
    case '/ai-website-builder':
      return <Marketing><WebsiteBuilder /></Marketing>;
    case '/talking-websites':
      return <Marketing><TalkingWebsites /></Marketing>;
    case '/login':
      return <Login />;
    case '/signup':
      return <Signup />;
    case '/forgot-password':
      return <ForgotPassword />;
    case '/reset-password':
      return <ResetPassword />;
    case '/businesses':
      return <Businesses />;
    case '/projects':
      return <Projects />;
    case '/projects/new':
      return <NewProject key={path} />;
    case '/projects/getdesign':
      return <GetDesignSetup />;
    case '/settings':
      return <Settings />;
    case '/templates/new':
      return <TemplateDesigner />;
    case '/projects/templates':
      return <WorkspaceTemplates />;
    case '/projects/usage':
      return <WorkspaceUsage />;
    case '/projects/keys':
      return <WorkspaceKeys />;
    case MIA_CALL_HISTORY_PATH:
      return <MiaCallHistory />;
    default:
      if (/^\/businesses\/biz_[\w-]{12}$/.test(path)) return <Businesses id={path.split('/')[2]} />;
      if (/^\/projects\/prj_[\w-]{12}\/getdesign$/.test(path)) {
        return <GetDesignSetup id={path.split('/')[2]} />;
      }
      if (path.startsWith('/projects/') && path.split('/')[2]) {
        const id = path.split('/')[2];
        return <Builder key={id} id={id} />;
      }
      return <Marketing><NotFound /></Marketing>;
  }
}

function Shell() {
  const { path } = useRouter();
  // Strip the query and hash — routing is by pathname only.
  const clean = path.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  const guestPreview = clean.match(/^\/private-preview\/(prj_[\w-]{12})$/);
  if (guestPreview) return <GuestDraftPreview key={clean} id={guestPreview[1]} />;
  const privateMia = clean.match(/^\/mia\/private\/(prj_[\w-]{12})$/);
  if (privateMia && (!freeBeta || document.documentElement.hasAttribute('data-staging-mia-rehearsal')))
    return <MiaEmbed key={clean} projectId={privateMia[1]} />;
  if (freeBeta) {
    if (clean === '/projects/keys') return <Workspace active="keys">
      <div className="irie-workspace-page connections">
        <h1>Connections</h1>
        <p>Practice in a private draft. Live services are paused. No keys are needed.</p>
        <h2>Voice · Retell</h2><p>Use an installed English voice to hear scripted answers. Public live voice is off.</p>
        <RetellPilot />
        <h2>Booking · Cal.com</h2><p>Try sample openings on your project’s test calendar. Test bookings never reach a customer calendar.</p>
        <h2>Models and media</h2><p>Template layouts and saved images work without a model. Paid model selection, generation and provider setup are paused.</p>
        <Link to="/projects/new?kind=agent">Set up a receptionist →</Link>
      </div></Workspace>;
    if (clean === '/projects/templates') return <BetaPage><Templates /></BetaPage>;
    if (!['/','/signup','/login','/forgot-password','/reset-password','/templates','/privacy','/terms',
      '/projects','/projects/new','/projects/usage'].includes(clean) && !TALKING_WEBSITE_DEMOS.some(demo => demo.href === clean) &&
      !/^\/(?:starter|draft|preview)\/[\w-]+$/.test(clean) && !/^\/projects\/prj_[\w-]{12}$/.test(clean)) return <BetaInfo />;
  }
  const clientSite = clean.match(/^\/client-site\/(live_[\w-]{12})$/);
  if (clientSite) return <OperatorPreview key={clean} previewKey={clientSite[1]} live />;
  const operatorPreview = clean.match(/^\/client-preview\/([\w-]{43}|biz_[\w-]{12})$/);
  if (operatorPreview) return <OperatorPreview key={clean} previewKey={operatorPreview[1]} />;
  const miaEmbed = clean.match(/^\/mia\/([\w-]+)\/([\w-]{43})$/);
  if (miaEmbed) return <MiaEmbed key={clean} projectId={miaEmbed[1]} token={miaEmbed[2]} />;

  // Published sites render as their own document, without the app chrome.
  if (clean.startsWith('/s/') || clean.startsWith('/share/')) {
    return <PublishedSite slug={clean.split('/')[2] || ''} />;
  }

  // Template demos are full-page sites too: the visitor is looking at the
  // finished page, not at the marketing shell around it.
  if (clean.startsWith('/demo/')) {
    return <DemoSite id={clean.split('/')[2] || ''} />;
  }

  if (clean.startsWith('/starter/')) return <StudioStarter id={clean.split('/')[2]} />;

  // A shared draft preview. The token is a capability, not a session.
  if (clean.startsWith('/preview/')) {
    return <SharedPreview token={clean.split('/')[2] || ''} />;
  }

  if (clean === '/irie-transportation-mia') return <TransportationMia />;

  if (clean.startsWith('/draft/')) {
    const id = clean.split('/')[2];
    return <OwnerSitePreview key={id} id={id} />;
  }

  return <Routes path={clean} />;
}

const Admin = React.lazy(()=>import('./pages/Admin.jsx'));

export default function App() {
  if (window.location.pathname==='/mia-brief') return <BusinessInterview/>;
  if (/^\/admin\/?$/.test(window.location.pathname)) {
    return <React.Suspense fallback={<main>Loading dashboard…</main>}><Admin /></React.Suspense>;
  }
  return (
    <SessionProvider>
      <RouterProvider>
        <Shell />
      </RouterProvider>
    </SessionProvider>
  );
}
