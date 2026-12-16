import Stripe from 'stripe';
import {liveClient, productionIssues, verifyAccount, verifyCatalog} from './productionBilling.js';

const env=process.env;
const issues=productionIssues(env);
if (!/^we_\w+$/.test(env.IRIE_STRIPE_WEBHOOK_ID)) issues.push('Webhook ID');
if (!/^rk_live_\w+$/.test(env.IRIE_BILLING_AUDIT_KEY) || env.IRIE_BILLING_AUDIT_KEY===env.STRIPE_SECRET_KEY)
  issues.push('Separate read-only audit credential');
if (issues.length) {
  console.error('Missing or invalid configuration:',issues.join(', '));
  process.exitCode=1;
} else {
  let phase='Account, payment and payout capabilities, webhook';
  try {
    await verifyAccount(new Stripe(env.IRIE_BILLING_AUDIT_KEY,{timeout:10000,maxNetworkRetries:1}),env);
    phase='Prices and portal';
    await verifyCatalog(liveClient(env),env);
    console.log('Live account, charge and payout capabilities, event configuration and catalog passed.');
    console.log('Review the payout destination and schedule in Stripe. Verify signed delivery before opening checkout.');
  } catch {
    // The SDK can include identifying details and credentials in error messages.
    console.error(phase+' check failed. Check resource settings and API read permissions.');
    process.exitCode=1;
  }
}
