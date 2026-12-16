# Irie AI launch checks

## Deployment configuration

Use a separate Stripe sandbox, test database and HTTPS origin for staging. Keep the application and review worker on matching revisions. Back up the data volume before a rollout. Run one server process per data volume.

- Configure `IRIE_DATA_KEY` as a runtime-only secret. Follow the [storage guide](PROTECTED_DATA.md) before starting the server, migrating an old volume or restoring a backup. The renderer needs no data key.
- Set `IRIE_PUBLIC_ORIGIN` to the externally reachable HTTPS origin. Account recovery and Checkout return links use this value.
- Configure `RESEND_API_KEY` and `IRIE_RECOVERY_FROM` on the server with a verified sender. Turn off email link tracking for password recovery. The reset token travels in the URL fragment and the database stores its hash.
- Configure a restricted Stripe credential in `STRIPE_SECRET_KEY` and the endpoint secret in `STRIPE_WEBHOOK_SECRET`. Allow reading prices and subscriptions, creating customers and portal sessions, and creating, reading and expiring Checkout sessions. An isolated temporary CLI sandbox can use `IRIE_STRIPE_SANDBOX_KEY`. Keep that variable unset elsewhere. Live operation requires explicit `IRIE_STRIPE_LIVE=1` and a live key.
- Configure the customer portal for the same six prices. Set `STRIPE_PORTAL_CONFIGURATION` to the dedicated portal configuration ID when sharing a sandbox. Without it Stripe uses the account default. Enable subscription updates and cancellation at period end. Verify proration, tax configuration and payment failure behavior in the sandbox. Automatic tax runs for Stripe test credentials only. Leave live collection off pending product and registration review. Disable customer address changes in the portal so the service location cannot change there.
- Add a signed endpoint at `/api/billing/webhook` with Stripe API version `2026-11-18.endive`. Subscribe to `refund.created`, `refund.updated`, `refund.failed`, `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `invoice.paid`, `invoice.payment_failed`, `invoice.payment_action_required` and customer subscription created, updated, paused, resumed and deleted events.
- For U.S. purchases, the server checks the declared address against the state and ZIP. Maintain the Stripe Radar block `:billing_address_country: != 'US' OR is_missing(:billing_address_country:)` for all screened attempts in each environment. This targets the payment billing address. A card's issuing country and a customer's nationality are separate. Recheck coverage on plan changes, renewals and new payment methods. Do not remove this rule while checkout is open.
- Match refunds to the original credit Checkout Session by payment intent. Only unused credits on that order can be reversed. The app rounds down the cumulative refunded fraction to whole credits. Legacy purchases without a matching order record need manual review. Subscription refunds require a separate cancellation or plan change when appropriate.
- Configure a model for public conversation. Use a dedicated test calendar. A live calendar write also needs business approval and the published agent's live-action approval.

| Plan | Monthly USD | Yearly USD | Monthly credits | Published projects |
|---|---:|---:|---:|---:|
| Starter | 20 | 192 | 400 | 1 |
| Plus | 40 | 384 | 1,000 | 5 |
| Pro | 100 | 960 | 3,000 | Unlimited |

Use a recurring USD price ID in each of `STRIPE_PRICE_STARTER_MONTHLY`, `STRIPE_PRICE_STARTER_YEARLY`, `STRIPE_PRICE_PLUS_MONTHLY`, `STRIPE_PRICE_PLUS_YEARLY`, `STRIPE_PRICE_PRO_MONTHLY` and `STRIPE_PRICE_PRO_YEARLY`. The server checks currency, interval and amount. Extra credits use one-time Checkout payments at 8 cents each below 1,000 and 5 cents each at or above 1,000. Orders range from 50 to 10,000 credits.

## Rehearsal

From `app` with Node 22, dependencies installed and Chrome available, run the following commands.

```sh
npm run build
node scripts/check-release-media.mjs
node scripts/check-release-media.mjs dist
node --test --test-concurrency=1 server/*.test.js
node scripts/check-client-templates.mjs
node scripts/check-launch.mjs
node scripts/check-launch.mjs --ollama
```

The last command uses the installed local Gemma 3 4B model. The journey creates a temporary database, binds to loopback, simulates subscription events and intercepts reset email locally. It exercises the same public endpoints as the browser. The template check uses a fictional café and synthetic project photo references. It checks rendered desktop and phone interactions for the café and verifies that approved media survives page editing and export. It does not contact fal.

Check upcoming renewal emails and the lead time in Stripe Billing. The timing applies to the account. Verify actual receipt separately from subscription webhook delivery.

Before a paid launch, complete the hosted checkout and portal from the staging app, test a renewal and cancellation through the signed endpoint, and confirm a real reset email in a controlled inbox. Recheck a private voice conversation, test calendar booking and cancellation, and verify that the reopened slot is available. Check the release media against [the source manifest](MEDIA.md) and verify the support address on the homepage, billing and policy screens. A passing local test does not establish hosted provider readiness.

Provider references include [Stripe subscription events](https://docs.stripe.com/billing/subscriptions/webhooks), [signature verification](https://docs.stripe.com/webhooks/signature), [Resend email delivery](https://resend.com/docs/api-reference/emails/send-email) and [OWASP password recovery guidance](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html).

## Production billing release

Keep the production app on a separate volume. Set `IRIE_LAUNCH_HOLD=1` before deployment. The root serves the opening page. Only the logo, health check and webhook also pass through the hold. Keep hosted provider restrictions and login rate limits enabled with `IRIE_HOSTED_PREVIEW=1`. Never copy test accounts, sessions, keys or Stripe IDs to production.

1. The account owner completes Stripe activation and confirms the payout bank and schedule in the live dashboard. Review currency, fees, tax registrations, pricing disclosures and the refund policy before accepting orders. Automatic tax collection is off.
2. In the live IRiE AI account, create one product per plan with the two recurring, licensed USD prices above. Use the six `STRIPE_PRICE_<PLAN>_<MONTHLY|YEARLY>` settings. Set the explicit `IRIE_STRIPE_ACCOUNT_ID` to the verified live account and `IRIE_PUBLIC_ORIGIN` to the exact HTTPS origin without a trailing slash.
3. Use a dedicated active `STRIPE_PORTAL_CONFIGURATION` with invoice history, payment method updates, cancellation at period end, and price-only changes across those six prices with immediate invoicing for prorations. Return to `/settings#billing` on the production origin. Configure the signed production webhook above with every event in `events` from `app/server/productionBilling.js`, including the three refund events. Save its signing secret in the server's runtime secret store.
4. Store a restricted live runtime key with Prices, Invoices and Subscriptions read, and Customers, Checkout Sessions and Customer Portal write. Leave the sandbox override unset. Use a separate read-only audit credential for the account and webhook checks. Pass `IRIE_BILLING_AUDIT_KEY` and `IRIE_STRIPE_WEBHOOK_ID` to the one-off `node server/checkProductionBilling.js` process only. It performs reads, never creates transactions and exits nonzero on incomplete checks. Revoke the audit credential after the check. A pass does not prove delivery or bank ownership.
5. Keep the hold on when selecting live mode with `IRIE_STRIPE_LIVE=1`. Restart and confirm an unsigned webhook returns 400. Confirm a real signed event in Stripe delivery history, the production domain, email recovery, backup and restore, policies and tax decisions before releasing the hold. Recheck Stripe settings if the address changes. A sandbox proof cannot establish live payment or payout success.
6. For rollback, restore the hold and restart while keeping valid live webhook credentials for outstanding events. Keep the data volume intact. Do not change the staging service or route real events to its endpoint.

## First website trial

On staging, open the homepage in a fresh browser, choose Start free and create an account. Pick a template, enter a business name and at least one service, then build the private preview. Check for 44 credits after the first draft, the correct name and services, editing controls and a saved draft after reopening. The quick path uses the built-in template engine and sample media. The voice, provider and publishing steps are separate.

Inside the app container, run `node server/preview-counts.mjs YYYY-MM-DD` with the first signup date in UTC. The report shows distinct accounts for all signup paths and for Start free. It excludes reserved .invalid test addresses. A build counts a saved website build event. A link counts an existing share link on a non-example site, regardless of whether anyone opened it. A return counts an authenticated workspace project list request at least 24 hours after registration. There is no anonymous visitor count. No customer names or addresses appear in the output.

Keep paid production access held. A free pilot requires a separate explicit release decision. Before accepting payments, confirm the registration belongs to the actual seller and test automatic tax on the intended catalog. A sandbox tax calculation does not enable live tax.
