import zipcodes from 'zipcodes';
import { serviceStates, checkoutVersion } from '../shared/checkout.js';

const field = (s,limit) => typeof s==='string' && s.length<=limit && !/[\u0000-\u001F\u007F]/.test(s) ? s.trim() : '';
export function serviceAddress(input) {
  if (input?.country !== 'US') return null;
  const state=field(input.state,2).toUpperCase();
  const postal_code=field(input.postal_code,10);
  const line1=field(input.line1,150);
  const city=field(input.city,80);
  if (!serviceStates.includes(state) || !/^\d{5}(-\d{4})?$/.test(postal_code) ||
      zipcodes.lookup(postal_code.slice(0,5))?.state!==state ||
      line1.length<3 || !/\p{L}/u.test(line1) || !/\p{L}/u.test(city)) return null;
  return {country:'US',state,postal_code,line1,city};
}

export function acceptedOrder(body,amount) {
  return body?.policy===checkoutVersion && body.confirmLocation===true &&
    body.consent===true && body.amount===amount && serviceAddress(body.address);
}

// Stripe gives saved shipping addresses precedence. This is a digital service.
export function eligibleCustomer(customer,userId) {
  return !customer.deleted && !customer.shipping && customer.metadata?.irieUser===userId &&
    Boolean(serviceAddress(customer.address));
}

export function sandboxTax(env) {
  return env.IRIE_STRIPE_LIVE!=='1' && /^(sk|rk)_test_/.test(env.IRIE_STRIPE_SANDBOX_KEY || env.STRIPE_SECRET_KEY);
}
