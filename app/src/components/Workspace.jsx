import { customerWorkspace, freeBeta } from '../lib/beta.js';
import { supportLink } from '../lib/support.js';
import React, { useEffect, useState } from 'react';
import { Link, useRouter } from '../lib/router.jsx';
import { api, post } from '../lib/api.js';
import { GETDESIGN_SETUP_PATH, MIA_CALL_HISTORY_PATH, projectPath, hasSiteAgent, agentPath } from '../lib/projectEntry.js';
import { useSession, logout } from '../lib/session.jsx';
import { Icon, NewMenu, ProjectMark } from './WorkspaceTools.jsx';
import { Logo } from './Ui.jsx';

const NAV = [
  { id: 'home', label: 'Home', to: '/projects' },
  { id: 'usage', label: 'Usage', to: '/projects/usage' },
  { id: 'keys', label: freeBeta?'Connections':'Keys', to: '/projects/keys' },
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
  const [folded, setFolded] = useState({});
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('irie.rail') === 'closed');
  const [light, setLight] = useState(() => localStorage.getItem('irie.theme') === 'light');
  const [starting, setStarting] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [error, setError] = useState('');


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
    const escape = e => {
      if (e.key === 'Escape') { setDrawerOpen(false); setAccountOpen(false); }
    };
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, []);

  useEffect(() => {
    if (!accountOpen) return undefined;
    const onDoc = (e) => {
      if (!e.target.closest('.rail-account')) setAccountOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [accountOpen]);

  const start = async (kind) => {
    setDrawerOpen(false);
    if(customerWorkspace && kind !== 'getdesign'){navigate('/projects/new?kind='+kind);return;}
    if (kind === 'getdesign') {
      navigate(GETDESIGN_SETUP_PATH);
      return;
    }
    if (onCreate) {
      onCreate(kind);
      return;
    }
    if (starting) return;
    setStarting(true);
    try {
      const data = await post('/api/projects', { kind, ...(kind === 'agent' ? {} : { studio: {} }) });
      navigate(`/projects/${data.project.id}`);
    } catch (e) {
      setError(e.message);
    } finally {
      setStarting(false);
    }
  };

  const groups = [
    { id: 'agent', label: 'Agents', items: projects.filter((p) => p.kind === 'agent' || (customerWorkspace && hasSiteAgent(p))) },
    { id: 'website', label: 'Websites', items: projects.filter((p) => p.kind === 'website' || (!customerWorkspace && p.kind === 'both')) },
  ];

  if(customerWorkspace) groups.splice(1,0,{id:'both',label:'Talking websites',items:projects.filter(p=>p.kind==='both')});
  function toggleRail() {
    if (matchMedia('(max-width: 63.999rem)').matches) setDrawerOpen(!drawerOpen);
    else {
      localStorage.setItem('irie.rail', collapsed ? 'open' : 'closed');
      setCollapsed(!collapsed);
    }
  }
  return (
    <div data-theme={light ? 'light' : 'dark'} data-active={active} data-collapsed={collapsed}
      className={'app-shell ws-shell' + (studio ? ' app-shell--studio' : '')}>
      {drawerOpen && <button className="app-drawer-scrim" aria-label="Dismiss menu" onClick={toggleRail} />}
      <aside className={'app-rail' + (drawerOpen ? ' is-open' : '')}>
        <div className="ws-brand">
          <Link to="/projects" aria-label="Irie AI home"><Logo /></Link>
          <button className="ws-icon" aria-label="Close menu" onClick={toggleRail}><Icon name="panel" size={18} /></button>
        </div>
        <nav aria-label="Workspace">
          {NAV.map(n => <Link key={n.id} to={n.to} className="ws-link" aria-current={active === n.id ? 'page' : undefined}>
            <Icon name={n.id} />{n.label}
          </Link>)}
        </nav>
        <nav className="ws-project-nav" aria-label="Projects">
          <header><Link onClick={() => setDrawerOpen(false)} to="/projects#home-projects">Projects</Link><NewMenu compact onCreate={start} busy={starting} /></header>
          {groups.map(g => <div key={g.id}>
            <button className="ws-link" aria-expanded={!folded[g.id]} onClick={() => setFolded({...folded, [g.id]:!folded[g.id]})}>
              <Icon name="folder" />{g.label}
            </button>
            {customerWorkspace && !folded[g.id] && !g.items.length && <button className="ws-link" onClick={()=>start(g.id)}>+ {g.id==='both'?'Talking website':g.id==='agent'?'New agent':'New website'}</button>}
            {!folded[g.id] && g.items.slice(0, 6).map(p => <Link key={p.id} to={g.id==='agent' ? agentPath(p) : projectPath(p)} className="ws-link"
              aria-current={p.id === currentProject?.id && (p.kind!=='both' || (g.id==='agent')===(active==='agent')) ? 'page' : undefined}>
              <ProjectMark project={p} /><span className="truncate">{g.id==='agent' ? (p.rehearsal?.name || p.agent?.persona || 'Mia')+' · '+p.name : p.name}</span>
            </Link>)}
            {!folded[g.id] && g.items.length > 6 && <Link className="ws-link" onClick={() => setDrawerOpen(false)}
              to={'/projects?show=' + g.id + '#home-projects'}>View all {g.label.toLowerCase()}</Link>}
          </div>)}
        </nav>
        <div className="ws-bottom">
          {freeBeta ? <Link to="/templates" className="ws-link">Templates</Link> : <><details open={['businesses','templates','call-history','getdesign'].includes(active)}>
            <summary>Irie tools</summary>
            <Link className="ws-link" to="/businesses">Businesses</Link>
            <Link className="ws-link" to="/projects/templates">Templates</Link>
            <Link className="ws-link" to={MIA_CALL_HISTORY_PATH}>Call history</Link>
            <Link className="ws-link" to={GETDESIGN_SETUP_PATH}>GetDesign template</Link>
            <button className="ws-link" onClick={() => start('both')}>New talking website</button>
          </details>
          <Link to="/settings#billing" className="ws-upgrade">Upgrade plan</Link></>}
          <div className="rail-account">
            <button className="ws-account" aria-label="Account menu" aria-expanded={accountOpen} onClick={() => setAccountOpen(!accountOpen)}>
              <span className="rail-avatar">{initials(user?.name || user?.email)}</span>
              <span className="truncate">{user?.name || user?.email}<small>{freeBeta ? 'Workspace' : (user?.plan || 'Free')+' plan'} · {user?.credits ?? 0} credits</small></span>
              <span aria-hidden="true">⌃</span>
            </button>
            {accountOpen && <div className="ws-dropdown">
              {freeBeta ? <Link to="/usage">Workspace guide</Link> : <><Link to="/settings">Settings</Link><Link to="/settings#billing">Billing</Link></>}
              <a href={supportLink}>Help</a>
              <button onClick={() => {
                localStorage.setItem('irie.theme', light ? 'dark' : 'light');
                setLight(!light);
              }}>{light ? 'Dark' : 'Light'} theme</button>
              <button onClick={logout}>Log out</button>
            </div>}
          </div>
        </div>
      </aside>
      <main className="app-main">
        <div className="ws-menu-bar"><button className="ws-icon" aria-label="Open menu" aria-expanded={drawerOpen} onClick={toggleRail}><Icon name="panel" size={18} /></button></div>
        {error && <p className="app-error" role="alert">{error}</p>}
        {children}
      </main>
    </div>
  );
}
