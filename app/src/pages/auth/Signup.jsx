import { customerWorkspace, freeBeta } from '../../lib/beta.js';
import React, { useEffect, useState } from 'react';
import { Link, useRouter, useQuery } from '../../lib/router.jsx';
import { post } from '../../lib/api.js';
import { projectQuery, operatorEntry } from '../../lib/projectEntry.js';
import { useSession } from '../../lib/session.jsx';
import { campaignForSignup, captureSignupCampaign, clearSignupCampaign } from '../../lib/signupCampaign.js';
import { Logo } from '../../components/Ui.jsx';

export default function Signup() {
  const { navigate } = useRouter();
  const query = useQuery();
  const { refresh } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const entry = projectQuery(query);
  const operator = !freeBeta && query.get('operator') === '1';
  const operatorSource = { source: query.get('source'), business: query.get('business') };
  const operatorDestination = operatorEntry(true, operatorSource);
  const plan = !freeBeta && query.get('plan');
  useEffect(() => { captureSignupCampaign(query); }, [query]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const campaign=campaignForSignup(query);
      await post('/api/auth/signup', { email, password, name, entry:customerWorkspace || query.get('quick')==='1'?'quick':'other',
        ...(campaign ? {campaign} : {}) });
      clearSignupCampaign();
      await refresh();
      if (operator) {
        navigate(operatorDestination);
        return;
      }
      // The customer still confirms any paid plan in Billing.
      if (plan && ['starter', 'plus', 'pro'].includes(plan)) {
        navigate('/settings?plan='+plan+'&interval='+(query.get('interval')==='yearly'?'yearly':'monthly')+'#billing');
        return;
      }
      navigate(`/projects/new${entry}`);
    } catch (err) {
      setError(err.message || 'Could not create your account.');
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
        <Link to={operator ? operatorEntry(null, operatorSource, '/login') : `/login${entry}`} className="text-sm text-muted-foreground transition-colors hover:text-foreground">
          Log in
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <h1 className="text-3xl font-semibold tracking-tight">Create your account</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {customerWorkspace && !operator ? (
              query.get('kind') === 'both'
                ? 'Next, pick a layout and tell us about your business. You can preview your site and rehearse with Mia. No card needed.'
                : 'Build a website draft or set up an agent. You start with 50 credits, and your first template preview uses 6. Practicing with Mia uses no credits. No card needed.'
            ) : operator ? 'Create an operator workspace for your prospects, talking websites, and clients.' : 'Get 50 free credits. Your first template preview uses 6. No card needed. Publishing starts at $20 a month.'}
          </p>
          <form onSubmit={submit} className="mt-8 space-y-4">
            <label className="flex w-full flex-col gap-1.5">
              <span className="text-compact font-medium text-foreground">
                Name <span className="ml-1 text-muted-foreground">· Optional</span>
              </span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                placeholder="Your name"
                className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none transition-colors placeholder:text-faint focus:border-border-strong focus-visible:ring-2 focus-visible:ring-ring/25"
              />
            </label>
            <label className="flex w-full flex-col gap-1.5">
              <span className="text-compact font-medium text-foreground">
                Email <span className="ml-1 text-muted-foreground">· Required</span>
              </span>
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
            <label className="flex w-full flex-col gap-1.5">
              <span className="text-compact font-medium text-foreground">
                Password <span className="ml-1 text-muted-foreground">· At least 8 characters</span>
              </span>
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none transition-colors placeholder:text-faint focus:border-border-strong focus-visible:ring-2 focus-visible:ring-ring/25"
              />
            </label>
            {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              {busy ? 'Creating your account…' : 'Create account'}
            </button>
          </form>
          <p className="mt-6 text-sm text-muted-foreground">
            Already have an account?{' '}
            <Link to={operator ? operatorEntry(null, operatorSource, '/login') : `/login${entry}`} className="font-medium text-foreground underline underline-offset-4">
              Log in
            </Link>
          </p>
          <p className="mt-4 text-micro text-muted-foreground">
            By creating an account you agree to the{' '}
            <Link to="/terms" className="underline underline-offset-2">
              terms
            </Link>{' '}
            and{' '}
            <Link to="/privacy" className="underline underline-offset-2">
              privacy policy
            </Link>
            .
          </p>
        </div>
      </main>
    </div>
  );
}
