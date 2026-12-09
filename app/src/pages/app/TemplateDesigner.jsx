import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useRouter } from '../../lib/router.jsx';
import { api, post } from '../../lib/api.js';
import { useSession } from '../../lib/session.jsx';
import { Logo, Badge, Spinner } from '../../components/Ui.jsx';
import SiteRenderer from '../../components/SiteRenderer.jsx';
import {
  DEFAULT_PLAN,
  DEFAULT_THEME,
  FONT_STACKS,
  SECTION_CATALOGUE,
} from '../../../shared/templateSchema.js';
import { MOTION_PROFILES } from '../../../shared/siteMotion.js';

const SAMPLES = [
  { label: 'Dental', name: 'Bright Smile Dental', city: 'Denver', industry: 'dental', phone: '(303) 555-0144', hoursText: 'Mon–Fri 8–5' },
  { label: 'Law', name: 'Reyes & Co. Law', city: 'Denver', industry: 'law', phone: '(303) 555-0117', hoursText: 'Mon–Fri 9–5' },
  { label: 'Café', name: 'Cafe Noir', city: 'Portland', industry: 'restaurant', phone: '(503) 555-0188', hoursText: 'Tue–Sun 9–9' },
  { label: 'Salon', name: 'Bloom Salon', city: 'Portland', industry: 'salon', phone: '(503) 555-0142', hoursText: 'Mon–Sat 9–6' },
];

// The variants a block can take. The brief picks one; you can change it.
const VARIANTS = {
  hero: ['split', 'cinematic', 'centered', 'booking', 'personal', 'wordmark', 'minimal'],
  services: ['cards', 'price', 'tiles', 'numbered', 'list', 'soft'],
  about: ['panel', 'bio'],
  cta: ['default', 'donate'],
  gallery: ['grid', 'quiet'],
};

const VARIANT_NAMES = {
  split: 'split', cinematic: 'cinematic', centered: 'centred', booking: 'booking',
  personal: 'personal', wordmark: 'wordmark', minimal: 'minimal', cards: 'cards',
  price: 'priced', tiles: 'tiles', numbered: 'numbered', list: 'list', soft: 'soft',
  panel: 'panel', bio: 'biography', default: 'default', donate: 'donate',
  grid: 'grid', quiet: 'quiet',
};

const COLOUR_FIELDS = [
  { key: 'accent', label: 'Accent' },
  { key: 'accent2', label: 'Second accent' },
  { key: 'bg', label: 'Background' },
  { key: 'surface', label: 'Surface' },
  { key: 'ink', label: 'Text' },
  { key: 'muted', label: 'Muted text' },
  { key: 'line', label: 'Lines' },
];

function Field({ label, children, hint }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-compact font-medium text-foreground">{label}</span>
      {children}
      {hint ? <span className="text-micro text-muted-foreground">{hint}</span> : null}
    </label>
  );
}

function ColourInput({ value, onChange }) {
  return (
    <span className="flex items-center gap-2">
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Pick a colour"
        className="size-9 shrink-0 cursor-pointer rounded-lg border border-border bg-card p-1"
      />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
        className="h-9 min-w-0 flex-1 rounded-lg border border-input bg-card px-2.5 font-mono text-micro uppercase outline-none focus:border-border-strong"
      />
    </span>
  );
}

