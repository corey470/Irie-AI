export function reviewWebsiteFacts(input, previous = {}, job) {
  const facts = { ...previous };
  for (const field of ['name', 'city', 'address', 'phone', 'hoursText', 'description']) {
    facts[field] = typeof input?.[field] === 'string' ? input[field].trim().slice(0, field === 'description' ? 450 : 240) : '';
  }
  facts.services = Array.isArray(input?.services) ? input.services.filter((value) => typeof value === 'string')
    .map((value) => value.trim().slice(0, 100)).filter(Boolean).slice(0, 12) : [];
  facts.photoApproved = Boolean(facts.photo && input?.photoApproved === true && job?.state !== 'failed');
  facts.sourceMaterialApproved = Boolean(facts.sourceMaterial && input?.sourceMaterialApproved === true && job?.state !== 'failed');
  facts.approved = true;
  facts.approvedAt = new Date().toISOString();
  facts.reviewedForWebsite = true;
  facts.reviewedJobId = job?.id || null;
  facts.conflicts = [];
  return facts;
}
