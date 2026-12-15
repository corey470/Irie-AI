// Only the fal design reviewer records provider calls. Irie credits have
// their own unit and never enter this total.
export function reviewCosts(run) {
  if (!run) return null;
  const calls = Array.isArray(run.modelCalls) ? run.modelCalls : [];
  if (run.reviewer === 'explore' && !calls.length && !run.visionCalls)
    return {calls:0, reportedUSD:0, unknown:0};
  if (!calls.length && run.reviewer !== 'fal') return null;
  const count = Math.max(calls.length, run.visionCalls || 0);
  if (!count) return null;
  const reported = calls.map(call=>call.usage?.cost).filter(n=>Number.isFinite(n) && n>=0);
  return {calls:count, reportedUSD:Number(reported.reduce((sum,n)=>sum+n,0).toFixed(12)), unknown:count-reported.length};
}

export function reviewCostLabel(run) {
  const costs = reviewCosts(run);
  if (!costs) return '';
  const {calls, reportedUSD, unknown} = costs;
  if (!calls) return 'Local review · $0.00 fal';
  const count = calls+' fal call'+(calls===1?'':'s');
  if (calls===unknown) return count+' · Cost unknown';
  const usd = reportedUSD>0 && reportedUSD<.000001 ? 'under $0.000001' : '$'+reportedUSD.toFixed(6);
  return count+' · '+usd+' reported'+(unknown?' · '+unknown+' unknown':'');
}
