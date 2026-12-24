import {ShareWebsite} from '../../components/WebsiteSettings.jsx';
import AgentStudio from '../../components/AgentStudio.jsx';
import { customerWorkspace, freeBeta } from '../../lib/beta.js';
import { validMiaRequestId } from '../../../shared/miaInbox.js';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useRouter, useQuery } from '../../lib/router.jsx';
import { api, post } from '../../lib/api.js';
import { useSession } from '../../lib/session.jsx';
import { Logo, Badge, Spinner, Toast, useToast } from '../../components/Ui.jsx';
import SiteRenderer from '../../components/SiteRenderer.jsx';
import Workspace from '../../components/Workspace.jsx';
import CalendarConnection from '../../components/CalendarConnection.jsx';
import FromScratchSite from './FromScratchSite.jsx';
import WebsiteSetupGuide from '../../components/WebsiteSetupGuide.jsx';
import { OUTCOMES, AGENT_NAMES, CAPABILITIES, INVITATION_FREQUENCIES } from '../../../shared/agentConfig.js';
import { VOICES, MODEL_CHOICES, TEMPLATES } from '../../../shared/templates.js';

const TABS = [
  { id: 'details', label: 'Details' },
  { id: 'facts', label: 'Facts' },
  { id: 'agent', label: 'Agent' },
  { id: 'settings', label: 'Settings' },
  { id: 'functions', label: 'Functions' },
  { id: 'prompt', label: 'Prompt' },
];

function AgentBusiness({ project, onSave, onRead, busy, onOpen }) {
  const [details, setDetails] = useState(() => ({
    name: project.business?.name || '',
    city: project.business?.city || '',
    phone: project.business?.phone || '',
    address: project.business?.address || '',
    hoursText: project.business?.hoursText || '',
    description: project.business?.description || '',
    services: (project.business?.services || []).join('\n'),
    voice: project.business?.voice || project.agent?.voice || VOICES[0].id,
    model: project.business?.model || project.agent?.model || MODEL_CHOICES.voice[0],
  }));
  const [website, setWebsite] = useState(project.researchJob?.url || '');
  const change = (key) => ({ value: details[key], onChange: (event) => setDetails((current) => ({ ...current, [key]: event.target.value })) });
  return (
    <div className="irie-agent-overview">
      <h2>{project.agent?.persona || project.business?.name || 'Set up your receptionist'}</h2>
      <form className="irie-agent-section" onSubmit={(event) => { event.preventDefault(); onRead(website); }}>
        <label className="studio-field">Business website
          <input value={website} onChange={(event) => setWebsite(event.target.value)} placeholder="https://yourbusiness.com" inputMode="url" />
        </label>
        <button className="studio-secondary" type="submit" disabled={busy || !website.trim()}>Read website</button>
      </form>
      <form className="irie-agent-section irie-stack" onSubmit={(event) => {
        event.preventDefault();
        onSave({ ...details, services: details.services.split('\n').map((name) => name.trim()).filter(Boolean) });
      }}>
        <h3>Business information</h3>
        <div className="irie-agent-grid">
          <label className="studio-field">Business name<input {...change('name')} required /></label>
          <label className="studio-field">City or service area<input {...change('city')} /></label>
        </div>
        <details>
          <summary>Phone, hours, address and services</summary>
          <div className="irie-agent-grid">
            <label className="studio-field">Phone<input {...change('phone')} /></label>
            <label className="studio-field">Address<input {...change('address')} /></label>
            <label className="studio-field">Published hours<input {...change('hoursText')} /></label>
            <label className="studio-field">Business description<input {...change('description')} /></label>
            <label className="studio-field">Services<textarea {...change('services')} rows={3} /></label>
          </div>
        </details>
        <h3>Voice and model</h3>
        <div className="irie-agent-grid">
          <label className="studio-field">Voice
            <select {...change('voice')}>{VOICES.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}</select>
          </label>
          <label className="studio-field">Agent model
            <select {...change('model')}>{MODEL_CHOICES.voice.map((model) => <option key={model} value={model}>{model}</option>)}</select>
          </label>
        </div>
        <p className="studio-note">The voice and model apply when you build the agent.</p>
        <button className="studio-primary" type="submit" disabled={busy || !details.name.trim()}>Save business information</button>
      </form>
      <section className="irie-agent-section">
        <h3>Functions and prompt</h3>
        <div className="irie-actions">
          <button className="studio-secondary" type="button" onClick={() => onOpen('agent')}>Agent capabilities</button>
          <button className="studio-secondary" type="button" onClick={() => onOpen('prompt')}>View prompt</button>
        </div>
      </section>
    </div>
  );
}

