import { cleanBrandBoard, emptyBrandBoard } from './brandBoard.js';
import { orderedSections, menuLinks, usesEntryImages } from './pageOutline.js';
import { presentationVideo, SITE_PRESENTATIONS } from './sitePresentation.js';

// Content edits never change business approval, model settings or publication state.
export function editableSite(site) {
  const design = site?.design;
  if (!design) return null;
  const standard = !design.sourceTemplate && !design.cinematic && !design.pagePlan;
  const signal=design.sourceTemplate?.startsWith('signal-bloom@');
  return {
    brandBoard:{...emptyBrandBoard,...design.brandBoard},
    ...(design.sourceTemplate==='open-road@1' ? {footerNote:design.footerNote || ''} : {}),
    ...(standard || signal ? {frame:{brand:'',footer:'',hideMenu:false,hideFooter:false,labels:{},...design.frame}} : {}),
    ...(design.sourceTemplate?.startsWith('signal-bloom@') && site.example && design.sample ? {release:design.sample} : {}),
    presentation:design.presentation || {kit:'auto'},
    title:site.meta?.title || '', description:site.meta?.description || '',
    headline:design.headline || '', intro:design.intro || '',
    ...(standard ? { pageOrder:orderedSections(design,site.sections || []).map(s=>s.type),
      action:design.action || '', destination:design.destination || 'auto', link:design.link || '' } : {}),
    ...(design.catalog ? { kicker:design.kicker || '',secondary:design.secondary || {label:'',destination:'hide'} } : {}),
    sections: (site.sections || []).map(s => ({
      ...((standard || design.sourceTemplate) && s.type === 'services' && design.serviceDetails ? { items:design.serviceDetails.map(({name,detail}) => ({name,detail:detail || ''})) } : {}),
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

function uploadedPhoto(value) {
  // Browser re-encodes each selection as a bounded JPEG. Never accept paths or URLs.
  if (typeof value !== 'string' || value.length > 480000 || value.length < 100 ||
      !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/u.test(value) || value.slice(23).length % 4) {
    throw Error('Choose a smaller JPEG, PNG or WebP photo.');
  }
  return value;
}

function applyOutline(site, design, base, changes) {
  if (!base.frame) return;
  if (base.pageOrder && changes.pageOrder) {
    const order = changes.pageOrder;
    if (!Array.isArray(order) || order.length !== base.pageOrder.length ||
        new Set(order).size !== order.length || !base.pageOrder.every(type => order.includes(type))) {
      throw Error('Check the section order.');
    }
    if (order.some((type,i) => type !== base.pageOrder[i])) design.pageOrder = [...order];
  }
  if (changes.frame) {
    const {brand,footer,labels,hideMenu,hideFooter} = changes.frame;
    const frame = {brand:field(brand,100),footer:field(footer,100),
      hideMenu:hideMenu===true,hideFooter:hideFooter===true,labels:{}};
    for (const [type] of menuLinks(site,site.sections.map(s=>({...s,hidden:false})))) {
      if (labels?.[type]) frame.labels[type] = field(labels[type],60);
    }
    design.frame = frame;
  }
}

export function editSite(site, changes) {
  const base = editableSite(site);
  if (!base || !Array.isArray(changes?.sections) || changes.sections.length !== base.sections.length) {
    throw new Error('Reload the website before editing it.');
  }
  const design = { ...site.design, headline:field(changes.headline, 160, true), intro:field(changes.intro, 800) };
  if (changes.brandBoard !== undefined) design.brandBoard = cleanBrandBoard(changes.brandBoard);
  const meta = { ...site.meta, title:field(changes.title, 180), description:field(changes.description, 500) };
  applyOutline(site, design, base, changes);
  if (changes.presentation) {
    const {kit, video} = changes.presentation;
    if (!['auto','off'].includes(kit) && !Object.hasOwn(SITE_PRESENTATIONS, kit)) throw Error('Choose an available design treatment.');
    const movie = presentationVideo(video);
    if (video && !movie) throw Error('Enter a public HTTPS link to an MP4 or WebM file.');
    design.presentation = {...design.presentation,kit,video:movie || undefined};
  }
  if (base.release && changes.release) {
    design.sample={...design.sample, offer:field(changes.release.offer,160,true),
      proof:base.release.proof.map((_,i)=>field(changes.release.proof?.[i],160,true))};
  }
  if ('footerNote' in base) {
    design.footerNote=field(changes.footerNote ?? base.footerNote,100);
    if ((site.example || design.templateArt) && !site.media && changes.landscapes) {
      design.roadPhotos=[0,1].slice(0,design.roadPhotos?.length ?? 2).map(i=>changes.landscapes[i] ? uploadedPhoto(changes.landscapes[i]) : design.roadPhotos?.[i] || null);
    }
  }
  let media = site.media;
  if (changes.cover && (site.media?.image || design.business?.photo) && (base.frame || design.sourceTemplate) && !media?.video && !media?.scene) {
    const photo = uploadedPhoto(changes.cover);
    if (media?.image) media = {...media,image:photo};
    else {
      design.business = {...design.business,photo};
      delete design.heroSample;
    }
  }
  const sections = site.sections.map((s, i) => {
    const next = changes.sections[i];
    if (next?.type !== s.type) throw new Error('The page structure changed. Reload and try again.');
    if (next.replacement && s.type==='showcase' && s.mode==='checklist') s = {...s,photo:uploadedPhoto(next.replacement)};
    if (next.replacement && s.type==='about' && design.business?.chapter) {
      design.business = {...design.business,chapter:uploadedPhoto(next.replacement)};
    }
    if (base.sections[i].order) {
      if (next.photos) s = {...s,photos:s.photos.map((photo,j)=>next.photos[j] ? uploadedPhoto(next.photos[j]) : photo)};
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
          return {...s.items[source],
            ...(row.replacement && usesEntryImages(s.mode) ? {image:uploadedPhoto(row.replacement)} : {}),
            name:field(row.name,100,true),detail:field(row.detail,180,true),story:field(row.story,1200,!s.linkedServices && s.nav!=='Projects' && s.mode!=='portfolio')};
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
  const serviceBlock=sections.find(s=>s.type==='services');
  for (const block of sections) {
    if (block.linkedServices && serviceBlock) {
      if (serviceBlock.hidden) block.hidden=true;
      const updated = design.business.services;
      if (JSON.stringify(updated)!==JSON.stringify(site.design.business.services)) {
        block.items=updated.map((name,i)=>({name,detail:'Option '+String(i+1).padStart(2,'0'),story:''}));
      }
    }
  }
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
  return { ...site, design, sections, meta, ...(media ? {media} : {}) };
}

export function visibleSite(site) {
  if (site?.design?.brandBoard?.direction) {
    const {primary,secondary}=site.design.brandBoard;
    site={...site,design:{...site.design,brandBoard:{primary,secondary}}};
  }
  const frame=site?.design?.frame;
  if (frame) {
    const labels=Object.fromEntries(Object.entries(frame.labels || {}).filter(([key])=>site.sections.some(s=>s.type===key && !s.hidden)));
    const clean={...frame,labels};
    if (frame.hideMenu) { delete clean.brand; delete clean.labels; }
    if (frame.hideFooter) delete clean.footer;
    site={...site,design:{...site.design,frame:clean}};
  }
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
  if(design.pageOrder) design.pageOrder=design.pageOrder.filter(k=>!hidden.has(k));
  if(design.art?.order) design.art={...design.art,order:design.art.order.filter(k=>!hidden.has(k))};
  return { ...site, design, sections };
}
