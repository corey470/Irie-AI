import React, { useEffect, useState } from 'react';
import { Link, useRouter } from '../../lib/router.jsx';
import { api, del } from '../../lib/api.js';
import { useSession, logout } from '../../lib/session.jsx';
import { Logo, Badge, Spinner } from '../../components/Ui.jsx';
import { AGENT_TEMPLATES, TALKING_TEMPLATES, TEMPLATES } from '../../../shared/templates.js';
import { post } from '../../lib/api.js';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'agent', label: 'Agents' },
  { id: 'website', label: 'Websites' },
];

function Shelf({ title, sub, items, starting }) {
  return (
    <section className="mt-12">
      <h2 className="text-heading">{title}</h2>
      <p className="mt-1 text-compact leading-relaxed text-muted-foreground">{sub}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((it) => (
          <button
            key={it.id}
            type="button"
            disabled={starting === it.id}
            onClick={it.start}
            className="group rounded-2xl border border-border bg-card p-5 text-left transition-colors hover:border-border-strong disabled:opacity-50"
          >
            <span className="flex items-center gap-2">
              <span className="size-2 shrink-0 rounded-full" style={{ background: it.accent }} aria-hidden="true" />
              <span className="text-sm font-semibold">{it.label}</span>
            </span>
            <span className="mt-1.5 block text-compact leading-relaxed text-muted-foreground">{it.blurb}</span>
            <span className="mt-3 inline-flex items-center gap-1 text-micro text-muted-foreground transition-colors group-hover:text-foreground">
              {starting === it.id ? 'Starting…' : 'Start from this template'}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

function kindLabel(project) {
  if (project.kind === 'both') return 'Talking website';
  return project.kind === 'website' ? 'Website' : 'Agent';
}

export default function Projects() {
  const { user, ready } = useSession();
  const { navigate } = useRouter();
  const [projects, setProjects] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (ready && !user) navigate('/login');
  }, [ready, user, navigate]);

  useEffect(() => {
    if (!user) return;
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

  const startAgent = async (template) => {
    setStarting(template.id);
    try {
      const data = await post('/api/projects', {
        kind: 'agent',
        templateId: template.template,
        business: { industry: template.industry },
      });
      navigate(`/projects/${data.project.id}`);
    } catch (e) {
      setError(e.message);
      setStarting(null);
    }
  };

  const startSite = async (template) => {
    setStarting(template.id);
    try {
      const data = await post('/api/projects', {
        kind: 'website',
        templateId: template.id,
        business: {},
      });
      navigate(`/projects/${data.project.id}`);
    } catch (e) {
      setError(e.message);
      setStarting(null);
    }
  };

  const startTalking = async (template) => {
    setStarting(template.id);
    try {
      const data = await post('/api/projects', {
        kind: 'both',
        templateId: template.template,
        business: { industry: template.industry },
      });
      navigate(`/projects/${data.project.id}`);
    } catch (e) {
      setError(e.message);
      setStarting(null);
    }
  };

  const remove = async (id) => {
    setProjects((p) => p.filter((x) => x.id !== id));
    try {
      await del(`/api/projects/${id}`);
    } catch (e) {
      setError(e.message);
    }
  };

  const shown = projects.filter((p) => {
    if (filter === 'all') return true;
    if (filter === 'website') return p.kind === 'website' || p.kind === 'both';
    return p.kind === 'agent' || p.kind === 'both';
  });

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <div className="flex min-h-screen flex-1">
        {/* The rail the source dashboard used: home, engagement, usage, keys. */}
        <aside className="hidden w-56 shrink-0 flex-col border-r border-border bg-sidebar p-4 lg:flex">
          <Link to="/" aria-label="Irie AI home" className="mb-6 flex items-center gap-2.5 px-2">
            <Logo />
          </Link>
          <nav className="space-y-0.5">
            {[
              ['Home', '/projects'],
              ['Engagement', '/usage'],
              ['Usage', '/usage'],
              ['Keys', '/settings'],
            ].map(([label, to]) => (
              <Link
                key={label}
                to={to}
                className={`block rounded-lg px-2.5 py-1.5 text-sm transition-colors ${
                  label === 'Home'
                    ? 'bg-secondary font-medium text-foreground'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                }`}
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="mt-6">
            <p className="px-2.5 text-micro font-medium uppercase tracking-widest text-muted-foreground">
              Agents
            </p>
            <Link
              to="/projects/new"
              className="mt-1 block rounded-lg px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              + New agent
            </Link>
            <Link
              to="/projects/new"
              className="block rounded-lg px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              + New website
            </Link>
          </div>
          <div className="mt-auto border-t border-border pt-4">
            <p className="truncate px-2.5 text-sm text-muted-foreground">{user?.name || user?.email}</p>
            <button
              type="button"
              onClick={logout}
              className="mt-1 block rounded-lg px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              Log out
            </button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="border-b border-border">
            <div className="mx-auto flex h-14 w-full max-w-[1304px] items-center justify-between gap-2 px-6">
              <Link to="/" aria-label="Irie AI home" className="-ml-1 flex w-fit items-center gap-2.5 lg:hidden">
                <Logo withWord={false} />
              </Link>
              <div className="flex items-center gap-3">
                {user ? (
                  <>
                    <span className="hidden text-sm text-muted-foreground sm:inline">{user.email}</span>
                    <button
                      type="button"
                      onClick={() => navigate('/templates/new')}
                      className="hidden h-9 items-center gap-1.5 rounded-lg border border-border px-3.5 text-sm font-medium transition-colors hover:bg-secondary sm:inline-flex"
                    >
                      Make a template
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/projects/new')}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                    >
                      New project
                    </button>
                  </>
                ) : null}
              </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1304px] flex-1 px-6 py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Projects</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Every receptionist and website you build, in one list.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {user ? (
              <Badge tone="neutral">
                {user.credits} credits · {user.plan}
              </Badge>
            ) : null}
          </div>
        </div>

        <Shelf
          title="Agent Templates"
          sub="A receptionist with its prompt, voice and functions already written."
          items={AGENT_TEMPLATES.map((a) => ({
            id: a.id,
            label: a.label,
            blurb: a.blurb,
            accent: '#31c8df',
            start: () => startAgent(a),
          }))}
          starting={starting}
        />

        <Shelf
          title="Website Templates"
          sub="A site on a finished design. Change every word before it goes live."
          items={TEMPLATES.filter((t) => !t.premium)
            .slice(0, 8)
            .map((t) => ({
              id: t.id,
              label: t.label,
              blurb: t.tagline,
              accent: t.theme.accent,
              start: () => startSite(t),
            }))}
          starting={starting}
        />

        <Shelf
          title="AI Talking Website Templates"
          sub="A site with its receptionist already attached — the agent, the booking flow and the template, wired for one trade."
          items={TALKING_TEMPLATES.map((t) => ({
            id: t.id,
            label: t.label,
            blurb: t.blurb,
            accent: '#7c5cff',
            start: () => startTalking(t),
          }))}
          starting={starting}
        />

        <div className="mt-8 flex items-center gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-full px-3.5 py-1.5 text-sm transition-colors ${
                filter === f.id ? 'bg-foreground text-background' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {error ? <p className="mt-6 text-sm text-destructive">{error}</p> : null}

        {loading ? (
          <div className="mt-12 flex items-center justify-center text-muted-foreground">
            <Spinner />
          </div>
        ) : shown.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-dashed border-border px-6 py-16 text-center">
            <h2 className="text-heading">Nothing here yet</h2>
            <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
              Start from a template or describe the business in one sentence. You can change everything later.
            </p>
            <button
              type="button"
              onClick={() => navigate('/projects/new')}
              className="mt-6 inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground"
            >
              New project
            </button>
          </div>
        ) : (
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((p) => (
              <article key={p.id} className="group rounded-2xl border border-border bg-card p-5 transition-colors hover:border-border-strong">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link to={`/projects/${p.id}`} className="text-heading underline-offset-4 hover:underline">
                      {p.name}
                    </Link>
                    <p className="mt-1 text-compact text-muted-foreground">
                      {kindLabel(p)} · {p.business?.city || 'No city yet'}
                    </p>
                  </div>
                  <Badge tone={p.status === 'published' ? 'good' : 'neutral'}>
                    {p.status === 'published' ? 'Published' : 'Draft'}
                  </Badge>
                </div>
                <div className="mt-4 flex items-center gap-2">
                  <Link
                    to={`/projects/${p.id}`}
                    className="inline-flex h-8 items-center rounded-lg bg-secondary px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                  >
                    Open
                  </Link>
                  {p.slug ? (
                    <a
                      href={`/s/${p.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-8 items-center rounded-lg border border-border px-3 text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      View live
                    </a>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => remove(p.id)}
                    className="ml-auto text-micro text-muted-foreground transition-colors hover:text-destructive"
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
        </div>
      </div>
    </div>
  );
}
