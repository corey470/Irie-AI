import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {randomBytes} from 'node:crypto';
import {once} from 'node:events';
import express from 'express';
import Stripe from 'stripe';
import {checkoutVersion} from '../shared/checkout.js';

test('signed subscription reconciliation and refunds survive retries and out-of-order events',async t=>{
  const previous=process.cwd(),dir=mkdtempSync(join(tmpdir(),'irie-billing-'));
  process.chdir(dir);
  t.after(()=>{process.chdir(previous);rmSync(dir,{recursive:true,force:true});});
  const secret=randomBytes(32).toString('hex');
  Object.assign(process.env,{IRIE_DATA_KEY:randomBytes(32).toString('base64'),IRIE_PUBLIC_ORIGIN:'https://example.invalid',
    STRIPE_WEBHOOK_SECRET:secret,IRIE_STRIPE_LIVE:'0',IRIE_STRIPE_SANDBOX_KEY:'fixture',
    STRIPE_PRICE_STARTER_YEARLY:'annual',STRIPE_PRICE_PLUS_MONTHLY:'plus'});
  const store=await import('./store.js');
  const {billingRoutes,settleCredits}=await import('./billing.js');
  const user=store.createUser({email:'qa@example.invalid',password:'qa'});
  const orders={pack:{plan:'credits',credits:100,policy:checkoutVersion}};
  user.billing={customer:'cus',live:false,orders};
  const address={country:'US',state:'FL',city:'Orlando',postal_code:'32801',line1:'400 S Orange Ave'};
  const customer={id:'cus',metadata:{irieUser:user.id},address};
  const metadata={irieUser:user.id,policy:checkoutVersion,testTax:'yes'};
  const now=Math.floor(Date.now()/1000);
  const item={quantity:1,current_period_start:now,current_period_end:now+31536000,
    price:{id:'annual',currency:'usd',unit_amount:19200,recurring:{interval:'year',interval_count:1}}};
  const sub={id:'sub',metadata,livemode:false,customer:'cus',status:'active',items:{data:[item]},
    latest_invoice:{id:'inv1',currency:'usd',status:'paid',amount_paid:19200,automatic_tax:{status:'complete'}}};
  const session={id:'pack',mode:'payment',currency:'usd',amount_total:871,amount_subtotal:800,customer:'cus',
    metadata:{...metadata,credits:'100'},livemode:false,payment_intent:'pi',payment_status:'paid',automatic_tax:{status:'complete'}};
  const refund={object:'refund',id:'re_1',payment_intent:'pi',status:'succeeded',amount:871,currency:'usd',livemode:false};
  const client=new Stripe('fixture');
  const app=express();
  app.use(express.raw({type:'application/json'}));
  billingRoutes(app,(req,res,next)=>next(),client);
  t.mock.method(client.customers,'retrieve',async()=>customer);
  t.mock.method(client.subscriptions,'retrieve',async()=>sub);
  t.mock.method(client.checkout.sessions,'list',async q=>({data:q.payment_intent==='pi'?[session]:[]}));
  const server=app.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>server.close());
  const send=async(type,object,status=200)=>{
    const body=JSON.stringify({type,livemode:false,data:{object}});
    const sig=client.webhooks.generateTestHeaderString({payload:body,secret});
    const result=await fetch('http://127.0.0.1:'+server.address().port+'/api/billing/webhook',
      {method:'POST',headers:{'Content-Type':'application/json','Stripe-Signature':sig},body});
    assert.equal(result.status,status);
  };
  const invoice={customer:'cus',parent:{subscription_details:{subscription:'sub'}}};
  await send('invoice.paid',invoice);
  assert.equal(user.plan,'starter');
  assert.equal(user.credits,450);
  item.current_period_start+=31536000;
  item.current_period_end+=31536000;
  address.country='CA';
  await send('invoice.paid',invoice,503);
  assert.equal(user.billing.paidUntil,(now+31536000)*1000);
  address.country='US';
  await send('invoice.paid',invoice);
  assert.equal(user.billing.paidUntil,item.current_period_end*1000);
  item.price={id:'plus',currency:'usd',unit_amount:4000,recurring:{interval:'month',interval_count:1}};
  await send('customer.subscription.updated',sub);
  assert.equal(user.plan,'plus');
  assert.equal(user.credits,1050);
  sub.status='past_due';
  await send('invoice.payment_failed',invoice);
  assert.equal(user.billing.status,'past_due');
  assert.equal(user.billing.lastPaidPlan,'plus');
  assert.equal(user.billing.invoice.status,'paid');
  assert.equal(user.billing.recentInvoices.length,1);
  assert.equal(user.plan,'free');
  assert.equal(user.credits,50);
  sub.status='active';
  await send('invoice.paid',invoice);
  assert.equal(user.credits,1050);
  await send('refund.created',{...refund,status:'pending'});
  await send('refund.updated',{...refund,amount:436});
  await send('checkout.session.completed',session);
  assert.equal(user.credits,1100);
  await send('refund.created',{...refund,amount:436});
  await send('refund.updated',{...refund,id:'re_2',amount:435});
  await send('checkout.session.async_payment_succeeded',session);
  assert.equal(user.credits,1050);
  await send('refund.failed',{...refund,status:'failed',amount:436});
  await send('refund.created',{...refund,amount:436});
  assert.equal(user.credits,1101);
  // An unrelated payment, a pending refund or a different account must have no effect.
  await send('refund.created',{...refund,id:'re_3',payment_intent:'elsewhere'});
  await send('refund.created',{...refund,id:'re_4',livemode:true});
  assert.equal(user.credits,1101);
  sub.status='canceled';
  await send('customer.subscription.deleted',sub);
  assert.equal(user.credits,101);
  assert(store.spendCredits(user,15,'sample'));
  orders.other={plan:'credits',credits:100,policy:checkoutVersion};
  settleCredits(user,{...session,id:'other',payment_intent:'pi_other'});
  await send('refund.created',{...refund,id:'re_5',amount:436});
  assert.equal(user.credits,150);
  assert.equal(orders.other.remaining,100);
  assert(!('billing' in store.publicUser(user)));
});
