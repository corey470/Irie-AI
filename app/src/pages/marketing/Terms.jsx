import { freeBeta } from '../../lib/beta.js';
import { purchaseArea, cancellation } from '../../../shared/checkout.js';
import { supportEmail, supportLink, planChangeNotice } from '../../lib/support.js';
export default function Terms() {
  return (
    <article className="px-6 py-24 text-foreground">
      <div className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-3">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Terms of Service</h1>
          <p className="text-sm text-muted-foreground">Updated December 16, 2026</p>
        </header>
        {freeBeta && <p className="rounded-xl border border-border p-4">You can share website drafts. If you include an agent demo, anyone with the link can see the agent and business details shown when you create it. We store saved agent settings and business details. Rehearsal messages stay in the page. Test bookings use a separate sample calendar. Billing, publishing, live agents and paid AI are paused. Sections about those features apply only if you choose them when available.</p>}
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Agreement</h2>
          <p>Corey Steward, an individual based in Florida, operates IRiE AI. These terms govern your agreement with Corey Steward. Creating an account or using Irie AI means you agree to them, and to the <a className="font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground" href="/usage">usage and refunds</a> page, which is part of this agreement.</p>
          <p>{purchaseArea} You must be at least 18, and you must connect only accounts, phone lines, and businesses you are allowed to use. If you build an agent for a client, you are responsible for that client&#x27;s instructions and for having their permission.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">The service</h2>
          <p>Irie AI is the platform for building AI products, such as AI receptionists and AI talking websites, whose voice agents run in your own Retell AI account. Live calls run there, on your Retell bill. Irie AI does not place those calls on its own phone account.</p>
          <p>Retell, Stripe, and the tools you connect have their own terms. You are responsible for following them. Your model, media, calendar and voice providers may bill you separately for their services.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Phone calls</h2>
          <p>Tell callers they are speaking with an AI assistant. Before recording or retaining transcripts, explain what you will keep and obtain all required permissions from everyone on the call. Offer a way to decline. Get the required consent before making outbound calls or sending texts.</p>
          <p>An agent can misunderstand a caller, miss a booking, or say something wrong. Test it before it takes live calls.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Acceptable use</h2>
          <p>Do not use an agent for emergency dispatch, including 911. Do not use Irie AI to create, receive, or store patient health information. We do not sign a health-data agreement. Do not use the service for unlawful calls or messages.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Your content</h2>
          <p>You own the business information and agent setup you provide, and you own the agent in your Retell account. You give us permission to store that material and to send it to the vendors the service needs, including Retell and the model providers you choose, and to the tools you connect, only to run Irie AI. We do not use your content or caller information to train general AI models. We own the Irie AI product.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Billing</h2>
          <p>Paid plans are billed through Stripe. A subscription is charged when you check out and renews each month or year until you cancel. {planChangeNotice} {cancellation} After that, your published projects go offline. We keep your drafts. You may need to publish them again when you restart a plan.</p>
          <p>A free account includes 50 credits once. AI generation requires an active paid plan, spending limits and a connected provider. You pay your provider separately. Estimates do not guarantee the final charge. Extra credit purchases require an active paid plan and do not renew. Subscription fees and bought credits are not refunded, except for billing errors or where the law requires a refund. Plan limits and the rest of the refund rules are on our <a className="font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground" href="/usage">usage and refunds</a> page.</p>
          <p>When your plan ends, check your Retell dashboard. Agents and numbers in that account can remain active and incur charges until you disable them there. We may retire or change plans, including free plans, with notice by email and in the dashboard. If your plan retires, you can choose a new plan before publishing again.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Limits on our liability</h2>
          <p>Irie AI is provided as-is. Voice agents depend on your setup and on third-party platforms. To the fullest extent the law allows, we are not liable for lost profits, lost clients, missed appointments, or other indirect damages. Our total liability for a claim relating to the service is limited to the fees you paid us for Irie AI in the 12 months before the claim. This limit does not apply where the law does not allow it, and it does not limit fees you still owe us.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Websites Irie AI hosts</h2>
          <p>When you publish an AI talking website, Irie AI hosts it for you at an Irie AI address. You are responsible for everything on it: the business details, words, reviews, and images must be accurate and yours (or your client&#x27;s) to use. Do not publish sites that impersonate a business you don&#x27;t represent, mislead visitors, collect payment or login details, or break the law. We may take down any hosted site that breaks these rules, with or without notice. A hosted site is offline while its project is unpublished, paused, or without an active plan, and is removed when you delete its project. You can download a copy of your site at any time.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Claims from your agents</h2>
          <p>If a claim is brought against us because of your agent, your callers, a client you serve, an account you connect, or a law you were responsible for following, you will cover the resulting losses and reasonable legal costs.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Stopping an account</h2>
          <p>You can cancel a paid plan as described under Billing. We can suspend or close an account that breaks these terms, creates a legal or security risk, or that a connected vendor requires us to stop. Fees already owed are still owed.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Changes</h2>
          <p>We may update these terms. The date at the top will change when we do. If a change affects what you pay, the notice rules on the usage and refunds page apply.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Disputes</h2>
          <p>Florida law governs these terms, subject to any mandatory protections that apply where you live. Nothing here limits rights you cannot waive under applicable law.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Questions</h2>
          <p>Email <a href={supportLink} className="font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground">{supportEmail}</a>.</p>
        </section>
      </div>
    </article>
  );
}
