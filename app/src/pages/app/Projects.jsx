import React, { useEffect, useRef, useState } from 'react';
import { Link, useRouter } from '../../lib/router.jsx';
import { api, del, patch, post } from '../../lib/api.js';
import { useSession, logout } from '../../lib/session.jsx';
import { Logo, Badge, Spinner } from '../../components/Ui.jsx';
import ShowcaseTile from '../../components/ShowcaseTile.jsx';
import AudioDemo from '../../components/AudioDemo.jsx';
import {
  SHOWCASE,
  WEBSITE_SHOWCASE,
  TALKING_SHOWCASE,
  AGENT_SHOWCASE,
  demoHref,
} from '../../../shared/showcase.js';
import { AGENT_TEMPLATES, TALKING_TEMPLATES, TEMPLATES, templateById } from '../../../shared/templates.js';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'agent', label: 'Agents' },
  { id: 'website', label: 'Websites' },
];

const KIND_LABEL = {
  agent: 'Agent',
  website: 'Website',
  both: 'Talking website',
};

// The poster that belongs to a project's template, when the template is in
// the public showcase. A built project uses the same design, so the tile is
// a fair preview rather than a picture of some other site.
const posterFor = (templateId) => SHOWCASE.find((s) => s.templateId === templateId)?.poster || null;

