import { purchaseArea, cancellation } from '../../../shared/checkout.js';
import { supportEmail, supportLink, planChangeNotice } from '../../lib/support.js';
export default function Usage() {
  return (
    <article className="px-6 py-24 text-foreground">
      <div className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-3">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Usage and refunds</h1>
          <p className="text-sm text-muted-foreground">Updated December 16, 2026</p>
        </header>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Plans</h2>
          <p>{purchaseArea}</p>
          <p>A free account gets 50 credits, once. Any account can start as many projects as it likes. Publishing and AI generation require an active paid plan. The prices and limits below are the ones on the <a className="font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground" href="/pricing">pricing page</a>.</p>
          <p><span className="font-medium">Starter.</span> $20 a month, or $16 a month billed yearly ($192 a year). 1 published project, 400 credits a month.</p>
          <p><span className="font-medium">Plus.</span> $40 a month, or $32 a month billed yearly ($384 a year). 5 published projects, 1,000 credits a month.</p>
          <p><span className="font-medium">Pro.</span> $100 a month, or $80 a month billed yearly ($960 a year). Unlimited published projects, 3,000 credits a month.</p>
          <h2 className="text-subtitle font-semibold">AI limits</h2>
          <p>AI starts off. Set limits in Settings. Starter allows up to 10 requests a day and 100 a month, Plus 30 and 300, Pro 90 and 900. Reviews, retries and Mia chat can use multiple requests. Each attempt counts, even if it times out. Limits reset on UTC days and calendar months. Credit packs do not increase them.</p>
          <p>For fal, the maximum estimated spend per request and per month is $1 and $5 on Starter, $3 and $15 on Plus, $5 and $40 on Pro. We reserve the higher of the complete subtotal and total, rounded up to at least one cent. Missing or partial estimates block generation. Actual charges may differ. Other models have request limits only.</p>
          <p>Connect your own accounts for AI models, media, Retell voice calls or Cal.com scheduling. Your providers determine model access and may charge separately.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Credits</h2>
          <p>IRiE credits cover builds and changes, including template previews. They do not pay provider invoices. Phone calls never use credits. Only the included plan allowance resets on the first day of each month (UTC), even on an annual plan. With an active paid plan, you can make a one-time purchase of extra credits at 8¢ a credit and 5¢ from 1,000, 50 to 10,000 at a time, as often as you need, or move to a plan with more credits. When your balance runs out, builds that require credits pause. You can still edit text and photos. Bought credits are used after your plan&#x27;s credits each month and carry over until used.</p>
          <p>Check your balance and usage after a build. If a provider has already started processing a request, stopping the build may still leave a charge on that provider’s account.</p>
          <p>Your Retell account covers Retell calls. Browser conversations can also use your model or speech provider.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Renewals and price changes</h2>
          <p>A subscription is charged when you check out, then again each month or year until you cancel. {cancellation} After that, plan-based publishing access ends. Manage agents and numbers separately in Retell.</p>
          <p>{planChangeNotice}</p>
          <p>We may change a price or retire a plan. We email you and show a notice in the product before we do.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Refunds</h2>
          <p>We correct billing errors and provide any refunds required by law. Otherwise, subscription fees and credit purchases are final. Cancelling stops future renewals. A refund alone does not cancel your subscription. We do not prorate refunds for unused time.</p>
          <p>We use plan credits first, then purchased packs in order. If we refund a pack, we remove its unused credits. For a partial refund, we remove the corresponding share of whole credits, up to the unused balance of that pack.</p>
          <p>If a charge went through by mistake, for example a renewal after you cancelled, email <a href={supportLink} className="font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground">{supportEmail}</a>. We review billing mistakes.</p>
          <p>Retell and the other services you connect bill you on their own. An Irie AI refund does not cover those charges.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Questions</h2>
          <p>Email us at <a href={supportLink} className="font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground">{supportEmail}</a>. The same rules sit in our <a className="font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground" href="/terms">terms</a>.</p>
        </section>
      </div>
    </article>
  );
}
