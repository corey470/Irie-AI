import { purchaseArea, cancellation } from '../../../shared/checkout.js';
import { planChangeNotice } from '../../lib/support.js';
import { useSession } from '../../lib/session.jsx';
import { useState } from 'react';

export default function Pricing() {
  const { user, ready } = useSession();
  const destination = plan => (user ? '/settings' : '/signup') + '?plan=' + plan + '&interval=' + billing + (user ? '#billing' : '');
  const [billing, setBilling] = useState('monthly');
  function planLink(plan, label) {
    const className = 'inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-center text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40';
    if (!ready) return <button type="button" className={className} disabled aria-busy="true">{label}</button>;
    return <a className={className} href={destination(plan)}>{label}</a>;
  }

  return (
    <section className="px-4 pt-36 pb-24 text-foreground sm:px-6 sm:pt-32">
      <div className="mx-auto max-w-6xl text-center">
        <h1 className="text-display">Pricing</h1>
        <p className="mx-auto mt-3 max-w-md text-body text-muted-foreground">Try 23 templates with 50 free IRiE credits. Publishing and AI generation require a paid plan. Set spending limits and connect your own provider. Provider charges are separate.</p>
        <a className="mt-3 inline-block text-sm font-medium underline underline-offset-4" href={user?'/projects/new?quick=1':'/signup?quick=1'}>{user?'Build a private preview':'Start free without a card'}</a>
        <div role="radiogroup" aria-label="Billing" className="mt-6 inline-flex rounded-lg bg-secondary p-0.5 text-sm">
          <button
            type="button"
            role="radio"
            aria-checked={billing === 'monthly'}
            className={billing === 'monthly' ? 'rounded-sm px-3 py-1.5 transition-colors bg-card text-foreground shadow-raised dark:bg-foreground/10' : 'rounded-sm px-3 py-1.5 transition-colors text-muted-foreground hover:text-foreground'}
            onClick={() => setBilling('monthly')}
          >
            Monthly
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={billing === 'yearly'}
            className={billing === 'yearly' ? 'rounded-sm px-3 py-1.5 transition-colors bg-card text-foreground shadow-raised dark:bg-foreground/10' : 'rounded-sm px-3 py-1.5 transition-colors text-muted-foreground hover:text-foreground'}
            onClick={() => setBilling('yearly')}
          >
            Yearly <span className="text-accent-foreground">· Save 20%</span>
          </button>
        </div>
      </div>
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-3 md:grid-cols-3 md:gap-4 mt-14">
        <section className="flex h-full flex-col rounded-2xl bg-muted px-6 py-8">
          <svg viewBox="0 0 2.4 2.2" preserveAspectRatio="xMinYMax meet" fill="currentColor" stroke="var(--muted)" strokeWidth="1.5" aria-hidden="true" className="h-10 w-11 text-foreground"><rect y="-1" width="1" height="1" rx="0.12" transform="translate(0.3 2.2) rotate(-12)" vectorEffect="non-scaling-stroke"></rect></svg>
          <div className="mt-4 flex items-center gap-2">
            <h2 className="text-sm font-medium">Starter</h2>
          </div>
          <p className="mt-4 text-display font-medium tabular-nums">${billing === 'monthly' ? '20' : '16'}</p>
          <p className="mt-2 text-sm text-muted-foreground">per month</p>
          <p className="text-sm text-muted-foreground">{billing === 'monthly' ? 'Billed monthly' : '$192 billed yearly'}</p>
          <ul className="mt-6 space-y-2.5">
            <li className="flex items-start gap-2 text-sm text-muted-foreground"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="mt-0.5 size-3.5 shrink-0 text-foreground"><path d="M232.49,80.49l-128,128a12,12,0,0,1-17,0l-56-56a12,12,0,1,1,17-17L96,183,215.51,63.51a12,12,0,0,1,17,17Z"></path></svg>1 published project</li>
            <li className="flex items-start gap-2 text-sm text-muted-foreground"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="mt-0.5 size-3.5 shrink-0 text-foreground"><path d="M232.49,80.49l-128,128a12,12,0,0,1-17,0l-56-56a12,12,0,1,1,17-17L96,183,215.51,63.51a12,12,0,0,1,17,17Z"></path></svg>400 credits a month</li>
            <li className="flex items-start gap-2 text-sm text-muted-foreground"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="mt-0.5 size-3.5 shrink-0 text-foreground"><path d="M232.49,80.49l-128,128a12,12,0,0,1-17,0l-56-56a12,12,0,1,1,17-17L96,183,215.51,63.51a12,12,0,0,1,17,17Z"></path></svg>Connect your own AI model</li>
            <li className="flex items-start gap-2 text-sm text-muted-foreground"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="mt-0.5 size-3.5 shrink-0 text-foreground"><path d="M232.49,80.49l-128,128a12,12,0,0,1-17,0l-56-56a12,12,0,1,1,17-17L96,183,215.51,63.51a12,12,0,0,1,17,17Z"></path></svg>Retell and Cal.com connections</li>
          </ul>
          <div className="mt-auto pt-8">
            {planLink('starter', 'Get Starter')}
            <p className="mt-2 text-center text-micro text-muted-foreground">No commitment · Cancel anytime</p>
          </div>
        </section>
        <section className="flex h-full flex-col rounded-2xl bg-muted px-6 py-8">
          <svg viewBox="0 0 2.4 2.2" preserveAspectRatio="xMinYMax meet" fill="currentColor" stroke="var(--muted)" strokeWidth="1.5" aria-hidden="true" className="h-10 w-11 text-foreground"><rect y="-1" width="1" height="1" rx="0.12" transform="translate(0 2.2) rotate(0)" vectorEffect="non-scaling-stroke"></rect><rect y="-1" width="1" height="1" rx="0.12" transform="translate(1.2419218955996678 2.2) rotate(-14)" vectorEffect="non-scaling-stroke"></rect></svg>
          <div className="mt-4 flex items-center gap-2">
            <h2 className="text-sm font-medium">Plus</h2>
          </div>
          <p className="mt-4 text-display font-medium tabular-nums">${billing === 'monthly' ? '40' : '32'}</p>
          <p className="mt-2 text-sm text-muted-foreground">per month</p>
          <p className="text-sm text-muted-foreground">{billing === 'monthly' ? 'Billed monthly' : '$384 billed yearly'}</p>
          <ul className="mt-6 space-y-2.5">
            <li className="flex items-start gap-2 text-sm text-muted-foreground"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="mt-0.5 size-3.5 shrink-0 text-foreground"><path d="M232.49,80.49l-128,128a12,12,0,0,1-17,0l-56-56a12,12,0,1,1,17-17L96,183,215.51,63.51a12,12,0,0,1,17,17Z"></path></svg>5 published projects</li>
            <li className="flex items-start gap-2 text-sm text-muted-foreground"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="mt-0.5 size-3.5 shrink-0 text-foreground"><path d="M232.49,80.49l-128,128a12,12,0,0,1-17,0l-56-56a12,12,0,1,1,17-17L96,183,215.51,63.51a12,12,0,0,1,17,17Z"></path></svg>1,000 credits a month</li>
            <li className="flex items-start gap-2 text-sm text-muted-foreground"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="mt-0.5 size-3.5 shrink-0 text-foreground"><path d="M232.49,80.49l-128,128a12,12,0,0,1-17,0l-56-56a12,12,0,1,1,17-17L96,183,215.51,63.51a12,12,0,0,1,17,17Z"></path></svg>Connect your own AI model</li>
            <li className="flex items-start gap-2 text-sm text-muted-foreground"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="mt-0.5 size-3.5 shrink-0 text-foreground"><path d="M232.49,80.49l-128,128a12,12,0,0,1-17,0l-56-56a12,12,0,1,1,17-17L96,183,215.51,63.51a12,12,0,0,1,17,17Z"></path></svg>Retell and Cal.com connections</li>
          </ul>
          <div className="mt-auto pt-8">
            {planLink('plus', 'Get Plus')}
            <p className="mt-2 text-center text-micro text-muted-foreground">No commitment · Cancel anytime</p>
          </div>
        </section>
        <section className="flex h-full flex-col rounded-2xl bg-muted px-6 py-8">
          <svg viewBox="0 0 2.4 2.2" preserveAspectRatio="xMinYMax meet" fill="currentColor" stroke="var(--muted)" strokeWidth="1.5" aria-hidden="true" className="h-10 w-11 text-foreground"><rect y="-1" width="1" height="1" rx="0.12" transform="translate(0 2.2) rotate(0)" vectorEffect="non-scaling-stroke"></rect><rect y="-1" width="1" height="1" rx="0.12" transform="translate(1.2419218955996678 2.2) rotate(-14)" vectorEffect="non-scaling-stroke"></rect><rect y="-1" width="1" height="1" rx="0.12" transform="translate(0.2 1.2000000000000002) rotate(-8)" vectorEffect="non-scaling-stroke"></rect></svg>
          <div className="mt-4 flex items-center gap-2">
            <h2 className="text-sm font-medium">Pro</h2>
          </div>
          <p className="mt-4 text-display font-medium tabular-nums">${billing === 'monthly' ? '100' : '80'}</p>
          <p className="mt-2 text-sm text-muted-foreground">per month</p>
          <p className="text-sm text-muted-foreground">{billing === 'monthly' ? 'Billed monthly' : '$960 billed yearly'}</p>
          <ul className="mt-6 space-y-2.5">
            <li className="flex items-start gap-2 text-sm text-muted-foreground"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="mt-0.5 size-3.5 shrink-0 text-foreground"><path d="M232.49,80.49l-128,128a12,12,0,0,1-17,0l-56-56a12,12,0,1,1,17-17L96,183,215.51,63.51a12,12,0,0,1,17,17Z"></path></svg>Unlimited published projects</li>
            <li className="flex items-start gap-2 text-sm text-muted-foreground"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="mt-0.5 size-3.5 shrink-0 text-foreground"><path d="M232.49,80.49l-128,128a12,12,0,0,1-17,0l-56-56a12,12,0,1,1,17-17L96,183,215.51,63.51a12,12,0,0,1,17,17Z"></path></svg>3,000 credits a month</li>
            <li className="flex items-start gap-2 text-sm text-muted-foreground"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="mt-0.5 size-3.5 shrink-0 text-foreground"><path d="M232.49,80.49l-128,128a12,12,0,0,1-17,0l-56-56a12,12,0,1,1,17-17L96,183,215.51,63.51a12,12,0,0,1,17,17Z"></path></svg>Connect your own AI model</li>
            <li className="flex items-start gap-2 text-sm text-muted-foreground"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="mt-0.5 size-3.5 shrink-0 text-foreground"><path d="M232.49,80.49l-128,128a12,12,0,0,1-17,0l-56-56a12,12,0,1,1,17-17L96,183,215.51,63.51a12,12,0,0,1,17,17Z"></path></svg>Retell and Cal.com connections</li>
          </ul>
          <div className="mt-auto pt-8">
            {planLink('pro', 'Get Pro')}
            <p className="mt-2 text-center text-micro text-muted-foreground">No commitment · Cancel anytime</p>
          </div>
        </section>
      </div>
      <div className="text-center">
        <p className="mx-auto mt-8 max-w-xl text-sm text-muted-foreground">{purchaseArea} Plans renew automatically each month or year until cancelled. {cancellation} Connected providers may charge separately.</p>
        <p className="mx-auto mt-3 max-w-xl text-xs text-muted-foreground"><a className="text-foreground underline underline-offset-4 hover:text-muted-foreground" href="/usage">Usage limits and refunds</a>. A plan renews each month or year until you cancel in Billing. {planChangeNotice} Paid plans can buy more credits at 8¢ a credit and 5¢ from 1,000 whenever they run out. We’ll email you before changing prices or plans.</p>
      </div>
    </section>
  );
}
