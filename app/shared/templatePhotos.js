import {templateSubject} from './templateSubject.js';
import {businessBrief,websiteDescription} from './businessBrief.js';
import {getDesignBuildPlan} from './getDesignBuildPlan.js';
import {starterShowcase} from './showcaseExamples.js';
import {photos} from './photoLibrary.js';
import {usesEntryImages} from './pageOutline.js';

// A guide entry has its own subject. Never fill an empty slot with the
// next gallery image. Names here are the editorial prompts in templateSubject.
function menu(text) {
  const has = pattern => pattern.test(text);
  const pancakes = has(/\b(?:pancakes?|hotcakes?)\b/);
  const toast = has(/\bmushrooms? (?:on )?(?:sourdough )?toast\b/);
  const burger = has(/\b(?:cheese|smash)?burgers?\b/) && !has(/\b(?:vegan|vegetarian|plant.based|veggie)\b/);
  const fries = has(/\bfries\b/);
  const cafe = has(/\b(?:breakfast|brunch|coffee|bakery|latte|cafe)\b|café/);
  const drink = has(/grapefruit.{0,16}(?:soda|spritz|juice|fizz|drink|ade|sparkling)/) ? 'grapefruit' : has(/(?:milk)?shakes?\b/) ? 'shake'
    : has(/\b(?:latte|coffee|espresso|cappuccino)/) ? 'latte'
    : has(/lemonade|lime|soda|juice|spritz|drinks?\b/) ? 'lime' : null;
  const main = pancakes ? 'pancakes' : burger ? 'burger' : toast ? 'toast'
    : has(/\bsalads?\b/) ? 'salad' : has(/ice cream|soft serve/) ? 'cones'
    : has(/grilled cheese|melts?\b/) ? 'melts' : null;
  const spread = pancakes && toast ? 'brunch' : burger && fries ? 'sliders' : null;
  const room = burger ? 'grill' : cafe || pancakes || toast ? 'cafe' : 'restaurant';
  return {hero:main || (fries && 'fries') || drink || room,
    cards:{'Something to share':toast ? 'toast' : fries ? 'fries' : spread,
      'The main event':spread || main, 'A last sip':drink},
    gallery:[room, /citrus|grapefruit|orange|lemon/.test(text) && 'citrus',
      burger && fries && 'sliders', burger && 'melts', drink!=='latte' && /coffee|latte|croissant/.test(text) && 'latte']};
}

function theme(heading,text,id) {
  switch(heading){
    case 'On the menu': return menu(text);
    case 'Dining': if(/burger|pancakes?|toast|fries|brunch/.test(text)) {
      const meal=menu(text);
      return {...meal,cards:{'The occasion':'restaurant','The table':meal.cards['The main event'],'The pairing':meal.cards['A last sip']}};
    }
    return {hero:/garden|vegetable|seasonal/.test(text)?'beets':'restaurant',
      cards:{'The occasion':'restaurant','The table':'greens','The pairing':'glasses'},
      gallery:['carrots','sorbet']};
    case 'Flavors': {
      const drinks=[[/lemon|lime/,'lemon'],[/grapefruit|berry/,'ruby'],[/orange/,'orange']]
        .filter(([match])=>match.test(text)).map(([,key])=>key);
      return {hero:drinks.length===1?drinks[0]:'cans',
        cards:{Aroma:drinks.length===1?'citrus':drinks[0],Balance:drinks[1] || 'ice',Finish:drinks[2]}};
    }
    case 'Care options': return /\b(?:dent\w*|teeth|whitening|oral|orthodont\w*)\b/.test(text)
      ? {hero:'dental',check:'shades'} : {};
    case 'Pet care': return {hero:/\b(?:cats?|kittens?)\b/.test(text) && !/\bdogs?\b/.test(text)?'kitten':'pets',
      check:/vet|exam|vaccin|clinic|kitten/.test(text)?'kitten':null};
    case 'Sessions': return {hero:/yoga|pilates/.test(text)?'yoga':'meadow',
      cards:{Rhythm:'water',Setting:'bench',Intention:'leaf'},gallery:['linen','meadow','river']};
    case 'Experiences': return {hero:/boats?|sailing|kayak/.test(text)?'boat':/hikes?|hiking/.test(text)&&!text.includes('desert')?'woods':'road',
      cards:{Departure:'road','Along the way':/cabin/.test(text)?'cabin':'river',Return:/star|astronom/.test(text)?'stars':'mountains'}};
    case 'Your stay': return /cabin|lodge|mountain|lake|woods/.test(text) ?
      {hero:'lodge',cards:{Arrival:'cabin',Morning:/boat/.test(text)?'boat':'bench',Evening:'stars'},gallery:['woods','bench']} : {};
    case 'Capabilities': return {hero:id==='launch'?'launch':/satellite/.test(text)?'satellite':'liftoff',
      chapter:'hangar',cards:{Scope:'earth',Interfaces:id==='launch'?'satellite':'hangar',Readiness:'rocket'},gallery:['orbit','trail']};
    case 'Specifications': return /lens|camera|optic|photograph/.test(text) ?
      {hero:/lens/.test(text)?'lens':'camera',cards:{Form:'strap',Controls:'lens',Finish:'filters'}} : {};
    case 'Program': return {hero:/pian|recital/.test(text)?'piano':/book|reading|press|print/.test(text)?'book':null};
    case 'Advisory': return {hero:'office'};
    case 'Collection': return {hero:/table/.test(text)?'table':/shelv/.test(text)?'shelf':/sofa/.test(text)?'sofa':'chair',
      cards:{Proportion:/seating|chair/.test(text)?'armchair':'sofa',Surface:/wood|oak/.test(text)?'oak':'fabric',
        Placement:/shelv/.test(text)?'shelf':'chair'},gallery:['patchwork','sofa','fabric']};
    case 'Design services':
      if(/modular|floor plans?|blueprint/.test(text))return {hero:'plan',cards:{Light:'elevation',Movement:'section',Materials:'facade'},gallery:['entry','model']};
      if(/interior|furniture|lighting/.test(text))return {hero:'room',cards:{Light:'lounge',Movement:'library',Materials:'oak'},gallery:['fabric','chair']};
      return {hero:'home',cards:{Light:'courtyard',Movement:'plan',Materials:'coast'},gallery:['model','elevation']};
    case 'Field work': return {hero:'mountains',cards:{Landscape:'river',Canopy:'canopy','Ground cover':'moss'},gallery:['woods','leaf']};
    case 'Features': return {hero:/workspace|software|platform|search/.test(text)?'wave':'darkWave',
      cards:{Input:'laptop',Handoff:/voice|audio|podcast/.test(text)?'microphone':'wave',Outcome:/schedul|calendar/.test(text)?'calendar':'darkWave'}};
    case 'Studio services': return {hero:/photograph/.test(text)?'strap':'swatches',
      cards:{Audience:'swatches',Direction:/photograph/.test(text)?'lens':'illustration',Format:'book'}};
    default: return {};
  }
}

