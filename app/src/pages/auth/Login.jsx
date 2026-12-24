import { miaInboxPath, validMiaRequestId } from '../../../shared/miaInbox.js';
import React, { useState } from 'react';
import { Link, useQuery, useRouter } from '../../lib/router.jsx';
import { post } from '../../lib/api.js';
import { GETDESIGN_SETUP_PATH, miaCallHistoryPath, projectPath, projectQuery, operatorEntry } from '../../lib/projectEntry.js';
import { useSession } from '../../lib/session.jsx';
import { clearSignupCampaign } from '../../lib/signupCampaign.js';
import { Logo } from '../../components/Ui.jsx';

export default function Login() {
  const { navigate } = useRouter();
  const { refresh } = useSession();
  const query = useQuery();
  const entry = projectQuery(query);
  const operator = query.get('operator') === '1';
  const operatorSource = { source: query.get('source'), business: query.get('business') };
  const operatorDestination = operatorEntry(true, operatorSource);
  const miaPreview = query.get('preview');
  const draft = query.get('draft');
  const mia = query.get('mia');
  const getDesign = query.get('getdesign');
  const project = query.get('project');
  const projectView = query.get('view');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await post('/api/auth/login', { email, password });
      clearSignupCampaign();
      await refresh();
      if (operator) {
        navigate(operatorDestination);
        return;
      }
      if (query.get('history') === '1') {
        const business = query.get('business');
        navigate(miaCallHistoryPath(/^prj_[\w-]{12}$/.test(business || '') ? business : null));
        return;
      }
      if (mia && /^prj_[A-Za-z0-9_-]{12}$/.test(mia)) {
        navigate(`/mia/private/${mia}`);
        return;
      }
      if (getDesign === 'new' || (getDesign && /^prj_[A-Za-z0-9_-]{12}$/.test(getDesign))) {
        navigate(getDesign === 'new' ? GETDESIGN_SETUP_PATH : projectPath({ id: getDesign, getDesign: true }));
        return;
      }
      if (draft && /^prj_[A-Za-z0-9_-]{12}$/.test(draft)) {
        navigate(`/draft/${draft}${projectView === 'private-demo' ? '?view=private-demo' : ''}`);
        return;
      }
      if (project && /^prj_[\w-]{12}$/.test(project)) {
        const request = query.get('request');
        if (projectView === 'agent' && validMiaRequestId(request)) {
          navigate(miaInboxPath(project,request));
          return;
        }
        const view = projectView === 'agent' || projectView === 'preview' ? '?view=' + projectView : '';
        navigate(projectPath({ id:project }) + view);
        return;
      }
      navigate(miaPreview === 'mia-calendar' ? '/irie-transportation-mia?calendar=1' : miaPreview === 'mia' ? '/irie-transportation-mia' : entry ? `/projects/new${entry}` : '/projects');
    } catch (err) {
      setError(err.message || 'Could not sign in.');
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
        <Link to={operator ? operatorEntry(null, operatorSource) : `/signup${entry}`} className="text-sm text-muted-foreground transition-colors hover:text-foreground">
          Create an account
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <h1 className="text-3xl font-semibold tracking-tight">Log in</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {operator ? 'Open your prospects, talking websites, and clients.' : 'Pick up where you left off. Every project you build lives in one list.'}
          </p>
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
            <label className="flex w-full flex-col gap-1.5">
              <span className="text-compact font-medium text-foreground">Password</span>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none transition-colors placeholder:text-faint focus:border-border-strong focus-visible:ring-2 focus-visible:ring-ring/25"
              />
            </label>
            <p className="-mt-1 text-right text-xs">
              <Link to="/forgot-password" className="text-muted-foreground underline underline-offset-4 hover:text-foreground">
                Forgot your password?
              </Link>
            </p>
            {error ? <p className="text-sm text-destructive">{error}</p> : null}
            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              {busy ? 'Signing in…' : 'Log in'}
            </button>
          </form>
          <p className="mt-6 text-sm text-muted-foreground">
            New here?{' '}
            <Link to={operator ? operatorEntry(null, operatorSource) : `/signup${entry}`} className="font-medium text-foreground underline underline-offset-4">
              Create an account
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
