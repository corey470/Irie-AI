import React, { useEffect, useRef, useState } from 'react';
import { Link, useRouter } from '../lib/router.jsx';
import { api, post } from '../lib/api.js';
import { GETDESIGN_SETUP_PATH, MIA_CALL_HISTORY_PATH, projectPath } from '../lib/projectEntry.js';
import { useSession, logout } from '../lib/session.jsx';
import { Logo } from './Ui.jsx';

const NAV = [
  { id: 'businesses', label: 'Businesses', to: '/businesses' },
  { id: 'home', label: 'Home', to: '/projects' },
  { id: 'templates', label: 'Templates', to: '/projects/templates' },
  { id: 'call-history', label: 'Call history', to: MIA_CALL_HISTORY_PATH },
  { id: 'usage', label: 'Usage', to: '/projects/usage' },
  { id: 'keys', label: 'Keys', to: '/projects/keys' },
];

const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() || 'IA';

// Workspace pages share the same rail, project list, and account controls.
export default function Workspace({ active = 'home', projects: projectsProp, currentProject, onCreate, studio = false, children }) {
  const { user } = useSession();
  const { navigate, path } = useRouter();
  const [own, setOwn] = useState([]);
  const [newOpen, setNewOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [error, setError] = useState('');
  const newRef = useRef(null);

  const loaded = projectsProp || own;
  const projects = currentProject
    ? [currentProject, ...loaded.filter((item) => item.id !== currentProject.id)]
    : loaded;

  useEffect(() => {
    if (projectsProp) return undefined;
    let alive = true;
    api('/api/projects')
      .then((data) => alive && setOwn(data.projects || []))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [projectsProp, path]);

  useEffect(() => {
    setDrawerOpen(false);
  }, [path]);

  useEffect(() => {
    if (!newOpen) return undefined;
    const onDoc = (e) => {
      if (newRef.current && !newRef.current.contains(e.target)) setNewOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [newOpen]);

  useEffect(() => {
    if (!accountOpen) return undefined;
    const onDoc = (e) => {
      if (!e.target.closest('.rail-account')) setAccountOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [accountOpen]);

  const start = async (kind) => {
    setNewOpen(false);
    if (kind === 'getdesign') {
      navigate(GETDESIGN_SETUP_PATH);
      return;
    }
    if (onCreate) {
      onCreate(kind);
      return;
    }
    try {
      const data = await post('/api/projects', { kind, ...(kind === 'agent' ? {} : { studio: {} }) });
      navigate(`/projects/${data.project.id}`);
    } catch (e) {
      setError(e.message);
    }
  };

  const groups = [
    { id: 'agent', label: 'Agents', items: projects.filter((p) => p.kind === 'agent') },
    { id: 'website', label: 'Websites', items: projects.filter((p) => p.kind === 'website' || p.kind === 'both') },
  ];

  return (
    <div className={`app-shell${studio ? ' app-shell--studio' : ''}`}>
      {drawerOpen ? (
        <button type="button" className="app-drawer-scrim" aria-label="Close menu" onClick={() => setDrawerOpen(false)} />
      ) : null}

      <aside className={`app-rail ${drawerOpen ? 'is-open' : ''}`}>
        <div className="rail-top">
          <div className="rail-brand">
            <Link to="/projects" aria-label="Irie AI home" className="rail-logo">
              <Logo />
            </Link>
            <button type="button" className="rail-close" aria-label="Close menu" onClick={() => setDrawerOpen(false)}>
              <svg width="16" height="16" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">
                <path d="M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z" />
              </svg>
            </button>
          </div>

          <div className="rail-new" ref={newRef}>
            <button
              type="button"
              className="rail-new-btn"
              aria-expanded={newOpen}
              onClick={() => setNewOpen((v) => !v)}
            >
              <svg width="14" height="14" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">
                <path d="M224,128a8,8,0,0,1-8,8H136v80a8,8,0,0,1-16,0V136H40a8,8,0,0,1,0-16h80V40a8,8,0,0,1,16,0v80h80A8,8,0,0,1,224,128Z" />
              </svg>
              New project
            </button>
            {newOpen ? (
              <div className="rail-new-menu">
                {[
                  { kind: 'agent', label: 'New agent', blurb: 'Books calls and messages' },
                  { kind: 'website', label: 'New website', blurb: 'A one-page site' },
                  { kind: 'both', label: 'New talking website', blurb: 'Site with a receptionist' },
                  { kind: 'getdesign', label: 'GetDesign template', blurb: 'Private Mia link and test calendar' },
                ].map((k) => (
                  <button key={k.kind} type="button" onClick={() => start(k.kind)}>
                    <span className="rail-new-dot" />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium">{k.label}</span>
                      <span className="block text-micro text-muted-foreground">{k.blurb}</span>
                    </span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        <nav className="rail-nav" aria-label="Workspace">
          {NAV.map((n) => (
            <Link
              key={n.id}
              to={n.to}
              className={`rail-link ${active === n.id ? 'is-active' : ''}`}
              aria-current={active === n.id ? 'page' : undefined}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="rail-projects">
          <p className="rail-heading">Projects</p>
          {groups.map((g) => (
            <div key={g.id} className="rail-group">
              <p className="rail-group-name">{g.label}</p>
              {g.items.slice(0, 6).map((p) => (
                <Link key={p.id} to={projectPath(p)} className="rail-project" aria-current={p.id === currentProject?.id ? 'page' : undefined}>
                  <span className={`rail-dot ${p.status === 'published' ? 'is-live' : ''}`} />
                  <span className="truncate">{p.name}</span>
                </Link>
              ))}
              {g.items.length === 0 ? (
                <button type="button" className="rail-project rail-create" onClick={() => start(g.id)}>
                  <span className="rail-plus">+</span>
                  New {g.id === 'agent' ? 'agent' : 'website'}
                </button>
              ) : null}
              {g.items.length > 6 ? (
                <Link to="/projects" className="rail-viewall">
                  View all
                </Link>
              ) : null}
            </div>
          ))}
        </div>

        <div className="rail-foot">
          <div className="rail-credits">
            <span>{user?.credits ?? 0} credits</span>
            <span className="rail-plan">{user?.plan || 'free'}</span>
          </div>
          <Link to="/settings#billing" className="rail-upgrade">
            Upgrade plan
          </Link>
          <div className="rail-account">
            <button
              type="button"
              className="rail-account-btn"
              aria-expanded={accountOpen}
              onClick={() => setAccountOpen((v) => !v)}
            >
              <span className="rail-avatar" aria-hidden="true">
                {initials(user?.name || user?.email || '')}
              </span>
              <span className="min-w-0 flex-1 truncate">{user?.email}</span>
              <svg width="12" height="12" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">
                <path d="M213.66,101.66l-80,80a8,8,0,0,1-11.32,0l-80-80A8,8,0,0,1,53.66,90.34L128,164.69l74.34-74.35A8,8,0,0,1,213.66,101.66Z" />
              </svg>
            </button>
            {accountOpen ? (
              <div className="rail-account-menu">
                <Link to="/settings" onClick={() => setAccountOpen(false)}>
                  Settings
                </Link>
                <Link to="/settings#billing" onClick={() => setAccountOpen(false)}>
                  Billing
                </Link>
                <a href="mailto:mail@irie.ai">Help</a>
                <button type="button" onClick={logout}>
                  Log out
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </aside>

      <main className="app-main">
        <div className="app-mobile">
          <button
            type="button"
            className="app-mobile-menu"
            aria-label="Open menu"
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen(true)}
          >
            <svg width="18" height="18" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">
              <path d="M228,128a12,12,0,0,1-12,12H40a12,12,0,0,1,0-24H216A12,12,0,0,1,228,128ZM40,76H216a12,12,0,0,0,0-24H40a12,12,0,0,0,0,24ZM216,180H40a12,12,0,0,0,0,24H216a12,12,0,0,0,0-24Z" />
            </svg>
          </button>
          <Link to="/projects" aria-label="Irie AI home">
            <Logo withWord={false} />
          </Link>
          <button type="button" className="app-mobile-new" onClick={() => start('both')}>
            New project
          </button>
        </div>

        {error ? <p className="app-error">{error}</p> : null}
        {children}
      </main>
    </div>
  );
}