export function templatePhotos(id,facts) {
  const {topic,subject,guide,unmatched}=templateSubject(facts,businessBrief(facts.description || ''));
  const {mode}=starterShowcase(id);
  const plan=guide ? {...guide,cards:Object.fromEntries(topic[4].map(([name,,,key])=>[name,key]))}
    : unmatched ? {} : theme(topic[1],subject.toLowerCase(),id);
  // Preserve type-led layouts. For required image frames without a subject
  // match, use abstract artwork rather than implying an unrelated business.
  const portfolioCover=id==='folio' && plan.hero && (topic[1]==='Photography' ||
    guide?.contextual && !Object.values(plan.cards).includes(plan.hero));
  const hero=(['type','nexus'].includes(id) || id==='folio' && !portfolioCover || id==='optimus' && !guide) ? null :
    plan.hero || (['open-road','signal-bloom','launch','feature','cover'].includes(id)?'darkWave':null);
  // An image used as a cover or chapter must not reappear in the next
  // card. A single photo can anchor the page without filling every slot.
  const cards=usesEntryImages(mode)?topic[4].map(([name])=>{
    const key=plan.cards?.[name];
    if(guide?.contextual && (key===hero || id==='launch' && key===guide.chapter))return;
    return photos[key];
  }):[];
  const check=mode==='checklist' && plan.check!==hero?photos[plan.check]:null;
  const chapter=id==='launch' && plan.chapter?photos[plan.chapter]:null;
  const roadFeature=id==='open-road' && guide?.contextual;
  // The route detail and the story can use different scenes.
  const used=new Set([photos[hero],chapter,check,...(roadFeature?[]:cards)]);
  const gallery=(plan.gallery || []).map(name=>photos[name]).filter(src=>src && !used.has(src));
  const road=id==='open-road' && guide && gallery.length ? gallery : [];
  return {hero:photos[hero],chapter,cards,check,road,gallery:gallery.length>=2 && !['open-road','signal-bloom'].includes(id) ? gallery : []};
}

export function suggestedPhotos(id,facts) {
  const {hero,chapter,check,cards,gallery,road}=templatePhotos(id,facts);
  return [...new Set([hero,chapter,check,...cards,...gallery,...road].filter(Boolean))];
}

// These layouts implement the composition of each GetDesign reference with
// Irie's own sections, imagery and controls. The project still starts at original.
const originalLayouts = {
  ceramics:'stillpoint', dispatch:'launch', estate:'crosshaven', 'bat-watch':'cover', field:'cover',
  workshop:'feature', service:'feature', visit:'stillness', mediation:'stillness', pierogi:'essence', menu:'essence',
  care:'hugo', food:'bistro', spaces:'katachi', stays:'cover',
  software:'auralink', advisory:'crosshaven', exhibit:'folio', program:'type',
  'walking-route':'cover', skywatching:'cover', counter:'essence', handoff:'stillpoint', intake:'feature',
};

const originalGuideReferences = {
  'Walking tours':'walking-route',
  'Skywatching sessions':'skywatching',
  'Pop flavors':'counter',
  'Refill counter':'counter',
  'Archive services':'handoff',
  'Audiobook services':'handoff',
  'Upholstery repairs':'intake',
  'Shoe repairs':'intake',
  'Tool lending':'intake',
  'Heat pump services':'intake',
};

export function originalWebsitePlan(input) {
  const business = {...input,description:websiteDescription(input.description)};
  const {guide} = templateSubject(business,businessBrief(business.description));
  const reference = getDesignBuildPlan(business,'proof',originalGuideReferences[guide?.topic[1]]);
  const preferred = originalLayouts[reference.id] || 'feature';
  const matched = templatePhotos(preferred,business);
  const approvedPhoto = business.photoApproved && business.photo;
  // Some frames require photography. An unmatched subject can still have
  // a complete page with its own typography, offers and motion.
  const photoRequired = ['cover','feature','launch'].includes(preferred);
  const useType = photoRequired && !approvedPhoto && (!matched.hero || matched.hero === photos.darkWave);
  const layout = useType ? 'type' : preferred;
  const images = useType ? templatePhotos(layout,business) : matched;
  return { layout, reference, business, images };
}
