import { supportEmail, supportLink } from '../../lib/support.js';
export default function Privacy() {
  return (
    <article className="px-6 py-24 text-foreground">
      <div className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-3">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Privacy Policy</h1>
          <p className="text-sm text-muted-foreground">Updated December 16, 2026</p>
        </header>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Who we are</h2>
          <p>Irie AI, the app for building AI products and automations, is operated by Irie AI. The products available today are AI receptionists and websites. To ask a question or request deletion, email <a href={supportLink} className="font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground">{supportEmail}</a>.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">What we collect</h2>
          <p>Irie AI stores account profile data, encrypted Retell and integration credentials, agent configuration, build status, and call-tool records needed to operate the AI products you build on your behalf.</p>
          <p>When you connect third-party services (Square, Calendly, HubSpot, Google, and others), we store the credentials required to execute those integrations during live phone calls. Non-secret display metadata (such as account identifiers) may also be stored for your dashboard.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Site visits and activity records</h2>
          <p>To understand how people find and use Irie AI, we count visits to our public pages with a first-party cookie that holds a random visitor ID (no name or email), along with the page and the referring site. We also use Vercel Analytics for aggregate page statistics.</p>
          <p>Inside the product we keep an activity record of what our servers handle for your account — sign-ups, billing changes, agent builds, errors, and the outcome of calls to your agents (such as length and how a call ended, never call audio, transcripts, or caller phone numbers). We use these records to support you, keep agents working, and improve Irie AI. Routine records are deleted after 180 days and error records after a year.</p>
          <p>When you open someone&#x27;s share link, a first-party cookie remembers that link&#x27;s code for 60 days, so the person who shared it can be credited if you sign up. It holds nothing about you. The person who shared it never sees your name or email, only how many of the people they invited signed up and subscribed.</p>
          <p>We do not sell personal information, and we do not share it for advertising. We do not respond to browser Do Not Track signals. The visitor cookie above is how we count visits.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Emails we send</h2>
          <p>We email you about your account: sign-up codes, password resets, billing, and your credits. Now and then we also email product news, such as new features or AI models. Every product email has an unsubscribe link, and unsubscribing never stops the account emails.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Google user data</h2>
          <p>When you choose to sign in with Google or connect Google Sheets, Irie AI accesses Google user data only with your explicit consent and only to power the features you turn on. We describe that access separately below so it is clear how Google data is handled.</p>
          <h3 className="text-base font-semibold">Google Sign-In</h3>
          <p>If you use Google to create or sign in to a Irie AI account, we receive basic profile information such as your name and email address so we can identify your account. We do not use Sign-In access to read your calendar or spreadsheets.</p>
          <h3 className="text-base font-semibold">Google Calendar</h3>
          <p>New appointment booking does not use a Google Calendar connection. It goes through Cal.com, which you link to your own Google Calendar. Irie AI does not ask Google for calendar access for these connections.</p>
          <p>If you connected Google Calendar to Irie AI directly before, that earlier permission still lets your AI receptionist check availability (free/busy times) and create, reschedule, and cancel appointments on the calendars you authorized, until you disconnect it. During a live call, booking results needed to complete the caller&#x27;s request (for example, available times or a confirmed appointment) may be returned to the voice agent so it can speak accurately to the caller.</p>
          <h3 className="text-base font-semibold">Google Sheets</h3>
          <p>If you connect Google Sheets, Irie AI creates a call-log spreadsheet and appends call-summary rows to it (such as date, caller name, phone number, and a short summary). This access covers only spreadsheets Irie AI creates. We do not use it to browse other files in your Google account.</p>
          <h3 className="text-base font-semibold">How we store Google data</h3>
          <p>For connected Google integrations, we store an encrypted OAuth refresh token and destination metadata needed to operate the feature (for example, spreadsheet id, tab name, column mapping, or calendar id). We do not keep a permanent copy of your full calendar history or full spreadsheet contents on Irie AI servers. Tokens and metadata are used on our servers to execute the booking or logging actions you enabled.</p>
          <h3 className="text-base font-semibold">How we share Google data</h3>
          <p>Google user data is used only to provide the user-facing Sheets logging feature, and, for a Google Calendar you connected directly before, appointment booking. We may transmit the minimum data needed for those features through the voice platform that hosts your agent (Retell AI) so the receptionist can complete the caller&#x27;s request. We do not sell Google user data. We do not transfer Google user data to advertising platforms, data brokers, or information resellers, and we do not use it for advertising, credit decisions, or lending.</p>
          <h3 className="text-base font-semibold">Limited Use</h3>
          <p>Irie AI&#x27;s use of information received from Google APIs will adhere to the <a href="https://developers.google.com/terms/api-services-user-data-policy" className="font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground" target="_blank" rel="noreferrer">Google API Services User Data Policy</a>, including the Limited Use requirements.</p>
          <p>We do not use Google user data to train, improve, or create general artificial intelligence or machine learning models. Google user data is used only to provide or improve the prominent user-facing features you enable (call logging via Google Sheets, and appointment booking for a Google Calendar you connected directly before).</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">How we protect your data</h2>
          <p>Secrets are encrypted at rest and are used only on the server to create agents or execute connected integrations. We do not intentionally expose API keys to the browser or client-side JavaScript.</p>
          <p>Irie AI is designed so your finished voice agents live in your own Retell AI account. We facilitate the build and connection process; you retain ownership of the deployed agent and its call data within Retell.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Caller information</h2>
          <p>When callers interact with your agents, call audio and transcripts are processed by Retell AI in your Retell account. The call record Irie AI keeps is the outcome only, such as length and how the call ended. That record does not include the audio, the transcript, or the caller&#x27;s phone number.</p>
          <p>If you turn on call logging, Irie AI receives the call summary and, when Retell provides them, the caller&#x27;s name and phone number, and passes them to the spreadsheet or other destination you connected. We do that to perform the logging you asked for.</p>
          <p>To show you how many people your agents reached and how many called back, Irie AI keeps each call&#x27;s outcome and a scrambled form of the caller&#x27;s number that can&#x27;t be turned back into the number.</p>
          <p>Run only the call workflows you are authorized to operate. Tell callers what the law requires, including a recording notice and a notice that they are speaking with AI where that applies.</p>
          <p>The same applies to visitors who talk to the assistant on an AI talking website Irie AI hosts: their voice conversation runs through Retell AI in the site owner&#x27;s Retell account, and the site tells them calls are recorded. Irie AI does not store their audio or transcripts. To show the site owner how their site is doing, Irie AI counts visits and talk-button calls per site and hour; it sets no cookie for this and keeps nothing about who visited. The business that owns the site is responsible for its visitors&#x27; data.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Children</h2>
          <p>Irie AI is a business product and is not directed at children under 13. We do not knowingly collect personal information from children under 13.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Disconnecting Google and deleting data</h2>
          <p>You can disconnect Google Sheets, or a Google Calendar you connected directly before, from Irie AI in the product, which removes the stored Google credentials we hold for that connection. You can also revoke Irie AI&#x27;s access at any time from your Google Account permissions page (<a href="https://myaccount.google.com/permissions" className="font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground" target="_blank" rel="noreferrer">myaccount.google.com/permissions</a>).</p>
          <p>Account information, agent setup, and builder chats stay while your account is open. To request deletion of your Irie AI account data, email <a href={supportLink} className="font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground">{supportEmail}</a>. We will delete or de-identify account and stored credential data we control, except where we must retain limited records for security, fraud prevention, or legal compliance.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Third-party services</h2>
          <p>Stripe processes subscription payments. To run the builder we send business descriptions and drafts to OpenAI, and pages you ask us to read to Firecrawl. Retell processes live calls in your own Retell account. Square, Cal.com, Google, and the other tools you connect process data when you turn those features on. When Google Sheets is connected, or a Google Calendar you connected directly before, Google user data is handled as described in the Google user data section above and is not used beyond those features. Those providers handle data under their own privacy policies.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Contact</h2>
          <p>Questions about this policy? Email us at <a href={supportLink} className="font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground">{supportEmail}</a> or visit <a className="font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground" href="/">the IRiE AI homepage</a>.</p>
        </section>
      </div>
    </article>
  );
}
