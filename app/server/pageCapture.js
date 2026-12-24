import { hasRideJourney, ridePhotos } from '../shared/rideJourneyData.js';
import {showcaseMedia} from '../shared/showcaseExamples.js';
import {authoredTemplateFor} from '../shared/authored/index.js';
import {exportSiteHtml} from '../shared/exportSite.js';
import {libraryPaths} from '../shared/photoLibrary.js';
import {publicAsset} from './publicAsset.js';
import path from 'node:path';
import { siteImagesFor } from '../shared/siteImages.js';
import { withCover } from './visualReview.js';
import {visibleSite} from '../shared/siteEdits.js';

export {publicAsset};
export function reviewPage(input) {
  const base=withCover(visibleSite(input));
  const allowed=siteImagesFor(base.design.catalog)?.gallery || [];
  const embed=src=>libraryPaths.has(src) || showcaseMedia.has(src) || allowed.includes(src)
    ? 'data:image/'+(src.endsWith('.jpg')?'jpeg':'webp')+';base64,'+publicAsset(src).toString('base64')
    : src;
  const design={...base.design};
  if (hasRideJourney(base)) {
    design.rideJourneyPhotos=Object.fromEntries(Object.entries(ridePhotos).map(([key,src])=>
      [key,'data:image/webp;base64,'+publicAsset(src).toString('base64')]));
    if (!input.design.business.photo || libraryPaths.has(input.design.business.photo)) {
      design.business={...design.business,photo:design.rideJourneyPhotos.buzz};
    }
  }
  if(design.business?.chapter) design.business={...design.business,chapter:embed(design.business.chapter)};
  if(design.roadPhotos) design.roadPhotos=design.roadPhotos.map(embed);
  const sections=base.sections.map(s=>{
    if(s.type==='gallery') return {...s,photos:(s.photos||[]).map(embed)};
    if(s.type==='showcase') return {...s,photo:embed(s.photo),items:s.items.map(item=>({...item,image:embed(item.image)}))};
    return s;
  });
  return {...base,design,sections};
}

export function reviewHtml(site) {
  const template=authoredTemplateFor(site.design);
  const assetUrl=template?file=>{
    if(!/^[a-z0-9_.-]+$/i.test(file)) throw Error('Invalid template asset');
    const type={'.woff2':'font/woff2','.webp':'image/webp','.css':'text/css'}[path.extname(file)];
    if(!type) throw Error('Unknown asset');
    return 'data:'+type+';base64,'+publicAsset(template.assetDir+file).toString('base64');
  }:undefined;
  return exportSiteHtml(reviewPage(site),{assetUrl});
}

