import React from 'react';
import { Link } from '../../lib/router.jsx';
import {
  ProductHero,
  HowItWorks,
  CompareTable,
  OwnershipSplit,
  Faq,
  RelatedProducts,
  ClosingCta,
} from '../../components/Product.jsx';
import DeviceMockup from '../../components/DeviceMockup.jsx';
import { buildLink, productById } from '../../../shared/products.js';

const ACCENT = '#d97706';

const PILLARS = [
  {
    title: 'Functions wired automatically',
    body: 'Every tool your receptionist needs — booking, pricing lookups, CRM logging — is created and attached to your Retell agent without manual JSON or webhook setup.',
  },
  {
    title: 'Prompts tuned for voice',
    body: 'Irie AI writes receptionist prompts optimized for phone conversations: concise answers, natural turn-taking, and guardrails that keep agents on-script.',
  },
  {
    title: 'Your account, your agent',
    body: 'The finished agent lives in your Retell AI dashboard. You own the phone numbers, call logs, and billing relationship with Retell — Irie AI just eliminates the build work.',
  },
];

// These steps are specific to the Retell handoff. The generic builder page
// covers the general flow; this page is about what changes when the agent has
// to end up in someone else's Retell account.
const STEPS = [
  {
    title: 'Describe the receptionist',
    body: 'One sentence about the business and what callers need — for your own line or a client’s. Sign up with an email and a code and it opens in the builder — free until you publish.',
  },
  {
    title: 'Shape it in the chat',
    body: 'Irie AI writes the prompt from the website or a few facts. Pick the voice, what it handles and the software it uses — in the chat or the panel.',
  },
  {
    title: 'Connect your Retell account',
    body: 'Connect your Retell API key in Settings, then press Deploy to Retell. Irie AI creates the response engine and the agent inside your account, with your prompt and voice attached.',
  },
  {
    title: 'Take a number and go live',
    body: 'Attach one of your Retell phone numbers to the agent from the Retell dashboard, then hand your client the link. Irie AI keeps the project, the prompt and the build history.',
  },
];

const OWNERSHIP = {
  yours: {
    title: 'Stays in your Retell account',
    items: [
      'The agent, its prompt and its voice',
      'Every phone number and its call history',
      'Your Retell plan and your billing relationship',
      'The Retell API key — yours, and revocable at any time',
      'The agent and its response engine, created by Irie AI in your account',
    ],
  },
  ours: {
    title: 'Irie AI does the building',
    items: [
      'Researches the business and writes the prompt',
      'Wires the booking, CRM and support functions',
      'Chooses the voice and tunes it for phone speech',
      'Keeps the project, the site and the chat history',
    ],
  },
};

const FAQS = [
  {
    q: 'Do I need a Retell account to use this?',
    a: 'You need one to publish. You can build, chat and preview an agent for free — the account and its API key are only needed at the moment you press Publish, because that is when the agent is created inside Retell.',
  },
  {
    q: 'What happens to my API key?',
    a: 'It is stored encrypted against your project and used only to create and update the agent in your account. Revoke it in Retell at any time and Irie AI stops being able to touch it. You can also disconnect it from a project with one click.',
  },
  {
    q: 'I already have agents in Retell. Will this overwrite them?',
    a: 'No. Each Irie AI project creates its own agent and never edits an existing one. You can rebuild a project and Irie AI updates that project’s agent in place, leaving everything else in your account alone.',
  },
  {
    q: 'Who pays for the phone calls?',
    a: 'Retell bills you directly, at your own rate. Irie AI credits cover the build work — the chat, the research and the prompt — not the minutes. Calls never use Irie AI credits.',
  },
  {
    q: 'Can I still change the agent after it is published?',
    a: 'Yes. Change the prompt, voice or integrations in the builder and press Rebuild — Irie AI writes the update to the same agent in your Retell account. The phone number and the call history are untouched.',
  },
  {
    q: 'Is the receptionist page different from this one?',
    a: 'The receptionist builder is the general path — it describes the product without assuming where the agent runs. This page is the one to read if you already use Retell and want to know exactly what lands in your account, what it costs, and who owns what.',
  },
];

