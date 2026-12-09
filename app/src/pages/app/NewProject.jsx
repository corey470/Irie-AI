import React, { useEffect, useMemo, useState } from 'react';
import { Link, useRouter, useQuery } from '../../lib/router.jsx';
import { api, post } from '../../lib/api.js';
import { useSession } from '../../lib/session.jsx';
import { Logo, Spinner } from '../../components/Ui.jsx';
import { TEMPLATES, AGENT_TEMPLATES, TALKING_TEMPLATES } from '../../../shared/templates.js';

const KINDS = [
  { id: 'agent', label: 'An AI receptionist', desc: 'A phone agent that answers, books and takes messages.' },
  { id: 'website', label: 'A website', desc: 'A one-page site written from the business’s real details.' },
  { id: 'both', label: 'A talking website', desc: 'A site with its receptionist attached — the visitor can talk and book.' },
];

export default function NewProject() {
  const { navigate } = useRouter();
  const query = useQuery();
  const { user, ready } = useSession();

  const [kind, setKind] = useState('agent');
  const [templateId, setTemplateId] = useState('');
  const [agentId, setAgentId] = useState('');
  const [industry, setIndustry] = useState(null);
  const [mine, setMine] = useState([]);
  const [prompt, setPrompt] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (ready && !user) navigate('/login');
  }, [ready, user, navigate]);

  useEffect(() => {
    if (!user) return;
    api('/api/templates/mine')
      .then((d) => setMine(d.templates || []))
      .catch(() => {});
  }, [user]);

  const presetTemplate = query.get('template');
  const presetAgent = query.get('agent');
  const presetPrompt = query.get('prompt');
  const presetKind = query.get('kind');

  useEffect(() => {
    if (presetPrompt) setPrompt(presetPrompt);
    if (presetAgent) {
      const found = AGENT_TEMPLATES.find((a) => a.id === presetAgent);
      if (found) {
        setKind('agent');
        setAgentId(presetAgent);
        setTemplateId(found.template);
        return;
      }
    }
    if (presetKind && ['agent', 'website', 'both'].includes(presetKind)) {
      // A product's "Start your build" carries its kind — a talking site
      // opens as a website *and* a receptionist.
      setKind(presetKind);
      if (presetTemplate) setTemplateId(presetTemplate);
      return;
    }
    if (presetTemplate) {
      setKind('website');
      setTemplateId(presetTemplate);
    }
  }, [presetAgent, presetTemplate, presetPrompt, presetKind]);

  const templates = useMemo(() => TEMPLATES, []);

  const create = async () => {
    setBusy(true);
    setError('');
    try {
      const business = industry ? { industry } : {};
      const template = presetAgent
        ? AGENT_TEMPLATES.find((a) => a.id === presetAgent)
        : null;
      if (template) {
        business.industry = template.industry;
        setTemplateId((prev) => prev || template.template);
      }
      const data = await post('/api/projects', {
        kind,
        templateId: templateId || undefined,
        business,
      });
      const id = data.project.id;
      navigate(`/projects/${id}${prompt ? `?prompt=${encodeURIComponent(prompt)}` : ''}`);
    } catch (e) {
      setError(e.message || 'Could not create the project.');
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex h-14 w-full max-w-[1304px] items-center justify-between gap-2 px-6">
          <Link to="/projects" aria-label="Irie AI projects" className="-ml-1 flex w-fit items-center gap-2.5">
            <Logo />
          </Link>
          <Link to="/projects" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            All projects
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-12">
        <h1 className="text-3xl font-semibold tracking-tight">What are you building?</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Pick a product, then answer a few questions in the chat. You can change anything later.
        </p>

        <fieldset className="mt-8">
          <legend className="text-compact font-medium text-foreground">Product</legend>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {KINDS.map((k) => (
              <button
                key={k.id}
                type="button"
                onClick={() => setKind(k.id)}
                aria-pressed={kind === k.id}
                className={`rounded-2xl border p-4 text-left transition-colors ${
                  kind === k.id ? 'border-foreground bg-card' : 'border-border hover:border-border-strong'
                }`}
              >
                <span className="block text-sm font-medium">{k.label}</span>
                <span className="mt-1 block text-compact leading-relaxed text-muted-foreground">{k.desc}</span>
              </button>
            ))}
          </div>
        </fieldset>

        {kind === 'both' ? (
          <fieldset className="mt-8">
            <legend className="text-compact font-medium text-foreground">Talking template</legend>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {TALKING_TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  data-template-id={t.template}
                  data-talking-template-id={t.id}
                  onClick={() => {
                    setTemplateId(t.template);
                    setIndustry(t.industry);
                  }}
                  aria-pressed={templateId === t.template && industry === t.industry}
                  className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
                    templateId === t.template && industry === t.industry
                      ? 'border-foreground bg-card'
                      : 'border-border hover:border-border-strong'
                  }`}
                >
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">{t.label}</span>
                    <span className="block truncate text-micro text-muted-foreground">{t.blurb}</span>
                  </span>
                </button>
              ))}
            </div>
          </fieldset>
        ) : kind !== 'agent' ? (
          <fieldset className="mt-8">
            <legend className="text-compact font-medium text-foreground">Template</legend>
            {mine.length ? (
              <div className="mt-3">
                <p className="text-micro text-muted-foreground">Your templates</p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {mine.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTemplateId(t.id)}
                      aria-pressed={templateId === t.id}
                      className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
                        templateId === t.id ? 'border-foreground bg-card' : 'border-border hover:border-border-strong'
                      }`}
                    >
                      <span
                        className="size-9 shrink-0 rounded-lg"
                        style={{ background: t.theme.accent }}
                      />
                      <span className="min-w-0">
                        <span className="block text-sm font-medium">{t.label}</span>
                        <span className="block truncate text-micro text-muted-foreground">
                          {t.tagline || 'Made by you'}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/templates/new')}
                  className="mt-2 inline-flex h-8 items-center rounded-lg border border-border px-2.5 text-micro font-medium transition-colors hover:bg-secondary"
                >
                  Make another template
                </button>
              </div>
            ) : null}
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {templates.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  data-template-id={t.id}
                  onClick={() => setTemplateId(t.id)}
                  aria-pressed={templateId === t.id}
                  className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
                    templateId === t.id ? 'border-foreground bg-card' : 'border-border hover:border-border-strong'
                  }`}
                >
                  <span className="size-9 shrink-0 rounded-lg" style={{ background: t.theme.accent }} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="block text-sm font-medium">{t.label}</span>
                      {t.premium ? (
                        <span className="rounded-full bg-secondary px-1.5 py-0.5 text-micro text-muted-foreground">
                          Pro
                        </span>
                      ) : null}
                    </span>
                    <span className="block truncate text-micro text-muted-foreground">{t.tagline}</span>
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-micro text-muted-foreground">
              Pro templates are marked. You can build with any of them on a paid plan.
            </p>
          </fieldset>
        ) : (
          <fieldset className="mt-8">
            <legend className="text-compact font-medium text-foreground">Agent template</legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {AGENT_TEMPLATES.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => {
                    setAgentId(a.id);
                    setTemplateId(a.template);
                  }}
                  aria-pressed={agentId === a.id}
                  className={`rounded-full px-3.5 py-1.5 text-sm transition-colors ${
                    agentId === a.id ? 'bg-foreground text-background' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                  }`}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        <fieldset className="mt-8">
          <legend className="text-compact font-medium text-foreground">
            Describe it <span className="ml-1 text-muted-foreground">· Optional</span>
          </legend>
          <textarea
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Build a receptionist for Tony's Dental in Austin. Warm, books cleanings, takes a message after hours."
            className="mt-3 w-full resize-none rounded-lg border border-input bg-card px-3 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-faint focus:border-border-strong focus-visible:ring-2 focus-visible:ring-ring/25"
          />
        </fieldset>

        {error ? <p className="mt-4 text-sm text-destructive">{error}</p> : null}

        <div className="mt-8 flex items-center gap-3">
          <button
            type="button"
            onClick={create}
            disabled={busy}
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
          >
            {busy ? <Spinner className="size-4" /> : null}
            {busy ? 'Creating…' : 'Start building'}
          </button>
          <Link to="/projects" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            Cancel
          </Link>
        </div>
      </main>
    </div>
  );
}
