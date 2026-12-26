import {ProjectStart} from '../../components/ProjectStart.jsx';
import { customerWorkspace, freeBeta } from '../../lib/beta.js';
import React, { useEffect, useState } from 'react';
import { Link, useQuery, useRouter } from '../../lib/router.jsx';
import { api, del, patch, post } from '../../lib/api.js';
import { GETDESIGN_SETUP_PATH, projectPath, hasSiteAgent, agentPath } from '../../lib/projectEntry.js';
import { useSession } from '../../lib/session.jsx';
import { ShareWebsite } from '../../components/WebsiteSettings.jsx';
import ProjectGalleries from '../../components/ProjectGalleries.jsx';
import { Dialog, Icon, NewMenu, ProjectMark } from '../../components/WorkspaceTools.jsx';
import { Spinner } from '../../components/Ui.jsx';
import Workspace from '../../components/Workspace.jsx';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'agent', label: 'Agents' },
  { id: 'website', label: 'Websites' },
  { id: 'both', label: 'Talking websites' },
];

const KIND_LABEL = {
  agent: 'Agent',
  website: 'Website',
  both: 'Talking website',
};

export default function Projects() {
  const { user, ready } = useSession();
  const { navigate } = useRouter();
  const [projects, setProjects] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [menuFor, setMenuFor] = useState(null);
  const [renaming, setRenaming] = useState(null);
  const [renameValue, setRenameValue] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [search, setSearch] = useState('');
  const [searching, setSearching] = useState(false);
  const [shareFor, setShareFor] = useState(null);
  const query = useQuery();
  useEffect(() => {
    const show = query.get('show');
    setFilter(FILTERS.find(f => f.id === show)?.id || 'all');
    setSearch('');
  }, [query]);
  useEffect(() => {
    if (!loading && location.hash === '#home-projects') document.getElementById('home-projects')?.scrollIntoView();
  }, [loading, query]);

  useEffect(() => {
    if (ready && !user) navigate('/login');
  }, [ready, user, navigate]);

  useEffect(() => {
    if (!user) return undefined;
    let alive = true;
    api('/api/projects')
      .then((data) => {
        if (alive) setProjects(data.projects || []);
      })
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [user]);

  useEffect(() => {
    if (!menuFor) return undefined;
    const close = () => setMenuFor(null);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menuFor]);

  const create = async (payload) => {
    if (customerWorkspace && payload.kind !== 'getdesign') {
      const params=new URLSearchParams({kind:payload.kind});
      if(payload.agentPreset) params.set('agent',payload.agentPreset);
      if(payload.studio?.start) params.set('start',payload.studio.start);
      navigate('/projects/new?'+params);
      return;
    }
    if (payload.kind === 'getdesign') {
      navigate(GETDESIGN_SETUP_PATH);
      return;
    }
    if (starting) return;
    if (user?.plan==='free' && payload.kind==='website' && payload.studio?.start && payload.studio.start !== 'original') {
      navigate('/projects/new?quick=1&start='+encodeURIComponent(payload.studio.start));
      return;
    }
    setStarting(true);
    setError('');
    try {
      const data = await post('/api/projects', payload.kind === 'agent' ? payload : {
        studio: {}, ...payload,
      });
      navigate(`/projects/${data.project.id}`);
    } catch (e) {
      setError(e.message);
      setStarting(false);
    }
  };

  const duplicate = async (project) => {
    setMenuFor(null);
    setError('');
    try {
      const data = await post(`/api/projects/${project.id}/duplicate`, {});
      setProjects((all) => [data.project, ...all]);
      setNotice(`Duplicated as “${data.project.name}”.`);
    } catch (e) {
      setError(e.message);
    }
  };

  const remove = async (id) => {
    setConfirmDelete(null);
    try {
      await del(`/api/projects/${id}`);
      setProjects((p) => p.filter((x) => x.id !== id));
    } catch (e) {
      setError(e.message);
    }
  };

  const togglePublish = async (project) => {
    setMenuFor(null);
    setError('');
    setNotice('');
    try {
      if (project.status === 'published') {
        await post(`/api/projects/${project.id}/unpublish`, {});
        setProjects((all) =>
          all.map((p) => (p.id === project.id ? { ...p, status: 'draft' } : p))
        );
        setNotice('Unpublished. The link is offline until you publish again.');
        return;
      }
      const data = await post(`/api/projects/${project.id}/publish`, {});
      setProjects((all) =>
        all.map((p) => (p.id === project.id ? { ...p, ...data.project } : p))
      );
      setNotice(`Published at ${data.url}`);
    } catch (e) {
      setError(e.code === 'plan' ? 'Publishing needs a plan — see pricing.' : e.message);
    }
  };

  const beginRename = (project) => {
    setMenuFor(null);
    setRenaming(project.id);
    setRenameValue(project.name);
  };

  const saveRename = async (project) => {
    const name = renameValue.trim();
    setRenaming(null);
    if (!name || name === project.name) return;
    try {
      const data = await patch(`/api/projects/${project.id}`, { name });
      setProjects(all => all.map(p => p.id === project.id ? data.project : p));
    } catch (e) {
      setError(e.message);
    }
  };

  const shown = projects.filter((p) => {
    if (![p.name, p.business?.name, p.business?.city, p.rehearsal?.name].some(value => value?.toLowerCase().includes(search.trim().toLowerCase()))) return false;
    if (filter === 'both') return p.kind==='both';
    if (filter === 'agent') return p.kind === 'agent' || (customerWorkspace ? hasSiteAgent(p) : p.kind === 'both');
    if (filter === 'website') return p.kind === 'website' || (!customerWorkspace && p.kind === 'both');
    return true;
  });

  const createFromRail = (kind) => create({ kind });
  const browseFirst = !customerWorkspace || !projects.length;
  const gallery = <ProjectGalleries create={create} busy={starting} error={error} />;

  if (!ready || !user) return null;

  return (
    <Workspace active="home" projects={projects} onCreate={createFromRail} studio>
      <div className="ws-home">
        <header><h1>{customerWorkspace ? projects.length ? 'Your projects' : 'What would you like to build?' : 'Home'}</h1><NewMenu onCreate={createFromRail} busy={starting} /></header>
        {customerWorkspace && !loading && !projects.length && <ProjectStart />}
        {browseFirst && gallery}
        <section className="ws-section" aria-labelledby="home-projects">
          <header className="ws-filters">
            <h2 id="home-projects">Projects</h2>
            {FILTERS.filter(f=>customerWorkspace || f.id!=='both').map(f => <button key={f.id} aria-pressed={filter === f.id} onClick={() => {
              setFilter(f.id);
              if (query.has('show')) navigate('/projects?show=' + f.id + '#home-projects', {replace:true, scroll:false});
            }}>{f.label}</button>)}
            {searching ? <input autoFocus type="search" aria-label="Search projects" placeholder="Search projects"
              value={search} onChange={e => setSearch(e.target.value)} onBlur={() => !search && setSearching(false)}
              onKeyDown={e => { if (e.key === 'Escape') { setSearch(''); setSearching(false); } }} />
              : <button className="ws-icon" aria-label="Search projects" onClick={() => setSearching(true)}><Icon name="search" /></button>}
          </header>
          {error && <p role="alert">{error}</p>}
          {notice && <p role="status">{notice}</p>}
          {loading ? <Spinner /> : !shown.length ? <div className="ws-empty">
            {projects.length ? <>No matching projects. <button onClick={() => { setSearch(''); setFilter('all'); }}>Clear filters</button></>
              : 'Choose a template above or start a new project.'}
          </div> : shown.map(p => (
            <article key={p.id} className="ws-row">
              {renaming === p.id ? <form onSubmit={e => { e.preventDefault(); saveRename(p); }}>
                <input aria-label="Project name" autoFocus maxLength={120} required value={renameValue} onChange={e => setRenameValue(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Escape') setRenaming(null); }} />
                <button type="submit">Save</button><button type="button" onClick={() => setRenaming(null)}>Cancel</button>
              </form> : <>
                <Link to={filter==='agent' && customerWorkspace ? agentPath(p) : projectPath(p)}>
                  <ProjectMark project={p} />
                  <span className="truncate">{filter==='agent' && hasSiteAgent(p) ? (p.rehearsal?.name || p.agent?.persona || 'Mia')+' · '+p.name : p.name}<small>{filter==='agent' && hasSiteAgent(p) ? 'Website agent' : p.getDesign ? 'GetDesign · Private Mia' : p.kind==='agent' && p.rehearsal?.role==='assistant'?'AI assistant':KIND_LABEL[p.kind]}</small></span>
                  <span className="ws-status">{p.status === 'published' ? 'Published' : 'Draft'}</span>
                </Link>
                <div className="ws-more" onMouseDown={e => e.stopPropagation()}
                  onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setMenuFor(null); }}
                  onKeyDown={e => { if (e.key === 'Escape') setMenuFor(null); }}>
                  <button className="ws-icon" aria-label={'Actions for ' + p.name} aria-expanded={menuFor === p.id}
                    onClick={e => {
                      const el = e.currentTarget.parentElement;
                      el.classList.toggle('above', el.getBoundingClientRect().bottom + 210 > window.innerHeight);
                      setMenuFor(menuFor === p.id ? null : p.id);
                    }}>···</button>
                  {menuFor === p.id && <div className="ws-dropdown">
                    {p.status === 'published' && p.slug && <a href={'/s/' + p.slug} target="_blank" rel="noreferrer">View live site</a>}
                    {!p.getDesign && <>
                      <button onClick={() => { setMenuFor(null); setShareFor(p); }} disabled={!p.site && (customerWorkspace ? !p.rehearsal : !p.agent)}>Share</button>
                      {!freeBeta && <button onClick={() => {
                        if (customerWorkspace && p.site && p.status !== 'published') navigate(projectPath(p)+'?view=preview');
                        else togglePublish(p);
                      }} disabled={p.status !== 'published' && (p.site?.example || p.agent?.example && !(customerWorkspace && p.site) || (!p.site && !p.agent))}>
                        {p.status === 'published' ? 'Unpublish' : customerWorkspace && p.site ? 'Review for publishing' : 'Publish'}
                      </button>}
                    </>}
                    <button onClick={() => beginRename(p)}>Rename</button>
                    <button onClick={() => duplicate(p)}>Duplicate</button>
                    <button className="ws-danger" onClick={() => { setMenuFor(null); setConfirmDelete(p); }}>Delete</button>
                  </div>}
                </div>
              </>}
            </article>
          ))}
        </section>
        {!browseFirst && <>
          <details className="ws-section ws-start-again">
            <summary>Start from a description</summary>
            <ProjectStart />
          </details>
          {gallery}
        </>}
      </div>
      {shareFor && <ShareWebsite project={shareFor} close={() => setShareFor(null)} />}

      {confirmDelete ? (
        <Dialog label="Delete project" close={() => setConfirmDelete(null)}>
          <div className="app-modal-card">
            <h2 id="del-title">Delete {confirmDelete.name}?</h2>
            <p>
              The project and its site are removed. This cannot be undone, and a published link
              stops working.
            </p>
            <div className="app-modal-actions">
              <button type="button" className="is-quiet" onClick={() => setConfirmDelete(null)}>
                Keep it
              </button>
              <button type="button" className="is-danger" onClick={() => remove(confirmDelete.id)}>
                Delete project
              </button>
            </div>
          </div>
        </Dialog>
      ) : null}
    </Workspace>
  );
}
