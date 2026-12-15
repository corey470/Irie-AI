import { FAL_ASSETS, FAL_ASSET_FILE } from './fal.js';
import fs from 'node:fs';
import path from 'node:path';
import { siteImagesFor } from '../shared/siteImages.js';
import { colors } from '../shared/artDirection.js';

// Only local catalog files and saved project images are eligible for offline review.
export function withCover(site) {
  const design = site.design;
  if (!design?.business) return site;
  if (site.media?.image) {
    const name = site.media.image.match(/^\/api\/fal\/assets\/([^/]+)$/)?.[1];
    const mime = {'.jpg':'jpeg','.webp':'webp','.png':'png','.avif':'avif','.gif':'gif'}[path.extname(name || '')];
    if (!mime || !FAL_ASSET_FILE.test(name)) return site;
    const file = path.join(FAL_ASSETS,name);
    if (!fs.existsSync(file)) return site;
    const image = 'data:image/'+mime+';base64,'+fs.readFileSync(file).toString('base64');
    return {...site,media:{...site.media,image}};
  }
  const assets = siteImagesFor(design.catalog);
  const photo = design.business.photo;
  if (!photo || ![assets?.hero,assets?.example,...(assets?.gallery || [])].includes(photo)) return site;
  const built = path.join(process.cwd(),'dist',photo);
  const file = fs.existsSync(built) ? built : new URL('../public'+photo,import.meta.url);
  const mime = photo.endsWith('.jpg') ? 'jpeg' : 'webp';
  const src = 'data:image/'+mime+';base64,'+fs.readFileSync(file).toString('base64');
  return {...site,design:{...design,business:{...design.business,photo:src}}};
}

// Measure geometry, not just the presence of an override in the markup.
async function inspectDirection(palettes) {
  const root = document.querySelector('.designed-site[data-template],.designed-site[data-edition="studio"]');
  if (!root) return null;
  await document.fonts.ready;
  const title = root.querySelector('h1');
  if (!title) return null;
  const copy = root.querySelector('.designed-hero-copy');
  const media = root.querySelector('.designed-hero-media');
  const image = media?.querySelector('img');
  const local = image?.getAttribute('src')?.startsWith('data:image/');
  if (local) await image.decode().catch(()=>{});
  const loaded = local && image.naturalWidth > 0;
  const cover = root.querySelector('.designed-hero').dataset.layout === 'cover';
  const {hero,headings,colors,services} = root.dataset;
  const issues = [], verified = [];
  const check = (label,ok) => ok ? verified.push(label) : issues.push(label+' mismatch');
  if (local && !loaded) issues.push('Unreadable cover');
  if (hero) {
    const a = copy.getBoundingClientRect(), b = media?.getBoundingClientRect();
    const align = getComputedStyle(copy).textAlign;
    const matches = hero === 'center' ? !b && align === 'center' :
      b?.width > 0 && b.height > 0 && (hero === 'cover'
        ? b.left <= a.left && b.right >= a.right && b.bottom >= a.bottom && align === 'center'
        : innerWidth <= 760 ? b.top >= a.bottom - 1 :
          hero === 'left' ? b.right <= a.left + 1 : b.left >= a.right - 1);
    check('Hero',matches);
    if (hero !== 'center' && !loaded) issues.push('Photo unavailable offline');
  }
  if (headings) check('Headings',getComputedStyle(title).fontFamily.startsWith(headings === 'serif' ? 'Georgia' : 'system-ui'));
  if (colors) {
    const expected = palettes[colors][0].slice(1).match(/../g).map(v=>parseInt(v,16)).join(', ');
    check('Palette',getComputedStyle(root).backgroundColor === 'rgb('+expected+')');
  }
  if (services) {
    const list = root.querySelector('#services .designed-services');
    const first = list?.querySelector('li');
    const second = first?.nextElementSibling;
    check('Services',services === 'accordion' ? root.querySelector('#services details summary')?.offsetHeight > 0 :
      first?.offsetHeight > 0 && (services === 'cards' ? parseFloat(getComputedStyle(first).borderLeftWidth) > 0 &&
        (!second || innerWidth < 900 || second.offsetTop === first.offsetTop) :
        !parseFloat(getComputedStyle(first).borderLeftWidth) && (!second || second.offsetTop > first.offsetTop)));
  }
  const result = {issues,verified,photo:loaded ? 'loaded' : media ? 'offline' : 'none'};
  if (cover && !loaded) return result;
  title.scrollIntoView({block:'center',behavior:'instant'});
  const range = document.createRange();
  range.selectNodeContents(title);
  const boxes = Array.from(range.getClientRects(),r=>[r.x,r.y,r.width,r.height]);
  const rgb = getComputedStyle(title).color.match(/[\d.]+/g)?.map(Number);
  if (rgb?.length !== 3 || !boxes.length) return result;
  title.style.visibility = 'hidden';
  return {...result,sample:{boxes,rgb}};
}

// Decode the masked screenshot in the isolated browser. Only derived numbers
// leave the check. Sample inside each text line, ignoring empty margins.
async function measureContrast({png,boxes,rgb}) {
  const img = new Image();
  img.src = 'data:image/png;base64,'+png;
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img,0,0);
  const pixels = ctx.getImageData(0,0,img.width,img.height).data;
  const lum = (r,g,b) => [r,g,b].reduce((sum,v,i)=>{
    const c = v/255;
    return sum + [0.2126,0.7152,0.0722][i]*(c <= .04045 ? c/12.92 : ((c+.055)/1.055)**2.4);
  },0);
  const fg = lum(...rgb);
  const ratios = [];
  for (const [x,y,w,h] of boxes) {
    for (let j = Math.max(0,Math.round(y+h*.2)); j < Math.min(y+h*.8,img.height); j+=5) {
      for (let i = Math.max(0,Math.round(x+2)); i < Math.min(x+w,img.width); i+=5) {
        const k = (j*img.width+i)*4;
        const bg = lum(pixels[k],pixels[k+1],pixels[k+2]);
        ratios.push((Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05));
      }
    }
  }
  ratios.sort((a,b)=>a-b);
  return ratios.length ? Math.floor(ratios[Math.floor(.05*ratios.length)]*100)/100 : null;
}

export async function inspectVisuals(page) {
  const result = await page.evaluate(inspectDirection,colors);
  if (!result) return null;
  const {sample,...visual} = result;
  if (sample) {
    const png = (await page.screenshot({timeout:5000})).toString('base64');
    visual.contrast = await page.evaluate(measureContrast,{png,...sample});
    if (visual.contrast === null) visual.issues.push('Headline outside viewport');
    else if (visual.contrast < 3) visual.issues.push('Headline contrast');
    await page.evaluate(()=>{
      document.querySelector('.designed-site h1').style.removeProperty('visibility');
      scrollTo(0,0);
    });
  }
  return visual;
}
