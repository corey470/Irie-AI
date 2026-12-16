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
          <p>A free account gets 50 credits, once. Any account can start as many projects as it likes. Publishing a project needs a plan. The prices and limits below are the ones on the <a className="font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground" href="/pricing">pricing page</a>.</p>
          <p><span className="font-medium">Starter.</span> $20 a month, or $16 a month billed yearly ($192 a year). 1 published project, 400 credits a month, limited AI models, and limited integrations.</p>
          <p><span className="font-medium">Plus.</span> $40 a month, or $32 a month billed yearly ($384 a year). 5 published projects, 1,000 credits a month, all AI models, and all integrations.</p>
          <p><span className="font-medium">Pro.</span> $100 a month, or $80 a month billed yearly ($960 a year). Unlimited published projects, 3,000 credits a month, all AI models, and all integrations.</p>
          <p>Starter includes Google Calendar, Google Sheets, Calendly, Cal.com, and HubSpot. Plus and Pro include every integration, and custom connections built for your account.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Credits</h2>
          <p>Credits measure the AI work behind your chats and changes, so bigger jobs use more. Phone calls never use credits. Credits on a paid plan reset on the 1st of each month (UTC). When they&#x27;re used up, you can buy more at 8¢ a credit and 5¢ from 1,000, 50 to 10,000 at a time, as often as you need, or move to a plan with more credits. Otherwise chats and edits wait until the next month. Bought credits are used after your plan&#x27;s credits each month and carry over until used.</p>
          <p>A design build uses credits for the AI work it does, so the credits it used aren&#x27;t given back when it fails or is stopped. A build that runs out of credits partway pauses. Buy more within 3 days and it carries on where it stopped; after that it ends, and the site stays as it was.</p>
          <p>Calls never use these credits: phone calls to a published agent, Talk in the browser, and visitors talking on a website. Those minutes are billed by Retell, in your own Retell account.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Renewals and price changes</h2>
          <p>A subscription is charged when you check out, then again each month or year until you cancel. Cancel anytime in Billing. You keep the plan until the end of the period you already paid for. After that, your agents are paused, not deleted.</p>
          <p>{planChangeNotice}</p>
          <p>We may change a price or retire a plan. We email you and show a notice in the product before we do.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Refunds</h2>
          <p>Subscription fees and bought credits are not refunded, except where the law requires a refund. Cancel anytime in Billing. You keep the plan until the end of the period you already paid for. Time left after you cancel is not refunded.</p>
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
