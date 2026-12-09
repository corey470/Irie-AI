import React, { useState } from 'react';
import { Link } from '../../lib/router.jsx';
import { post } from '../../lib/api.js';
import { Logo } from '../../components/Ui.jsx';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await post('/api/auth/forgot', { email });
      setSent(true);
    } catch (err) {
      setError(err.message || 'Could not send the reset link.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="mx-auto flex w-full max-w-[1304px] items-center justify-between px-6 py-5">
        <Link to="/" aria-label="Irie AI home" className="-ml-1 flex w-fit items-center gap-2.5">
          <Logo />
        </Link>
        <Link to="/login" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
          Log in
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <h1 className="text-3xl font-semibold tracking-tight">Reset your password</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Enter the email on the account. If it exists, a one-time reset link is created and expires
            in an hour.
          </p>
          {sent ? (
            <div className="mt-8 rounded-2xl border border-border bg-card p-5">
              <p className="text-sm font-medium">Check the reset link.</p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                On this self-hosted build the link is written to the server log, not emailed. Open it
                from there — it is the only way in, and it stops working after one use or an hour.
              </p>
              <Link
                to="/login"
                className="mt-4 inline-flex h-9 items-center rounded-lg border border-border px-3 text-sm font-medium hover:bg-secondary"
              >
                Back to log in
              </Link>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-8 space-y-4">
              <label className="flex w-full flex-col gap-1.5">
                <span className="text-compact font-medium text-foreground">Email</span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@studio.com"
                  className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none transition-colors placeholder:text-faint focus:border-border-strong focus-visible:ring-2 focus-visible:ring-ring/25"
                />
              </label>
              {error ? <p className="text-sm text-destructive">{error}</p> : null}
              <button
                type="submit"
                disabled={busy}
                className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
              >
                {busy ? 'Creating the link…' : 'Create a reset link'}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
