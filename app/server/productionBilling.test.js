import test from 'node:test';
import assert from 'node:assert/strict';
import Stripe from 'stripe';
import {events,priceSlots,productionIssues,verifyAccount,verifyCatalog} from './productionBilling.js';

function fixture() {
  const env={IRIE_PUBLIC_ORIGIN:'https://billing.example.org',IRIE_STRIPE_ACCOUNT_ID:'acct_fixture',
    STRIPE_SECRET_KEY:['rk','live','fixture'].join('_'),STRIPE_WEBHOOK_SECRET:'whsec_fixture',
    STRIPE_PORTAL_CONFIGURATION:'bpc_fixture',IRIE_STRIPE_WEBHOOK_ID:'we_fixture'};
  const prices=priceSlots.map(slot=>({
    id:env[slot.name]='price_'+slot.name,active:true,livemode:true,currency:'usd',product:slot.plan,
    unit_amount:slot.amount,recurring:{interval:slot.interval,interval_count:1,usage_type:'licensed'},
  }));
  const products=['starter','plus','pro'].map(product=>({product,prices:prices.filter(p=>p.product===product).map(p=>p.id)}));
  const portal={id:env.STRIPE_PORTAL_CONFIGURATION,livemode:true,active:true,
    default_return_url:env.IRIE_PUBLIC_ORIGIN+'/settings#billing',features:{
      subscription_update:{products,enabled:true,default_allowed_updates:['price'],proration_behavior:'always_invoice'},
      subscription_cancel:{enabled:true,mode:'at_period_end'},invoice_history:{enabled:true},payment_method_update:{enabled:true},
    }};
  const account={id:env.IRIE_STRIPE_ACCOUNT_ID,details_submitted:true,charges_enabled:true,payouts_enabled:true};
  const hook={livemode:true,status:'enabled',api_version:Stripe.API_VERSION,enabled_events:[...events],
    url:env.IRIE_PUBLIC_ORIGIN+'/api/billing/webhook'};
  const client={accounts:{retrieve:async()=>account},webhookEndpoints:{retrieve:async()=>hook},
    prices:{retrieve:async id=>prices.find(p=>p.id===id)},billingPortal:{configurations:{retrieve:async()=>portal}}};
  return {client,env,account,hook,portal,prices,products};
}

test('live billing cannot use staging, duplicate prices, sandbox overrides or a missing portal',()=>{
  const {env}=fixture();
  assert.deepEqual(productionIssues(env),[]);
  for(const invalid of [{IRIE_PUBLIC_ORIGIN:'https://stage-irie-ai.coreysteward.com'},
    {IRIE_PUBLIC_ORIGIN:'https://billing.example.org/path'},{STRIPE_SECRET_KEY:'test'},
    {IRIE_STRIPE_SANDBOX_KEY:'override'},{IRIE_STRIPE_ACCOUNT_ID:''},{STRIPE_WEBHOOK_SECRET:''},
    {STRIPE_PORTAL_CONFIGURATION:''},{STRIPE_PRICE_PRO_MONTHLY:env.STRIPE_PRICE_PLUS_YEARLY}])
    assert.ok(productionIssues({...env,...invalid}).length);
});

test('all six live prices must match the exact three portal products and approved amounts',async()=>{
  const {env,client}=fixture();
  await verifyCatalog(client,env);
  for(const mutate of [x=>x.prices[0].unit_amount++,x=>x.prices[5].livemode=false,
    x=>x.prices[1].recurring.interval='month',x=>x.prices[2].active=false,
    x=>x.portal.default_return_url='https://stage-irie-ai.coreysteward.com/settings#billing',
    x=>x.portal.features.customer_update={enabled:true,allowed_updates:['address']},
    x=>x.portal.features.subscription_cancel.mode='immediately',x=>x.products[1].prices.pop(),
    x=>x.products[2]=x.products[1],x=>x.products[0].prices[1]=x.products[0].prices[0]]) {
    const x=fixture();mutate(x);
    await assert.rejects(verifyCatalog(x.client,x.env));
  }
});

test('preflight rejects the wrong account, blocked payments, incomplete payouts and incomplete webhooks',async()=>{
  const {env,client}=fixture();
  await verifyAccount(client,env);
  for(const mutate of [x=>x.account.id='other',x=>x.account.details_submitted=false,x=>x.account.charges_enabled=false,
    x=>x.account.payouts_enabled=false,x=>x.account.requirements={currently_due:['verification']},
    x=>x.hook.status='disabled',x=>x.hook.enabled_events.pop(),x=>x.hook.livemode=false,
    x=>x.hook.url+='-other',x=>x.hook.api_version='old']){
    const x=fixture();mutate(x);
    await assert.rejects(verifyAccount(x.client,x.env));
  }
});
