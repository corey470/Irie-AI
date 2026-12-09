import React, { useEffect, useRef, useState } from 'react';
import { Link, useRouter } from '../lib/router.jsx';
import { useSession, logout } from '../lib/session.jsx';
import { Button, Logo } from './Ui.jsx';
import { PRODUCTS } from './Product.jsx';
import { TEMPLATES, AGENT_TEMPLATES } from '../../shared/templates.js';
import { SHOWCASE, demoHref } from '../../shared/showcase.js';

function Menu({ label, children, align = 'center' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const onDoc = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);
  return (
    <li className="relative" ref={ref}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        onMouseEnter={() => setOpen(true)}
        className={`rounded-lg px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground ${
          open ? 'bg-secondary text-foreground' : ''
        }`}
      >
        {label}
      </button>
      {open ? (
        <div
          className={`absolute top-full z-50 mt-2 w-[min(92vw,26rem)] rounded-2xl border border-border bg-card p-2 shadow-floating ${
            align === 'right' ? 'right-0' : 'left-1/2 -translate-x-1/2'
          }`}
          onMouseLeave={() => setOpen(false)}
        >
          {children}
        </div>
      ) : null}
    </li>
  );
}

export default function Header() {
  const { user } = useSession();
  const { path, navigate } = useRouter();
  const [mobile, setMobile] = useState(false);

  useEffect(() => setMobile(false), [path]);

  return (
    <header className="fixed inset-x-0 top-0 z-50 bg-background">
      <div className="group flex h-9 shrink-0 items-center justify-center gap-1.5 bg-foreground px-4 text-compact text-background transition-opacity hover:opacity-90">
        <span className="opacity-80">New: talking websites — a receptionist on every page.</span>
        <Link to="/ai-website-builder" className="font-medium underline underline-offset-2">
          See how
        </Link>
      </div>
      <div className="mx-auto grid h-14 max-w-[1304px] grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-6 md:grid-cols-[1fr_auto_1fr]">
        <Link to="/" className="-ml-1 flex w-fit max-w-full items-center gap-2.5 rounded-lg px-1 py-1" aria-label="Irie AI home">
          <Logo />
        </Link>

        <nav aria-label="Main" className="relative hidden justify-self-center md:block">
          <ul className="flex items-center gap-2">
            <Menu label="Products" align="left">
              <div className="grid gap-1">
                {PRODUCTS.map((p) => (
                  <Link key={p.id} to={p.to} className="rounded-xl px-3 py-2.5 hover:bg-secondary">
                    <span className="flex items-center gap-2">
                      <span
                        className="size-1.5 shrink-0 rounded-full"
                        style={{ background: p.accent }}
                        aria-hidden="true"
                      />
                      <span className="text-sm font-medium">{p.label}</span>
                    </span>
                    <span className="mt-0.5 block pl-3.5 text-micro text-muted-foreground">{p.blurb}</span>
                  </Link>
                ))}
              </div>
            </Menu>
            <Menu label="Templates">
              <Link to="/templates" className="mb-1 flex items-center justify-between rounded-xl bg-secondary px-3 py-2 hover:bg-muted">
                <span className="text-sm font-medium">All templates</span>
                <span className="text-micro text-muted-foreground">{TEMPLATES.length} live demos</span>
              </Link>
              <div className="grid grid-cols-2 gap-1">
                {TEMPLATES.map((t) => (
                  <Link
                    key={t.id}
                    to={(() => {
                      const demo = SHOWCASE.find((x) => x.templateId === t.id);
                      return demo ? demoHref(demo.id) : '/templates';
                    })()}
                    className="rounded-xl px-3 py-2 hover:bg-secondary"
                  >
                    <span className="flex items-center gap-1.5">
                      <span className="block text-sm font-medium">{t.label}</span>
                      {t.premium ? (
                        <span className="rounded-full bg-secondary px-1.5 py-0.5 text-micro text-muted-foreground">Pro</span>
                      ) : null}
                    </span>
                    <span className="block truncate text-micro text-muted-foreground">{t.tagline}</span>
                  </Link>
                ))}
              </div>
              <div className="mt-1 border-t border-border pt-1">
                {AGENT_TEMPLATES.slice(0, 1).map((a) => (
                  <Link key={a.id} to={`/signup?agent=${a.id}`} className="flex items-center justify-between rounded-xl px-3 py-2 hover:bg-secondary">
                    <span className="text-sm">Agent templates</span>
                    <span className="text-micro text-muted-foreground">{AGENT_TEMPLATES.length} to start from</span>
                  </Link>
                ))}
              </div>
            </Menu>
            <li>
              <Link to="/pricing" className="block rounded-lg px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">
                Pricing
              </Link>
            </li>
          </ul>
        </nav>

        <div className="flex min-h-8 shrink-0 items-center justify-self-end gap-1.5">
          {user ? (
            <>
              <Link
                to="/projects"
                className="hidden h-9 items-center rounded-lg px-3 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground sm:flex"
              >
                Projects
              </Link>
              <button
                type="button"
                onClick={() => navigate('/projects/new')}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                New project
              </button>
              <Link
                to="/settings"
                className="hidden h-9 items-center rounded-lg px-3 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground sm:flex"
              >
                Settings
              </Link>
              <button
                type="button"
                onClick={logout}
                className="hidden size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary sm:flex"
                aria-label="Log out"
                title="Log out"
              >
                <svg width="18" height="18" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">
                  <path d="M120,216a8,8,0,0,1-8,8H48a8,8,0,0,1-8-8V40a8,8,0,0,1,8-8h64a8,8,0,0,1,0,16H56V208h56A8,8,0,0,1,120,216Zm88.5-93.66-40-40a8,8,0,0,0-11.32,11.32L184.69,120H112a8,8,0,0,0,0,16h72.69l-27.51,27.51a8,8,0,1,0,11.32,11.32l40-40A8,8,0,0,0,208.5,122.34Z" />
                </svg>
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="hidden h-9 items-center rounded-lg px-2 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground sm:flex">
                Log in
              </Link>
              <Button as="a" href="/signup" onClick={(e) => { e.preventDefault(); navigate('/signup'); }} size="sm" className="h-9 px-3">
                Start free
              </Button>
            </>
          )}
          <button
            type="button"
            className="shrink-0 rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground md:hidden"
            aria-label="Toggle menu"
            aria-expanded={mobile}
            onClick={() => setMobile((v) => !v)}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" viewBox="0 0 256 256">
              <path d="M228,128a12,12,0,0,1-12,12H40a12,12,0,0,1,0-24H216A12,12,0,0,1,228,128ZM40,76H216a12,12,0,0,0,0-24H40a12,12,0,0,0,0,24ZM216,180H40a12,12,0,0,0,0,24H216a12,12,0,0,0,0-24Z" />
            </svg>
          </button>
        </div>
      </div>
      {mobile ? (
        <div className="border-t border-border bg-background px-4 py-3 md:hidden">
          <div className="grid gap-1">
            {[
              ...PRODUCTS.map((p) => [p.label, p.to]),
              ['Pricing', '/pricing'],
              ['About', '/about'],
              ...(user ? [['Projects', '/projects'], ['New project', '/projects/new']] : [['Log in', '/login'], ['Sign up', '/signup']]),
            ].map(([label, to]) => (
              <Link key={to + label} to={to} className="rounded-lg px-3 py-2 text-sm hover:bg-secondary">
                {label}
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </header>
  );
}