export default function TemplateDesigner() {
  const { navigate } = useRouter();
  const { user, ready } = useSession();
  const [label, setLabel] = useState('My template');
  const [tagline, setTagline] = useState('');
  const [look, setLook] = useState('');
  const [theme, setTheme] = useState(DEFAULT_THEME);
  const [plan, setPlan] = useState(DEFAULT_PLAN);
  const [brief, setBrief] = useState('');
  const [sample, setSample] = useState(SAMPLES[0]);

  const [site, setSite] = useState(null);
  const [designing, setDesigning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [mine, setMine] = useState([]);

  const previewTimer = useRef(null);

  // Preview with the real generator, so what you see is what gets published.
  const refreshPreview = useCallback(
    (nextTheme, nextPlan) => {
      clearTimeout(previewTimer.current);
      previewTimer.current = setTimeout(async () => {
        try {
          const data = await post('/api/templates/preview', {
            theme: nextTheme,
            plan: nextPlan,
            ...sample,
          });
          setSite(data.site);
        } catch {
          /* keep the last preview */
        }
      }, 220);
    },
    [sample]
  );

  useEffect(() => {
    refreshPreview(theme, plan);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme, plan, sample]);

  useEffect(() => {
    if (ready && !user) navigate('/login');
  }, [ready, user, navigate]);

  useEffect(() => {
    if (!user) return;
    api('/api/templates/mine')
      .then((d) => setMine(d.templates || []))
      .catch(() => {});
  }, [user]);

  const setThemeField = (key, value) => {
    const next = { ...theme, [key]: value };
    if (key === 'line') next.border = `1px solid ${value}`;
    setTheme(next);
    refreshPreview(next, plan);
  };

  const setFont = (fontId) => {
    const font = FONT_STACKS.find((f) => f.id === fontId);
    if (!font) return;
    const next = { ...theme, display: font.display, body: font.body };
    setTheme(next);
    refreshPreview(next, plan);
  };

  const move = (index, delta) => {
    const next = [...plan];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setPlan(next);
    refreshPreview(theme, next);
  };

  const variantsFor = (block) => VARIANTS[block.split(':')[0]] || [];

  const setVariant = (index, variant) => {
    const next = [...plan];
    const base = next[index].split(':')[0];
    next[index] = `${base}:${variant}`;
    setPlan(next);
    refreshPreview(theme, next);
  };

  const remove = (block) => {
    const next = plan.filter((b) => b !== block);
    setPlan(next);
    refreshPreview(theme, next);
  };

  const add = (block) => {
    if (plan.includes(block)) return;
    const next = [...plan];
    const at = next.indexOf('footer');
    if (at >= 0) next.splice(at, 0, block);
    else next.push(block);
    setPlan(next);
    refreshPreview(theme, next);
  };

  const design = async () => {
    if (!brief.trim()) return;
    setDesigning(true);
    setMessage(null);
    try {
      const data = await post('/api/templates/design', {
        description: brief,
        sample: `${sample.name} — ${sample.industry} in ${sample.city}`,
      });
      const d = data.design;
      setLabel(d.label);
      setTagline(d.tagline);
      setLook(d.look);
      setTheme(d.theme);
      setPlan(d.plan);
      refreshPreview(d.theme, d.plan);
      setMessage({ ok: true, text: 'Designed. Adjust anything you like, then save it.' });
    } catch (e) {
      setMessage({ error: e.message });
    } finally {
      setDesigning(false);
    }
  };

  const save = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const data = await post('/api/templates', { label, tagline, look, theme, plan });
      setMine((m) => [data.template, ...m]);
      setMessage({ ok: true, text: 'Saved. Starting a project with it…' });
      setTimeout(() => navigate(`/projects/new?template=${data.template.id}`), 700);
    } catch (e) {
      setMessage({ error: e.message });
      setSaving(false);
    }
  };

  const load = (t) => {
    setLabel(t.label);
    setTagline(t.tagline || '');
    setLook(t.look || '');
    setTheme(t.theme);
    setPlan(t.plan);
    refreshPreview(t.theme, t.plan);
  };

  const used = new Set(plan);
  const available = SECTION_CATALOGUE.filter((s) => !used.has(s.block));

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex h-14 w-full max-w-[1304px] items-center justify-between gap-3 px-6">
          <Link to="/projects" aria-label="Irie AI projects" className="-ml-1 flex shrink-0 items-center gap-2.5">
            <Logo />
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={save}
              disabled={saving || !label.trim()}
              className="inline-flex h-9 items-center rounded-lg bg-foreground px-3.5 text-sm font-medium text-background transition-opacity disabled:opacity-40"
            >
              {saving ? 'Saving…' : 'Save and use it'}
            </button>
          </div>
        </div>
      </header>

      <div className="grid flex-1 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
        {/* Controls */}
        <section className="r-scroll max-h-[calc(100vh-3.5rem)] space-y-7 overflow-y-auto border-r border-border p-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Make a template</h1>
            <p className="mt-1.5 text-compact leading-relaxed text-muted-foreground">
              Describe it, or set it by hand. The preview on the right is the real site — the same
              generator that publishes.
            </p>
          </div>

          <div className="space-y-3">
            <Field label="Describe it">
              <textarea
                value={brief}
                onChange={(e) => setBrief(e.target.value)}
                rows={4}
                placeholder="A dark, editorial law firm site. Deep charcoal, warm off-white text, a single muted gold accent, sharp square corners."
                className="w-full resize-none rounded-lg border border-input bg-card px-3 py-2.5 text-sm leading-relaxed outline-none placeholder:text-faint focus:border-border-strong focus-visible:ring-2 focus-visible:ring-ring/25"
              />
            </Field>
            <button
              type="button"
              onClick={design}
              disabled={designing || !brief.trim()}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              {designing ? <Spinner className="size-4" /> : null}
              {designing ? 'Designing…' : 'Design it from this'}
            </button>
            <p className="text-micro leading-relaxed text-muted-foreground">
              A model turns your words into colours, type and a section plan. You can change any of it
              afterwards.
            </p>
          </div>

          <div className="grid gap-3">
            <Field label="Name">
              <input
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className="h-10 rounded-lg border border-input bg-card px-3 text-sm outline-none focus:border-border-strong"
              />
            </Field>
            <Field label="Who it suits">
              <input
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="Law firms, consultants, private practices"
                className="h-10 rounded-lg border border-input bg-card px-3 text-sm outline-none placeholder:text-faint focus:border-border-strong"
              />
            </Field>
          </div>

          <div>
            <h2 className="text-compact font-medium text-foreground">Colours</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {COLOUR_FIELDS.map((f) => (
                <Field key={f.key} label={f.label}>
                  <ColourInput value={theme[f.key]} onChange={(v) => setThemeField(f.key, v)} />
                </Field>
              ))}
            </div>
            <label className="mt-3 flex items-center gap-2 text-compact text-muted-foreground">
              <input
                type="checkbox"
                checked={theme.mode === 'dark'}
                onChange={(e) => {
                  const next = {
                    ...theme,
                    mode: e.target.checked ? 'dark' : 'light',
                    bg: e.target.checked ? '#17171a' : '#ffffff',
                    ink: e.target.checked ? '#f4f4f5' : '#1c1c1e',
                    surface: e.target.checked ? '#232327' : '#f4f6f8',
                  };
                  setTheme(next);
                  refreshPreview(next, plan);
                }}
                className="size-4 accent-[var(--brand)]"
              />
              Dark theme
            </label>
          </div>

          <div>
            <h2 className="text-compact font-medium text-foreground">Type and shape</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field label="Heading font">
                <select
                  value={FONT_STACKS.find((f) => f.display === theme.display)?.id || 'system'}
                  onChange={(e) => setFont(e.target.value)}
                  className="h-10 rounded-lg border border-input bg-card px-3 text-sm outline-none"
                >
                  {FONT_STACKS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Heading weight">
                <select
                  value={theme.displayWeight}
                  onChange={(e) => setThemeField('displayWeight', Number(e.target.value))}
                  className="h-10 rounded-lg border border-input bg-card px-3 text-sm outline-none"
                >
                  {[400, 500, 600, 700, 800].map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Corner radius" hint={`${theme.radius}`}>
                <input
                  type="range"
                  min={0}
                  max={40}
                  value={Number.parseInt(theme.radius, 10) || 0}
                  onChange={(e) => setThemeField('radius', `${e.target.value}px`)}
                  className="w-full accent-[var(--brand)]"
                />
              </Field>
              <Field label="Card radius" hint={`${theme.cardRadius}`}>
                <input
                  type="range"
                  min={0}
                  max={40}
                  value={Number.parseInt(theme.cardRadius, 10) || 0}
                  onChange={(e) => setThemeField('cardRadius', `${e.target.value}px`)}
                  className="w-full accent-[var(--brand)]"
                />
              </Field>
            </div>
            <label className="mt-3 flex items-center gap-2 text-compact text-muted-foreground">
              <input
                type="checkbox"
                checked={theme.caps}
                onChange={(e) => setThemeField('caps', e.target.checked)}
                className="size-4 accent-[var(--brand)]"
              />
              All-caps headings
            </label>
          </div>

          <div>
            <h2 className="text-compact font-medium text-foreground">Motion</h2>
            <p className="mt-1 text-micro leading-relaxed text-muted-foreground">
              How the page moves. Each profile behaves differently, so two templates never feel
              the same.
            </p>
            <div className="mt-3 space-y-1.5">
              {MOTION_PROFILES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setThemeField('motion', m.id)}
                  aria-pressed={theme.motion === m.id}
                  className={`w-full rounded-lg border p-3 text-left transition-colors ${
                    theme.motion === m.id ? 'border-foreground bg-card' : 'border-border hover:border-border-strong'
                  }`}
                >
                  <span className="block text-sm font-medium">{m.label}</span>
                  <span className="mt-0.5 block text-micro text-muted-foreground">{m.blurb}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-compact font-medium text-foreground">Sections</h2>
              <span className="text-micro text-muted-foreground">{plan.length} on the page</span>
            </div>
            <ul className="mt-3 space-y-1.5">
              {plan.map((block, i) => {
                const meta = SECTION_CATALOGUE.find((s) => s.block === block);
                return (
                  <li key={block} className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-foreground">{meta?.name || block}</span>
                      <span className="block truncate text-micro text-muted-foreground">
                        {meta?.blurb || block}
                      </span>
                    </span>
                    {variantsFor(block).length ? (
                      <select
                        value={block.split(':')[1] || variantsFor(block)[0]}
                        onChange={(e) => setVariant(i, e.target.value)}
                        aria-label={`Variant for ${meta?.name || block}`}
                        className="h-7 shrink-0 rounded border border-border bg-card px-1.5 text-micro outline-none"
                      >
                        {variantsFor(block).map((v) => (
                          <option key={v} value={v}>
                            {VARIANT_NAMES[v] || v}
                          </option>
                        ))}
                      </select>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => move(i, -1)}
                      disabled={i === 0}
                      aria-label={`Move ${meta?.name || block} up`}
                      className="size-7 shrink-0 rounded text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-30"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="mx-auto size-3.5">
                        <path d="M213.66,101.66l-80,80a8,8 0,0 1,-11.32 0l-80,-80A8,8 0,0 1,53.66 90.34L128,164.69l74.34,-74.35a8,8 0,0 1,11.32 11.32Z" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => move(i, 1)}
                      disabled={i === plan.length - 1}
                      aria-label={`Move ${meta?.name || block} down`}
                      className="size-7 shrink-0 rounded text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-30"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="mx-auto size-3.5">
                        <path d="M213.66,101.66l-80,80a8,8 0,0 1,-11.32 0l-80,-80A8,8 0,0 1,53.66 90.34L128,164.69l74.34,-74.35a8,8 0,0 1,11.32 11.32Z" transform="rotate(180 128 128)" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(block)}
                      aria-label={`Remove ${meta?.name || block}`}
                      className="size-7 shrink-0 rounded text-muted-foreground transition-colors hover:bg-secondary hover:text-destructive"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="mx-auto size-3.5">
                        <path d="M205.66,194.34a8,8 0,0 1,-11.32 0L128,128l-66.34,66.34a8,8 0,0 1,-11.32 -11.32L116.69,128l-66.35,-66.34a8,8 0,0 1,11.32 -11.32L128,116.69l66.34,-66.35a8,8 0,0 1,11.32 11.32L140.69,128l64.65,64.65a8,8 0,0 1,0 11.34Z" />
                      </svg>
                    </button>
                  </li>
                );
              })}
            </ul>
            {available.length ? (
              <div className="mt-3">
                <p className="text-micro text-muted-foreground">Add a section</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {available.map((s) => (
                    <button
                      key={s.block}
                      type="button"
                      onClick={() => add(s.block)}
                      title={s.blurb}
                      className="rounded-full border border-border px-3 py-1.5 text-micro text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground"
                    >
                      + {s.name}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          {mine.length ? (
            <div>
              <h2 className="text-compact font-medium text-foreground">Your templates</h2>
              <div className="mt-2 space-y-1.5">
                {mine.map((t) => (
                  <div key={t.id} className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2">
                    <span className="size-2 shrink-0 rounded-full" style={{ background: t.theme.accent }} />
                    <span className="min-w-0 flex-1 truncate text-sm">{t.label}</span>
                    <button
                      type="button"
                      onClick={() => load(t)}
                      className="shrink-0 text-micro text-muted-foreground transition-colors hover:text-foreground"
                    >
                      Edit
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {message ? (
            <p className={`text-compact ${message.error ? 'text-destructive' : 'text-foreground'}`}>
              {message.error || message.text}
            </p>
          ) : null}
        </section>

        {/* Preview */}
        <section className="flex min-h-0 flex-col bg-sidebar">
          <div className="flex items-center justify-between gap-3 border-b border-border px-6 py-3">
            <div className="flex items-center gap-2">
              <Badge tone="neutral">Live preview</Badge>
              <span className="text-micro text-muted-foreground">the real generator — not a mock-up</span>
            </div>
            <div className="flex items-center gap-1.5">
              {SAMPLES.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => setSample(s)}
                  aria-pressed={sample.label === s.label}
                  className={`rounded-full px-3 py-1 text-sm transition-colors ${
                    sample.label === s.label
                      ? 'bg-foreground text-background'
                      : 'text-muted-foreground hover:bg-card hover:text-foreground'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
          <div className="r-scroll flex-1 overflow-auto p-6">
            <div className="mx-auto overflow-hidden rounded-2xl border border-border bg-background shadow-stage">
              {site ? (
                <div style={{ transform: 'scale(0.5)', transformOrigin: 'top left', width: '200%' }}>
                  <SiteRenderer site={site} brand={site.brand} />
                </div>
              ) : (
                <div className="flex h-96 items-center justify-center text-muted-foreground">
                  <Spinner className="size-5" />
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
