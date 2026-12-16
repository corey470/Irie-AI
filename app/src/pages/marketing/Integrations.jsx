import React from 'react';
import { ProductHero, ClosingCta } from '../../components/Product.jsx';
import { buildLink, productById } from '../../../shared/products.js';

const ACCENT = '#156d95';

const GROUPS = [
  {title: 'Voice and scheduling', items: [
    {name:'Retell AI', desc:'Choose a voice, deploy your agent and review calls.'},
    {name:'Cal.com', desc:'Use an event link for live availability and appointments.'},
    {name:'ElevenLabs', desc:'Read responses aloud with a connected voice.'},
  ]},
  {title: 'Writing, design and media', items: [
    {name:'OpenAI', desc:'Write and revise pages with a supported model.'},
    {name:'Anthropic', desc:'Use Claude for site copy and page design.'},
    {name:'OpenRouter', desc:'Choose from models available to your account.'},
    {name:'fal', desc:'Generate media or run a supported design model.'},
  ]},
];

export default function Integrations() {
  return (
    <>
      <ProductHero
        accent={ACCENT}
        badge="Integrations"
        title="Choose the services behind your site"
        sub="Connect accounts in Keys. Your provider controls access and may charge you for usage."
        primary={{ to: buildLink(productById('integrations'), 'agent=dental'), label: 'Start your build' }}
        secondary={{ to: '/ai-receptionist-builder', label: 'See how it wires up' }}
      />

      <section className="px-4 pb-24">
        <div className="mx-auto max-w-6xl space-y-14">
          {GROUPS.map((group) => (
            <div key={group.title}>
              <h2 className="mb-6 text-subtitle font-semibold">{group.title}</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {group.items.map((item) => (
                  <div
                    key={item.name}
                    className="flex gap-4 rounded-2xl border border-border bg-card p-5 transition-colors hover:border-border-strong"
                  >
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-border bg-background">
                      <span className="text-sm font-semibold" aria-hidden="true">{item.name.slice(0,2)}</span>
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold">{item.name}</h3>
                      <p className="mt-1 text-sm text-muted-foreground">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}


        </div>
      </section>

      <ClosingCta
        accent={ACCENT}
        title="Connect the tools your clients already use"
        body="Start with a test call and a practice booking. Enable live scheduling when the details are right."
        primary={{ to: buildLink(productById('integrations'), 'agent=dental'), label: 'Start your build' }}
        secondary={{ to: '/ai-receptionist-builder', label: 'See the receptionist' }}
      />
    </>
  );
}
