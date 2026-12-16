import test from 'node:test';
import assert from 'node:assert/strict';
import { serviceAddress, eligibleCustomer, acceptedOrder, sandboxTax } from './usCheckout.js';
import { checkoutVersion, serviceStates } from '../shared/checkout.js';

const address={line1:'400 S Orange Ave',city:'Orlando',country:'US',state:'FL',postal_code:'32801'};
const order={address,policy:checkoutVersion,confirmLocation:true,consent:true,amount:2000};

test('validate state, postal location and affirmative purchase terms',()=>{
  assert.equal(new Set(serviceStates).size,51);
  assert.deepEqual(acceptedOrder(order,2000),address);
  for (const input of [{country:'CA'},{country:'GB'},{state:'PR',postal_code:'00901'},{state:'NY'},
    {state:'XX'},{state:'AA'},{postal_code:'00000'},{postal_code:'32801x'},{city:' '},{line1:''}]) {
    assert.equal(acceptedOrder({...order,address:{...address,...input}},2000),null);
  }
  for (const patch of [{address:null},{policy:'expired'},{consent:false},{confirmLocation:'true'},{amount:1}])
    assert.ok(!acceptedOrder({...order,...patch},2000));
  for(const [state,postal_code] of [['NY','10118'],['DC','20500'],['HI','96815'],['AK','99501'],['MA','02108'],['OR','97204-0123']])
    assert.ok(serviceAddress({...address,state,postal_code}));
});

test('reject billing location overrides, deleted and unrelated customers',()=>{
  const customer={address,metadata:{irieUser:'user'}};
  assert.ok(eligibleCustomer(customer,'user'));
  for(const patch of [{shipping:{address}},{deleted:true},{address:{...address,country:'CA'}},{metadata:{}}])
    assert.ok(!eligibleCustomer({...customer,...patch},'user'));
});

test('automatic tax rehearsal requires an actual test credential and never enables live tax',()=>{
  const env={STRIPE_SECRET_KEY:['rk','test','example'].join('_')};
  assert.ok(sandboxTax(env));
  assert.ok(!sandboxTax({...env,IRIE_STRIPE_LIVE:'1'}));
  assert.ok(!sandboxTax({STRIPE_SECRET_KEY:['rk','live','example'].join('_')}));
  assert.ok(!sandboxTax({}));
});
