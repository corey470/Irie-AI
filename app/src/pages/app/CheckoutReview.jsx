import React from 'react';
import { checkoutVersion, purchaseArea, cancellation, serviceStates } from '../../../shared/checkout.js';

export default function CheckoutReview({order,busy,onConfirm,onBack}) {
  const {amount,plan,interval,name,credits}=order;
  const price='$'+(amount/100).toFixed(2);
  const topUp=plan==='credits';
  const period=interval==='yearly'?'year':'month';
  const input='mt-1 block w-full rounded-lg border border-border bg-card px-3 py-2';
  function submit(event) {
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    onConfirm({...order,policy:checkoutVersion,consent:data.has('consent'),confirmLocation:data.has('location'),
      address:{country:'US',line1:data.get('street'),city:data.get('city'),state:data.get('state'),postal_code:data.get('zip')}});
  }
  return <form className="mt-5 space-y-4 border-t border-border pt-5 text-sm" onSubmit={submit}>
    <h3 className="text-base font-semibold">{topUp?credits+' extra credits':name+' · '+interval}</h3>
    <p>{purchaseArea} Use a payment method with a U.S. billing address. Stripe shows the final total before you pay.</p>
    <fieldset disabled={busy} className="grid min-w-0 gap-3 sm:grid-cols-2">
      <legend className="mb-2 font-medium">U.S. billing and service address</legend>
      <label className="sm:col-span-2">Street and unit<input autoFocus required name="street" autoComplete="billing address-line1" minLength={3} maxLength={150} className={input}/></label>
      <label>City<input required name="city" autoComplete="billing address-level2" maxLength={80} className={input}/></label>
      <div className="grid grid-cols-2 gap-2">
        <label>State<select required name="state" autoComplete="billing address-level1" defaultValue="" className={input}>
          <option value="" disabled>State</option>{serviceStates.map(s=><option key={s}>{s}</option>)}
        </select></label>
        <label>ZIP code<input required name="zip" autoComplete="billing postal-code" inputMode="numeric" pattern="[0-9]{5}(-[0-9]{4})?" className={input}/></label>
      </div>
      <label className="sm:col-span-2"><input type="checkbox" name="location" required/> This is my billing address and where I use IRiE AI.</label>
    </fieldset>
    <div className="space-y-2 rounded-xl bg-secondary p-4">
      <p className="font-medium">{topUp ? 'One payment of '+price+' plus applicable tax. No automatic renewal.' :
        'You pay '+price+' today, plus applicable tax. Your plan automatically renews at '+price+' per '+period+' plus applicable tax until you cancel.'}</p>
      {!topUp && <p>{cancellation}</p>}
      <p>Connected providers may charge separately. Review the <a className="underline" target="_blank" rel="noopener" href="/terms">terms</a> and <a className="underline" target="_blank" rel="noopener" href="/usage">usage and refund policy</a>.</p>
      <label className="block"><input required type="checkbox" name="consent" disabled={busy}/> {topUp?'I agree to this one-time purchase.':'I agree to these recurring charges and renewal terms.'}</label>
    </div>
    <div className="flex flex-wrap gap-3">
      <button type="submit" disabled={busy} className="rounded-lg bg-foreground px-4 py-2 text-background">{busy?'Opening Stripe…':'Continue to Stripe'}</button>
      <button type="button" disabled={busy} onClick={onBack}>Back</button>
    </div>
  </form>;
}
