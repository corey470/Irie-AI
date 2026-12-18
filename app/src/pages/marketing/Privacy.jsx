import { freeBeta } from '../../lib/beta.js';
import { supportEmail, supportLink } from '../../lib/support.js';

function Contact() {
  return <a href={supportLink} className="font-medium underline underline-offset-4">{supportEmail}</a>;
}

export default function Privacy() {
  return (
    <article className="px-6 py-24 text-foreground">
      <div className="mx-auto max-w-3xl space-y-8 leading-relaxed">
        <header className="space-y-3">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Privacy Policy</h1>
          <p className="text-sm text-muted-foreground">Updated December 18, 2026</p>
          <p>Corey Steward, an individual based in Florida, operates IRiE AI. This policy covers the hosted IRiE AI builder, the websites we host and conversations with Mia. If you use Mia on a business’s website, that business chooses what to ask and which services receive your information. Contact the business about its use of your information or email us at <Contact />.</p>
        </header>
        {freeBeta && <p className="rounded-xl border border-border p-4">You can share website drafts. If you include an agent demo, anyone with the link can see the agent and business details shown when you create it. We save agent settings, business details and any sample messages you choose to save to a private project log. Test bookings use a separate sample calendar. Billing, publishing, live agents and paid AI are paused. Sections about those features apply only if you choose them when available.</p>}
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Your account and browser</h2>
          <p>We store your name, email, salted password hash, preferences, sign-in sessions, subscription status and credit activity. We use these records to provide access, apply plan limits and answer support requests. The owner can see your name and email alongside your signup date and entry path, completed website builds, draft and preview link counts, the number of days you used the workspace, your latest visit and your first return at least 24 hours after signup. We use that activity to understand where people stop and improve the beta.</p>
          <p>We use a sign-in cookie for up to 30 days. Signing out ends that session. Resetting your password ends all sessions. We use IP addresses to limit repeated sign-in, signup and reset attempts. Our hosting services process network addresses and request details to serve and protect the app.</p>
          <p>Your browser can remember the theme, sidebar, project setup and whether you dismissed a prompt. If you open an IRiE AI invitation link, we remember its campaign in that tab and record it at signup to measure signups and first builds from the invitation. Clearing site data removes browser preferences and signs you out on that browser.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Projects and AI providers</h2>
          <p>We save builder chats, business and prospect details, notes, source links, uploads, designs, edits, assistant settings and build results. When you import a website we request its pages and use the content to prepare a draft. Design reviews can create screenshots, reports and copies of site code.</p>
          <p>Depending on your choices, we send prompts, relevant project content, images, screenshots or chat messages to OpenAI, Anthropic, OpenRouter or fal for generation and review. For fal, we send generation inputs for a price estimate first. We store your limits, request counts and reserved estimates with your account. A routing service may pass the request to the model provider. Connected services may charge your account separately and apply their own data policies.</p>
          <p>We don’t use your content or caller information to train general AI models. We don’t sell personal information or share it for advertising.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Mia, voice and appointments</h2>
          <p>When you chat with Mia, the business’s chosen model can receive your messages, relevant conversation history and scheduling results. Voice features may use your browser’s speech services or send text to ElevenLabs. For Retell calls, Retell AI processes audio and conversation data through the business’s Retell account. For Mia web calls we ask Retell to store basic call details only. For separate phone calls, the business’s Retell settings and provider policies govern any recordings it keeps.</p>
          <p>We retrieve call history from Retell for the business dashboard. IRiE AI handles call identifiers, booking status and details needed to complete requests. On eligible private practice calls, you can choose to save a text transcript. We keep up to 20 per project, including request excerpts and any test booking result. They leave the history after seven days. We check for expired transcripts at startup and hourly while the app runs. Downloaded copies remain with whoever saved them.</p>
          <p>If you leave a message with Mia, she reads it back and asks for your confirmation. When you confirm, IRiE AI saves your name, message, the time and any callback details you provided in the business’s private project inbox. The project owner can delete saved messages from the inbox. Recovery backups retain deleted records until those copies rotate out.</p>
          <p>For live bookings, Cal.com receives the event, time, time zone and contact information you provide, such as your name, email and phone number. Cal.com may sync bookings to a calendar the business connected there. Practice bookings use a separate test calendar and can leave test records in IRiE AI.</p>
          <p>Business owners should explain how they use AI and obtain any necessary permission before collecting caller information. Avoid sharing passwords, payment details or health information with Mia.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Who can see a site</h2>
          <p>Published pages are public. Anyone with a share link can open the preview while the link is active. Operator prospect links expire after seven days and can be revoked sooner. People can copy shared material. Generated media may also be available to anyone with its file URL.</p>
          <p>Uploaded websites, embedded content and external links may contact other services. Each destination has its own practices. Check your pages and files before sharing them.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Payments, email and support</h2>
          <p>We send your email and billing and service address to Stripe to check purchase eligibility, calculate applicable tax and manage payments. Stripe collects your card details and sends subscription reminders to your account email. We keep your state, the price, your selection, the checkout terms version and when you accepted it, along with payment identifiers and status. We use these records to manage access, resolve billing questions and meet recordkeeping obligations.</p>
          <p>Resend delivers password resets and handles support mail, including your address and what you send us. A reset link expires after one hour and works once. We store a hash of the reset token.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">How we store data</h2>
          <p>We encrypt saved provider keys, the account and project database, Mia settings and test calendar records at rest. The server decrypts them to run the service. We keep the encryption key outside the data volume. This protection does not extend to separate website files, generated media, design review files or copies you export. Enter credentials only in connection settings.</p>
          <p>We keep account and project records while you use the service. Some files can remain after a project is removed. We keep encrypted recovery backups on the server and on a separate device. Backups rotate through recent, daily and weekly copies, including up to eight weekly snapshots. Deleted records can remain in older copies until they rotate out.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Your choices</h2>
          <p>Use connection settings to remove saved provider keys. Revoke the key with the provider to stop other copies from working. Removing a connection does not cancel independent services or erase data already sent to them.</p>
          <p>For access, corrections or deletion, contact <Contact />. We may need to verify your request. We will delete or de-identify account data and saved credentials we control, except for records needed for security, fraud prevention or legal obligations.</p>
          <p>IRiE AI is a business service. We do not knowingly collect personal information from children under 13.</p>
        </section>
      </div>
    </article>
  );
}
