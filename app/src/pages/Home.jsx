import React, { useEffect, useRef, useState } from 'react';
import { Link, useRouter } from '../lib/router.jsx';
import { useSession } from '../lib/session.jsx';
import { post } from '../lib/api.js';
import { TEMPLATES, AGENT_TEMPLATES, templateById } from '../../shared/templates.js';
import { PRODUCTS as PRODUCT_CATALOG } from '../../shared/products.js';
import { SHOWCASE, demoHref } from '../../shared/showcase.js';
import DeviceMockup from '../components/DeviceMockup.jsx';
import ScrollFilm from '../components/ScrollFilm.jsx';
import ShowcaseTile from '../components/ShowcaseTile.jsx';
import Reveal from '../components/Reveal.jsx';

// The templates the original site puts in its public rail.
const PUBLIC_TEMPLATE_IDS = [
  'auralink', 'encore', 'fizz', 'folio', 'katachi',
  'mono', 'optimus', 'spacex', 'stillness', 'terra',
];

// The composer's website tab shows three finished pages, not three swatches.
const HOME_PREVIEWS = ['mono', 'katachi', 'essence']
  .map((id) => SHOWCASE.find((s) => s.id === id))
  .filter(Boolean);

const HOME_DEMOS = ['tonys-dental', 'speakwell', 'spacex', 'vibe-bistro', 'stillness', 'terra']
  .map((id) => SHOWCASE.find((s) => s.id === id))
  .filter(Boolean);

const MODELS = [
  { name: 'Gemini 4 Neon', logo: '/logos/gemini.svg' },
  { name: 'Claude Fable 5.2', logo: '/logos/claude.svg' },
  { name: 'GPT-6.2 Astra', logo: '/logos/openai.svg' },
  { name: 'Gemini 4 Carbon', logo: '/logos/gemini.svg' },
  { name: 'Claude Opus 5.5', logo: '/logos/claude.svg' },
  { name: 'GPT-6.2 Sol', logo: '/logos/openai.svg' },
  { name: 'Claude Sonnet 5.5', logo: '/logos/claude.svg' },
  { name: 'GPT-6 Luna', logo: '/logos/openai.svg' },
];

// The product family comes from one shared catalogue so the homepage, the
// header menu, the footer and the landing pages never disagree.
const PRODUCTS = [
  ...PRODUCT_CATALOG.map((p) => ({
    id: p.id,
    label: p.short,
    title: p.title,
    body: p.description,
    points: p.points,
    cta: p.cta,
    to: p.to,
    accent: p.accent,
  })),
  {
    id: 'more',
    label: 'More on the way',
    title: 'What comes next',
    body: 'Receptionists and websites are the first two products. The same guided chat is being pointed at the next things agencies build.',
    points: ['One list for every client build', 'Guided chat does the setup', 'Your account, your data'],
    cta: 'Join the early list',
    to: '/signup',
    accent: '#8b8b8b',
  },
];

const MOCKUP_FOR = {
  receptionist: 'agent',
  website: 'site',
  talking: 'site',
  retell: 'retell',
  integrations: 'integrations',
  more: 'projects',
};

const TRADES = [
  'Dental practices',
  'Salons',
  'Law firms',
  'Restaurants',
  'Vets',
  'HVAC',
  'Gyms',
  'Med spas',
  'Photographers',
  'Nonprofits',
];

const CHAT_EXAMPLES = [
  'Build a receptionist for a salon',
  "Write a website for Tony's Dental",
  'Make the greeting warmer',
];

const STEPS = [
  { n: '01', title: 'Build the site', body: 'The website is researched and written on a template you choose, ready to publish.' },
  { n: '02', title: 'Attach the agent', body: 'The receptionist is wired to the same business details, so nothing drifts out of sync.' },
  { n: '03', title: 'Hand it over', body: 'Both live on one link with your own account, ready for the client.' },
];

