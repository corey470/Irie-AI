import React from 'react';

// A stylised app-window mockup used on the marketing homepage, matching the
// original site's device frames: a rounded panel with a tilted app window.

function Frame({ side = 'right', children, badge }) {
  const frame =
    side === 'right'
      ? 'right-[-36px] left-6 rounded-tl-2xl rounded-tr-2xl sm:left-10'
      : 'right-6 left-[-36px] rounded-tr-2xl rounded-br-2xl sm:right-10';

  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-4xl bg-sidebar">
      <div className={`absolute top-7 bottom-0 overflow-hidden border border-border bg-background shadow-stage ${frame}`}>
        {children}
      </div>      {badge ? (
        <div className="absolute bottom-5 left-3 z-10 inline-flex items-center gap-2 rounded-2xl border border-border bg-card px-4 py-3 text-sm font-medium shadow-floating sm:bottom-6 sm:left-6">
          {badge}
        </div>
      ) : null}
    </div>
  );
}

function ProjectsMockup() {
  const projects = [
    ['Tony’s Dental', 'Agent', 'Published'],
    ['Tony’s Dental', 'AI Talking Website', 'Published'],
    ['Bloom Salon', 'Agent', 'Published'],
    ['Reyes & Co. Law', 'Website', 'Draft'],
    ['Northside HVAC', 'Agent', 'Draft'],
  ];
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <span className="text-sm font-medium">Projects</span>
        <span className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-foreground px-3 text-micro text-background">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="size-3">
            <path d="M224,128a8,8 0,0 1,-8 8H40a8,8 0,0 1,0 -16H216A8,8 0,0 1,224 128ZM40,72H216a8,8 0,0 0,0 -16H40a8,8 0,0 0,0 16Z" />
          </svg>
          New project
        </span>
      </div>
      <div className="flex items-center gap-2 border-b border-border px-4 py-2">
        {['All', 'Agents', 'Websites'].map((f, i) => (
          <span
            key={f}
            className={`rounded-full px-2.5 py-1 text-micro ${i === 0 ? 'bg-foreground text-background' : 'bg-secondary text-muted-foreground'}`}
          >
            {f}
          </span>
        ))}
      </div>
      <div className="flex-1 space-y-2 overflow-hidden p-4">
        {projects.map(([name, kind, status], i) => (
          <div key={i} className="flex items-center justify-between rounded-xl border border-border bg-card px-3 py-2.5">
            <span className="min-w-0">
              <span className="block truncate text-sm text-foreground">{name}</span>
              <span className="block text-micro text-muted-foreground">{kind}</span>
            </span>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-micro ${
                status === 'Published' ? 'bg-[color-mix(in_oklab,var(--good)_14%,transparent)] text-[var(--good)]' : 'bg-secondary text-muted-foreground'
              }`}
            >
              {status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ChatMockup() {
  return (
    <div className="flex h-full flex-col">
      <div className="space-y-3 overflow-hidden p-4">
        <div className="ml-auto max-w-[85%] rounded-2xl bg-foreground px-3 py-2 text-micro text-background">
          Build a receptionist for Tony&apos;s Dental. Warm, books cleanings, takes a message after hours.
        </div>
        <div className="max-w-[90%] space-y-2 rounded-2xl bg-card px-3 py-2.5">
          <p className="text-micro text-muted-foreground">Irie AI</p>
          <p className="text-micro text-foreground">Got it — a few facts so the greeting is right.</p>
          <div className="space-y-1.5 pt-1">
            {['Business name · Required', 'Phone', 'Hours'].map((f) => (
              <div key={f} className="flex items-center justify-between rounded-lg border border-border bg-background px-2.5 py-1.5">
                <span className="text-micro text-foreground">{f.split(' ·')[0]}</span>
                {f.includes('·') ? <span className="text-micro text-muted-foreground">Required</span> : null}
              </div>
            ))}
          </div>
        </div>
        <div className="max-w-[90%] space-y-2 rounded-2xl bg-card px-3 py-2.5">
          <p className="text-micro text-foreground">Which jobs should it do, and on which software?</p>
          <div className="flex flex-wrap gap-1.5">
            {['Appointments', 'Transfer call', 'Take a message', 'Recognize returning callers', 'Log calls'].map((j) => (
              <span key={j} className="rounded-full bg-secondary px-2 py-0.5 text-micro text-foreground">
                {j}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-auto border-t border-border p-3">
        <div className="rounded-xl border border-border bg-background px-3 py-2 text-micro text-muted-foreground">
          Say what you want in plain words…
        </div>
      </div>
    </div>
  );
}

function SiteMockup() {
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-border bg-background px-4 py-3">
        <span className="text-micro text-muted-foreground">IRiE AI · Tony’s Dental</span>
      </div>
      <div className="flex-1 space-y-3 overflow-hidden p-4">
        <div className="bg-mock-hero h-24 rounded-xl" />
        <div className="space-y-1.5">
          <div className="h-3 w-2/3 rounded-full bg-foreground/15" />
          <div className="h-2 w-full rounded-full bg-foreground/10" />
          <div className="h-2 w-4/5 rounded-full bg-foreground/10" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-14 rounded-xl border border-border bg-card" />
          ))}
        </div>
      </div>
      <div className="border-t border-border bg-card p-3">
        <p className="text-micro text-foreground">Questions? Talk to our assistant.</p>
      </div>
    </div>
  );
}

function AgentMockup() {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <span className="text-sm font-medium">Tony’s Dental</span>
        <span className="rounded-full bg-[color-mix(in_oklab,var(--good)_14%,transparent)] px-2 py-0.5 text-micro text-[var(--good)]">
          Live
        </span>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-4">
        <div className="relative flex size-28 items-center justify-center">
          <span className="absolute size-28 rounded-full bg-brand/10" />
          <span className="absolute size-20 rounded-full bg-brand/15" />
          <span className="relative flex size-12 items-center justify-center rounded-full bg-card shadow-floating">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="size-5">
              <path d="M128,40a88,88 0,1 0,88 88A88.1,88.1 0,0 0,128 40Zm24,104a8,8 0,0 1-8 8H112a8,8 0,0 1,0-16h32A8,8 0,0 1,152 144Z" />
            </svg>
          </span>
        </div>
        <p className="text-center text-sm text-foreground">Thanks for calling Tony’s Dental.</p>
        <p className="text-center text-micro text-muted-foreground">Booking a cleaning for Thursday at 10:30</p>
      </div>
      <div className="space-y-1.5 border-t border-border p-3">
        {['Brynne · GPT 6.1 Terra', 'Appointments · Square', 'Transfer call · +1 512 555 0142'].map((f) => (
          <div key={f} className="flex items-center justify-between rounded-lg border border-border bg-card px-2.5 py-1.5">
            <span className="text-micro text-muted-foreground">{f}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function RetellMockup() {
  const rows = [
    ['Prompt', 'Written for voice'],
    ['Voice', 'Brynne'],
    ['Model', 'GPT 6.1 Terra'],
    ['Functions', '5 attached'],
    ['API key', 'Connected'],
  ];
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <span className="text-sm font-medium">Retell agent</span>
        <span className="rounded-full bg-secondary px-2 py-0.5 text-micro text-muted-foreground">your account</span>
      </div>
      <div className="flex-1 space-y-2 overflow-hidden p-4">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2">
            <span className="text-micro text-muted-foreground">{k}</span>
            <span className="text-micro text-foreground">{v}</span>
          </div>
        ))}
        <div className="mt-3 space-y-1.5 rounded-lg border border-border bg-background p-3">
          <p className="text-micro text-muted-foreground">System prompt</p>
          <div className="mt-1.5 space-y-1">
            <div className="h-1.5 w-full rounded-full bg-foreground/10" />
            <div className="h-1.5 w-5/6 rounded-full bg-foreground/10" />
            <div className="h-1.5 w-3/4 rounded-full bg-foreground/10" />
          </div>
        </div>
      </div>
    </div>
  );
}

function IntegrationsMockup() {
  const names = ['Square', 'Calendly', 'HubSpot', 'Pipedrive', 'Google Sheets', 'Zendesk'];
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-border px-4 py-3">
        <span className="text-sm font-medium">Connected tools</span>
      </div>
      <div className="grid flex-1 grid-cols-2 content-start gap-2 overflow-hidden p-4">
        {names.map((n) => (
          <div key={n} className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2.5">
            <span className="size-2 shrink-0 rounded-full bg-[var(--good)]" />
            <span className="truncate text-micro text-foreground">{n}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// The Retell dashboard — what the agent actually looks like once it lands in
// the account you own. The reference page talks about this but never shows it.
function RetellDashboardMockup() {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">Retell AI</span>
          <span className="rounded-full bg-secondary px-2 py-0.5 text-micro text-muted-foreground">your account</span>
        </div>
        <span className="rounded-full bg-[color-mix(in_oklab,var(--good)_14%,transparent)] px-2 py-0.5 text-micro text-[var(--good)]">
          Live
        </span>
      </div>

      <div className="flex-1 overflow-hidden p-4">
        <div className="flex items-center justify-between rounded-xl border border-border bg-background p-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">Bloom Salon — Receptionist</p>
            <p className="mt-0.5 text-micro text-muted-foreground">+1 512 555 0142 · outbound disabled</p>
          </div>
          <div className="flex shrink-0 gap-1.5">
            <span className="rounded-lg bg-foreground px-2 py-1 text-micro text-background">Call</span>
            <span className="rounded-lg border border-border px-2 py-1 text-micro text-foreground">Test</span>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          {[
            ['Voice', 'Brynne'],
            ['Model', 'GPT 6.1 Terra'],
            ['Prompt', 'Receptionist v3'],
            ['Tools', '5 attached'],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl border border-border bg-card px-3 py-2">
              <p className="text-micro text-muted-foreground">{k}</p>
              <p className="mt-0.5 truncate text-micro text-foreground">{v}</p>
            </div>
          ))}
        </div>

        <div className="mt-3 rounded-xl border border-border bg-card p-3">
          <div className="flex items-center justify-between">
            <p className="text-micro text-muted-foreground">Recent calls</p>
            <span className="text-micro text-muted-foreground">Today</span>
          </div>
          <div className="mt-2 space-y-1.5">
            {[
              ['10:32', 'Booked a cut', '2m 14s'],
              ['09:58', 'Answered a question', '0m 41s'],
              ['09:12', 'Transferred to a human', '3m 02s'],
            ].map(([time, what, dur]) => (
              <div key={time} className="flex items-center justify-between rounded-lg bg-background px-2.5 py-1.5">
                <span className="text-micro text-muted-foreground">{time}</span>
                <span className="truncate px-2 text-micro text-foreground">{what}</span>
                <span className="text-micro text-muted-foreground">{dur}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const VARIANTS = {
  projects: ProjectsMockup,
  chat: ChatMockup,
  site: SiteMockup,
  agent: AgentMockup,
  retell: RetellMockup,
  retellDashboard: RetellDashboardMockup,
  integrations: IntegrationsMockup,
};

export default function DeviceMockup({ variant = 'projects', side = 'right', badge }) {
  const Body = VARIANTS[variant] || ProjectsMockup;
  return (
    <Frame side={side} badge={badge}>
      <Body />
    </Frame>
  );
}
