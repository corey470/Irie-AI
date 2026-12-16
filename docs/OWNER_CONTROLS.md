# IRiE AI owner controls

Open [Member management](https://ai.irielaunch.com/admin) and use the owner inbox. Customer credentials cannot open the console. Production alone has the owner mailbox configured.

- **Members** lists real signups. Select **Manage** to see access, credit balance, recent payment evidence, sites, visits and owner actions. The separate **More filters → Test accounts** view includes addresses ending in .invalid.
- **Needs review** combines manual flags and payment problems. A flag only marks an account for review. **Suspend account** signs the member out, blocks sign-in and public sites, and invalidates all preview links. Restoring access requires a new sign-in and fresh links. It preserves drafts. To contain a sharing issue alone, disable sharing.
- **Pause signups** stops new registrations. **Pause builds** stops new website build requests. Existing work can finish. Editing and login remain available. Member restrictions remain in effect after a system pause ends.
- **Paywall** shows what the current release permits. Beta build grants add 10, 25 or 50 local credits. They never call an AI provider. No console action opens checkout, publishing or paid AI during the beta.
- Payment details come from the app's last verified Stripe updates. Up to six recent invoices and six credit purchases appear when recorded. Legacy accounts can lack invoice details. Check Stripe directly for settlement, disputes and older payments.
- **Extend membership** requires a previously paid plan. The owner can add 7, 30 or 90 calendar days of site access from the latest of today, the paid-through date and the current extension. The maximum is 365 days beyond paid access or today. The clock keeps running during beta. Paid access takes priority. Ending an extension preserves paid access. No extension enables paid AI, changes Stripe renewal dates or defers a charge.
- Every change requires a reason. The encrypted account store records the action, owner, target and time. Avoid putting secrets or sensitive information in reasons. **Audit log** shows all saved changes. If the record has changed, refresh and check the log before retrying.

## Stripe controls

From **Members → Manage → Stripe controls**, choose **Review Stripe payments**. Check the customer, payment type, UTC date, mode and remaining balance. Each change requires a reason, a review and a second confirmation. The audit log records the result. A refund never cancels a subscription. Cancellation never refunds the payment.

- **Refund** accepts a full or partial USD amount. The server matches recent customer charges to the linked subscription’s ten most recent paid invoices or to verified credit purchases. The search covers the most recent 25 charges and 25 Checkout sessions. Disputed payments and unsupported payment arrangements stay outside these controls.
- **Cancel at renewal** preserves the remainder of the term. **Restore renewal** reverses that scheduled cancellation before it takes effect. **Cancel immediately** ends the subscription without a final invoice or prorated credit. Independent owner access grants remain.
- **Change billing date** moves a current paid automatic renewal 1–90 days later at the same UTC time. It uses a Stripe trial with no proration. Stripe must preview a zero-cost change. Extra days preserve site access. They do not extend paid AI eligibility. Earlier charges, existing trials, pending updates and subscription schedules are excluded.
- If a request times out, refresh before attempting another change. Signed Stripe refund events can resolve an uncertain refund. Fresh provider state can resolve an uncertain subscription update. If a result remains unknown, review the Stripe request and the protected audit entry before any further write. Never retry a refund blindly.

### Runtime requirements

Owner writes default to locked. Free beta and launch hold each block them independently. The dedicated runtime settings are IRIE_OWNER_STRIPE_MODE, IRIE_OWNER_STRIPE_ACCOUNT and IRIE_OWNER_STRIPE_KEY. Keep keys out of client builds, logs and source. Never install a CLI login credential on a server.

For sandbox testing, use sandbox mode, the dedicated Irie AI sandbox account and a matching restricted test key in an isolated non-beta instance. Preserve the existing owner mailbox and origin protections. Use an independent store, test catalog and signed test webhooks. The owner key needs access to read the account, customers, charges, invoices and Checkout sessions, preview invoices, update and cancel subscriptions, and create refunds. Checkout credentials alone do not enable these actions.

Production activation requires a separate decision. The live path requires a matching account pin, a dedicated restricted live credential, explicit owner mode and removal of both holds. Keep it disabled during free beta. Never use a real customer for a rehearsal.

## Release checks

Use the isolated owner browser rehearsal in app/scripts/check-admin.mjs after building the client. It intercepts mail, uses temporary encrypted data and tests access restrictions from a second browser session. Run the owner controls tests in both modes. Never exercise mutation routes on live customers for verification.

A rollback to the analytics-only release ignores owner restrictions. If restrictions are in use, maintain the hold or deploy a forward fix. Keep the encrypted store and audit history intact.