function Chip({ active, children, onClick, multi }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
        active ? 'border-foreground bg-foreground text-background' : 'border-border text-muted-foreground hover:text-foreground'
      }`}
    >
      {children}
    </button>
  );
}

function MessageForm({ form, onSubmit }) {
  const [text, setText] = useState('');
  const [picked, setPicked] = useState(() => new Set(form?.preselect || []));

  if (!form) return null;

  if (form.kind === 'chips') {
    return (
      <div className="mt-3 space-y-2">
        <div className="flex flex-wrap gap-2">
          {form.options.map((o, i) => (
            <Chip
              key={`${o.value}-${i}`}
              active={picked.has(o.value)}
              onClick={() => {
                if (!form.multiple) {
                  onSubmit(o.value);
                  return;
                }
                setPicked((prev) => {
                  const next = new Set(prev);
                  next.has(o.value) ? next.delete(o.value) : next.add(o.value);
                  return next;
                });
              }}
            >
              {o.label}
            </Chip>
          ))}
        </div>
        {form.multiple ? (
          <button
            type="button"
            onClick={() => onSubmit([...picked].join(', '))}
            className="inline-flex h-9 items-center rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-foreground"
          >
            Continue
          </button>
        ) : null}
      </div>
    );
  }

  if (form.kind === 'text') {
    return (
      <div className="mt-3 flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={form.placeholder || ''}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              onSubmit(text || '');
            }
          }}
          className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none transition-colors placeholder:text-faint focus:border-border-strong focus-visible:ring-2 focus-visible:ring-ring/25"
        />
        <button
          type="button"
          onClick={() => onSubmit(text || '')}
          className="inline-flex h-10 shrink-0 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground"
        >
          Send
        </button>
      </div>
    );
  }

  if (form.kind === 'ready') {
    return (
      <button
        type="button"
        onClick={() => onSubmit('')}
        className="mt-3 inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground"
      >
        Build it
      </button>
    );
  }

  return null;
}

export default function Builder({ id }) {
  const { navigate } = useRouter();
  const query = useQuery();
  const request = query.get('request');
  const inboxRequest = query.get('view') === 'agent' && validMiaRequestId(request) ? request : '';
  const { user, ready, refresh } = useSession();
  const [toast, setToast, clearToast] = useToast();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [building, setBuilding] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [deploying, setDeploying] = useState(false);
  const [retell, setRetell] = useState(null);
  const [researchUrl, setResearchUrl] = useState(query.get('source') || '');
  const [researching, setResearching] = useState(false);
  const [savingAgent, setSavingAgent] = useState(false);
  const [animation, setAnimation] = useState(2);
  const [chosenTab, setTab] = useState(query.get('view') === 'agent' ? 'agent' : null);
  const [draft, setDraft] = useState('');
  const [lastForm, setLastForm] = useState(null);
  const chatEnd = useRef(null);
  const autoPrompt = useRef(query.get('prompt'));
  const hasWebsite = ['website', 'both'].includes(project?.kind);
  const scratchByDefault = hasWebsite;
  const tab = customerWorkspace && hasWebsite
    ? project.kind === 'both' && query.get('view') === 'agent' ? 'agent' : 'website'
    : chosenTab || (scratchByDefault ? 'website' : 'details');

  useEffect(() => {
    if (!ready || user) return;
    const view = query.get('view');
    const returnTo = new URLSearchParams({ project:id });
    if (view === 'agent' || view === 'preview') returnTo.set('view', view);
    if (inboxRequest) returnTo.set('request',inboxRequest);
    navigate(customerWorkspace && /^prj_[\w-]{12}$/.test(id) ? '/login?' + returnTo : '/login');
  }, [ready, user, navigate, id, query, inboxRequest]);

  const load = useCallback(async () => {
    try {
      const data = await api(`/api/projects/${id}`);
      setProject(data.project);
    } catch (e) {
      setToast({ tone: 'error', message: e.message });
      navigate('/projects');
    } finally {
      setLoading(false);
    }
  }, [id, navigate, setToast]);

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  useEffect(() => {
    if (!user || freeBeta) return;
    api('/api/retell/status')
      .then(setRetell)
      .catch(() => setRetell({ connected: false, reason: 'Could not reach the server.' }));
  }, [user]);

  useEffect(() => {
    if (chatEnd.current) chatEnd.current.scrollIntoView({ block: 'end' });
  }, [project?.chat?.length, tab]);

  const send = useCallback(
    async (text) => {
      if (sending) return;
      setSending(true);
      try {
        const data = await post(`/api/projects/${id}/chat`, { text });
        setProject(data.project);
        const forms = (data.replies || []).map((r) => r.form).filter(Boolean);
        setLastForm(forms.length ? forms[forms.length - 1] : null);
      } catch (e) {
        setToast({ tone: 'error', message: e.message });
      } finally {
        setSending(false);
      }
    },
    [id, sending, setToast]
  );

  // Send the prompt captured on the new-project screen, once.
  useEffect(() => {
    if (freeBeta || !project || !autoPrompt.current || scratchByDefault) return;
    const p = autoPrompt.current;
    autoPrompt.current = null;
    send(p);
  }, [project, send, scratchByDefault]);

  const build = async () => {
    if (hasWebsite) {
      setTab('website');
      return;
    }
    setBuilding(true);
    try {
      const data = await post(`/api/projects/${id}/build`, {});
      setProject(data.project);
      await refresh();
      setToast({ tone: 'good', message: 'First draft built. Take a look on the right.' });
      setTab('details');
    } catch (e) {
      if (e.code === 'credits') {
        setToast({
          tone: 'error',
          message: 'Out of credits. Pick a plan to keep building.',
          action: { to: '/pricing', label: 'See plans' },
        });
      } else {
        setToast({ tone: 'error', message: e.message });
      }
    } finally {
      setBuilding(false);
    }
  };

  const deploy = async () => {
    setDeploying(true);
    try {
      const data = await post(`/api/projects/${id}/deploy`, {});
      await load();
      setToast({
        tone: 'good',
        message: `Deployed to your Retell account as ${data.agentId}.`,
      });
    } catch (e) {
      setToast({
        tone: 'error',
        message:
          e.code === 'retell_not_configured'
            ? 'Connect a Retell API key in Settings first.'
            : e.message,
        action: e.code === 'retell_not_configured' ? { to: '/settings', label: 'Open settings' } : null,
      });
    } finally {
      setDeploying(false);
    }
  };

  const research = async (source = researchUrl) => {
    if (!source.trim()) return;
    setResearchUrl(source);
    setResearching(true);
    try {
      const data = await post(`/api/projects/${id}/research`, { url: source.trim() });
      setTab('facts');
      if (data.pending) {
        setToast({ tone: 'good', message: 'Reading the business. This takes a moment.' });
        pollResearch();
        return;
      }
      setProject((p) => ({ ...p, facts: data.facts }));
      setToast({
        tone: 'good',
        message: data.facts.conflicts?.length
          ? `Found the business, with ${data.facts.conflicts.length} thing${data.facts.conflicts.length === 1 ? '' : 's'} to check.`
          : 'Found the business. Review the facts before going live.',
      });
    } catch (e) {
      setToast({ tone: 'error', message: e.message });
    } finally {
      setResearching(false);
    }
  };

  // The research runs on the server, so the builder waits for it.
  const pollResearch = useCallback(
    async (attempt = 0) => {
      if (attempt > 60) return;
      try {
        const data = await api(`/api/projects/${id}`);
        setProject(data.project);
        const job = data.project.researchJob;
        if (job?.state === 'done') {
          const conflicts = data.project.facts?.conflicts?.length || 0;
          setToast({
            tone: 'good',
            message: conflicts
              ? `Found the business, with ${conflicts} thing${conflicts === 1 ? '' : 's'} to check.`
              : 'Found the business. Review the facts before going live.',
          });
          return;
        }
        if (job?.state === 'failed') {
          setToast({ tone: 'error', message: job.error || 'Research failed.' });
          return;
        }
      } catch {
        /* keep polling */
      }
      setTimeout(() => pollResearch(attempt + 1), 1500);
    },
    [id, setToast]
  );

  const saveAgent = async (patch) => {
    setSavingAgent(true);
    try {
      const data = await api(`/api/projects/${id}/agent`, {
        method: 'PATCH',
        body: patch,
      });
      setProject(data.project);
    } catch (e) {
      setToast({
        tone: 'error',
        message: e.message,
        action: e.code === 'activation_blocked' ? { to: '/projects', label: 'Back' } : null,
      });
      if (e.reasons?.length) setToast({ tone: 'error', message: e.reasons.join(' ') });
    } finally {
      setSavingAgent(false);
    }
  };

  const approveFacts = async (patch = {}) => {
    try {
      const data = await api(`/api/projects/${id}/facts`, {
        method: 'PATCH',
        body: { approve: true, ...patch },
      });
      setProject(data.project);
      setToast({ tone: 'good', message: 'Facts approved. The agent can now be switched on.' });
    } catch (e) {
      setToast({ tone: 'error', message: e.message });
    }
  };

  const saveBusiness = async (profile) => {
    setSavingAgent(true);
    try {
      const { project: current } = await api(`/api/projects/${id}`, {
        method: 'PATCH', body: { name: profile.name.trim(), business: profile },
      });
      setProject(current);
      setToast({ tone: 'good', message: 'Business information saved.' });
    } catch (error) {
      setToast({ tone: 'error', message: error.message });
    } finally { setSavingAgent(false); }
  };

  const publish = async (mode) => {
    setPublishing(true);
    try {
      if (mode === 'unpublish') {
        const data = await post(`/api/projects/${id}/unpublish`, {});
        setProject(data.project);
        setToast({tone:'good', message:'Website unpublished.'});
        return;
      }
      const data = await post(`/api/projects/${id}/publish`, typeof mode === 'string' ? { mode } : {});
      setProject(data.project);
      setToast({
        tone: 'good',
        message: 'Published.',
        action: { to: `/s/${data.project.slug}`, label: 'Open site' },
      });
    } catch (e) {
      if (e.code === 'plan') {
        setToast({
          tone: 'error',
          message: 'Publishing needs a plan. Plans start at $20 a month.',
          action: { to: '/pricing', label: 'See plans' },
        });
      } else {
        setToast({ tone: 'error', message: e.message });
      }
    } finally {
      setPublishing(false);
    }
  };

  const agent = project?.agent;
  const site = project?.site;
  const business = project?.business || {};

  const details = useMemo(() => {
    const hours = business.hoursText || (agent ? agent.voiceLabel : '');
    return [
      business.phone && `Phone · ${business.phone}`,
      business.hoursText && `Hours · ${business.hoursText}`,
      business.city && business.address && `Address · ${business.address}`,
      business.city && !business.address && `Location · ${business.city}`,
      (business.services || []).length ? `Services · ${business.services.join(', ')}` : null,
    ].filter(Boolean);
  }, [business, agent]);

  const [agentShare,setAgentShare]=useState(false);
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-muted-foreground">
        <Spinner />
      </div>
    );
  }

  if (!project) return null;

  if (customerWorkspace && (tab==='agent' || project.kind==='agent' && (freeBeta || project.rehearsal))) return (
    <Workspace active="agent" currentProject={project}>
      {project.kind==='agent' && !project.rehearsal ?
        <div className="irie-workspace-page"><h1>{project.name}</h1><p>Live agent settings are paused. Start a private rehearsal without changing this agent.</p><Link to="/projects/new?kind=agent">Create rehearsal</Link></div>
        : <div className="agent-page">
          {project.kind==='both' && <>
            <Link className="ws-primary" to={`/projects/${id}?view=preview`}>← Back to website</Link>
            <h1 className="website-mia-heading">Set up Mia for {project.name}</h1>
            <WebsiteSetupGuide current="mia" siteReady={Boolean(project.site && !project.site.example)}
              miaReady={Boolean(project.rehearsal)} linkReady={project.hasPreviewLink} />
          </>}
          {project.kind==='agent' && <div className="irie-actions">
            <button className="ws-primary" onClick={()=>setAgentShare(true)}>Share agent demo</button>
            <Link className="ws-primary" to={'/projects/new?kind=both&fromAgent='+project.id}>Build a site from this agent</Link>
          </div>}
          {agentShare && <ShareWebsite project={project} close={()=>setAgentShare(false)}
            onShareChange={hasPreviewLink => setProject(current => ({ ...current, hasPreviewLink }))} />}
          <AgentStudio key={id+inboxRequest} project={project} onProject={setProject} inboxRequest={inboxRequest}
            onShare={project.kind === 'both' && project.site && !project.site.example ? () => setAgentShare(true) : undefined} />
        </div>}
    </Workspace>
  );
  if (tab === 'website') {
    return (
      <Workspace active="editor" currentProject={project} studio>
        <FromScratchSite project={project} onProject={setProject} onBuilt={refresh}
          initialDirection={query.get('prompt') || ''} initialUrl={project.studio?.source || query.get('source') || ''}
          manual={project.studio?.manual || query.get('entry') === 'manual'}
          publishing={publishing} onPublish={publish}
          onAgentSettings={() => customerWorkspace ? navigate(`/projects/${id}?view=agent`) : setTab('agent')} />
        <Toast toast={toast} onDone={clearToast} />
      </Workspace>
    );
  }

  return (
    <Workspace active="editor" currentProject={project} studio>
    <div className="irie-agent-shell flex min-h-screen flex-col">
      <header className="studio-project-top border-b border-border">
        <div className="mx-auto flex h-14 w-full max-w-[1304px] items-center justify-between gap-3 px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link to="/projects" aria-label="Irie AI projects" className="-ml-1 flex shrink-0 items-center gap-2.5">
              <Logo withWord={false} />
            </Link>
            <span className="truncate text-sm font-medium">{project.name}</span>
            <span className="hidden sm:inline-flex"><Badge tone={project.status === 'published' ? 'good' : 'neutral'}>
              {project.status === 'published' ? 'Published' : 'Draft'}
            </Badge></span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {site ? (
              <>
                <a
                  href={`/draft/${project.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="hidden h-9 items-center rounded-lg border border-border px-3 text-sm text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
                >
                  Preview site
                </a>
                <a
                  href={`/api/projects/${project.id}/export`}
                  className="hidden h-9 items-center rounded-lg border border-border px-3 text-sm text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
                >
                  Download
                </a>
              </>
            ) : null}
            {!hasWebsite ? <button
              type="button"
              onClick={build}
              disabled={building}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              {building ? <Spinner className="size-3.5" /> : null}
              {site || (agent && !agent.example) ? 'Rebuild' : 'Build'}
            </button> : null}
            {agent ? (
              <button
                type="button"
                onClick={deploy}
                disabled={deploying || agent.example}
                title={retell?.connected ? 'Create this agent in your Retell account' : 'Connect a Retell API key in Settings'}
                className="hidden h-9 items-center rounded-lg border border-border px-3.5 text-sm font-medium transition-colors hover:bg-secondary disabled:opacity-40 md:inline-flex"
              >
                {deploying ? 'Deploying…' : project?.retell?.agentId ? 'Redeploy' : 'Deploy to Retell'}
              </button>
            ) : null}
            <button
              type="button"
              onClick={publish}
              disabled={publishing || agent?.example || site?.example || project.websiteBuilding || (!site && !agent)}
              className="inline-flex h-9 items-center rounded-lg bg-foreground px-3.5 text-sm font-medium text-background transition-opacity disabled:opacity-40"
            >
              {publishing ? 'Publishing…' : 'Publish'}
            </button>
          </div>
        </div>
      </header>

      {hasWebsite ? (
        <nav aria-label="Project views" className="studio-project-nav border-b border-border">
          <div className="mx-auto flex max-w-[1304px] gap-5 px-6">
            {[
              { id: 'website', label: 'Website studio' },
              { id: project.kind === 'both' ? 'agent' : 'details', label: project.kind === 'both' ? 'Receptionist settings' : 'Project details' },
            ].map((item) => {
              const active = item.id === 'website' ? tab === 'website' : tab !== 'website';
              return <button key={item.id} type="button" aria-pressed={active} onClick={() => setTab(item.id)}
                className={`border-b-2 py-3 text-sm font-medium ${active ? 'border-foreground text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>{item.label}</button>;
            })}
          </div>
        </nav>
      ) : null}

      <div className="irie-agent-panels grid flex-1">
        {/* Chat */}
        <section className="flex min-h-0 flex-col border-b border-border lg:h-[calc(100vh-3.5rem)] lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between border-b border-border px-6 py-3">
            <h2 className="text-compact font-medium">Chat</h2>
            <span className="text-micro text-muted-foreground">{project.step}</span>
          </div>
          <div className="r-scroll flex-1 overflow-y-auto px-6 py-6">
            <div className="space-y-5">
              {project.kind === 'agent' ? <div className="irie-agent-intake irie-stack">
                <p>Paste the business website so the receptionist can use its real details.</p>
                <form className="irie-stack" onSubmit={(event) => { event.preventDefault(); research(); }}>
                  <label className="studio-field">Website to read
                    <input value={researchUrl} onChange={(event) => setResearchUrl(event.target.value)} inputMode="url" placeholder="https://yourbusiness.com" />
                  </label>
                  <button type="submit" className="studio-secondary" disabled={researching || !researchUrl.trim()}>Read website</button>
                </form>
                <button type="button" className="irie-quiet" onClick={() => setTab('details')}>Type business details</button>
              </div> : null}
              {(project.chat || []).map((m) => (
                <div key={m.id} className={m.role === 'user' ? 'flex justify-end' : ''}>
                  <div
                    className={
                      m.role === 'user'
                        ? 'max-w-[85%] rounded-2xl bg-foreground px-4 py-2.5 text-sm text-background'
                        : 'max-w-[90%] space-y-2'
                    }
                  >
                    <p className={m.role === 'user' ? '' : 'text-sm leading-relaxed text-foreground'}>{m.content}</p>
                    {m.form ? (
                      <MessageForm
                        form={m.form}
                        onSubmit={(value) => {
                          if (m.form.kind === 'ready') {
                            build();
                            return;
                          }
                          send(value);
                        }}
                      />
                    ) : null}
                  </div>
                </div>
              ))}
              {sending ? (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Spinner className="size-3.5" />
                  <span className="text-compact">Thinking…</span>
                </div>
              ) : null}
              <div ref={chatEnd} />
            </div>
          </div>
          <div className="border-t border-border p-4">
            <div className="r-composer r-composer-plain flex items-end gap-1.5 p-2">
              <textarea
                rows={1}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    if (draft.trim()) {
                      send(draft.trim());
                      setDraft('');
                    }
                  }
                }}
                placeholder="Say what you want in plain words…"
                aria-label="Message"
                className="block max-h-40 w-full resize-none bg-transparent py-2 pr-1.5 text-sm leading-6 focus:outline-none"
              />
              <button
                type="button"
                disabled={!draft.trim() || sending}
                onClick={() => {
                  send(draft.trim());
                  setDraft('');
                }}
                aria-label="Send"
                className="flex size-8 items-center justify-center rounded-full bg-foreground text-background transition-opacity disabled:opacity-30"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="size-4">
                  <path d="M221.66,89.66l-96,96a8,8 0,0 1-11.32,0l-40-40a8,8 0,0 1,11.32-11.32L120,168.69V40a8,8 0,0 1,16,0V168.69l34.34-34.35a8,8 0,0 1,11.32-11.32l40,40a8,8 0,0 1,0 11.32Z" />
                </svg>
              </button>
            </div>
          </div>
        </section>

        {/* Product */}
        <section className="flex min-h-0 flex-col lg:h-[calc(100vh-3.5rem)]">
          <div className="flex items-center gap-1 border-b border-border px-6 py-2">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${
                  tab === t.id ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="r-scroll flex-1 overflow-y-auto">
            {tab === 'details' && project.kind === 'agent' ? (
              <AgentBusiness key={project.updatedAt} project={project} onRead={research} onSave={saveBusiness}
                busy={researching || savingAgent} onOpen={setTab} />
            ) : null}

            {tab === 'details' && project.kind !== 'agent' ? (
              <div className="space-y-6 p-6">
                <div>
                  <h3 className="text-heading">Business</h3>
                  <div className="mt-3 rounded-xl border border-border bg-card p-4">
                    {details.length ? (
                      <ul className="space-y-1.5">
                        {details.map((d) => (
                          <li key={d} className="text-sm text-muted-foreground">{d}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        No details yet — answer the chat and they will appear here.
                      </p>
                    )}
                  </div>
                </div>

                {site ? (
                  <div>
                    <h3 className="text-heading">Website</h3>
                    <div className="mt-3 overflow-hidden rounded-xl border border-border">
                      <div style={{ height: 220, overflow: 'hidden' }}>
                        <div style={{ transform: 'scale(0.42)', transformOrigin: 'top left', width: '238%' }}>
                          <SiteRenderer site={site} brand={site.brand} showTalk={false} />
                        </div>
                      </div>
                    </div>
                    <p className="mt-2 text-compact text-muted-foreground">
                      {site.templateLabel || TEMPLATES.find((t) => t.id === site.templateId)?.label || site.templateId} · {site.sections?.length || 0} sections
                    </p>
                  </div>
                ) : null}

                {agent ? (
                  <div>
                    <h3 className="text-heading">Receptionist</h3>
                    <div className="mt-3 rounded-xl border border-border bg-card p-4">
                      <p className="text-sm leading-relaxed text-foreground">“{agent.greeting}”</p>
                      <p className="mt-3 text-compact text-muted-foreground">
                        {agent.voiceLabel} · {agent.model} · {agent.label}
                      </p>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            {tab === 'facts' ? (
              <div className="space-y-5 p-6">
                <div>
                  <h3 className="text-heading">Business facts</h3>
                  <p className="mt-1 text-compact leading-relaxed text-muted-foreground">
                    Paste the business website and Irie AI reads it. Everything it finds is a
                    proposal — review and approve it before the agent acts on it.
                  </p>
                </div>

                <div className="flex gap-2">
                  <input
                    value={researchUrl}
                    onChange={(e) => setResearchUrl(e.target.value)}
                    placeholder="https://thebusiness.com"
                    className="h-10 min-w-0 flex-1 rounded-lg border border-input bg-card px-3 text-sm outline-none transition-colors placeholder:text-faint focus:border-border-strong focus-visible:ring-2 focus-visible:ring-ring/25"
                  />
                  <button
                    type="button"
                    onClick={() => research()}
                    disabled={researching || !researchUrl.trim()}
                    className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-50"
                  >
                    {researching ? <Spinner className="size-3.5" /> : null}
                    {researching ? 'Reading…' : 'Research'}
                  </button>
                </div>

                {project?.facts ? (
                  <div className="space-y-4">
                    {project.facts.conflicts?.length ? (
                      <div className="rounded-xl border border-border bg-card p-4">
                        <p className="text-sm font-medium">Check these before going live</p>
                        <ul className="mt-3 space-y-3">
                          {project.facts.conflicts.map((c) => (
                            <li key={c.field} className="rounded-lg border border-border bg-background p-3">
                              <p className="text-compact font-medium">{c.field}</p>
                              <div className="mt-2 space-y-1.5">
                                {c.values.map((v, i) => (
                                  <p key={i} className="text-compact text-muted-foreground">
                                    <span className="text-foreground">{v.value}</span>
                                    {v.from ? ` · ${v.from}` : ''}
                                  </p>
                                ))}
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  api(`/api/projects/${id}/facts`, {
                                    method: 'PATCH',
                                    body: { resolvedConflict: c.field },
                                  })
                                    .then(() =>
                                      api(`/api/projects/${id}/facts`, {
                                        method: 'PATCH',
                                        body: { approve: true },
                                      })
                                    )
                                    .then((d) => setProject(d.project))
                                    .catch(() => {})
                                }
                                className="mt-2 inline-flex h-7 items-center rounded-lg border border-border px-2.5 text-compact font-medium transition-colors hover:bg-secondary"
                              >
                                Fix {c.field}
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}

                    <div className="grid gap-3 sm:grid-cols-2">
                      {[
                        ['name', 'Business name'],
                        ['city', 'City'],
                        ['address', 'Address'],
                        ['phone', 'Phone'],
                        ['hoursText', 'Hours'],
                        ['description', 'Description'],
                      ].map(([field, label]) => (
                        <label key={field} className="flex flex-col gap-1.5">
                          <span className="text-compact font-medium">{label}</span>
                          <input
                            defaultValue={project.facts[field] || ''}
                            onBlur={(e) => {
                              const value = e.target.value.trim();
                              if (value === (project.facts[field] || '')) return;
                              api(`/api/projects/${id}/facts`, {
                                method: 'PATCH',
                                body: { [field]: value },
                              })
                                .then((d) => setProject(d.project))
                                .catch(() => {});
                            }}
                            className="h-9 rounded-lg border border-input bg-card px-3 text-sm outline-none focus:border-border-strong"
                          />
                        </label>
                      ))}
                    </div>

                    {project.facts.services?.length ? (
                      <div>
                        <p className="text-compact font-medium">Services found</p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {project.facts.services.map((s) => (
                            <span key={s} className="rounded-full bg-secondary px-2.5 py-1 text-compact text-muted-foreground">
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    {project.facts.unconfirmed?.length ? (
                      <div>
                        <p className="text-compact font-medium">Could not confirm</p>
                        <ul className="mt-2 space-y-1">
                          {project.facts.unconfirmed.map((u) => (
                            <li key={u} className="text-compact text-muted-foreground">
                              · {u}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}

                    <div className="flex items-center gap-3 border-t border-border pt-4">
                      {project.facts.approved ? (
                        <span className="text-compact text-[var(--good)]">Approved {project.facts.approvedAt?.slice(0, 10)}</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => approveFacts()}
                          className="inline-flex h-9 items-center rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-foreground"
                        >
                          Approve these facts
                        </button>
                      )}
                      {project.facts.source ? (
                        <a
                          href={project.facts.source}
                          target="_blank"
                          rel="noreferrer"
                          className="text-micro text-muted-foreground underline underline-offset-2"
                        >
                          {project.facts.source}
                        </a>
                      ) : null}
                    </div>
                  </div>
                ) : (
                  <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
                    No facts packet yet. Paste the business website above, or answer the chat instead.
                  </p>
                )}
              </div>
            ) : null}

            {tab === 'agent' ? (
              <div className="space-y-6 p-6">
                <div>
                  <h3 className="text-heading">Agent</h3>
                  <p className="mt-1 text-compact leading-relaxed text-muted-foreground">
                    One outcome, one allowlist. The agent may only do what you switch on here.
                  </p>
                </div>

                <label className="flex flex-col gap-1.5">
                  <span className="text-compact font-medium">Name</span>
                  <select
                    value={project?.agent?.persona || 'Mia'}
                    onChange={(e) => saveAgent({ name: e.target.value })}
                    className="h-10 rounded-lg border border-input bg-card px-3 text-sm outline-none"
                  >
                    {AGENT_NAMES.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>

                <div>
                  <span className="text-compact font-medium">Outcome</span>
                  <div className="mt-2 space-y-2">
                    {OUTCOMES.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => saveAgent({ outcome: o.id })}
                        aria-pressed={project?.agent?.outcome === o.id}
                        className={`w-full rounded-xl border p-4 text-left transition-colors ${
                          project?.agent?.outcome === o.id
                            ? 'border-foreground bg-card'
                            : 'border-border hover:border-border-strong'
                        }`}
                      >
                        <span className="block text-sm font-medium">{o.label}</span>
                        <span className="mt-1 block text-compact leading-relaxed text-muted-foreground">
                          {o.blurb}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-compact font-medium">Allowed actions</span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {Object.entries(CAPABILITIES).map(([id, cap]) => {
                      const on = (project?.agent?.capabilities || []).includes(id);
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            const current = new Set(project?.agent?.capabilities || []);
                            if (current.has(id)) current.delete(id);
                            else current.add(id);
                            saveAgent({ capabilities: [...current] });
                          }}
                          aria-pressed={on}
                          className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${
                            on ? 'border-foreground bg-foreground text-background' : 'border-border text-muted-foreground'
                          }`}
                        >
                          {cap.label}
                        </button>
                      );
                    })}
                  </div>
                  {Object.entries(CAPABILITIES).some(
                    ([id, c]) => c.risk !== 'none' && (project?.agent?.capabilities || []).includes(id)
                  ) ? (
                    <p className="mt-2 text-micro leading-relaxed text-muted-foreground">
                      Actions that write outside Irie AI need a live connection and a human approval.
                    </p>
                  ) : null}
                </div>

                <div className="rounded-xl border border-border bg-card p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium">Invite visitors into a conversation</p>
                      <p className="mt-1 text-compact leading-relaxed text-muted-foreground">
                        The agent offers to talk after a short wait. A visitor can dismiss it and
                        it will not come back. The phone number and booking link stay visible
                        either way.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={Boolean(project?.agent?.invitation?.enabled)}
                      onClick={() =>
                        saveAgent({ invitation: { enabled: !project?.agent?.invitation?.enabled } })
                      }
                      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                        project?.agent?.invitation?.enabled ? 'bg-foreground' : 'bg-border'
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 size-5 rounded-full bg-background transition-transform ${
                          project?.agent?.invitation?.enabled ? 'translate-x-5.5' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </div>
                  {!project?.facts?.approved ? (
                    <p className="mt-3 text-micro text-destructive">
                      Review and approve the business facts first.
                    </p>
                  ) : null}
                </div>

                <section className="irie-agent-section">
                  <h3>Calendar</h3>
                  <CalendarConnection />
                </section>

                <div className="rounded-xl border border-border bg-card p-4">
                  <label className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={Boolean(project?.agent?.recordsCalls)}
                      onChange={(e) => saveAgent({ recordsCalls: e.target.checked })}
                      className="mt-1 size-4 shrink-0 accent-[var(--brand)]"
                    />
                    <span>
                      <span className="block text-sm font-medium">Record voice calls</span>
                      <span className="mt-1 block text-compact leading-relaxed text-muted-foreground">
                        If calls are recorded, visitors are told before they start and again when the
                        conversation ends. Leave this off unless the business actually records.
                      </span>
                    </span>
                  </label>
                </div>

                <div>
                  <span className="text-compact font-medium">How often</span>
                  <div className="mt-2 space-y-2">
                    {INVITATION_FREQUENCIES.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => saveAgent({ invitation: { frequency: f.id } })}
                        aria-pressed={project?.agent?.invitation?.frequency === f.id}
                        className={`w-full rounded-xl border p-3 text-left transition-colors ${
                          project?.agent?.invitation?.frequency === f.id
                            ? 'border-foreground bg-card'
                            : 'border-border hover:border-border-strong'
                        }`}
                      >
                        <span className="flex items-center justify-between gap-3">
                          <span className="text-sm font-medium">{f.label}</span>
                          <span className="text-micro text-muted-foreground">
                            {f.maxPrompts === 1 ? 'once' : `up to ${f.maxPrompts}×`}
                          </span>
                        </span>
                        <span className="mt-1 block text-compact leading-relaxed text-muted-foreground">
                          {f.blurb}
                        </span>
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-micro leading-relaxed text-muted-foreground">
                    The invitation never repeats after a visitor dismisses it, and the phone number
                    and booking link stay on the page either way.
                  </p>
                </div>
              </div>
            ) : null}

            {tab === 'settings' ? (
              <div className="space-y-5 p-6">
                <div>
                  <h3 className="text-heading">Settings</h3>
                  <p className="mt-1 text-compact text-muted-foreground">Applied on the next build.</p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-compact font-medium">Voice</span>
                    <select
                      value={agent?.voice || VOICES[0].id}
                      onChange={(e) =>
                        setProject((p) => ({
                          ...p,
                          agent: p.agent ? { ...p.agent, voice: e.target.value } : p.agent,
                        }))
                      }
                      className="h-10 rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none"
                    >
                      {VOICES.map((v) => (
                        <option key={v.id} value={v.id}>{v.label} · {v.tag}</option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-compact font-medium">Model</span>
                    <select
                      value={agent?.model || MODEL_CHOICES.voice[0]}
                      onChange={(e) =>
                        setProject((p) => ({
                          ...p,
                          agent: p.agent ? { ...p.agent, model: e.target.value } : p.agent,
                        }))
                      }
                      className="h-10 rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none"
                    >
                      {MODEL_CHOICES.voice.map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </label>
                </div>
                {agent ? (
                  <div className="rounded-xl border border-border bg-card p-4">
                    <p className="text-compact text-muted-foreground">Timezone</p>
                    <p className="mt-1 text-sm">Central Time (CT)</p>
                  </div>
                ) : null}
              </div>
            ) : null}

            {tab === 'functions' ? (
              <div className="space-y-4 p-6">
                <h3 className="text-heading">Functions</h3>
                {agent?.functions ? (
                  Object.entries(agent.functions).map(([key, fn]) => (
                    <div key={key} className="rounded-xl border border-border bg-card p-4">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-medium">{fn.label}</span>
                        <Badge tone={fn.enabled ? 'good' : 'neutral'}>{fn.enabled ? 'On' : 'Off'}</Badge>
                      </div>
                      <p className="mt-2 text-compact text-muted-foreground">
                        {fn.provider?.name || fn.number || fn.note || 'Enabled'}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">Build the receptionist to see its functions.</p>
                )}

                {agent?.faqs?.length ? (
                  <div>
                    <h4 className="mt-2 text-subtitle font-medium">Frequently asked questions</h4>
                    <div className="mt-3 space-y-2">
                      {agent.faqs.map((f) => (
                        <div key={f.q} className="rounded-xl border border-border bg-card p-4">
                          <p className="text-sm font-medium">{f.q}</p>
                          <p className="mt-1 text-compact leading-relaxed text-muted-foreground">{f.a}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            {tab === 'prompt' ? (
              <div className="space-y-4 p-6">
                <h3 className="text-heading">System prompt</h3>
                {agent?.prompt ? (
                  <pre className="whitespace-pre-line rounded-xl border border-border bg-card p-4 text-compact leading-relaxed text-muted-foreground">
                    {agent.prompt}
                  </pre>
                ) : (
                  <p className="text-sm text-muted-foreground">Build the receptionist to see its prompt.</p>
                )}
              </div>
            ) : null}
          </div>
        </section>
      </div>

      <Toast toast={toast} onDone={clearToast} />
    </div>
    </Workspace>
  );
}