export default function RetellBuilder() {
  return (
    <>
      <ProductHero
        accent={ACCENT}
        badge="Built for Retell AI"
        title={
          <>
            The fastest way to build
            <br />
            <span className="text-muted-foreground">on Retell AI.</span>
          </>
        }
        sub="Stop stitching Retell with n8n, ElevenLabs, and custom APIs. Describe your receptionist and Irie AI delivers a fully configured Retell agent — voices, tools, and integrations included."
        primary={{ to: buildLink(productById('retell'), 'agent=dental'), label: 'Start your build' }}
        secondary={{ to: '#what-lands', label: 'See what lands in Retell' }}
      />

      <section className="px-4 pb-20">
        <div className="mx-auto grid max-w-5xl gap-4 md:grid-cols-3">
          {PILLARS.map((p) => (
            <div key={p.title} className="rounded-2xl border border-border bg-card p-6">
              <h2 className="mb-2 text-heading">{p.title}</h2>
              <p className="text-sm leading-relaxed text-muted-foreground">{p.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* The proof the reference page never shows: the agent, in Retell. */}
      <section id="what-lands" className="mx-auto grid max-w-[1304px] items-center gap-10 px-6 py-16 sm:py-24 lg:gap-16 lg:py-28 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)]">
        <div>
          <p className="text-compact text-muted-foreground">What lands in Retell</p>
          <h2 className="mt-3 text-[clamp(1.625rem,4.25vw,2.25rem)] font-semibold leading-[1.15] tracking-tight">
            Your agent, in your dashboard
            <span className="block">where you can see it.</span>
          </h2>
          <p className="mt-4 text-body leading-relaxed text-muted-foreground">
            Not a summary, not a promise — the actual agent. Open the Retell dashboard and it is there:
            prompt, voice, model, tools and the phone number, with the call log underneath.
          </p>
          <ul className="mt-6 space-y-3">
            {[
              'A named agent with your prompt already loaded',
              'Your voice, model and voice-webhook wired',
              'Each function attached and ready to call',
              'Your own phone number and full call history',
            ].map((t) => (
              <li key={t} className="flex items-start gap-2.5 text-sm text-foreground">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full" style={{ background: ACCENT }} />
                {t}
              </li>
            ))}
          </ul>
          <p className="mt-6 text-micro text-muted-foreground">
            Test it in the browser before a real caller ever hears it.{' '}
            <Link to="/ai-receptionist-builder" className="underline underline-offset-2">
              See the general builder
            </Link>
            .
          </p>
        </div>
        <DeviceMockup variant="retellDashboard" side="right" badge="Yours to keep" />
      </section>

      <HowItWorks
        accent={ACCENT}
        title="How it works"
        sub="Four steps from a sentence to a live Retell agent."
        steps={STEPS}
      />

      <OwnershipSplit
        accent={ACCENT}
        title="Who owns what"
        sub="The boundary matters when you are handing a client a phone line. Nothing of yours moves into ours, and nothing of ours ends up in your account."
        yours={OWNERSHIP.yours}
        ours={OWNERSHIP.ours}
      />

      <CompareTable
        accent={ACCENT}
        title="DIY vs Irie AI"
        sub="Why builders switch from stitching Retell, n8n, and ElevenLabs by hand."
        rows={[
          { label: 'Setup time', diy: 'Days to weeks', tender: 'Under 5 minutes' },
          { label: 'Tools required', diy: 'Retell + n8n + prompt engineering', tender: 'Just Irie AI' },
          { label: 'Integrations', diy: 'Manual API wiring per client', tender: '15+ built-in, auto-connected' },
          { label: 'Voice & prompts', diy: 'Trial and error', tender: 'Curated voices + tuned prompts' },
          { label: 'Agent ownership', diy: 'Your Retell account', tender: 'Your Retell account' },
        ]}
      />

      <Faq
        accent={ACCENT}
        title="Questions about Retell"
        sub="The practical ones: keys, accounts, billing and what happens after you publish."
        items={FAQS}
      />

      <RelatedProducts
        accent={ACCENT}
        title="Other ways to build"
        sub="Everything else in the family, if you need more than an agent."
        exclude="retell"
      />

      <ClosingCta
        accent={ACCENT}
        title="Your Retell account, five minutes sooner"
        body="Paste one API key and Irie AI builds the agent — prompt, voice, functions and integrations included."
        primary={{ to: buildLink(productById('retell'), 'agent=dental'), label: 'Start your build' }}
        secondary={{ to: '/integrations', label: 'See the integrations' }}
      />
    </>
  );
}