const FAQS = [
  {
    q: 'What is Irie AI?',
    a: 'Irie AI (irie.ai), Irie AI for short, lets anyone build AI products and automations, simply and well. With its streamlined interface and guided chat, building with AI has never been easier: pick a product, start from a template or a sentence, and Irie AI builds it with you. Today that means AI receptionists and websites, with more to come.',
  },
  {
    q: 'What can I build with Irie AI?',
    a: 'AI receptionists: voice agents that answer a business’s phone 24/7, answer questions, book appointments, and route urgent calls. Websites: a polished one-page site for a local business, written from its real details on a professional template. Attach a receptionist to a website and it becomes an AI talking website, where visitors press Talk to ask questions and book.',
  },
  {
    q: 'Who is Irie AI for?',
    a: 'People starting or running an AI business or agency. They use Irie AI to build and deliver AI products for their clients without wiring APIs, writing prompts, or hand-coding sites. Every client’s receptionist and website lives in one Projects list, ready to hand over.',
  },
  {
    q: 'Do I need to write code?',
    a: 'No. You describe what you want in plain language, answer a few questions in the chat, and connect your client’s tools with a click. Irie AI handles the prompts, the voice, the website copy, and the technical setup.',
  },
  {
    q: 'Which AI models does Irie AI use?',
    a: 'You pick the model that runs a project’s chat and writing from the chat box, including OpenAI’s GPT models and Anthropic’s Claude models, or leave it on Auto. A receptionist answers calls on the model you choose in its settings, from GPT, Claude, or Gemini. Website photos are made with Google’s image models.',
  },
  {
    q: 'How is Irie AI different from building with Retell, n8n, and a website builder?',
    a: 'The do-it-yourself stack means juggling several subscriptions, wiring APIs, writing prompts, and building every site by hand. Irie AI does it in one place: you describe the business, and it writes the receptionist’s prompt, picks the voice, connects the integrations, and writes the website from the business’s real details.',
  },
  {
    q: 'Can I try it before I pay?',
    a: 'Yes. The homepage templates can be heard and browsed without an account. Building is free: sign up with no card and a free account comes with 50 credits. When a project is ready, pick a plan (from $20 a month) to publish it.',
  },
  {
    q: 'Does Irie AI use my own Retell AI account?',
    a: 'Yes, for receptionists. Each one is built in your own Retell AI account, so you keep full ownership of the agent, its phone numbers, and its call data. A website doesn’t need Retell unless you attach a receptionist to it.',
  },
  {
    q: 'Where are the websites hosted?',
    a: 'Irie AI hosts every published website, so it goes live in one click with nothing to set up. You can also download any site as a ready-to-deploy project and host it anywhere.',
  },
  {
    q: 'What integrations does Irie AI support?',
    a: 'Receptionists connect to Square, Calendly, Acuity, Cal.com, Setmore, SimplyBook, HubSpot, Pipedrive, Housecall Pro, Google Calendar, Google Sheets, and more. If your platform isn’t listed, Irie AI can build a custom integration from your description.',
  },
  {
    q: 'How long does a build take?',
    a: 'A few minutes. For a receptionist, Irie AI reads the business’s website, writes the prompt, and picks a voice. For a website, it researches the business and writes every section in about a minute.',
  },
  {
    q: 'What happens to my projects if I cancel or my payment fails?',
    a: 'Nothing is deleted. Published projects go offline until a plan is active again: a receptionist switches to a short ‘temporarily unavailable’ message that takes the caller’s name and number. Resume a plan or fix the card and everything picks up where it left off.',
  },
];

const FAQ_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQS.map((f) => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
};

function Composer({ onSubmit, placeholder = 'Describe what you want to build…' }) {
  const [text, setText] = useState('');
  const { navigate } = useRouter();
  const { user } = useSession();
  const [busy, setBusy] = useState(false);
  const ref = useRef(null);

  const send = async () => {
    const value = text.trim();
    if (!value || busy) return;
    setText('');
    if (!user) {
      navigate(`/signup?prompt=${encodeURIComponent(value)}`);
      return;
    }
    // Signed in: start a project immediately and open the builder.
    setBusy(true);
    try {
      const data = await post('/api/projects', { kind: 'agent', business: {} });
      navigate(`/projects/${data.project.id}?prompt=${encodeURIComponent(value)}`);
    } catch {
      setBusy(false);
      setText(value);
    }
  };

  return (
    <div className="r-composer r-composer-plain flex items-end gap-1.5 p-2">
      <div className="relative min-w-0 flex-1">
        <textarea
          ref={ref}
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          placeholder={placeholder}
          aria-label="Describe what you want to build"
          className="block max-h-40 w-full resize-none bg-transparent py-2 pl-12 pr-1.5 text-base leading-6 focus:outline-none"
        />
        <span className="absolute left-0 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-secondary text-faint">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="size-4">
            <path d="M128 40a88 88 0 1 0 88 88A88.09 88.09 0 0 0 128 40Zm0 152a64 64 0 1 1 64-64A64.07 64.07 0 0 1 128 192Zm0-96a32 32 0 1 0 32 32A32 32 0 0 0 128 96Z" />
          </svg>
        </span>
      </div>
      <div className="flex h-10 items-center gap-1.5 pr-1">
        <button
          type="button"
          onClick={send}
          disabled={!text.trim() || busy}
          aria-label="Send"
          className="flex size-8 items-center justify-center rounded-full bg-foreground text-background transition-opacity disabled:opacity-30"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="size-4">
            <path d="M221.66,89.66l-96,96a8,8 0 0 1-11.32,0l-40-40a8,8 0 0 1 11.32-11.32L120,168.69V40a8,8 0 0 1 16,0V168.69l34.34-34.35a8,8 0 0 1 11.32-11.32l40,40a8,8 0 0 1,0 11.32Z" />
          </svg>
        </button>
      </div>
    </div>
  );
}