const when = (iso) => {
  if (!iso) return '';
  const then = new Date(iso).getTime();
  if (!then) return '';
  const mins = Math.round((Date.now() - then) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
};

const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() || 'IA';

function ProjectPreview({ project }) {
  const tpl = templateById(project.templateId);
  const poster = posterFor(project.templateId);
  const accent = tpl?.theme?.accent || '#31c8df';
  const name = project.business?.name || project.name || 'Untitled';
  const headline = project.site?.sections?.find((s) => s.type === 'hero')?.title;

  if (poster && project.kind !== 'agent') {
    return (
      <div className="proj-shot">
        <img src={poster} alt="" loading="lazy" />
        <span className="proj-shot-tag">{tpl?.label || 'Template'}</span>
      </div>
    );
  }

  if (project.kind === 'agent') {
    return (
      <div className="proj-shot proj-shot-agent" style={{ background: `linear-gradient(135deg, ${accent} 0%, #101615 100%)` }}>
        <span className="proj-agent-mark">{initials(name)}</span>
        <span className="proj-agent-line">
          <i />
          Answers on the first ring
        </span>
      </div>
    );
  }

  return (
    <div className="proj-shot proj-shot-blank" style={{ background: `linear-gradient(135deg, ${accent}1f 0%, #ffffff 70%)` }}>
      <span className="proj-blank-eyebrow">{KIND_LABEL[project.kind] || 'Project'}</span>
      <span className="proj-blank-title">{headline || name}</span>
    </div>
  );
}

export default function Projects() {
  const { user, ready } = useSession();
  const { navigate } = useRouter();
  const [projects, setProjects] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [newOpen, setNewOpen] = useState(false);
  const [menuFor, setMenuFor] = useState(null);
  const [renaming, setRenaming] = useState(null);
  const [renameValue, setRenameValue] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [headOpen, setHeadOpen] = useState(false);
  const newRef = useRef(null);
  const headRef = useRef(null);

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
    if (!newOpen) return undefined;
    const onDoc = (e) => {
      if (newRef.current && !newRef.current.contains(e.target)) setNewOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [newOpen]);

  useEffect(() => {
    if (!headOpen) return undefined;
    const onDoc = (e) => {
      if (headRef.current && !headRef.current.contains(e.target)) setHeadOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [headOpen]);

  useEffect(() => {
    if (!menuFor) return undefined;
    const close = () => setMenuFor(null);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menuFor]);

  const create = async (payload, key) => {
    setStarting(key);
    setError('');
    try {
      const data = await post('/api/projects', payload);
      navigate(`/projects/${data.project.id}`);
    } catch (e) {
      setError(e.message);
      setStarting(null);
    }
  };

  const startDemo = (item) =>
    create(
      {
        kind: item.kind === 'talking' ? 'both' : 'website',
        templateId: item.templateId,
        business: item.business,
      },
      item.id
    );

  const startAgent = (item) =>
    create(
      {
        kind: 'agent',
        templateId: item.templateId,
        business: { name: item.business, industry: item.templateId === 'business' ? 'consultant' : item.templateId },
      },
      item.id
    );

  const startFromTemplate = (template) =>
    create(
      {
        kind: 'website',
        templateId: template.id,
        business: { services: [] },
      },
      template.id
    );

  const remove = async (id) => {
    setConfirmDelete(null);
    setProjects((p) => p.filter((x) => x.id !== id));
    try {
      await del(`/api/projects/${id}`);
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
    setProjects((all) => all.map((p) => (p.id === project.id ? { ...p, name } : p)));
    try {
      await patch(`/api/projects/${project.id}`, { name });
    } catch (e) {
      setError(e.message);
    }
  };

  const shown = projects.filter((p) => {
    if (filter === 'agent') return p.kind === 'agent' || p.kind === 'both';
    if (filter === 'website') return p.kind === 'website' || p.kind === 'both';
    return true;
  });

  const groups = [
    { id: 'agent', label: 'Agents', items: projects.filter((p) => p.kind === 'agent' || p.kind === 'both') },
    { id: 'website', label: 'Websites', items: projects.filter((p) => p.kind === 'website' || p.kind === 'both') },
  ];

  if (!ready) return null;

  return (
    <div className="app-shell">
      <aside className="app-rail">
        <div className="rail-top">
          <Link to="/" aria-label="Irie AI home" className="rail-logo">
            <Logo />
          </Link>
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
                ].map((k) => (
                  <button
                    key={k.kind}
                    type="button"
                    onClick={() => {
                      setNewOpen(false);
                      create({ kind: k.kind, business: {} }, `new-${k.kind}`);
                    }}
                  >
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
          <Link to="/projects" className="rail-link is-active" aria-current="page">
            Home
          </Link>
          <Link to="/templates" className="rail-link">
            Templates
          </Link>
          <Link to="/usage" className="rail-link">
            Usage
          </Link>
          <Link to="/settings" className="rail-link">
            Keys
          </Link>
        </nav>

        <div className="rail-projects">
          <p className="rail-heading">Projects</p>
          {groups.map((g) => (
            <div key={g.id} className="rail-group">
              <p className="rail-group-name">{g.label}</p>
              {g.items.slice(0, 6).map((p) => (
                <Link key={p.id} to={`/projects/${p.id}`} className="rail-project">
                  <span className={`rail-dot ${p.status === 'published' ? 'is-live' : ''}`} />
                  <span className="truncate">{p.name}</span>
                </Link>
              ))}
              {g.items.length === 0 ? (
                <button
                  type="button"
                  className="rail-project rail-create"
                  onClick={() => create({ kind: g.id, business: {} }, `rail-${g.id}`)}
                >
                  <span className="rail-plus">+</span>
                  New {g.id === 'agent' ? 'agent' : 'website'}
                </button>
              ) : null}
              {g.items.length > 6 ? (
                <Link to={`/projects?show=${g.id}`} className="rail-viewall">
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
          <Link to="/pricing" className="rail-upgrade">
            Upgrade
          </Link>
          <div className="rail-account">
            <span className="rail-avatar" aria-hidden="true">
              {initials(user?.name || user?.email || '')}
            </span>
            <span className="min-w-0 flex-1 truncate text-micro text-muted-foreground">
              {user?.email}
            </span>
            <button type="button" onClick={logout} className="rail-logout">
              Log out
            </button>
          </div>
        </div>
      </aside>

      <main className="app-main">
        <div className="app-mobile">
          <Link to="/" aria-label="Irie AI home">
            <Logo withWord={false} />
          </Link>
          <Link to="/projects/new" className="app-mobile-new">
            New project
          </Link>
        </div>

        <header className="app-head">
          <div>
            <h1 className="app-title">Projects</h1>
            <p className="app-sub">
              Every receptionist and website you build, in one list.
            </p>
          </div>
          <div className="app-head-actions">
            <div className="seg" role="group" aria-label="Filter projects">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className="seg-item"
                  aria-pressed={filter === f.id}
                  onClick={() => setFilter(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="app-new" ref={headRef}>
              <button
                type="button"
                className="app-new-btn"
                aria-expanded={headOpen}
                onClick={() => setHeadOpen((v) => !v)}
              >
                <svg width="13" height="13" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">
                  <path d="M224,128a8,8,0,0,1-8,8H136v80a8,8,0,0,1-16,0V136H40a8,8,0,0,1,0-16h80V40a8,8,0,0,1,16,0v80h80A8,8,0,0,1,224,128Z" />
                </svg>
                New project
              </button>
              {headOpen ? (
                <div className="app-new-menu">
                  {[
                    { kind: 'agent', label: 'New agent', blurb: 'Books calls and messages' },
                    { kind: 'website', label: 'New website', blurb: 'A one-page site' },
                    { kind: 'both', label: 'New talking website', blurb: 'Site with a receptionist' },
                  ].map((k) => (
                    <button
                      key={k.kind}
                      type="button"
                      onClick={() => {
                        setHeadOpen(false);
                        create({ kind: k.kind, business: {} }, `head-${k.kind}`);
                      }}
                    >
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
        </header>

        {error ? <p className="app-error">{error}</p> : null}
        {notice ? <p className="app-notice">{notice}</p> : null}

        {loading ? (
          <div className="app-loading">
            <Spinner />
          </div>
        ) : shown.length === 0 ? (
          <section className="app-empty">
            <div>
              <p className="app-empty-eyebrow">Projects</p>
              <h2>Start with a demo, or with a sentence.</h2>
              <p>
                {projects.length
                  ? 'No project matches this filter. Clear the filter to see the rest.'
                  : 'Pick a finished site below, or describe a business in the chat and Irie writes the site and the receptionist.'}
              </p>
              <div className="app-empty-actions">
                <button type="button" onClick={() => create({ kind: 'both', business: {} }, 'empty-both')}>
                  New talking website
                </button>
                <button
                  type="button"
                  className="is-quiet"
                  onClick={() => create({ kind: 'agent', business: {} }, 'empty-agent')}
                >
                  New agent
                </button>
              </div>
            </div>
          </section>
        ) : (
          <div className="proj-grid">
            {shown.map((p) => (
              <article key={p.id} className="proj-card">
                <Link to={`/projects/${p.id}`} className="proj-open">
                  <ProjectPreview project={p} />
                </Link>
                <div className="proj-body">
                  <div className="proj-title-row">
                    {renaming === p.id ? (
                      <input
                        className="proj-rename"
                        autoFocus
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        onBlur={() => saveRename(p)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') saveRename(p);
                          if (e.key === 'Escape') setRenaming(null);
                        }}
                        aria-label="Project name"
                      />
                    ) : (
                      <Link to={`/projects/${p.id}`} className="proj-title">
                        {p.name}
                      </Link>
                    )}
                    <div className="proj-menu-wrap">
                      <button
                        type="button"
                        className="proj-menu-btn"
                        aria-label={`Actions for ${p.name}`}
                        aria-expanded={menuFor === p.id}
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          setMenuFor(menuFor === p.id ? null : p.id);
                        }}
                      >
                        <svg width="16" height="16" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">
                          <circle cx="128" cy="60" r="12" />
                          <circle cx="128" cy="128" r="12" />
                          <circle cx="128" cy="196" r="12" />
                        </svg>
                      </button>
                      {menuFor === p.id ? (
                        <div className="proj-menu" onMouseDown={(e) => e.stopPropagation()}>
                          <button type="button" onClick={() => navigate(`/projects/${p.id}`)}>
                            Open project
                          </button>
                          {p.status === 'published' && p.slug ? (
                            <a href={`/s/${p.slug}`} target="_blank" rel="noreferrer" onClick={() => setMenuFor(null)}>
                              View live site
                            </a>
                          ) : null}
                          <button type="button" onClick={() => togglePublish(p)}>
                            {p.status === 'published' ? 'Unpublish' : 'Publish'}
                          </button>
                          <button type="button" onClick={() => beginRename(p)}>
                            Rename
                          </button>
                          <button
                            type="button"
                            className="is-danger"
                            onClick={() => {
                              setMenuFor(null);
                              setConfirmDelete(p);
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </div>
                  <p className="proj-meta">
                    {KIND_LABEL[p.kind] || 'Project'}
                    {p.business?.city ? ` · ${p.business.city}` : ''}
                    {p.updatedAt ? ` · ${when(p.updatedAt)}` : ''}
                  </p>
                  <div className="proj-foot">
                    <Badge tone={p.status === 'published' ? 'good' : 'neutral'}>
                      {p.status === 'published' ? 'Published' : 'Draft'}
                    </Badge>
                    <Link to={`/projects/${p.id}`} className="proj-open-link">
                      Open
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        <section className="app-demos" aria-labelledby="demos-heading">
          <div className="app-demos-head">
            <div>
              <h2 id="demos-heading">Start from a demo</h2>
              <p>Real templates and real recorded calls. Open one, then make it yours.</p>
            </div>
            <Link to="/templates" className="app-demos-link">
              All templates
              <svg width="12" height="12" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">
                <path d="M204,64V168a12,12,0,0,1-24,0V93L72.49,200.49a12,12,0,0,1-17-17L163,76H88a12,12,0,0,1,0-24H192A12,12,0,0,1,204,64Z" />
              </svg>
            </Link>
          </div>

          <div className="app-demos-row">
            <p className="app-demos-label">Agent demos</p>
            <div className="au-grid">
              {AGENT_SHOWCASE.map((a) => (
                <AudioDemo key={a.id} item={a} onUse={startAgent} />
              ))}
            </div>
          </div>

          <div className="app-demos-row">
            <p className="app-demos-label">Website templates</p>
            <div className="sc-grid-5">
              {WEBSITE_SHOWCASE.map((s) => (
                <ShowcaseTile
                  key={s.id}
                  item={{ ...s, templateLabel: templateById(s.templateId)?.label || s.templateId }}
                  to={demoHref(s.id)}
                  onUse={startDemo}
                  useLabel="Use"
                />
              ))}
            </div>
          </div>

          <div className="app-demos-row">
            <p className="app-demos-label">Talking website templates</p>
            <div className="sc-grid-5">
              {TALKING_SHOWCASE.map((s) => (
                <ShowcaseTile
                  key={s.id}
                  item={{ ...s, templateLabel: templateById(s.templateId)?.label || s.templateId }}
                  to={demoHref(s.id)}
                  onUse={startDemo}
                  useLabel="Use"
                />
              ))}
            </div>
          </div>
        </section>

        <section className="app-shelf">
          <div className="app-demos-head">
            <div>
              <h2>Or start from a blank template</h2>
              <p>The full set, including the premium designs.</p>
            </div>
          </div>
          <div className="app-shelf-grid">
            {TEMPLATES.map((t) => (
              <button
                key={t.id}
                type="button"
                className="app-shelf-item"
                onClick={() => startFromTemplate(t)}
                disabled={starting === t.id}
              >
                <span className="app-shelf-dot" style={{ background: t.theme.accent }} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{t.label}</span>
                  <span className="block truncate text-micro text-muted-foreground">{t.tagline}</span>
                </span>
                {t.premium ? <span className="app-shelf-pro">Pro</span> : null}
              </button>
            ))}
          </div>
        </section>
      </main>

      {confirmDelete ? (
        <div className="app-modal" role="dialog" aria-modal="true" aria-labelledby="del-title">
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
        </div>
      ) : null}
    </div>
  );
}