const guideRows = value => value.split(/\r?\n/).map(line=>{
  const divider=line.indexOf('|');
  if (divider<0) return null;
  const name=line.slice(0,divider).trim().slice(0,120);
  const detail=line.slice(divider+1).trim().slice(0,360);
  return name && detail ? {name,detail} : null;
}).filter(Boolean).slice(0,6);

export function reviewWebsiteFacts(input, previous = {}, job) {
  const facts = { ...previous };
  for (const field of ['name', 'city', 'address', 'phone', 'hoursText', 'description']) {
    facts[field] = typeof input?.[field] === 'string' ? input[field].trim().slice(0, field === 'description' ? 450 : 240) : '';
  }
  facts.services = Array.isArray(input?.services) ? input.services.filter((value) => typeof value === 'string')
    .map((value) => value.trim().slice(0, 100)).filter(Boolean).slice(0, 12) : [];
  for (const field of ['customerProcess','customerQuestions']) {
    if (typeof input?.[field] === 'string') facts[field] = guideRows(input[field].slice(0,3200));
  }
  facts.photoApproved = Boolean(facts.photo && input?.photoApproved === true && job?.state !== 'failed');
  facts.sourceMaterialApproved = Boolean(facts.sourceMaterial && input?.sourceMaterialApproved === true && job?.state !== 'failed');
  facts.approved = true;
  facts.approvedAt = new Date().toISOString();
  facts.reviewedForWebsite = true;
  facts.reviewedJobId = job?.id || null;
  facts.conflicts = [];
  return facts;
}
