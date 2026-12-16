import React, { useState } from 'react';
import { Link, useRouter } from '../../lib/router.jsx';
import { post } from '../../lib/api.js';
import { Logo } from '../../components/Ui.jsx';

export default function ResetPassword() {
  const { navigate } = useRouter();
  const [token] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('token') || '');
  React.useEffect(() => { window.history.replaceState(null,'',window.location.pathname); }, []);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (password.length < 8) {
      setError('Use at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('The two passwords do not match.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await post('/api/auth/reset', { token, password });
      navigate('/login');
    } catch (err) {
      setError(err.message || 'Could not reset the password.');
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
          <h1 className="text-3xl font-semibold tracking-tight">Choose a new password</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Resetting your password signs you out on all devices.
          </p>
          {!token ? (
            <div className="mt-8 rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">
              This page needs a reset link.{' '}
              <Link to="/forgot-password" className="text-foreground underline underline-offset-4">
                Request one
              </Link>
              .
            </div>
          ) : (
            <form onSubmit={submit} className="mt-8 space-y-4">
              <label className="flex w-full flex-col gap-1.5">
                <span className="text-compact font-medium text-foreground">New password</span>
                <input
                  type="password"
                  required
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none transition-colors placeholder:text-faint focus:border-border-strong focus-visible:ring-2 focus-visible:ring-ring/25"
                />
              </label>
              <label className="flex w-full flex-col gap-1.5">
                <span className="text-compact font-medium text-foreground">Confirm</span>
                <input
                  type="password"
                  required
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Type it again"
                  className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none transition-colors placeholder:text-faint focus:border-border-strong focus-visible:ring-2 focus-visible:ring-ring/25"
                />
              </label>
              {error ? <p className="text-sm text-destructive">{error}</p> : null}
              <button
                type="submit"
                disabled={busy}
                className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
              >
                {busy ? 'Saving…' : 'Set the new password'}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
