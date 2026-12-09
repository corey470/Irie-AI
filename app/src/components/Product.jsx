import React, { useEffect, useRef, useState } from 'react';
import { Link } from '../lib/router.jsx';
import Reveal from './Reveal.jsx';

// Shared building blocks for the product landing pages. Each product page
// supplies its own copy and accent; the layout and rhythm stay the same so
// the set reads as one product family.

import { PRODUCTS } from '../../shared/products.js';

export { PRODUCTS };

export function ProductHero({ badge, title, sub, primary, secondary, accent, children }) {
  return (
    <section className="relative flex flex-col items-center overflow-hidden px-4 pt-36 pb-20 sm:pt-32">
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
        style={{
          background: `radial-gradient(55% 40% at 40% 45%, color-mix(in srgb, ${accent} 14%, transparent), transparent 70%), radial-gradient(50% 36% at 64% 50%, color-mix(in srgb, ${accent} 9%, transparent), transparent 70%)`,
        }}
      />
      <div className="relative z-10 mx-auto max-w-4xl text-center">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2">
          <span className="r-pulse h-2 w-2 rounded-full" style={{ background: accent }} />
          <span className="text-xs text-muted-foreground sm:text-sm">{badge}</span>
        </div>
        <h1 className="mb-6 text-balance text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
          {title}
        </h1>
        <p className="mx-auto mb-10 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">{sub}</p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            to={primary.to}
            className="group inline-flex h-12 shrink-0 items-center justify-center gap-2.5 rounded-lg bg-primary px-7 text-base font-medium text-primary-foreground shadow-floating transition-colors hover:bg-primary/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            {primary.label}
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="size-5 shrink-0 transition-transform group-hover:translate-x-0.5">
              <path d="M224.49,136.49l-72,72a12,12 0,0 1-17-17L187,140H40a12,12 0,0 1,0-24H187L135.51,64.48a12,12 0,0 1,17-17l72,72A12,12 0,0 1,224.49,136.49Z" />
            </svg>
          </Link>
          {secondary ? (
            <Link
              to={secondary.to}
              className="inline-flex h-12 shrink-0 items-center justify-center rounded-lg border border-border bg-card px-7 text-base font-medium text-foreground transition-colors hover:bg-secondary"
            >
              {secondary.label}
            </Link>
          ) : null}
        </div>
        {children}
      </div>
    </section>
  );
}

export function SectionHead({ title, sub, center = true }) {
  return (
    <div className={center ? 'mb-12 text-center' : 'mb-8'}>
      <h2 className="mb-3 text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h2>
      {sub ? <p className="text-muted-foreground">{sub}</p> : null}
    </div>
  );
}

const STEP_ICONS = [
  // Describe
  <path key="a" d="M208,144a15.78,15.78 0,0 1-10.42,14.94L146,178l-19,51.62a15.92,15.92 0,0 1-29.88,0L78,178l-51.62,-19a15.92,15.92 0,0 1,0 -29.88L78,110l19,-51.62a15.92,15.92 0,0 1,29.88,0L146,110l51.62,19A15.78,15.78 0,0 1,208 144ZM152,48h16V64a8,8 0,0 0,16 0V48h16a8,8 0,0 0,0 -16H184V16a8,8 0,0 0-16 0V32H152a8,8 0,0 0,0 16Z" />,
  // Shape
  <path key="b" d="M216,40H40A16,16 0,0 0,24 56V184a16,16 0,0 0,16 16h60.43l13.68,23.94a16,16 0,0 0,27.78,0L155.57,200H216a16,16 0,0 0,16-16V56A16,16 0,0 0,216 40ZM160,144H96a8,8 0,0 1,0-16h64A8,8 0,0 1,160 144Zm0-32H96a8,8 0,0 1,0-16h64A8,8 0,0 1,160 112Z" />,
  // Publish
  <path key="c" d="M216,40H40A16,16 0,0 0,24 56V184a16,16 0,0 0,16 16h56v24a8,8 0,0 0,13.66,5.66L136,232a8,8 0,0 0-13.66,0L96,225.66A8,8 0,0 0,109.66,220H160a8,8 0,0 0,0-16H40V56H216V168H200a8,8 0,0 0,0 16h16a8,8 0,0 0,8-8V56A16,16 0,0 0,216 40ZM96,112a24,24 0,1 1,24 24A24,24 0,0 1,96 112Z" />,
  // Connect
  <path key="d" d="M224,128a8,8 0,0 1-8 8H160l-24,24a8,8 0,0 1-11.32-11.32L137.66,136H120l-32,32a8,8 0,0 1-11.32-11.32L92.34,141H40a8,8 0,0 1,0-16H92.34L76.68,109.32a8,8 0,0 1,11.32-11.32L120,136h17.66L124.34,123.32a8,8 0,0 1,11.32-11.32L160,136h56A8,8 0,0 1,224 128Z" />,
];

