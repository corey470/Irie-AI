import { supportEmail, supportLink } from '../lib/support.js';
import React from 'react';
import { Link } from '../lib/router.jsx';
import { Logo } from './Ui.jsx';
import { PRODUCTS } from './Product.jsx';

const COMPANY = [
  { label: 'About', to: '/about' },
  { label: 'FAQ', to: '/#faq' },
  { label: 'Sign up', to: '/signup' },
  { label: 'Log in', to: '/login' },
  { label: 'Contact', to: supportLink },
];

const LEGAL = [
  { label: 'Privacy', to: '/privacy' },
  { label: 'Terms', to: '/terms' },
  { label: 'Usage and refunds', to: '/usage' },
];

export default function Footer() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto max-w-[1304px] px-6 py-14">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="space-y-4">
            <Link to="/" aria-label="Irie AI home" className="inline-flex w-fit items-center gap-2.5">
              <Logo />
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              Irie AI lets anyone build AI products and automations, simply and well. With its streamlined
              interface and guided chat, building with AI has never been easier. AI receptionists and websites
              today, more to come.
            </p>
            <p className="text-micro text-muted-foreground">
              Built by <span className="text-foreground">Irie AI</span> · runs in your own account
            </p>
          </div>

          <div>
            <h2 className="text-compact font-medium text-foreground">Products</h2>
            <ul className="mt-3 space-y-3">
              {PRODUCTS.map((p) => (
                <li key={p.id}>
                  <Link to={p.to} className="group block">
                    <span className="flex items-center gap-2 text-sm font-medium text-foreground">
                      <span
                        className="size-1.5 shrink-0 rounded-full"
                        style={{ background: p.accent }}
                        aria-hidden="true"
                      />
                      {p.label}
                    </span>
                    <span className="mt-0.5 block pl-3.5 text-micro leading-relaxed text-muted-foreground">
                      {p.blurb}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-compact font-medium text-foreground">Company</h2>
            <ul className="mt-3 space-y-2">
              {COMPANY.map((l) => (
                <li key={l.label}>
                  <Link to={l.to} className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
            <h2 className="mt-8 text-compact font-medium text-foreground">Legal</h2>
            <ul className="mt-3 space-y-2">
              {LEGAL.map((l) => (
                <li key={l.label}>
                  <Link to={l.to} className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-compact font-medium text-foreground">Start building</h2>
            <ul className="mt-3 space-y-2">
              {[
                ['All templates', '/templates'],
                ['Site templates', '/templates'],
                ['Integrations', '/integrations'],
                ['Pricing', '/pricing'],
              ].map(([label, to]) => (
                <li key={label}>
                  <Link to={to} className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-8 rounded-xl border border-border bg-card p-4">
              <p className="text-sm font-medium text-foreground">Free to build</p>
              <p className="mt-1 text-micro leading-relaxed text-muted-foreground">
                50 free credits for templates. AI and publishing from $20 a month.
              </p>
              <Link
                to="/signup"
                className="mt-3 inline-flex h-9 w-full items-center justify-center rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground"
              >
                Start free
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-border pt-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Irie AI. All rights reserved.</p>
          <a href={supportLink} className="transition-colors hover:text-foreground">
            {supportEmail}
          </a>
        </div>
      </div>
    </footer>
  );
}