function TemplateRail({ mode, templateId, onTemplate }) {
  const list = TEMPLATES.filter((t) => PUBLIC_TEMPLATE_IDS.includes(t.id));
  return (
    <div className="flex w-max items-center gap-2">
      {list.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => onTemplate(t.id)}
          className={`h-8 shrink-0 rounded-full px-3.5 text-sm whitespace-nowrap transition-colors ${
            templateId === t.id ? 'bg-foreground text-background' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

function Home() {
  const { navigate } = useRouter();
  const [mode, setMode] = useState('agent');
  // Agent mode picks an agent template; website and talking modes pick a site
  // template. They are different namespaces, so they get separate state.
  const [agentId, setAgentId] = useState('dental');
  const [siteTemplateId, setSiteTemplateId] = useState('auralink');
  const [product, setProduct] = useState('receptionist');
  const [openFaq, setOpenFaq] = useState(0);
  const [model, setModel] = useState('Auto');

  const agentTemplates = AGENT_TEMPLATES;
  const activeAgent = agentTemplates.find((a) => a.id === agentId) || agentTemplates[0];

  const startBuild = () => {
    if (mode === 'agent') {
      navigate(`/signup?kind=agent&agent=${agentId}`);
    } else if (mode === 'talking') {
      navigate(`/signup?kind=both&template=${siteTemplateId}`);
    } else {
      navigate(`/signup?kind=website&template=${siteTemplateId}`);
    }
  };

  const currentProduct = PRODUCTS.find((p) => p.id === product) || PRODUCTS[0];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(FAQ_SCHEMA) }} />
      <section className="pb-12 pt-40 sm:pb-16 sm:pt-56">
        <div className="mx-auto flex w-full max-w-[1304px] flex-col px-6">
          <h1 className="text-balance text-[clamp(1.75rem,5vw,2.75rem)] font-semibold leading-[1.1] tracking-tight">
            What would you like to build?
          </h1>
          <div className="mt-8 w-full max-w-[720px]">
            <Composer />
          </div>

          <div id="templates" className="relative mx-auto mt-14 w-full max-w-[1304px] sm:mt-16">
            <div className="px-6">
              <p className="mb-2.5 pl-4 text-compact text-muted-foreground">
                Not sure what to build? Start with a template...
              </p>
              <div className="relative rounded-t-4xl bg-sidebar p-1.5 pb-[26px]">
                <div className="relative grid h-11 w-full grid-flow-col auto-cols-fr">
                  {[
                    { id: 'agent', label: 'Agents' },
                    { id: 'website', label: 'Websites' },
                    { id: 'talking', label: 'Talking sites' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMode(m.id)}
                      className={`group relative isolate flex items-center justify-center rounded-2xl px-3 text-base font-normal whitespace-nowrap ${
                        mode === m.id ? 'text-foreground' : 'text-muted-foreground'
                      }`}
                    >
                      <span className="absolute inset-0 -z-10 rounded-2xl bg-foreground/[0.04] opacity-0 transition-opacity group-hover:opacity-100" />
                      {mode === m.id ? (
                        <span className="absolute inset-0 -z-10 rounded-2xl bg-card shadow-[0_0_0_0.5px_rgba(0,0,0,0.125),0_1px_1px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.04)]" />
                      ) : null}
                      <span className="relative flex items-center gap-2">
                        {m.id === 'agent' ? (
                          <span className="flex shrink-0">
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="size-4">
                              <path d="M164.3,188.2a23.9,23.9 0,0 1-28.6,0L88,140.5a32.1,32.1 0,0 1-3.6-4.3,31.7,31.7 0,0 1-4.2-12.1,32.3,32.3 0,0 1,3.2-25.4,32.1,32.1 0,0 1,11.7-13.4,32.4,32.4 0,0 1,26.5-1.5,31.8,31.8 0,0 1,10.4,6.2l6.6,6.6a31.9,31.9 0,0 1,11.8,6.2,32.2,32.2 0,0 1,3.6,4.3,31.7,31.7 0,0 1,4.2,12.1,32.3,32.3 0,0 1,-3.2 25.4,32.1,32.1 0,0 1,-11.7 13.4,32.4,32.4 0,0 1,-26.5 1.5,31.8,31.8 0,0 1,-10.4 -6.2ZM48,88a40,40 0,0 0,-40 -40,40,40 0,0 0,40 40Z" />
                            </svg>
                          </span>
                        ) : m.id === 'website' ? (
                          <span className="relative inline-flex shrink-0">
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="size-4">
                              <path d="M216,40H40A16,16 0,0 0,24 56V184a16,16 0,0 0,16 16H80v16a8,8 0,0 0,13.7,5.7L120,200H216a16,16 0,0 0,16-16V56A16,16 0,0 0,216 40Zm0,144H116.7l-.7.7-24.6 20.3V184H40V56H216Z" />
                            </svg>
                          </span>
                        ) : (
                          <span className="relative inline-flex shrink-0">
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="size-4">
                              <path d="M128,40a88,88 0,1 0,88 88A88.1,88.1 0,0 0,128 40Zm24,104a8,8 0,0 1-8 8H112a8,8 0,0 1,0-16h32A8,8 0,0 1,152 144Z" />
                            </svg>
                          </span>
                        )}
                        {m.label}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="relative -mt-5 overflow-hidden rounded-4xl bg-sidebar sm:h-[34.875rem]">
                  <div className="flex h-full flex-col">
                    <div className="flex flex-1 flex-col justify-center py-8 select-none sm:py-0">
                      {mode === 'talking' ? (
                        <div className="relative mx-auto w-full max-w-[760px] px-6">
                          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-stage">
                            <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
                              <span className="text-micro text-muted-foreground">bloom-salon.com</span>
                              <span
                                className="rounded-full px-2.5 py-0.5 text-micro text-white"
                                style={{ background: '#7c5cff' }}
                              >
                                Talk
                              </span>
                            </div>
                            <div className="space-y-3 p-4">
                              <div className="h-20 rounded-xl bg-mock-hero" />
                              <div className="flex gap-2">
                                <div className="h-2 w-2/3 rounded-full bg-foreground/10" />
                                <div className="h-2 w-1/3 rounded-full bg-foreground/10" />
                              </div>
                              <div className="grid grid-cols-3 gap-2">
                                {[0, 1, 2].map((i) => (
                                  <div key={i} className="h-10 rounded-lg border border-border" />
                                ))}
                              </div>
                            </div>
                            <div className="border-t border-border bg-secondary px-4 py-2.5">
                              <p className="text-micro text-foreground">
                                Questions? Talk to our assistant.
                              </p>
                            </div>
                          </div>
                        </div>
                      ) : mode === 'agent' ? (
                        <div className="relative mx-auto flex size-56 items-center justify-center sm:size-64">
                          <span className="absolute size-56 rounded-full bg-brand/10" />
                          <span className="absolute size-44 rounded-full bg-brand/15" />
                          <span className="absolute size-32 rounded-full bg-brand/20" />
                          <span className="relative flex size-16 items-center justify-center rounded-full bg-card text-foreground shadow-floating">
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="ml-0.5 size-5">
                              <path d="M128,40a88,88 0,1 0,88 88A88.1,88.1 0,0 0,128 40Zm24,104a8,8 0,0 1-8 8H112a8,8 0,0 1,0-16h32A8,8 0,0 1,152 144Z" />
                            </svg>
                          </span>
                          <div className="absolute top-0 left-1/2 -translate-x-1/2">
                            <p className="text-base text-foreground">{activeAgent?.label}</p>
                            <p className="mt-1 truncate text-compact leading-[18px] text-muted-foreground">{activeAgent?.blurb}</p>
                          </div>
                        </div>
                      ) : (
                        <div className="relative mx-auto w-full max-w-[760px] px-6">
                          <div className="grid gap-3 sm:grid-cols-3">
                            {HOME_PREVIEWS.map((s, i) => {
                              const t = templateById(s.templateId) || {};
                              return (
                                <Link
                                  key={s.id}
                                  to={demoHref(s.id)}
                                  className={`group relative overflow-hidden rounded-2xl border border-border bg-card shadow-stage ${i === 0 ? 'sm:scale-105' : ''}`}
                                >
                                  <div className="relative aspect-[960/616] overflow-hidden">
                                    <img
                                      src={s.poster}
                                      alt={`${t.label || s.title} template preview`}
                                      loading="lazy"
                                      className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                                    />
                                  </div>
                                  <div className="px-4 py-3">
                                    <p className="text-base text-foreground">{t.label}</p>
                                    <p className="mt-1 truncate text-compact leading-[18px] text-muted-foreground">{t.tagline}</p>
                                  </div>
                                </Link>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="contents sm:grid sm:grid-cols-[1fr_minmax(0,auto)_1fr] sm:items-center sm:gap-3 sm:px-8 sm:pb-6">
                      <span className="max-sm:hidden" />
                      <div className="min-w-0 overflow-x-auto px-5 py-3">
                        {mode === 'agent' ? (
                          <div className="flex w-max items-center">
                            {agentTemplates.map((a) => (
                              <button
                                key={a.id}
                                type="button"
                                onClick={() => setAgentId(a.id)}
                                className={`h-8 shrink-0 rounded-full px-3.5 text-sm whitespace-nowrap transition-colors ${
                                  agentId === a.id ? 'bg-foreground text-background' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                                }`}
                              >
                                {a.label.replace(' Agent', '')}
                              </button>
                            ))}
                          </div>
                        ) : (
                          <TemplateRail mode={mode} templateId={siteTemplateId} onTemplate={setSiteTemplateId} />
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={startBuild}
                        className="inline-flex h-10 shrink-0 items-center gap-1 justify-self-end rounded-full whitespace-nowrap bg-foreground px-5 text-sm font-medium text-background"
                      >
                        {mode === 'agent' ? 'Build Agent' : mode === 'talking' ? 'Build Talking Site' : 'Build Website'}
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="size-3.5">
                          <path d="M204,64V168a12,12 0,0 1,-24 0V93L72.49,200.49a12,12 0,0 1,-17 -17L163,76H88a12,12 0,0 1,0 -24H192A12,12 0,0 1,204 64Z" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* The build, in one take: a pinned, scrubbed tour of the three
          moves the product makes. It is the page's one piece of theatre. */}
      <ScrollFilm />

      <section className="mx-auto flex max-w-[1304px] flex-col gap-7 px-6 py-16 sm:gap-9 sm:py-20">
        <h2 className="mx-auto max-w-3xl text-center text-[clamp(1.625rem,4.25vw,2.25rem)] font-semibold leading-[1.15] tracking-tight">
          Build with your favorite models
        </h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {MODELS.map((m) => (
            <button
              key={m.name}
              type="button"
              onClick={() => setModel(m.name)}
              className={`flex h-16 items-center justify-center gap-2 rounded-2xl bg-sidebar px-2.5 transition-colors sm:h-20 sm:gap-2.5 sm:px-3 lg:h-[6.25rem] ${
                model === m.name ? 'ring-2 ring-brand' : 'hover:bg-muted'
              }`}
            >
              <img src={m.logo} alt="" className="size-4.5 shrink-0 object-contain sm:size-5 md:size-6" />
              <span className="min-w-0 text-compact leading-tight font-medium text-balance sm:text-base">{m.name}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Ten finished pages, each one a live demo rather than a picture. */}
      <section id="demos" className="mx-auto w-full max-w-[1304px] px-6 py-16 sm:py-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-xl">
            <p className="text-compact text-muted-foreground">Demo previews</p>
            <h2 className="mt-3 text-[clamp(1.625rem,4.25vw,2.25rem)] font-semibold leading-[1.15] tracking-tight">
              Open a finished site.<span className="block">Then make it yours.</span>
            </h2>
            <p className="mt-4 text-body leading-relaxed text-muted-foreground">
              Every tile below is the real page, generated by the same engine that writes yours.
              Open one, scroll it, then change every word before you publish.
            </p>
          </div>
          <Link
            to="/templates"
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-border px-5 text-sm font-medium transition-colors hover:bg-secondary"
          >
            All 10 templates
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="size-3.5" aria-hidden="true">
              <path d="M204,64V168a12,12,0,0,1-24,0V93L72.49,200.49a12,12,0,0,1-17-17L163,76H88a12,12,0,0,1,0-24H192A12,12,0,0,1,204,64Z" />
            </svg>
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {HOME_DEMOS.map((s, i) => (
            <Reveal key={s.id} delay={Math.min(i, 4) * 70}>
              <ShowcaseTile
                item={{ ...s, templateLabel: templateById(s.templateId)?.label || s.templateId }}
                to={demoHref(s.id)}
              />
            </Reveal>
          ))}
        </div>
      </section>

      {/* A strip of the trades Irie AI already knows. It says more in one line
          than another paragraph about how flexible the builder is. */}
      <section className="border-y border-border bg-sidebar py-4">
        <div className="mx-auto flex max-w-[1304px] items-center gap-6 px-6">
          <p className="shrink-0 font-mono text-micro uppercase tracking-widest text-muted-foreground">
            Ready for
          </p>
          <div className="r-marquee relative min-w-0 flex-1 overflow-hidden">
            <div className="r-marquee-track flex w-max items-center gap-3">
              {[...TRADES, ...TRADES].map((t, i) => (
                <span
                  key={`${t}-${i}`}
                  className="rounded-full border border-border bg-card px-3.5 py-1.5 text-sm whitespace-nowrap text-muted-foreground"
                >
                  {t}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto grid max-w-[1304px] items-center gap-10 px-6 py-16 sm:py-24 lg:gap-16 lg:py-28 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)]">
        <div>
          <p className="text-compact text-muted-foreground">AI products</p>
          <h2 className="text-[clamp(1.625rem,4.25vw,2.25rem)] font-semibold leading-[1.15] tracking-tight">
            Build<span className="block">AI products</span>
          </h2>
          <p className="mt-4 text-body leading-relaxed text-muted-foreground">
            Start from a template or a single sentence, and every client&apos;s build lands in one list.
          </p>
          <div className="mt-8 grid gap-2 sm:grid-cols-2">
            {PRODUCTS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setProduct(p.id)}
                aria-pressed={product === p.id}
                className={`group flex items-center gap-2.5 rounded-xl border px-4 py-3 text-left text-sm transition-colors ${
                  product === p.id ? 'border-foreground text-foreground' : 'border-border text-muted-foreground hover:text-foreground'
                }`}
              >
                <span
                  className="size-1.5 shrink-0 rounded-full"
                  style={{ background: p.accent }}
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1 truncate">{p.label}</span>
                {p.id !== 'more' ? (
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(p.to);
                    }}
                    className="shrink-0 text-micro text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
                    role="link"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.stopPropagation();
                        navigate(p.to);
                      }
                    }}
                  >
                    View
                  </span>
                ) : null}
              </button>
            ))}
          </div>
          <p className="mt-4 text-micro text-muted-foreground">
            Every product has its own page — with the full story, what it hands back, and how it compares.
          </p>
        </div>
        <DeviceMockup
          variant={MOCKUP_FOR[product] || 'projects'}
          side="right"
          badge="Every build, one list"
        />
      </section>

      <section className="mx-auto grid max-w-[1304px] items-center gap-10 px-6 py-16 sm:py-24 lg:gap-16 lg:py-28 lg:grid-cols-[minmax(0,1.18fr)_minmax(0,0.82fr)]">
        <DeviceMockup variant="chat" side="left" />
        <div>
          <h2 className="text-[clamp(1.625rem,4.25vw,2.25rem)] font-semibold leading-[1.15] tracking-tight">
            Shape them<span className="block">in chat</span>
          </h2>
          <p className="mt-4 text-body leading-relaxed text-muted-foreground">
            Say what you want in plain words. Follow Irie AI&apos;s recommendations, or let it build the whole thing.
          </p>
          <ul className="mt-6 space-y-3">
            {CHAT_EXAMPLES.map((ex) => (
              <li key={ex}>
                <Link to={`/signup?prompt=${encodeURIComponent(ex)}`} className="flex items-center justify-between rounded-xl border border-border px-4 py-3 text-sm transition-colors hover:border-border-strong">
                  <span>{ex}</span>
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="size-3.5 shrink-0 text-muted-foreground">
                    <path d="M204,64V168a12,12 0,0 1,-24 0V93L72.49,200.49a12,12 0,0 1,-17 -17L163,76H88a12,12 0,0 1,0 -24H192A12,12 0,0 1,204 64Z" />
                  </svg>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="talking-websites" className="mx-auto grid max-w-[1304px] items-center gap-10 px-6 py-16 sm:py-24 lg:gap-16 lg:py-28 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)]">
        <div>
          <h2 className="text-[clamp(1.625rem,4.25vw,2.25rem)] font-semibold leading-[1.15] tracking-tight">
            Package<span className="block">them up</span>
          </h2>
          <p className="mt-4 text-body leading-relaxed text-muted-foreground">
            Put the pieces together into something you can hand a client: a finished website with its
            receptionist built in, live on its own link.
          </p>
          <ol className="mt-8 space-y-6">
            {STEPS.map((s) => (
              <li key={s.n} className="flex gap-4">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-compact font-medium">
                  {s.n}
                </span>
                <div>
                  <h3 className="text-heading">{s.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <DeviceMockup
          variant="site"
          side="right"
          badge={
            <span className="flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="size-3.5">
                <path d="M128,40a88,88 0,1 0,88 88A88.1,88.1 0,0 0,128 40Zm24,104a8,8 0,0 1,-8 8H112a8,8 0,0 1,0 -16h32A8,8 0,0 1,152 144Z" />
              </svg>
              Ready for your client
            </span>
          }
        />
      </section>

      <section className="mx-auto w-full max-w-[1304px] px-6 py-16 sm:py-28">
        <div className="mx-auto max-w-xl text-center">
          <h2 className="text-[clamp(1.625rem,4.25vw,2.25rem)] font-semibold leading-[1.15] tracking-tight">
            All in one workspace,<span className="block">made simple</span>
          </h2>
          <p className="mt-4 text-body leading-relaxed text-muted-foreground">
            Every receptionist and website you build lives in one place, with the chat on one side and the
            product on the other.
          </p>
        </div>
        <div className="mt-10 rounded-4xl bg-sidebar p-3 sm:mt-14 sm:p-4">
          <div className="relative flex h-[795px] overflow-hidden rounded-2xl border border-border bg-canvas font-sans text-foreground shadow-stage">
            <aside className="hidden w-56 shrink-0 flex-col border-r border-border bg-background p-3 md:flex">
              <p className="px-2 py-1.5 text-sm font-semibold">Irie AI</p>
              {['Home', 'Engagement', 'Usage', 'Keys'].map((item) => (
                <p key={item} className="rounded-lg px-2 py-1.5 text-sm text-muted-foreground">
                  {item}
                </p>
              ))}
              <p className="mt-3 px-2 text-micro font-medium text-foreground">Projects</p>
              {['Tony’s Dental', 'Bloom Salon', 'Northside HVAC'].map((item) => (
                <p key={item} className="rounded-lg px-2 py-1.5 text-sm text-muted-foreground">
                  {item}
                </p>
              ))}
              <p className="mt-3 px-2 text-micro font-medium text-foreground">Websites</p>
              {['Tony’s Dental', 'Reyes & Co. Law'].map((item) => (
                <p key={item} className="rounded-lg px-2 py-1.5 text-sm text-muted-foreground">
                  {item}
                </p>
              ))}
            </aside>
            <div className="hidden w-44 shrink-0 flex-col border-r border-border bg-background p-3 lg:flex">
              <p className="px-2 py-1.5 text-micro font-medium text-foreground">Agents</p>
              {['Tony’s Dental', 'Bloom Salon', 'Northside HVAC'].map((item) => (
                <p key={item} className="rounded-lg px-2 py-1.5 text-sm text-muted-foreground">
                  {item}
                </p>
              ))}
            </div>
            <div className="flex min-w-0 flex-1 flex-col bg-canvas">
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <p className="text-sm font-medium">Chat</p>
                <span className="rounded-full bg-secondary px-2.5 py-1 text-micro text-muted-foreground">Pro plan</span>
              </div>
              <div className="flex-1 space-y-3 overflow-hidden p-4">
                <div className="ml-auto max-w-[80%] rounded-2xl bg-secondary px-4 py-2.5 text-body leading-relaxed">
                  Build a receptionist for Tony&apos;s Dental. Warm, books cleanings, takes a message after hours.
                </div>
                <div className="max-w-[80%] space-y-2 rounded-2xl bg-secondary px-4 py-2.5">
                  <p className="text-body leading-relaxed">Got it — a few facts so the greeting is right.</p>
                  <div className="grid grid-cols-2 gap-2 @md:grid-cols-3">
                    {['Business name', 'Phone', 'Hours'].map((f) => (
                      <div key={f} className="rounded-lg border border-border bg-background px-3 py-2 text-sm">
                        {f}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="max-w-[80%] space-y-2 rounded-2xl bg-secondary px-4 py-2.5">
                  <p className="text-body leading-relaxed">Which jobs should it do, and on which software?</p>
                  <div className="grid grid-cols-2 gap-2 @md:grid-cols-3">
                    {['Appointments', 'Transfer call', 'Take a message', 'Log calls'].map((j) => (
                      <div key={j} className="rounded-lg border border-border bg-background px-3 py-2 text-sm">
                        {j}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="hidden w-64 shrink-0 flex-col border-l border-border bg-background lg:flex">
              <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
                <p className="truncate text-sm font-medium">Tony’s Dental</p>
                <span className="text-micro text-muted-foreground">+1 512 555 0142</span>
              </div>
              <div className="flex gap-2 px-4 py-3">
                <span className="rounded-lg bg-foreground px-3 py-1.5 text-micro text-background">Publish</span>
                <span className="rounded-lg border border-border px-3 py-1.5 text-micro text-foreground">Talk</span>
              </div>
              <div className="flex-1 space-y-4 overflow-hidden px-4 pb-4">
                <div>
                  <p className="text-sm font-medium">Business</p>
                  <p className="mt-2 rounded-lg border border-border bg-card px-3 py-2 text-micro text-muted-foreground">
                    (512) 555-0142 · Mon–Thu 8–5, Fri 8–2 · 100 Main St, Austin
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium">Settings</p>
                  <div className="mt-2 space-y-1.5">
                    {[
                      ['Voice', 'Brynne'],
                      ['Timezone', 'Central Time (CT)'],
                      ['Model', 'GPT 6.1 Terra'],
                    ].map(([k, v]) => (
                      <div key={k} className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2">
                        <span className="text-micro text-muted-foreground">{k}</span>
                        <span className="text-micro text-foreground">{v}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-sm font-medium">Functions</p>
                  <div className="mt-2 space-y-1.5">
                    {['Transfer call', 'Appointments', 'Take a message'].map((f) => (
                      <div key={f} className="rounded-lg border border-border bg-card px-3 py-2">
                        <p className="text-micro text-foreground">{f}</p>
                        <p className="mt-0.5 text-micro text-muted-foreground">Square · Tony’s Dental</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Selling websites once is a one-off payment. A talking site is a
          service you can keep selling — so the page speaks to the person
          doing the selling, not only the person buying a site. */}
      <section className="border-y border-border bg-sidebar py-16 sm:py-24">
        <div className="mx-auto max-w-[1304px] px-6">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
            <div>
              <p className="text-compact text-muted-foreground">For the people selling it</p>
              <h2 className="mt-3 text-[clamp(1.625rem,4.25vw,2.25rem)] font-semibold leading-[1.15] tracking-tight">
                Sell it monthly,
                <span className="block">not once.</span>
              </h2>
              <p className="mt-4 text-body leading-relaxed text-muted-foreground">
                A website is a one-off payment and then it is over. A talking site is a service
                you can keep: it hosts, it answers, it books, and it keeps working after you
                hand it over.
              </p>
              <p className="mt-4 text-compact leading-relaxed text-muted-foreground">
                One local business at a time. Pick one without an agent, build it in minutes,
                and send it over with a link they can use tomorrow.
              </p>
            </div>
            <ol className="grid gap-3 sm:grid-cols-3">
              {[
                {
                  n: '01',
                  title: 'Find a business',
                  body: 'A local one with a website but no receptionist on it. That is most of them.',
                },
                {
                  n: '02',
                  title: 'Build it here',
                  body: 'Paste their address. Irie AI reads the business and drafts the site and the agent.',
                },
                {
                  n: '03',
                  title: 'Hand it over',
                  body: 'Publish, send the link, and keep the project. The next client starts at one.',
                },
              ].map((s) => (
                <li key={s.n} className="rounded-2xl border border-border bg-card p-5">
                  <span className="font-mono text-micro text-muted-foreground">{s.n}</span>
                  <h3 className="mt-2 text-sm font-semibold">{s.title}</h3>
                  <p className="mt-1.5 text-compact leading-relaxed text-muted-foreground">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section id="faq" className="mx-auto max-w-3xl px-6 py-16 sm:py-28">
        <h2 className="text-foreground text-[clamp(1.625rem,4.25vw,2.25rem)] font-semibold leading-[1.15] tracking-tight">
          Frequently asked questions
        </h2>
        <div className="mt-8 border-t border-border sm:mt-10">
          {FAQS.map((f, i) => (
            <div key={f.q} className="border-b border-border">
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === i ? -1 : i)}
                aria-expanded={openFaq === i}
                className="flex items-start justify-between gap-4 py-5 text-left text-base font-medium text-foreground"
              >
                <span>{f.q}</span>
                <span className="sr-only">{openFaq === i ? 'Collapse' : 'Expand'}</span>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="24"
                  height="24"
                  fill="currentColor"
                  viewBox="0 0 256 256"
                  className={`size-4 shrink-0 text-muted-foreground transition-transform ${openFaq === i ? 'rotate-45' : ''}`}
                >
                  <path d="M213.66,101.66l-80,80a8,8 0,0 1,-11.32 0l-80,-80A8,8 0,0 1,53.66 90.34L128,164.69l74.34,-74.35A8,8 0,0 1,213.66 101.66Z" />
                </svg>
              </button>
              {openFaq === i ? (
                <p className="pb-6 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
              ) : null}
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

export default Home;
