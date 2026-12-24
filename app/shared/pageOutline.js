import { scratchComposition } from './getDesignBuildPlan.js';

// Keep the editor, website and downloadable renderer in the same reading order.
export function orderedSections(design, sections) {
  const order = design.sourceTemplate === 'open-road@1'
    ? ['about','services','showcase','visit'] : design.pageOrder || design.art?.order;
  if (!order) return sections;
  const rank = type => order.includes(type) ? order.indexOf(type) : order.length;
  return [...sections].sort((a,b) => rank(a.type) - rank(b.type));
}

export function menuLinks(site, sections) {
  const { design } = site;
  const scratch=Boolean(scratchComposition(site));
  const launch = !scratch && design.layout === 'launch' && !design.direction?.hero;
  const visible = type => sections.find(s => !s.hidden && s.type === type);
  const services = visible('services');
  const defaults = [
    ['about',scratch ? 'About' : launch && design.business.chapter && (design.templateArt?'About':'Mission')],
    ['services',launch && !design.templateArt ? 'Capabilities' : services?.heading?.length<=22 ? services.heading : 'Services'],
    ['showcase', visible('showcase')?.nav || 'Explore'],
    ['gallery','Gallery'],['steps',scratch && 'How it works'],['faq','FAQ'],['pricing','Pricing'],['visit','Contact'],
  ];
  return defaults.filter(([type,label]) => label && visible(type))
    .map(([type,label]) => [type,design.frame?.labels?.[type] || label]);
}

export const usesEntryImages = mode => !['ledger','checklist','demo','schedule'].includes(mode);