async function measurePage(){
  const images=[...document.images];
  for(const image of images) image.loading='eager';
  await Promise.all(images.filter(img=>img.src.startsWith('data:')).map(img=>img.decode().catch(()=>{})));
  await document.fonts.ready;
  const native=!document.querySelector('.designed-site');
  const sectionNodes=[...document.querySelectorAll(native?'main section,footer':'.designed-hero,.designed-section,.scratch-offerings,.scratch-guide,.designed-foot')];
  const pieces=sectionNodes.map(el=>el.dataset.piece || el.id || (el.matches('footer')?'footer':'hero'));
  const button=document.querySelector('.designed-hero .designed-cta,.plan-hero .plan-button,.cine-hero .cine-button,.intro .hero-action,.hero a[href]');
  const bounds=button?.getBoundingClientRect();
  const photo=document.querySelector('.designed-hero-media img,.scratch-media img');
  let crop;
  if(photo?.naturalWidth && photo.offsetHeight && getComputedStyle(photo).objectFit==='cover') {
    const factor=(photo.naturalWidth/photo.naturalHeight)/(photo.offsetWidth/photo.offsetHeight);
    crop=Math.round((1-Math.min(factor,1/factor))*100);
  }
  const issues=[];
  if (photo?.naturalWidth && photo.closest('.ir-slot.ir-photo,.scratch-media') && (!photo.offsetWidth || !photo.offsetHeight))
    issues.push('Hero photo has no visible area');
  const titleBox=document.querySelector('h1')?.getBoundingClientRect();
  const art=[...document.querySelectorAll('.designed-hero img,.designed-hero svg')].map(n=>n.getBoundingClientRect())
    .filter(r=>r.width*r.height>innerWidth*innerHeight*.04).sort((a,b)=>b.width*b.height-a.width*a.height)[0];
  const placement=!art||!titleBox?'text':art.bottom<=titleBox.top+5?'above':art.top>=titleBox.bottom-5?'below':
    art.right<=titleBox.left+10?'left':art.left>=titleBox.right-10?'right':'overlap';
  for(const link of document.querySelectorAll('.designed-hero a[href]')){
    const box=link.getBoundingClientRect();
    if(!box.height)continue;
    const x=box.x+box.width/2,y=box.y+box.height/2;
    if(y>=0 && y<innerHeight && !link.contains(document.elementFromPoint(x,y)))issues.push('Obstructed hero link');
  }
  const luma=value=>{
    const rgb=value.match(/[\d.]+/g)?.map(Number);
    return rgb?.length===3?rgb.reduce((sum,n,i)=>{
      const x=n/255;
      return sum+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
    },0):null;
  };
  let measured=0;
  for (const el of document.querySelectorAll('.ir-slot :is(p,h1,h2,summary,li,a,dt,dd,blockquote),.ir-slot > span,.designed-nav .designed-brand')){
    if(!el.offsetHeight) continue;
    const owner=el.closest('[data-piece]')?.dataset.piece || 'header';
    const box=el.getBoundingClientRect();
    if(box.left < -2 || box.right>innerWidth+2 || (el.clientWidth && el.scrollWidth>el.clientWidth+2)) issues.push(owner+' overflows');
    const fg=luma(getComputedStyle(el).color);
    let bg=null;
    for(let n=el;n&&bg===null;n=n.parentElement) bg=luma(getComputedStyle(n).backgroundColor);
    if(fg!==null && bg!==null){
      measured++;
      if((Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05)<(parseFloat(getComputedStyle(el).fontSize)>=24?3:4.5)) issues.push(owner+' contrast');
    }
  }
  if(native || !measured) {
    for(const el of document.querySelectorAll('main h1,main h2,footer')){
      if(!el.offsetHeight) continue;
      const box=el.getBoundingClientRect();
      if(box.left < -2 || box.right>innerWidth+2 || (el.scrollWidth>el.clientWidth+2 && !el.matches('body[data-template="open-road"] #wrapper header :is(h1,h2)'))) issues.push('Heading or footer overflows');
      measured++;
    }
  }
  const fonts=[...document.fonts].filter(font=>font.family==='IrieEditorial');
  if(fonts.length && !fonts.some(font=>font.status==='loaded')) issues.push('Display font unavailable');
  const links=[...document.querySelectorAll('a[href^="#"]')].filter(el=>el.offsetHeight);
  for(const a of links) {
    const destination=document.getElementById(a.getAttribute('href').slice(1));
    if(!destination?.offsetHeight) issues.push('Unreachable action');
  }
  if(document.querySelector('[data-art]') && bounds && (bounds.bottom>innerHeight || bounds.height<44)) issues.push('Hero action position');
  const broken=images.filter(i=>!i.naturalWidth);
  if(broken.some(i=>i.src.startsWith('data:'))) issues.push('Unreadable image');
  return {height:document.documentElement.scrollHeight,pieces,crop,placement,images:images.filter(i=>!i.closest('[data-inset]')).length,unavailable:broken.length,
    actionBottom:bounds?Math.round(bounds.bottom):null,title:Math.round(parseFloat(getComputedStyle(document.querySelector('h1')).fontSize)),
    measured,anchors:links.length,font:fonts.length?'Instrument Serif':'System',issues:[...new Set(issues)]};
}

