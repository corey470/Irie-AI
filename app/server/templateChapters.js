import {starterShowcase} from '../shared/showcaseExamples.js';
import {templateSubject} from '../shared/templateSubject.js';
import {businessBrief} from '../shared/businessBrief.js';
import {photos} from '../shared/photoLibrary.js';
import {getDesignBuildPlan} from '../shared/getDesignBuildPlan.js';

// Editorial prompts, not claims about the business. A restaurant using a
// portfolio layout should get restaurant copy and the portfolio's controls.
const preparation={
  stillness:['Sessions','Make space for a session',
    ['Before','Set aside a little time on either side of your session.'],
    ['During','Choose a spot where you can settle comfortably.'],
    ['After','Write down one thing you want to revisit next time.']],
  crosshaven:['Advisory','Bring to the table',
    ['A snapshot','Gather the figures that explain where you are today.'],
    ['Two paths','Outline the options you are weighing.'],
    ['A constraint','Name the one thing you cannot compromise on.']],
  hugo:['Pet care','Help us get to know your pet',
    ['At home','Write down the foods and treats your pet enjoys.'],
    ['Out and about','Think about what tends to make your pet nervous.'],
    ['With new people','Let the team know how your pet likes to be greeted.']],
  optimus:['Features','Outline your build',
    ['The visitor','Describe who will use the site and why.'],
    ['The first screen','Choose the first thing a visitor should see.'],
    ['The next click','Decide which action matters most.']],
  encore:['Program','Listening notes',
    ['Opening','Listen for a phrase that catches your ear.'],
    ['Variation','Notice how it changes when the tempo or volume shifts.'],
    ['Finale','Which sound stays with you after the last note?']],
};

const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);

export function templateCopy(facts) {
  const {services,name,description,city}=facts;
  const parsed=businessBrief(description);
  const plan=getDesignBuildPlan(facts);
  const {topic,guide}=templateSubject(facts,parsed);
  const [,heading]=topic;
  const {context}=parsed;
  const sentences=description.split(/(?<=[.!?])(?<!\bSt\.)(?<!\bDr\.)\s+(?=[A-Z])/);
  const focus=/^(?:weekend |weekday |sunday |saturday |daily )?(?:brunch|lunch|dinner|breakfast)$/i.test(context) ? cap(context) : '';
  const short=sentences[0].length<=46 && !/^(we |our |i |a |an |the )/i.test(sentences[0]) ? sentences[0] : '';
  const details=services.map(service=>{
    const [label,...detail]=service.split(/\s+(?:—|–|-)\s+|:\s+/);
    return {name:cap(label || service),detail:detail.join(' ')};
  });
  const first=details[0]?.name;
  const second=details[1]?.name;
  const pair=second && sentences.length>1 && first.length<15 && first.length+second.length<=26 && !/[&]/.test(first+second)
    ? first+' & '+second : '';
  const title=guide && ({
    'Painting services':'Interior painting for your home',
    'Plumbing services':'Plumbing and repair', 'Device repair':'Device repair',
    'Live events':'Live brass', 'Coastal projects':'Coastal conservation',
    'Pilates classes':'Pilates classes',
  })[heading];
  const headline=guide?.headline || title || focus || short || pair || (first?.length<=38 ? first : name);
  const introLimit=110;
  const intro=details.map(d=>d.name).filter(label=>!headline.includes(label) && label.length<=45).slice(0,3).join(' · ');
  const summary=description && sentences[0]!==headline && sentences[0].length<=introLimit && (sentences.length>1 || !intro) ? sentences.shift() : '';
  if(sentences[0]===headline)sentences.shift();
  // The menu already shows these words. Keep separate details such as
  // availability and delivery instructions in the story.
  const body=sentences.filter(sentence=>{
    if(!guide || !/^(?:(?:our |my )?(?:services|products|menu|specialties|offerings|options|collection|work|treatments|features|flavors)(?:\s+(?:are|includes?)\b|\s*:)|(?:we|i|our studio) (?:offers?|provide|sell|host|run)\b)/i.test(sentence))return true;
    const list=businessBrief(sentence).services;
    return !list.length || list.some(label=>!services.includes(label));
  }).join(' ');
  const paintingIntro = heading === 'Painting services' && (city ? `Serving ${city}.` : 'Plan the rooms, colors and finish for your next paint project.');
  return {topic,headline,heading,intro:paintingIntro || summary || intro || [name,city].filter(Boolean).join(' · '),
    body,details,plan};
}

