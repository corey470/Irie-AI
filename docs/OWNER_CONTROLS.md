# IRiE AI owner controls

Open [Member management](https://ai.irielaunch.com/admin) and use the owner inbox. Customer credentials cannot open the console. Production alone has the owner mailbox configured.

- **Members** lists real signups. Select **Manage** to see access, credit balance, recent payment evidence, sites, visits and owner actions. The separate **More filters → Test accounts** view includes addresses ending in .invalid.
- **Needs review** combines manual flags and payment problems. A flag only marks an account for review. **Suspend account** signs the member out, blocks sign-in and public sites, and invalidates all preview links. Restoring access requires a new sign-in and fresh links. It preserves drafts. To contain a sharing issue alone, disable sharing.
- **Pause signups** stops new registrations. **Pause builds** stops new website build requests. Existing work can finish. Editing and login remain available. Member restrictions remain in effect after a system pause ends.
- **Paywall** shows what the current release permits. Beta build grants add 10, 25 or 50 local credits. They never call an AI provider. No console action opens checkout, publishing or paid AI during the beta.
- Payment details come from the app's last verified Stripe updates. Up to six recent invoices and six credit purchases appear when recorded. Legacy accounts can lack invoice details. Check Stripe directly for settlement, disputes, refunds or subscription changes.
- **Extend membership** requires a previously paid plan. The owner can add 7, 30 or 90 calendar days of site access from the latest of today, the paid-through date and the current extension. The maximum is 365 days beyond paid access or today. The clock keeps running during beta. Paid access takes priority. Ending an extension preserves paid access. No extension enables paid AI, changes Stripe renewal dates or defers a charge.
- Every change requires a reason. The encrypted account store records the action, owner, target and time. Avoid putting secrets or sensitive information in reasons. **Audit log** shows all saved changes. If the record has changed, refresh and check the log before retrying.

## Release checks

Use the isolated owner browser rehearsal in app/scripts/check-admin.mjs after building the client. It intercepts mail, uses temporary encrypted data and tests access restrictions from a second browser session. Run the owner controls tests in both modes. Never exercise mutation routes on live customers for verification.

A rollback to the analytics-only release ignores owner restrictions. If restrictions are in use, maintain the hold or deploy a forward fix. Keep the encrypted store and audit history intact.
