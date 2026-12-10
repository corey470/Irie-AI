const separatedPerson = /\s+[—–-]\s+/;
const endings = /[.!?]+(?=\s|$)/g;

export function personParts(label) {
  const [name, ...role] = label.split(separatedPerson);
  return { name, role: role.join(' — ') };
}

function words(value = '') {
  return value.toLowerCase().normalize('NFD').replace(/\p{Mark}/gu, '').match(/[\p{Letter}\p{Number}]+/gu) || [];
}

function portraitFor(person, images) {
  const name = words(personParts(person.label).name);
  if (!name.length) return null;
  const fullName = name.join(' ');
  const candidates = images.filter(image => image.source === person.source);
  const labeled = candidates.find(image => {
    const label = ' ' + words(image.subject || image.title).join(' ') + ' ';
    return label.includes(' ' + fullName + ' ');
  });
  if (labeled) return labeled;
  return candidates.find(image => {
    try {
      const filename = new URL(image.url).pathname.split('/').at(-1).split('.')[0];
      const stem = words(decodeURIComponent(filename))[0];
      return name.length === 1 ? stem === name[0] : stem === name.join('');
    } catch { return false; }
  }) || null;
}

export function curatePeople(people, assets) {
  const images = assets.filter(image => image.kind === 'image');
  return people.map(person => ({ ...person, portrait: portraitFor(person, images) || person.portrait || null }));
}

export function reviewExcerpt(value) {
  const quote = value?.trim();
  if (!quote) return '';
  const ends = [...quote.matchAll(endings)].map(match => match.index + match[0].length);
  const useful = ends.filter(end => end <= 180 && quote.slice(0, end).split(/\s+/).length >= 5);
  return useful.length ? quote.slice(0, useful.at(-1)) : '';
}

export function featuredReviews(reviews) {
  const seen = new Set();
  return reviews.flatMap(review => {
    const quote = reviewExcerpt(review.quote);
    if (!quote || seen.has(quote) || /\b(?:wasn[’']t|was not) the lowest\b/i.test(quote)) return [];
    seen.add(quote);
    const signals = /\b(installation|repair|cleaned|fixed|on time|service call|professional|explained|called|came out)\b/gi;
    return [{ ...review, quote, score: (quote.match(signals) || []).length + Number(Boolean(review.author)) }];
  }).sort((a, b) => b.score - a.score).slice(0, 3);
}

export function withReviewedPortraits(site, project) {
  const plan = site?.design?.pagePlan;
  if (!plan || !plan.team.length || plan.team.every(person => 'portrait' in person)) return site;
  const facts = project.kind === 'both' ? project.websiteFacts : project.facts;
  if (!facts?.sourceMaterialApproved || facts.source !== site.design.business.source ||
      !facts.approvedAt || facts.approvedAt > site.generation?.createdAt) return site;
  const team = curatePeople(plan.team, facts.sourceMaterial?.assets || []);
  return { ...site, design: { ...site.design, pagePlan: { ...plan, team } } };
}

export function displayPhone(phone) {
  const digits = phone.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
  return /^\d{10}$/.test(digits) ? `(${digits.slice(0,3)}) ${digits.slice(3,6)}-${digits.slice(6)}` : phone;
}

export function serviceTitle(name) {
  if (name.length < 42) return name;
  return name.split(/\s+(?:to and from|for|to|arranged|on)\s+/i)[0];
}
