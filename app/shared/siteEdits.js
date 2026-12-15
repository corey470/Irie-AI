// Only expose fields rendered by the selected page family. Keep layout, assets,
// business approval, provider data and publication state outside this patch.
export function editableSite(site) {
  const design = site?.design;
  if (!design) return null;
  const standard = !design.sourceTemplate && !design.cinematic && !design.pagePlan;
  return {
    title:site.meta?.title || '', description:site.meta?.description || '',
    headline:design.headline || '', intro:design.intro || '',
    ...(standard ? { action:design.action || '', destination:design.destination || 'auto', link:design.link || '' } : {}),
    ...(design.catalog ? { kicker:design.kicker || '',secondary:design.secondary || {label:'',destination:'hide'} } : {}),
    sections: (site.sections || []).map(s => ({
      ...(standard && s.type === 'services' && design.serviceDetails ? { items:design.serviceDetails.map(({name,detail}) => ({name,detail:detail || ''})) } : {}),
      ...(standard && s.type === 'gallery' && s.photos ? { order:s.order || s.photos.map((_,i) => i) } : {}),
      ...(s.type==='showcase' ? {mode:s.mode,items:s.items.map(({name,detail,story},source)=>({name,detail,story,source}))} : {}),
      ...(standard && ['steps','pricing','faq'].includes(s.type) ? { items:s.items } : {}),
      type:s.type, heading:s.heading || '', body:s.body || '', ...(standard || s.type==='showcase' ? {hidden:Boolean(s.hidden)} : {}),
    })),
  };
}

function field(value, limit, required = false) {
  if (typeof value !== 'string' || value.length > limit || (required && !value.trim())) throw new Error('Check the required fields and text lengths.');
  return value.trim();
}

export function editSite(site, changes) {
  const base = editableSite(site);
  if (!base || !Array.isArray(changes?.sections) || changes.sections.length !== base.sections.length) {
    throw new Error('Reload the website before editing it.');
  }
  const design = { ...site.design, headline:field(changes.headline, 160, true), intro:field(changes.intro, 800) };
  const meta = { ...site.meta, title:field(changes.title, 180), description:field(changes.description, 500) };
  const sections = site.sections.map((s, i) => {
    const next = changes.sections[i];
    if (next?.type !== s.type) throw new Error('The page structure changed. Reload and try again.');
    if (base.sections[i].order) {
      const order = next.order;
      if (!Array.isArray(order) || !order.length || new Set(order).size !== order.length ||
          order.some(n => !Number.isInteger(n) || n < 0 || n >= s.photos.length)) {
        throw new Error('Select at least one available photo, or hide the gallery.');
      }
      s = { ...s, order };
    }
    if (base.sections[i].items) {
      if (!Array.isArray(next.items) || !next.items.length || next.items.length > Math.max(30,base.sections[i].items.length)) {
        throw new Error('Keep at least one item and up to 30 per list.');
      }
      const used=new Set();
      const items = next.items.map(row => {
        if (s.type==='showcase') {
          // Only allow the existing media for this entry, even if the author reordered it.
          const source=row?.source;
          if(!Number.isInteger(source) || !s.items[source] || used.has(source)) throw Error('Reload the project list.');
          used.add(source);
          return {...s.items[source],name:field(row.name,100,true),detail:field(row.detail,180,true),story:field(row.story,1200,s.mode!=='portfolio')};
        }
        return {name:field(row?.name, 240, true), detail:field(row?.detail, 1000),
        ...(s.type === 'pricing' ? {annual:field(row?.annual,240,true)} : {})};
      });
      if (s.type === 'services') {
        design.serviceDetails = items;
        design.business = { ...design.business, services:items.map(item => item.name) };
      } else s = { ...s, items };
    }
    return { ...s, heading:field(next.heading, 180), body:field(next.body, 1600),
      ...(base.destination || s.type==='showcase' ? { hidden:next.hidden === true } : {}) };
  });
  if (base.destination) {
    design.action = field(changes.action, 80);
    design.destination = changes.destination;
    const allowed = ['auto', 'hide', 'link'];
    if (/^\+?\d{5,}$/.test(design.business.phone?.replace(/[^+\d]/g, '') || '')) allowed.push('call');
    for (const s of sections) if (!s.hidden && ['services','about','gallery','faq','visit','pricing','steps','reviews','showcase'].includes(s.type)) allowed.push(s.type);
    if (!allowed.includes(design.destination)) throw new Error('Choose an available button destination or use Automatic.');
    if (design.catalog) {
      design.kicker = field(changes.kicker ?? '', 110);
      const destination = changes.secondary?.destination || 'hide';
      if (destination === 'hide') delete design.secondary;
      else {
        if (!sections.some(s => !s.hidden && s.type === destination)) throw new Error('Choose a visible section for the second button.');
        design.secondary = {destination, label:field(changes.secondary.label,80,true)};
      }
    }
    delete design.link;
    if (design.destination === 'link') {
      const url = new URL(field(changes.link, 1000, true));
      if (url.protocol !== 'https:' || url.username || url.password) throw new Error('Use a public HTTPS link.');
      design.link = url.href;
    }
  }
  return { ...site, design, sections, meta };
}

export function visibleSite(site) {
  if (!site?.sections?.some(s => s.hidden || s.order && s.type === 'gallery')) return site;
  const sections = site.sections.filter(s => !s.hidden).map(s => {
    if (s.type !== 'gallery' || !s.order) return s;
    const {order, ...section} = s;
    return {...section, photos:order.map(i => s.photos[i])};
  });
  const hidden=new Set(site.sections.filter(s=>s.hidden).map(s=>s.type));
  if (!hidden.size || !site.design) return {...site,sections};
  const design={...site.design};
  if(hidden.has('services')) {
    design.serviceDetails=[];
    design.business={...design.business,services:[]};
  }
  if(hidden.has('about') && design.business?.chapter) {
    design.business={...design.business};
    delete design.business.chapter;
  }
  if(design.components) design.components=Object.fromEntries(Object.entries(design.components).filter(([k])=>!hidden.has(k)));
  if(design.art?.order) design.art={...design.art,order:design.art.order.filter(k=>!hidden.has(k))};
  return { ...site, design, sections };
}
