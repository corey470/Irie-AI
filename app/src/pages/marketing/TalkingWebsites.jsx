import React from 'react';
import { Link } from '../../lib/router.jsx';
import { buildLink, productById } from '../../../shared/products.js';
import { SHOWCASE_BY_ID, demoHref } from '../../../shared/showcase.js';
import {
  ProductHero,
  HowItWorks,
  Artefacts,
  SectionHead,
  ClosingCta,
} from '../../components/Product.jsx';

const ACCENT = '#7c5cff';
const DENTAL_DEMO = SHOWCASE_BY_ID['tonys-dental'];
const DEMO_LINK = demoHref(DENTAL_DEMO.id);

const BEHAVIOURS = [
  {
    name: 'Asks and answers',
    body: 'The receptionist answers questions about hours and services using the business details you provide.',
  },
  {
    name: 'Books in the page',
    body: 'The agent can check availability and book a time when you connect a calendar and enable bookings.',
  },
  {
    name: 'Offers another way to reach you',
    body: 'If you’ve set the agent to share the business phone number, visitors can call the team directly.',
  },
  {
    name: 'Lets visitors choose how to talk',
    body: 'Visitors can type a question, dictate it in supported browsers, or have replies read aloud.',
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
        sub="Add a receptionist to your site so visitors can ask a question and book an appointment from the same page."
        primary={{ to: buildLink(productById('talking'), 'template=auralink'), label: 'Start your build' }}
        secondary={{ to: DEMO_LINK, label: 'Try the dental demo' }}
      />

      <section className="px-4 py-20">
        <div className="mx-auto max-w-5xl">
          <SectionHead
            title="What the visitor gets"
            sub="Ask about whitening, choose a sample time and see the confirmation from Mia."
          />
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center">
            <Link to={DEMO_LINK} className="group block overflow-hidden rounded-2xl border border-border bg-card focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
              <img src={DENTAL_DEMO.poster} alt="" width="960" height="616" loading="lazy" className="block h-auto w-full" />
              <span className="flex items-center justify-between gap-4 border-t border-border px-5 py-3.5 text-sm">
                <span className="font-medium">Tony’s Dental</span>
                <span className="text-muted-foreground group-hover:underline">Open the demo <span aria-hidden="true">↗</span></span>
              </span>
            </Link>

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