// Borrow the interaction and spacing from the selected layout. Never copy
// sample business names, customer stories, schedules, prices or testimonials.
export function dressTemplate(page,id,copy,images) {
  const d=page.design, b=d.business;
  const sample=starterShowcase(id);
  const [,heading,action,title,rows]=copy.topic;
  const estate=copy.plan.id==='estate' && heading==='Estate planning';
  const menu=page.sections.find(s=>s.type==='services');
  if(menu){
    menu.heading=heading;
    d.serviceDetails=copy.details;
    b.services=copy.details.map(item=>item.name);
  }
  if(!page.booking && !b.phone){
    if (!d.sourceTemplate) d.destination=menu?'services':'about';
    d.action=menu?(estate?'Explore ways to get started':action):'About us';
  }
  if(d.secondary && (d.secondary.destination===d.destination || d.secondary.label===d.action))
    delete d.secondary;
  if(menu && images && !d.sourceTemplate && !d.secondary && heading==='Device repair')
    d.secondary={destination:'showcase',label:'Describe the issue'};
  if(images){
    d.templateArt=true;
    if(images.chapter) b.chapter=images.chapter;
    if(id==='open-road') {
      d.roadPhotos=[...new Set([...images.road,...images.cards].filter(src=>src && src!==b.photo))].slice(0,2);
      if (images.hero === photos.darkWave) d.roadOverview = true;
    }
    if(b.photo && d.layout==='type' && d.catalog)d.layout='split';
  }
  const about=page.sections.find(s=>s.type==='about');
  if(about && copy.body)about.body=copy.body;
  if(!about && copy.body)page.sections.push({type:'about',heading:'About '+b.name,body:copy.body});
  if(d.catalog && page.sections.some(s=>s.type==='about') && menu && d.destination!=='about' && !d.secondary)
    d.secondary={destination:'about',label:'About us'};
  const existing=page.sections.find(s=>s.type==='showcase');
  if(existing?.nav==='Projects' || (!images && !menu))return;
  const work={type:'showcase',mode:sample.mode,guide:sample.guide,rhythm:sample.rhythm,nav:estate?'First conversation':'Guide',heading:title,
    body:sample.mode==='checklist'?'Check off each item as you go.':'',
    photo:images?.check,
    items:rows.map(([name,detail,story],i)=>({
      name,detail,story:sample.mode==='schedule'?name+'|'+story:story,
      image:images?.cards[i],
      mark:['flavours','posters'].includes(sample.mode) ? sample.items[i]?.mark :
        (!images?.cards[i] && ['portfolio','spread','sequence','timeline','lens','route','plans'].includes(sample.mode)
          ? ['echo','tidal','cut'][i] : undefined),
    }))};
  if(existing)page.sections.splice(page.sections.indexOf(existing),1);
  // Give visitors a way to prepare for a real conversation without
  // presenting invented appointments, pricing tiers or customer quotes.
  const prompts=preparation[id];
  if(prompts && copy.topic[1]===prompts[0] && !page.sections.some(s=>s.type==='steps')){
    page.sections.push({type:'steps',heading:prompts[1],items:prompts.slice(2).map(([name,detail])=>({name,detail}))});
  }
  const first=!['Plumbing services','Shows and workshops','Pool services','Coffee selection'].includes(heading) && ['folio','mono','type','optimus','hously','stillpoint','essence','katachi'].includes(id);
  page.sections.splice(first?0:Math.min(1,page.sections.length),0,work);
  if(images?.gallery.length>=2 && !d.sourceTemplate && !page.sections.some(s=>s.type==='gallery'))
    page.sections.push({type:'gallery',heading:copy.plan.id==='ceramics'?'At the studio':'In pictures',photos:images.gallery});
  if (!d.sourceTemplate && (copy.plan.id==='mediation' || copy.plan.id==='pierogi' ||
      copy.plan.id==='dispatch' && heading==='Delivery services')) {
    d.pageOrder=['services','showcase','about','steps','gallery','faq','visit'];
  }

}
