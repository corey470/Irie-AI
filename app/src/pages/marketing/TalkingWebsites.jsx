import React from 'react';
import { Link } from '../../lib/router.jsx';
import { buildLink, productById } from '../../../shared/products.js';
import {
  ProductHero,
  HowItWorks,
  Artefacts,
  SectionHead,
  ClosingCta,
} from '../../components/Product.jsx';

const ACCENT = '#7c5cff';

const BEHAVIOURS = [
  {
    name: 'Asks and answers',
    body: 'A visitor presses Talk and gets an answer about hours, prices or services — from the same facts the site was written from.',
  },
  {
    name: 'Books in the page',
    body: 'When they want a time, the agent takes the booking and hands it to the connected calendar. No phone tag, no form to fill in.',
  },
  {
    name: 'Hands off to a human',
    body: 'If it is urgent, out of hours, or just beyond the script, it takes the details and passes them to the team.',
  },
  {
    name: 'Sounds like the business',
    body: 'The same voice, the same tone and the same knowledge as the receptionist on the phone — not a different bot.',
  },
];

export default function TalkingWebsites() {
  return (
    <>
      <ProductHero
        accent={ACCENT}
        badge="Talking websites"
        title={
          <>
            A website
            <br />
            <span className="text-muted-foreground">that answers back.</span>
          </>
        }
        sub="Attach a receptionist to a site and visitors can press Talk, ask a question, and book — without leaving the page. Same voice, same knowledge, same agent as the phone line."
        primary={{ to: buildLink(productById('talking'), 'template=auralink'), label: 'Start your build' }}
        secondary={{ to: '/ai-receptionist-builder', label: 'Build the receptionist' }}
      />

      {/* A miniature of what a visitor sees. */}
      <section className="px-4 py-20">
        <div className="mx-auto max-w-5xl">
          <SectionHead
            title="What the visitor gets"
            sub="A single button on the page, and a conversation that finishes the job."
          />
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center">
            <div className="overflow-hidden rounded-2xl border border-border bg-card">
              <div className="border-b border-border px-5 py-3 text-sm text-muted-foreground">
                bloom-salon.com
              </div>
              <div className="space-y-3 p-5">
                <div className="h-28 rounded-xl bg-mock-hero" />
                <div className="space-y-1.5">
                  <div className="h-3 w-2/3 rounded-full bg-foreground/15" />
                  <div className="h-2 w-full rounded-full bg-foreground/10" />
                  <div className="h-2 w-4/5 rounded-full bg-foreground/10" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="h-16 rounded-xl border border-border" />
                  <div className="h-16 rounded-xl border border-border" />
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-border bg-secondary px-5 py-3">
                <span className="text-sm text-foreground">Questions? Talk to our assistant.</span>
                <span
                  className="inline-flex h-8 items-center gap-1.5 rounded-full px-4 text-sm font-medium text-background"
                  style={{ background: ACCENT }}
                >
                  <span className="size-1.5 rounded-full bg-background/80" />
                  Talk
                </span>
              </div>
            </div>

            <ul className="space-y-4">
              {BEHAVIOURS.map((b) => (
                <li key={b.name} className="flex gap-3">
                  <span
                    className="mt-1 flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold"
                    style={{ background: `color-mix(in srgb, ${ACCENT} 14%, transparent)`, color: ACCENT }}
                  >
                    ✓
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold">{b.name}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{b.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <HowItWorks
        accent={ACCENT}
        title="How it works"
        sub="Two products, one build, no glue."
        steps={[
          {
            title: 'Build the site',
            body: 'Irie AI researches the business and writes the site on a template that suits it. That part alone is a finished website.',
          },
          {
            title: 'Attach the agent',
            body: 'The receptionist is wired to the same business details, so the site and the phone line never drift out of sync.',
          },
          {
            title: 'Hand it over',
            body: 'Both live on one link with your own account — ready for the client, with a share link they can open.',
          },
          {
            title: 'Let the site work',
            body: 'Visitors talk to the agent after hours. Every booking lands in the same calendar your receptionists use.',
          },
        ]}
      />

      <Artefacts
        accent={ACCENT}
        title="One build, two products"
        sub="The site and the agent are built from the same profile, so they agree on every fact."
        items={[
          { mark: '1', name: 'The website', body: 'A polished one-page site, researched and written, published on its own link.' },
          { mark: '2', name: 'The agent', body: 'A receptionist with the same hours, prices and services the site advertises.' },
          { mark: '3', name: 'The Talk button', body: 'Visitors talk from the page — in the browser, with no app and no phone number.' },
          { mark: '4', name: 'The handover', body: 'One share link for the client, one project list for you.' },
        ]}
      />

      <ClosingCta
        accent={ACCENT}
        title="Give the site a voice"
        body="Build the website, attach the agent, and hand your client something that answers while you sleep."
        primary={{ to: buildLink(productById('talking'), 'template=auralink'), label: 'Start your build' }}
        secondary={{ to: '/integrations', label: 'See the integrations' }}
      />

      <section className="px-4 pb-24">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-sm text-muted-foreground">
            Not sure which product fits?{' '}
            <Link to="/#features" className="font-medium text-foreground underline underline-offset-4">
              Compare them on the homepage
            </Link>
            .
          </p>
        </div>
      </section>
    </>
  );
}
