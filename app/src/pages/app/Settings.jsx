import React, { useEffect, useState } from 'react';
import { Link, useRouter } from '../../lib/router.jsx';
import { api, post } from '../../lib/api.js';
import { useSession } from '../../lib/session.jsx';
import { Logo, Badge, Spinner } from '../../components/Ui.jsx';
import ModelPicker from '../../components/ModelPicker.jsx';

const FALLBACK_PROVIDERS = [
  {
    id: 'ollama',
    label: 'Ollama (local)',
    blurb: 'A model running on this machine. Nothing leaves the computer.',
    defaultBaseUrl: 'http://127.0.0.1:11434',
    needsKey: false,
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    blurb: 'One key, every model — paid or free.',
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    needsKey: true,
  },
  {
    id: 'openai',
    label: 'OpenAI-compatible',
    blurb: 'OpenAI, or any endpoint that speaks /v1/chat/completions.',
    defaultBaseUrl: 'https://api.openai.com/v1',
    needsKey: true,
  },
  {
    id: 'anthropic',
    label: 'Anthropic',
    blurb: 'Claude models, through the Messages API.',
    defaultBaseUrl: 'https://api.anthropic.com/v1',
    needsKey: true,
  },
];

const PLANS = [
  { id: 'starter', name: 'Starter', price: 20, credits: 400 },
  { id: 'plus', name: 'Plus', price: 40, credits: 1000 },
  { id: 'pro', name: 'Pro', price: 100, credits: 3000 },
];

