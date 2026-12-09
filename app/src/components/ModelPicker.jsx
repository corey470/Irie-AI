import React, { useEffect, useMemo, useState } from 'react';

/**
 * A searchable model picker.
 *
 * OpenRouter lists hundreds of models, so a native <select> is unusable.
 * This filters by name and marks which models are free and what the rest
 * cost, so a free model is one click away.
 */
export default function ModelPicker({ models = [], value, onChange, loading }) {
  const [query, setQuery] = useState('');
  const [freeOnly, setFreeOnly] = useState(false);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return models
      .filter((m) => (freeOnly ? m.free : true))
      .filter((m) => (q ? m.id.toLowerCase().includes(q) || String(m.label).toLowerCase().includes(q) : true))
      .slice(0, 200);
  }, [models, query, freeOnly]);

  const freeCount = models.filter((m) => m.free).length;

  if (loading) {
    return <p className="text-compact text-muted-foreground">Loading models…</p>;
  }

  if (!models.length) {
    return (
      <p className="text-compact leading-relaxed text-muted-foreground">
        No models found. Save your API key first — the catalogue comes from the provider.
      </p>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search models…"
          aria-label="Search models"
          className="h-9 min-w-0 flex-1 rounded-lg border border-input bg-card px-3 text-sm outline-none transition-colors placeholder:text-faint focus:border-border-strong focus-visible:ring-2 focus-visible:ring-ring/25"
        />
        {freeCount > 0 ? (
          <button
            type="button"
            onClick={() => setFreeOnly((v) => !v)}
            aria-pressed={freeOnly}
            className={`h-9 shrink-0 rounded-lg border px-3 text-sm transition-colors ${
              freeOnly ? 'border-foreground bg-foreground text-background' : 'border-border text-muted-foreground hover:text-foreground'
            }`}
          >
            Free only · {freeCount}
          </button>
        ) : null}
      </div>

      <div className="r-scroll mt-2 max-h-64 overflow-y-auto rounded-lg border border-border">
        {shown.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => onChange(m.id)}
            aria-pressed={value === m.id}
            className={`flex w-full items-center gap-3 border-b border-border px-3 py-2 text-left last:border-b-0 ${
              value === m.id ? 'bg-secondary' : 'hover:bg-secondary/50'
            }`}
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm text-foreground">{m.label}</span>
              <span className="block truncate text-micro text-muted-foreground">{m.id}</span>
            </span>
            <span className="flex shrink-0 items-center gap-1.5">
              {m.tools ? (
                <span
                  title="Supports tool calling"
                  className="rounded-full border border-border px-1.5 py-0.5 text-micro text-muted-foreground"
                >
                  tools
                </span>
              ) : null}
              {m.free ? (
                <span className="rounded-full bg-[color-mix(in_oklab,var(--good)_14%,transparent)] px-2 py-0.5 text-micro text-[var(--good)]">
                  Free
                </span>
              ) : m.price ? (
                <span className="text-micro text-muted-foreground">{m.price}</span>
              ) : null}
            </span>
          </button>
        ))}
        {!shown.length ? (
          <p className="px-3 py-4 text-center text-sm text-muted-foreground">No models match “{query}”.</p>
        ) : null}
      </div>

      {models.length > shown.length && !query ? (
        <p className="mt-1.5 text-micro text-muted-foreground">
          Showing {shown.length} of {models.length}. Search to narrow it down.
        </p>
      ) : null}
    </div>
  );
}