export function HowItWorks({ title, sub, steps, accent, id = 'how-it-works' }) {
  return (
    <section id={id} className="px-4 py-20">
      <Reveal className="mx-auto max-w-5xl">
        <SectionHead title={title} sub={sub} />
        <div className="grid gap-4 sm:grid-cols-2">
          {steps.map((s, i) => (
            <div
              key={s.title}
              className="rounded-2xl border border-border bg-card p-6 transition-colors hover:border-border-strong"
            >
              <div className="mb-4 flex items-center gap-3">
                <div
                  className="flex size-10 items-center justify-center rounded-lg"
                  style={{ background: `color-mix(in srgb, ${accent} 12%, transparent)` }}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="size-5" style={{ color: accent }}>
                    {STEP_ICONS[i % STEP_ICONS.length]}
                  </svg>
                </div>
                <span className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                  Step {i + 1}
                </span>
              </div>
              <h3 className="mb-2 text-heading">{s.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{s.body}</p>
            </div>
          ))}
        </div>
      </Reveal>
    </section>
  );
}

const X = <path d="M208.49,191.51a12,12 0,0 1-17,17L128,145,64.49,208.49a12,12 0,0 1-17-17L111,128,47.51,64.49a12,12 0,0 1,17-17L128,111l63.51-63.52a12,12 0,0 1,17 17L145,128Z" />;
const CHECK = <path d="M232.49,80.49l-128,128a12,12 0,0 1-17 0l-56,-56a12,12 0,1 1,17 -17L96,183,215.51,63.51a12,12 0,0 1,17 17Z" />;

export function CompareTable({ title, sub, rows, accent }) {
  return (
    <section className="px-4 py-20">
      <Reveal className="mx-auto max-w-4xl">
        <SectionHead title={title} sub={sub} />
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <div className="min-w-[42rem]">
            <div className="grid grid-cols-3 border-b border-border bg-card px-4 py-4 text-sm font-semibold sm:px-6">
              <div />
              <div className="text-center text-muted-foreground">DIY stack</div>
              <div className="text-center" style={{ color: accent }}>
                Irie AI
              </div>
            </div>
            {rows.map((row) => (
              <div key={row.label} className="grid grid-cols-3 items-center border-b border-border px-4 py-4 text-sm last:border-b-0 sm:px-6">
                <div className="font-medium text-foreground">{row.label}</div>
                <div className="flex items-center justify-center gap-2 text-center text-muted-foreground">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="hidden size-4 shrink-0 text-faint sm:block">
                    {X}
                  </svg>
                  <span>{row.diy}</span>
                </div>
                <div className="flex items-center justify-center gap-2 text-center text-foreground">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="hidden size-4 shrink-0 sm:block" style={{ color: accent }}>
                    {CHECK}
                  </svg>
                  <span>{row.tender}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Reveal>
    </section>
  );
}

// The artefacts a build hands back. This is the part people actually want to
// know about, so it gets its own section rather than living in a paragraph.
export function Artefacts({ title, sub, items, accent }) {
  return (
    <section className="px-4 py-20">
      <Reveal className="mx-auto max-w-5xl">
        <SectionHead title={title} sub={sub} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((it) => (
            <div key={it.name} className="rounded-2xl border border-border bg-card p-5">
              <div
                className="mb-3 inline-flex size-8 items-center justify-center rounded-lg text-sm font-semibold"
                style={{ background: `color-mix(in srgb, ${accent} 12%, transparent)`, color: accent }}
              >
                {it.mark}
              </div>
              <h3 className="text-sm font-semibold">{it.name}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{it.body}</p>
            </div>
          ))}
        </div>
      </Reveal>
    </section>
  );
}

// A sample call that types itself out. Gives the page a moment of proof
// without pretending to be a live product.
const SAMPLE_CALL = [
  { from: 'agent', text: 'Thanks for calling Bloom Salon. This is the front desk — are you looking to book, or do you have a question?' },
  { from: 'caller', text: 'Hi, yes. Do you have anything for next Thursday?' },
  { from: 'agent', text: 'I have two openings on Thursday: 10:30 and 4:00. Which suits you?' },
  { from: 'caller', text: '10:30 works.' },
  { from: 'agent', text: 'Perfect. Can I take your name and number?' },
  { from: 'caller', text: 'Mara Ellison, 503-555-0148.' },
  { from: 'agent', text: 'You are booked for Thursday at 10:30 with Nina. We will send a reminder the day before. Anything else?' },
  { from: 'caller', text: 'No, that is everything. Thanks!' },
  { from: 'agent', text: 'You are very welcome, Mara. See you Thursday.' },
];

export function SampleCall({ accent, business = 'Bloom Salon' }) {
  const [playing, setPlaying] = useState(false);
  const [shown, setShown] = useState(0);
  const timer = useRef(null);

  useEffect(() => {
    if (!playing) return undefined;
    if (shown >= SAMPLE_CALL.length) {
      setPlaying(false);
      return undefined;
    }
    timer.current = setTimeout(() => setShown((n) => n + 1), 900);
    return () => clearTimeout(timer.current);
  }, [playing, shown]);

  const start = () => {
    setShown(0);
    setPlaying(true);
  };

  return (
    <section className="px-4 py-20">
      <div className="mx-auto max-w-4xl">
        <SectionHead
          title="What a call sounds like"
          sub="A written example of a booking handled in one call — no transfers, no hold music, no missed lead."
        />
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-5 py-3">
            <div className="flex items-center gap-2.5">
              <span className="r-pulse size-2 rounded-full" style={{ background: accent }} />
              <span className="text-sm font-medium">{business}</span>
              <span className="text-micro text-muted-foreground">written example</span>
            </div>
            <button
              type="button"
              onClick={playing ? () => setPlaying(false) : start}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-3 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
            >
              {playing ? 'Pause' : shown >= SAMPLE_CALL.length ? 'Replay' : 'Play call'}
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="size-3.5">
                <path d="M232.4,114.49,88.32,26.35a16,16 0,0 0-16.28-.38A16,16 0,0 0,64 40.7V215.3a16,16 0,0 0,24.05 14.73l144.06-88.18a16,16 0,0 0,0-27.36ZM200,128,72,203.4V52.6Z" />
              </svg>
            </button>
          </div>
          <p className="px-5 pt-4 text-micro leading-relaxed text-muted-foreground">
            This is a script, not a recording. The agent you build writes its own replies from your
            business&apos;s real facts — press Talk on a published site to talk to it.
          </p>
          <div className="space-y-3 p-5">
            {SAMPLE_CALL.slice(0, shown).map((line, i) => (
              <div key={i} className={line.from === 'caller' ? 'flex justify-end' : 'flex justify-start'}>
                <p
                  className={
                    line.from === 'caller'
                      ? 'max-w-[80%] rounded-2xl bg-foreground px-4 py-2.5 text-sm leading-relaxed text-background'
                      : 'max-w-[80%] rounded-2xl border border-border bg-secondary px-4 py-2.5 text-sm leading-relaxed text-foreground'
                  }
                >
                  {line.text}
                </p>
              </div>
            ))}
            {shown === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Press play to read the example.
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}

// The closing band every product page shares, routing straight into the
// builder rather than a dead end.
export function ClosingCta({ title, body, accent, primary, secondary }) {
  return (
    <section className="px-4 pb-24">
      <div
        className="mx-auto flex max-w-[1304px] flex-col items-center gap-6 rounded-4xl border border-border px-6 py-14 text-center"
        style={{ background: `color-mix(in srgb, ${accent} 6%, var(--sidebar))` }}
      >
        <h2 className="text-balance text-[clamp(1.5rem,3.5vw,2.25rem)] font-semibold leading-[1.15] tracking-tight">
          {title}
        </h2>
        <p className="max-w-xl text-body leading-relaxed text-muted-foreground">{body}</p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            to={primary.to}
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {primary.label}
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="size-4">
              <path d="M204,64V168a12,12 0,0 1,-24 0V93L72.49,200.49a12,12 0,0 1,-17 -17L163,76H88a12,12 0,0 1,0 -24H192A12,12 0,0 1,204 64Z" />
            </svg>
          </Link>
          {secondary ? (
            <Link to={secondary.to} className="inline-flex h-11 items-center rounded-lg border border-border bg-card px-5 text-sm font-medium text-foreground">
              {secondary.label}
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}

// Where each thing lives. Agencies need the boundary drawn explicitly before
// they hand a client a phone line — this is the section the reference site
// leaves as a promise instead of a table.
export function OwnershipSplit({ title, sub, yours, ours, accent }) {
  return (
    <section className="px-4 py-20">
      <Reveal className="mx-auto max-w-5xl">
        <SectionHead title={title} sub={sub} />
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-border bg-card p-6">
            <div className="mb-4 flex items-center gap-2">
              <span
                className="flex size-7 items-center justify-center rounded-full text-xs font-semibold"
                style={{ background: `color-mix(in srgb, ${accent} 14%, transparent)`, color: accent }}
              >
                ✓
              </span>
              <h3 className="text-heading">{yours.title}</h3>
            </div>
            <ul className="space-y-2.5">
              {yours.items.map((it) => (
                <li key={it} className="flex items-start gap-2.5 text-sm text-foreground">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full" style={{ background: accent }} />
                  {it}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-border bg-card p-6">
            <div className="mb-4 flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-muted-foreground">
                →
              </span>
              <h3 className="text-heading">{ours.title}</h3>
            </div>
            <ul className="space-y-2.5">
              {ours.items.map((it) => (
                <li key={it} className="flex items-start gap-2.5 text-sm text-muted-foreground">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-border" />
                  {it}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

// Questions a page should answer itself rather than send to a generic FAQ.
export function Faq({ title, sub, items, accent }) {
  const [open, setOpen] = useState(0);
  return (
    <section className="px-4 py-20">
      <Reveal className="mx-auto max-w-3xl">
        <SectionHead title={title} sub={sub} />
        <div className="mt-8 border-t border-border">
          {items.map((f, i) => (
            <div key={f.q} className="border-b border-border">
              <button
                type="button"
                onClick={() => setOpen(open === i ? -1 : i)}
                aria-expanded={open === i}
                className="flex items-start justify-between gap-4 py-5 text-left text-base font-medium text-foreground"
              >
                <span>{f.q}</span>
                <span className="sr-only">{open === i ? 'Collapse' : 'Expand'}</span>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="24"
                  height="24"
                  fill="currentColor"
                  viewBox="0 0 256 256"
                  className={`mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform ${open === i ? 'rotate-45' : ''}`}
                >
                  <path d="M213.66,101.66l-80,80a8,8 0,0 1-11.32 0l-80,-80A8,8 0,0 1,53.66 90.34L128,164.69l74.34,-74.35a8,8 0,0 1,11.32 11.32L140,128l74.34,74.35a8,8 0,0 1-11.32 11.32Z" />
                </svg>
              </button>
              {open === i ? (
                <p className="pb-6 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
              ) : null}
            </div>
          ))}
        </div>
      </Reveal>
    </section>
  );
}

// A strip of sibling products, so no page is a dead end.
export function RelatedProducts({ title, sub, accent, exclude }) {
  const items = PRODUCTS.filter((p) => p.id !== exclude);
  return (
    <section className="px-4 py-20">
      <Reveal className="mx-auto max-w-5xl">
        <SectionHead title={title} sub={sub} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((p) => (
            <Link
              key={p.id}
              to={p.to}
              className="group rounded-2xl border border-border bg-card p-5 transition-colors hover:border-border-strong"
            >
              <span className="flex items-center gap-2">
                <span className="size-1.5 shrink-0 rounded-full" style={{ background: p.accent }} aria-hidden="true" />
                <span className="text-sm font-semibold">{p.label}</span>
              </span>
              <span className="mt-2 block text-sm leading-relaxed text-muted-foreground">{p.blurb}</span>
              <span className="mt-3 inline-flex items-center gap-1 text-micro text-muted-foreground">
                See how it works
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="size-3">
                  <path d="M204,64V168a12,12 0,0 1,-24 0V93L72.49,200.49a12,12 0,0 1,-17 -17L163,76H88a12,12 0,0 1,0-24H192A12,12 0,0 1,204 64Z" />
                </svg>
              </span>
            </Link>
          ))}
        </div>
      </Reveal>
    </section>
  );
}