function UsageSection() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    api('/api/usage')
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <section id="usage" className="mt-6 rounded-2xl border border-border bg-card p-6 scroll-mt-24">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Usage</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            What this account has built and published. Nothing here is estimated.
          </p>
        </div>
        <Link to="/usage" className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground">
          Limits and refunds
        </Link>
      </div>

      {error ? <p className="mt-4 text-sm text-destructive">{error}</p> : null}
      {!data && !error ? (
        <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
          <Spinner /> Loading usage…
        </div>
      ) : null}

      {data ? (
        <>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              ['Credits', data.credits],
              ['Projects', data.totals.projects],
              ['Published', data.totals.published],
              ['Builds', data.totals.builds],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border border-border px-3 py-2.5">
                <p className="text-lg font-semibold tabular-nums">{value}</p>
                <p className="text-xs text-muted-foreground">{label}</p>
              </div>
            ))}
          </div>
          <div className="mt-4">
            <p className="text-xs font-medium text-foreground">Recent activity</p>
            {data.events.length === 0 ? (
              <p className="mt-2 text-xs text-muted-foreground">No events yet. Build a project and it appears here.</p>
            ) : (
              <ul className="mt-2 divide-y divide-border">
                {data.events.slice(0, 6).map((e, i) => (
                  <li key={`${e.kind}-${e.at || i}-${i}`} className="flex items-center justify-between gap-3 py-2 text-xs">
                    <span className="text-foreground">{e.kind}</span>
                    <span className="truncate text-muted-foreground">
                      {e.detail?.template || e.detail?.slug || e.detail?.project || e.detail?.plan || ''}
                    </span>
                    <span className="shrink-0 tabular-nums text-muted-foreground">
                      {e.at ? new Date(e.at).toLocaleDateString() : ''}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      ) : null}
    </section>
  );
}

function BillingSection() {
  const { user, setUser } = useSession();
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');

  const change = async (plan) => {
    setBusy(plan);
    setError('');
    setNote('');
    try {
      const data = await post('/api/plan', { plan });
      setUser(data.user);
      setNote(
        plan === 'free'
          ? 'Switched to Free. Published projects go offline until a plan is active again.'
          : `Switched to ${plan[0].toUpperCase()}${plan.slice(1)}. ${data.user.credits} credits on the account.`
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(null);
    }
  };

  const current = user?.plan || 'free';

  return (
    <section id="billing" className="mt-8 rounded-2xl border border-border bg-card p-6 scroll-mt-24">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Plan and billing</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Publishing needs a plan. Building, previews and exports do not.
          </p>
        </div>
        <Badge tone={current === 'free' ? 'neutral' : 'good'}>
          {current === 'free' ? 'Free' : `${current[0].toUpperCase()}${current.slice(1)}`} · {user?.credits ?? 0} credits
        </Badge>
      </div>

      <div className="mt-5 grid gap-2 sm:grid-cols-3">
        {PLANS.map((p) => {
          const active = current === p.id;
          return (
            <div
              key={p.id}
              className={`rounded-xl border p-4 ${active ? 'border-foreground' : 'border-border'}`}
            >
              <p className="text-sm font-medium">{p.name}</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">${p.price}</p>
              <p className="text-xs text-muted-foreground">per month · {p.credits.toLocaleString()} credits</p>
              <button
                type="button"
                disabled={active || busy === p.id}
                onClick={() => change(p.id)}
                className="mt-3 inline-flex h-8 w-full items-center justify-center rounded-lg border border-border text-xs font-medium transition-colors hover:bg-secondary disabled:opacity-50"
              >
                {active ? 'Current plan' : busy === p.id ? 'Switching…' : `Switch to ${p.name}`}
              </button>
            </div>
          );
        })}
      </div>

      {current !== 'free' ? (
        <button
          type="button"
          disabled={busy === 'free'}
          onClick={() => change('free')}
          className="mt-4 text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground disabled:opacity-50"
        >
          {busy === 'free' ? 'Switching…' : 'Cancel and move to Free'}
        </button>
      ) : null}

      {error ? <p className="mt-4 text-xs text-destructive">{error}</p> : null}
      {note ? <p className="mt-4 text-xs text-muted-foreground">{note}</p> : null}

      <p className="mt-5 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
        <strong className="font-medium text-foreground">This build has no payment provider connected.</strong>{' '}
        Switching a plan changes the account immediately and charges nothing. Included credits are
        granted once per plan here; a real deployment renews them from Stripe and puts Checkout in front
        of this control — the plan gating and credits logic behind it is already real.
      </p>
    </section>
  );
}

export default function Settings({ embedded = false }) {
  const { user, ready } = useSession();
  const { navigate } = useRouter();

  const [status, setStatus] = useState(null);
  const [providers, setProviders] = useState(FALLBACK_PROVIDERS);
  const [catalogue, setCatalogue] = useState([]);
  const [catalogueLoading, setCatalogueLoading] = useState(false);
  const [provider, setProvider] = useState('ollama');
  const [baseUrl, setBaseUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('');
  const [models, setModels] = useState([]);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState('');

  // Speech
  const [tts, setTts] = useState(null);
  const [ttsProvider, setTtsProvider] = useState('elevenlabs');
  const [ttsUrl, setTtsUrl] = useState('https://api.elevenlabs.io');
  const [ttsKey, setTtsKey] = useState('');
  const [ttsVoice, setTtsVoice] = useState('');
  const [ttsVoices, setTtsVoices] = useState([]);
  const [ttsBusy, setTtsBusy] = useState(false);
  const [ttsMessage, setTtsMessage] = useState(null);
  const [localServers, setLocalServers] = useState([]);

  // Retell account
  const [retell, setRetell] = useState(null);
  const [retellKey, setRetellKey] = useState('');
  const [retellVoice, setRetellVoice] = useState('');
  const [retellBusy, setRetellBusy] = useState(false);
  const [retellMessage, setRetellMessage] = useState(null);

  useEffect(() => {
    if (ready && !user) navigate('/login');
  }, [ready, user, navigate]);

  const load = async () => {
    try {
      const list = await api('/api/llm/providers');
      if (list.providers?.length) setProviders(list.providers);
    } catch {
      /* the fallback list is fine */
    }
    try {
      const data = await api('/api/llm/status');
      setStatus(data);
      if (data.connected) {
        setProvider(data.provider);
        setModel(data.model);
        setModels(data.models || []);
      } else {
        setModels([]);
      }
    } catch (e) {
      setError(e.message);
    }
  };

  useEffect(() => {
    if (user) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Pull the provider's model catalogue whenever the provider changes.
  useEffect(() => {
    if (!user || !provider) return;
    let alive = true;
    setCatalogueLoading(true);
    api(`/api/llm/models?provider=${encodeURIComponent(provider)}`)
      .then((data) => alive && setCatalogue(data.models || []))
      .catch(() => alive && setCatalogue([]))
      .finally(() => alive && setCatalogueLoading(false));
    return () => {
      alive = false;
    };
  }, [user, provider]);

  const loadRetell = async () => {
    try {
      const data = await api('/api/retell/status');
      setRetell(data);
      if (data.connected && data.voices?.length) setRetellVoice((v) => v || data.voices[0].id);
      return data;
    } catch (e) {
      const failed = { connected: false, reason: e.message };
      setRetell(failed);
      return failed;
    }
  };

  useEffect(() => {
    if (user) loadRetell();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const loadTts = async () => {
    try {
      const found = await api('/api/tts/discover');
      setLocalServers(found.servers || []);
    } catch {
      setLocalServers([]);
    }
    try {
      const data = await api('/api/tts/status');
      setTts(data);
      if (data.connected) {
        setTtsProvider(data.provider);
        setTtsUrl(data.baseUrl || '');
        setTtsVoice(data.voice || '');
      }
    } catch {
      setTts({ connected: false });
    }
  };

  useEffect(() => {
    if (user) loadTts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const saveTts = async (patch) => {
    setTtsBusy(true);
    setTtsMessage(null);
    try {
      const data = await api('/api/tts/settings', { method: 'PUT', body: patch });
      setTts(data);
      setTtsMessage(data.connected ? 'Server voice connected.' : 'Saved.');
    } catch (e) {
      setTtsMessage({ error: e.message });
    } finally {
      setTtsBusy(false);
    }
  };

  const loadTtsVoices = async () => {
    setTtsBusy(true);
    setTtsMessage(null);
    try {
      const data = await api('/api/tts/voices');
      setTtsVoices(data.voices || []);
      setTtsMessage(`${(data.voices || []).length} voices available.`);
    } catch (e) {
      setTtsMessage({ error: e.message });
    } finally {
      setTtsBusy(false);
    }
  };

  const testTts = async () => {
    setTtsBusy(true);
    setTtsMessage(null);
    try {
      const res = await fetch('/api/tts/speak', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: 'Thanks for calling. How can I help?' }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'The voice did not answer.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.play().catch(() => {});
      audio.onended = () => URL.revokeObjectURL(url);
      setTtsMessage(`Spoken ${Math.round(blob.size / 1024)} KB of audio.`);
    } catch (e) {
      setTtsMessage({ error: e.message });
    } finally {
      setTtsBusy(false);
    }
  };

  const saveRetell = async (e) => {
    e.preventDefault();
    setRetellBusy(true);
    setRetellMessage(null);
    try {
      await api('/api/retell/settings', {
        method: 'PUT',
        body: { apiKey: retellKey.trim() || undefined, voiceId: retellVoice || undefined },
      });
      setRetellKey('');
      const status = await loadRetell();
      setRetellMessage(status.connected ? 'Retell connection verified.' : null);
    } catch (err) {
      setRetellMessage(err.message);
    } finally {
      setRetellBusy(false);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setMessage(null);
    try {
      const data = await api('/api/llm/settings', {
        method: 'PUT',
        body: { provider, baseUrl, apiKey, model, enabled: true },
      });
      setApiKey('');
      setStatus(data);
      if (data.connected) {
        setModel(data.model);
        setModels(data.models || []);
        setMessage(`Connected to ${data.providerLabel} using ${data.model}.`);
      } else {
        setMessage(`Saved, but not connected yet. ${data.reason || ''} ${data.detail || ''}`);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const test = async () => {
    setBusy(true);
    setError('');
    setMessage(null);
    try {
      const data = await api('/api/llm/test', { method: 'POST', body: {} });
      setMessage(`Test reply: “${data.reply}” — ${data.provider} / ${data.model}`);
    } catch (err) {
      setError(`${err.message}${err.detail ? ` (${err.detail})` : ''}`);
    } finally {
      setBusy(false);
    }
  };

  const disconnect = async () => {
    setSaving(true);
    try {
      await api('/api/llm/settings', { method: 'DELETE' });
      setStatus({ connected: false, reason: 'No language model is connected.' });
      setModels([]);
      setModel('');
      setMessage('Disconnected.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const active = providers.find((p) => p.id === provider) || providers[0];

  return (
    <div className={embedded ? '' : 'flex min-h-screen flex-col bg-background text-foreground'}>
      {!embedded ? (
        <header className="border-b border-border">
          <div className="mx-auto flex h-14 w-full max-w-[1304px] items-center justify-between gap-3 px-6">
            <Link to="/projects" aria-label="Irie AI projects" className="-ml-1 flex shrink-0 items-center gap-2.5">
              <Logo />
            </Link>
            <Link to="/projects" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
              Back to projects
            </Link>
          </div>
        </header>
      ) : null}

      <main className={embedded ? 'pt-10 pb-10' : 'mx-auto w-full max-w-2xl flex-1 px-6 py-12'}>
        <h1 className={embedded ? 'text-2xl font-semibold tracking-tight' : 'text-3xl font-semibold tracking-tight'}>
          {embedded ? 'Keys' : 'Settings'}
        </h1>
        <p className="mt-2 text-body leading-relaxed text-muted-foreground">
          {embedded
            ? 'The models that answer, the voice that speaks, and the Retell account your receptionists deploy into. Everything here is optional.'
            : 'Your plan, the models that answer, the voice that speaks, and the Retell account your receptionists deploy into. Everything here is optional.'}
        </p>

        {!embedded ? (
          <>
            <BillingSection />
            <UsageSection />
          </>
        ) : null}

        <h2 id="models" className={embedded ? 'mt-8 text-2xl font-semibold tracking-tight' : 'mt-14 text-2xl font-semibold tracking-tight'}>Language model</h2>
        <p className="mt-2 text-body leading-relaxed text-muted-foreground">
          Irie AI answers with a real model. Nothing is simulated — if no model is connected, the
          receptionist says so instead of replying.
        </p>

        {status ? (
          <div className="mt-6 rounded-2xl border border-border bg-card p-5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium">Status</span>
              {status.connected ? (
                <Badge tone="good">
                  {status.providerLabel} · {status.model}
                </Badge>
              ) : (
                <Badge tone="warn">Not connected</Badge>
              )}
            </div>
            {status.connected ? (
              <p className="mt-2 text-compact text-muted-foreground">
                Configured by {status.source === 'account' ? 'you' : status.source === 'environment' ? 'the server environment' : 'auto-detection'}.
              </p>
            ) : (
              <p className="mt-2 text-compact leading-relaxed text-muted-foreground">
                {status.reason}
                {status.detail ? ` ${status.detail}` : ''}
              </p>
            )}
            {status.connected ? (
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={test}
                  disabled={busy}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3.5 text-sm font-medium transition-colors hover:bg-secondary disabled:opacity-50"
                >
                  {busy ? <Spinner className="size-3.5" /> : null}
                  Send a test
                </button>
                <button
                  type="button"
                  onClick={disconnect}
                  disabled={saving}
                  className="inline-flex h-9 items-center rounded-lg px-3.5 text-sm text-muted-foreground transition-colors hover:text-destructive disabled:opacity-50"
                >
                  Disconnect
                </button>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="mt-6 flex items-center gap-2 text-muted-foreground">
            <Spinner className="size-4" />
            <span className="text-compact">Checking…</span>
          </div>
        )}

        <form onSubmit={save} className="mt-8 space-y-6">
          <fieldset>
            <legend className="text-compact font-medium text-foreground">Provider</legend>
            <div className="mt-3 space-y-2">
              {providers.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setProvider(p.id);
                    setBaseUrl(p.defaultBaseUrl || '');
                    setModel('');
                    setModels([]);
                  }}
                  aria-pressed={provider === p.id}
                  className={`w-full rounded-xl border p-4 text-left transition-colors ${
                    provider === p.id ? 'border-foreground bg-card' : 'border-border hover:border-border-strong'
                  }`}
                >
                  <span className="block text-sm font-medium">{p.label}</span>
                  <span className="mt-1 block text-compact leading-relaxed text-muted-foreground">{p.blurb}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <label className="flex w-full flex-col gap-1.5">
            <span className="text-compact font-medium text-foreground">Base URL</span>
            <input
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder={active.placeholder}
              className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none transition-colors placeholder:text-faint focus:border-border-strong focus-visible:ring-2 focus-visible:ring-ring/25"
            />
          </label>

          {active.needsKey ? (
            <label className="flex w-full flex-col gap-1.5">
              <span className="text-compact font-medium text-foreground">API key</span>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk-…"
                autoComplete="off"
                className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none transition-colors placeholder:text-faint focus:border-border-strong focus-visible:ring-2 focus-visible:ring-ring/25"
              />
              <span className="text-micro text-muted-foreground">
                Stored on this server only, next to your account. It is sent to your provider and nowhere else.
              </span>
            </label>
          ) : null}

          <div className="flex w-full flex-col gap-1.5">
            <span className="text-compact font-medium text-foreground">
              Model <span className="ml-1 text-muted-foreground">· Optional</span>
            </span>
            <ModelPicker
              models={catalogue}
              value={model}
              onChange={setModel}
              loading={catalogueLoading}
            />
            <span className="text-micro text-muted-foreground">
              {catalogueLoading
                ? 'Loading the catalogue…'
                : catalogue.length
                  ? `${catalogue.length} model${catalogue.length === 1 ? '' : 's'} available.`
                  : 'The model list comes from the provider.'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              {saving ? <Spinner className="size-3.5" /> : null}
              {saving ? 'Saving…' : 'Save and connect'}
            </button>
            {status?.connected ? (
              <span className="text-compact text-muted-foreground">Currently using {status.model}.</span>
            ) : null}
          </div>
        </form>

        {message ? <p className="mt-6 text-sm text-foreground">{message}</p> : null}
        {error ? <p className="mt-6 text-sm text-destructive">{error}</p> : null}

        <div className="mt-10 border-t border-border pt-10">
          <h2 className="text-lg font-semibold tracking-tight">Voice</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            The receptionist can speak with a server-side voice, or with the browser&rsquo;s own
            voice if you do not connect one. The browser needs no key and is the default.
          </p>

          {localServers.length ? (
            <div className="mt-4 rounded-xl border border-border bg-card p-4">
              <p className="text-sm font-medium">Found on this machine</p>
              <p className="mt-1 text-compact leading-relaxed text-muted-foreground">
                An open-source speech server is already running. Nothing is sent off the computer.
              </p>
              <div className="mt-3 space-y-2">
                {localServers.map((srv) => (
                  <button
                    key={srv.baseUrl}
                    type="button"
                    onClick={() => {
                      setTtsProvider('local');
                      setTtsUrl(srv.baseUrl);
                      saveTts({ provider: 'local', baseUrl: srv.baseUrl });
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-lg border border-border px-3 py-2 text-left transition-colors hover:bg-secondary"
                  >
                    <span className="min-w-0">
                      <span className="block text-sm font-medium">
                        {srv.product || 'Local speech server'}
                        {srv.version ? ` ${srv.version}` : ''}
                      </span>
                      <span className="block text-micro text-muted-foreground">
                        {srv.baseUrl} · {srv.voices} voices
                      </span>
                    </span>
                    <span className="shrink-0 text-micro text-muted-foreground">Use this</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="mt-4 space-y-2">
            {(tts?.providers || []).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setTtsProvider(p.id);
                  setTtsUrl(p.defaultBaseUrl || '');
                  setTtsVoices([]);
                }}
                aria-pressed={ttsProvider === p.id}
                className={`w-full rounded-xl border p-3 text-left transition-colors ${
                  ttsProvider === p.id ? 'border-foreground bg-card' : 'border-border hover:border-border-strong'
                }`}
              >
                <span className="block text-sm font-medium">{p.label}</span>
                <span className="mt-1 block text-compact leading-relaxed text-muted-foreground">
                  {p.blurb}
                </span>
              </button>
            ))}
          </div>

          <div className="mt-3 space-y-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-compact font-medium">Base URL</span>
              <input
                value={ttsUrl}
                onChange={(e) => setTtsUrl(e.target.value)}
                placeholder="https://api.elevenlabs.io"
                className="h-9 rounded-lg border border-input bg-card px-3 text-sm outline-none focus:border-border-strong"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-compact font-medium">API key</span>
              <input
                type="password"
                value={ttsKey}
                onChange={(e) => setTtsKey(e.target.value)}
                placeholder="sk_…"
                autoComplete="off"
                className="h-9 rounded-lg border border-input bg-card px-3 text-sm outline-none focus:border-border-strong"
              />
            </label>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => saveTts({ provider: ttsProvider, baseUrl: ttsUrl, apiKey: ttsKey, voice: ttsVoice })}
                disabled={ttsBusy}
                className="inline-flex h-9 items-center rounded-lg border border-border px-3.5 text-sm font-medium transition-colors hover:bg-secondary disabled:opacity-50"
              >
                Connect
              </button>
              <button
                type="button"
                onClick={loadTtsVoices}
                disabled={ttsBusy || !tts?.connected}
                className="inline-flex h-9 items-center rounded-lg border border-border px-3.5 text-sm font-medium transition-colors hover:bg-secondary disabled:opacity-50"
              >
                List voices
              </button>
              <button
                type="button"
                onClick={testTts}
                disabled={ttsBusy || !tts?.connected}
                className="inline-flex h-9 items-center rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-foreground disabled:opacity-50"
              >
                Test the voice
              </button>
            </div>

            {ttsVoices.length ? (
              <label className="flex flex-col gap-1.5">
                <span className="text-compact font-medium">Voice</span>
                <select
                  value={ttsVoice}
                  onChange={(e) => {
                    setTtsVoice(e.target.value);
                    saveTts({ voice: e.target.value });
                  }}
                  className="h-9 rounded-lg border border-input bg-card px-3 text-sm outline-none"
                >
                  {ttsVoices.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}

            {ttsMessage ? (
              <p className={`text-compact ${ttsMessage.error ? 'text-destructive' : 'text-foreground'}`}>
                {ttsMessage.error || ttsMessage}
              </p>
            ) : null}
          </div>
        </div>

        <div id="keys" className="mt-10 border-t border-border pt-10 scroll-mt-24">
          <h2 className="text-lg font-semibold tracking-tight">Retell AI account</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Connect a Retell API key and Irie AI can create the agent inside your own account. The key
            is used for that and nothing else.
          </p>

          {retell ? (
            <div className="mt-5 rounded-2xl border border-border bg-card p-5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium">Status</span>
                {retell.connected ? (
                  <Badge tone="good">
                    {retell.agents} agent{retell.agents === 1 ? '' : 's'} · {retell.numbers.length} number
                    {retell.numbers.length === 1 ? '' : 's'}
                  </Badge>
                ) : (
                  <Badge tone="warn">Not connected</Badge>
                )}
              </div>
              {retell.connected ? (
                <p className="mt-2 text-compact text-muted-foreground">
                  {retell.voices.length} voice{retell.voices.length === 1 ? '' : 's'} available.
                </p>
              ) : (
                <p className="mt-2 text-compact leading-relaxed text-muted-foreground">{retell.reason}</p>
              )}
            </div>
          ) : null}

          <form onSubmit={saveRetell} className="mt-5 space-y-4">
            <label className="flex w-full flex-col gap-1.5">
              <span className="text-compact font-medium text-foreground">API key</span>
              <input
                type="password"
                value={retellKey}
                onChange={(e) => setRetellKey(e.target.value)}
                placeholder="re_…"
                autoComplete="off"
                className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none transition-colors placeholder:text-faint focus:border-border-strong focus-visible:ring-2 focus-visible:ring-ring/25"
              />
              <span className="text-micro text-muted-foreground">
                From your Retell dashboard. Stored on this server next to your account.
              </span>
            </label>

            {retell?.voices?.length ? (
              <label className="flex w-full flex-col gap-1.5">
                <span className="text-compact font-medium text-foreground">Voice</span>
                <select
                  value={retellVoice}
                  onChange={(e) => setRetellVoice(e.target.value)}
                  className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none"
                >
                  {retell.voices.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}

            <button
              type="submit"
              disabled={retellBusy}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-border px-4 text-sm font-medium transition-colors hover:bg-secondary disabled:opacity-50"
            >
              {retellBusy ? <Spinner className="size-3.5" /> : null}
              {retellBusy ? 'Checking…' : 'Save and check'}
            </button>
            {retellMessage ? <p className="text-sm text-muted-foreground">{retellMessage}</p> : null}
          </form>
        </div>

        <div className="mt-10 rounded-2xl border border-border bg-card p-5">
          <h2 className="text-sm font-medium">Running a model locally</h2>
          <p className="mt-2 text-compact leading-relaxed text-muted-foreground">
            Install Ollama, pull a model, and leave the base URL alone. Irie AI finds it on
            127.0.0.1:11434 automatically.
          </p>
          <pre className="mt-3 overflow-x-auto rounded-lg bg-background p-3 text-micro text-foreground">
{`ollama pull qwen2.5:7b
ollama serve`}
          </pre>
        </div>
      </main>
    </div>
  );
}