export async function capturePage(page) {
  const info=await page.evaluate(measurePage);
  if(info.height<1 || info.height>15500) throw Error('Page too tall for screenshot review');
  const jpeg=(await page.screenshot({fullPage:true,type:'jpeg',quality:84,animations:'disabled',timeout:8000})).toString('base64');
  // The private comparison keeps its unmasked JPEG. Only the model contact
  // sheet masks form controls and common text contact details before downscaling.
  const images=await page.evaluate(async source=>{
    const img=new Image();
    img.src='data:image/jpeg;base64,'+source;
    await img.decode();
    const canvas=document.createElement('canvas');
    const ratio=Math.min(1,1080/img.width,4500/img.height);
    canvas.width=Math.ceil(img.width*ratio);
    canvas.height=Math.ceil(img.height*ratio);
    canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
    const jpeg=canvas.toDataURL('image/jpeg',.83).split(',')[1];
    const masked=document.createElement('canvas');
    masked.width=img.width;masked.height=img.height;
    const paint=masked.getContext('2d');
    paint.drawImage(img,0,0);
    paint.fillStyle='#818181';
    let maskCount=0;
    const mask=r=>{
      if(!r.width||!r.height)return;
      paint.fillRect(Math.floor(r.left+scrollX)-3,Math.floor(r.top+scrollY)-3,Math.ceil(r.width)+6,Math.ceil(r.height)+6);
      maskCount++;
    };
    document.querySelectorAll('input,textarea,select,[contenteditable],a[href^="tel:"],a[href^="mailto:"],.designed-contact dd')
      .forEach(el=>mask(el.getBoundingClientRect()));
    const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    for(let node=walker.nextNode();node;node=walker.nextNode()){
      if(node.parentElement.closest('style,script'))continue;
      for(const match of node.data.matchAll(/[\w.+-]+@[\w.-]+\.[a-z]{2,}|\+?\d[\d ().-]{5,}\d/gi)){
        const range=document.createRange();
        range.setStart(node,match.index);range.setEnd(node,match.index+match[0].length);
        for(const r of range.getClientRects())mask(r);
      }
    }
    // Arrange the whole page in reading order in two or three strips for vision.
    const count=Math.min(4,Math.max(1,Math.round(Math.sqrt(img.height/img.width))));
    const step=Math.ceil(img.height/count);
    const scale=Math.min(1,1400/(img.width*count),1280/step);
    const w=Math.floor(img.width*scale),h=Math.floor(step*scale);
    canvas.width=count*(w+6)-6;canvas.height=h;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#808080';ctx.fillRect(0,0,canvas.width,h);
    for(let i=0;i<count;i++) ctx.drawImage(masked,0,i*step,img.width,step,i*(w+6),0,w,h);
    return {jpeg,maskVersion:1,maskCount,sheet:canvas.toDataURL('image/jpeg',.79).split(',')[1]};
  },jpeg);
  return {...info,...images};
}

export async function checkMotion(page) {
  await page.emulateMedia({reducedMotion:'no-preference'});
  const result=await page.evaluate(async()=>{
    scrollTo(0,0);
    void document.body.offsetHeight;
    const animations=document.getAnimations().filter(a=>a.timeline===document.timeline);
    for(const a of animations) if(Number.isFinite(a.effect?.getComputedTiming().endTime)) a.finish();
    const visible=[...document.querySelectorAll('h1,.designed-hero .designed-cta')].every(el=>{
      for(let n=el;n;n=n.parentElement) if(getComputedStyle(n).opacity==='0'||getComputedStyle(n).visibility==='hidden') return false;
      return el.offsetHeight>0;
    });
    return {count:animations.length,visible};
  });
  await page.emulateMedia({reducedMotion:'reduce'});
  return result;
}
