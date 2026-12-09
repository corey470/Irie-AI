import React from 'react';
import { Link } from '../lib/router.jsx';

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-6 py-24 text-center">
      <p className="text-compact text-muted-foreground">404</p>
      <h1 className="mt-3 text-balance text-[clamp(1.75rem,4vw,2.5rem)] font-semibold leading-[1.1] tracking-tight">
        We could not find that page.
      </h1>
      <p className="mt-4 text-body leading-relaxed text-muted-foreground">
        The link may be old, or the page may have moved. Everything still lives in one place.
      </p>
      <div className="mt-8 flex items-center gap-3">
        <Link to="/" className="inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">
          Back home
        </Link>
        <Link to="/projects" className="inline-flex h-10 items-center rounded-lg border border-border px-4 text-sm font-medium text-foreground">
          Your projects
        </Link>
      </div>
    </section>
  );
}
