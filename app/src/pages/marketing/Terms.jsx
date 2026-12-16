import { supportEmail, supportLink, planChangeNotice } from '../../lib/support.js';
export default function Terms() {
  return (
    <article className="px-6 py-24 text-foreground">
      <div className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-3">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Terms of Service</h1>
          <p className="text-sm text-muted-foreground">Updated December 16, 2026</p>
        </header>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Agreement</h2>
          <p>Irie AI is operated by Irie AI. These terms are the agreement between that company and you. Creating an account or using Irie AI means you agree to them, and to the <a className="font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground" href="/usage">usage and refunds</a> page, which is part of this agreement.</p>
          <p>You can sign up from anywhere. You must be at least 18, and you must connect only accounts, phone lines, and businesses you are allowed to use. If you build an agent for a client, you are responsible for that client&#x27;s instructions and for having their permission.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">The service</h2>
          <p>Irie AI is the platform for building AI products, such as AI receptionists and AI talking websites, whose voice agents run in your own Retell AI account. Live calls run there, on your Retell bill. Irie AI does not place those calls on its own phone account.</p>
          <p>Retell, Stripe, and the tools you connect have their own terms. You are responsible for following them. OpenAI and Firecrawl are our vendors for building agents. They are covered by your Irie AI credits, and they do not bill you separately.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Phone calls</h2>
          <p>Your agents talk to real callers. You are responsible for those calls. That includes telling callers when a call is recorded, wherever the law requires everyone on the line to agree. It includes telling callers they are speaking with AI where the law requires it, including when a caller asks and when a licensed profession must say so at the start. It includes getting the consent the law requires before an agent places an outbound call or sends a text.</p>
          <p>An agent can misunderstand a caller, miss a booking, or say something wrong. Test it before it takes live calls.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Acceptable use</h2>
          <p>Do not use an agent for emergency dispatch, including 911. Do not use Irie AI to create, receive, or store patient health information. We do not sign a health-data agreement. Do not use the service for unlawful calls or messages.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Your content</h2>
          <p>You own the business information and agent setup you provide, and you own the agent in your Retell account. You give us permission to store that material and to send it to the vendors the service needs, including Retell, OpenAI, and Firecrawl, and to the tools you connect, only to run Irie AI. We do not use your content or caller information to train general AI models. We own the Irie AI product.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Billing</h2>
          <p>Paid plans are billed through Stripe. A subscription is charged when you check out and renews each month or year until you cancel. {planChangeNotice} You can cancel at any time from Billing. Access continues until the end of the period already paid for, after which your published projects are paused (not deleted) until a plan is active again.</p>
          <p>A free account can build and test agents without a payment method, within its free credits. Subscription fees and bought credits are not refunded, except where the law requires a refund. Plan limits and the rest of the refund rules are on our <a className="font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground" href="/usage">usage and refunds</a> page.</p>
          <p>Pausing works by updating the agent in your Retell AI account: while paused, its instructions are replaced with a short “temporarily unavailable” script and its tools are disabled. Your original configuration is stored by Irie AI and restored when a plan is active again. We may retire or change plans, including free plans, with notice by email and in the dashboard; accounts on a retired plan are paused the same way until they choose an available plan.</p>
        </section>
        <section id="referrals" className="scroll-mt-24 space-y-4">
          <h2 className="text-subtitle font-semibold">Referrals</h2>
          <p>Your account&#x27;s share link earns you credits when someone new signs up through it and pays for a plan, and gives them extra free credits once they confirm their email. Only a person with no Irie AI account before, under any spelling of their address, counts, and only payments of real money for a plan: not free months, deep discounts or payments with a card or payment account already used on your account. Each link has limits on how many people it can bring in.</p>
          <p>Referral credits are for building in Irie AI. They have no cash value and can&#x27;t be sold, transferred or exchanged. When a payment that earned credits is refunded or disputed, the credits it earned are taken back. We may withhold or remove credits earned by spam, fake or duplicate accounts, or other abuse, and we may change or end the program at any time; credits already given stay on your account.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Limits on our liability</h2>
          <p>Irie AI is provided as-is. Voice agents depend on your setup and on third-party platforms. To the fullest extent the law allows, we are not liable for lost profits, lost clients, missed appointments, or other indirect damages. Our total liability for a claim relating to the service is limited to the fees you paid us for Irie AI in the 12 months before the claim. This limit does not apply where the law does not allow it, and it does not limit fees you still owe us.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Websites Irie AI hosts</h2>
          <p>When you publish an AI talking website, Irie AI hosts it for you at a Irie AI address. You are responsible for everything on it: the business details, words, reviews, and images must be accurate and yours (or your client&#x27;s) to use. Do not publish sites that impersonate a business you don&#x27;t represent, mislead visitors, collect payment or login details, or break the law. We may take down any hosted site that breaks these rules, with or without notice. A hosted site is offline while its project is unpublished, paused, or without an active plan, and is removed when you delete its project. You can download a copy of your site at any time.</p>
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
          <p>New York law governs these terms. Disputes will be brought in the state or federal courts in Nassau County, New York, and you and we consent to those courts.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Questions</h2>
          <p>Email <a href={supportLink} className="font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground">{supportEmail}</a>.</p>
        </section>
      </div>
    </article>
  );
}
