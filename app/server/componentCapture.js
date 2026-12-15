const selectors = {hero:'.designed-hero',services:'#services',about:'#about',footer:'.designed-foot'};
export function validTarget(key) { return Object.hasOwn(selectors,key); }

// Measure the unmodified component before the layout tests open menus and disclosures.
async function metrics(node) {
  await document.fonts.ready;
  await Promise.all([...node.querySelectorAll('img')].map(img=>img.src.startsWith('data:') && img.decode().catch(()=>{})));
  const r = node.getBoundingClientRect();
  const title = node.querySelector('h1,h2,.ir-identity') || node.querySelector('span');
  const titleBox = title?.getBoundingClientRect();
  const action = node.querySelector('.designed-cta');
  const button = action?.getBoundingClientRect();
  const out = [...node.querySelectorAll('*')].filter(el=>el.getClientRects().length && el.offsetWidth>0).some(el=>{
    const rect = el.getBoundingClientRect();
    return rect.left < r.left-2 || rect.right > r.right+2 || rect.bottom > r.bottom+2 ||
      rect.top < r.top-2 || (el.clientWidth && el.scrollWidth>el.clientWidth+2);
  });
  const color = (el,attr)=>getComputedStyle(el)[attr].match(/[\d.]+/g)?.map(Number);
  const light = p=>p.slice(0,3).reduce((sum,n,i)=>{
    const x=n/255;
    return sum+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
  },0);
  const fg = color(node,'color'), bg = color(node,'backgroundColor');
  const ratio = fg?.length===3 && bg?.length===3 ?
    Math.floor(100*(Math.max(light(fg),light(bg))+.05)/(Math.min(light(fg),light(bg))+.05))/100 : null;
  return {height:Math.round(r.height),width:Math.round(r.width),top:Math.round(r.top+scrollY),
    titleSize:title?Math.round(parseFloat(getComputedStyle(title).fontSize)):0,
    titleTop:titleBox?Math.round(titleBox.top-r.top):null,
    actionBottom:button?Math.round(button.bottom-r.top):null,
    actionSize:button?Math.round(button.height):null,
    contrast:ratio,clipped:out,rewritten:node.dataset.piece || null,
    brokenImage:[...node.querySelectorAll('img')].some(img=>!img.naturalWidth)};
}

// A normalized JPEG is small enough for a side-by-side review. Keep it in memory only.
async function analyze(png) {
  const img=new Image();
  img.src='data:image/png;base64,'+png;
  await img.decode();
  const canvas=document.createElement('canvas');
  const scale=Math.min(1,920/img.width,1000/img.height);
  canvas.width=Math.round(img.width*scale); canvas.height=Math.round(img.height*scale);
  const ctx=canvas.getContext('2d');
  ctx.drawImage(img,0,0,canvas.width,canvas.height);
  const {width:w,height:h}=canvas;
  const pixels=ctx.getImageData(0,0,w,h).data;
  let busy=0,total=0,first=h,last=0;
  for(let y=1;y<h-1;y+=3) {
    let edges=0;
    for(let x=2;x<w-2;x+=3) {
      const i=(y*w+x)*4;
      if(Math.abs(pixels[i+1]-pixels[i-7])>25 || Math.abs(pixels[i+1]-pixels[i+1-w*4])>25) edges++;
      total++;
    }
    busy+=edges;
    if(edges>Math.max(2,w*.005)) {first=Math.min(first,y);last=y;}
  }
  return {jpeg:canvas.toDataURL('image/jpeg',.81).split(',')[1],
    edgePercent:Math.round(1000*busy/Math.max(1,total))/10,
    quietTop:Math.round(100*first/h),quietBottom:Math.round(100*(h-last)/h)};
}

export async function captureComponent(page,key) {
  if(!validTarget(key)) throw Error('Unknown component');
  const node=page.locator(selectors[key]);
  const info=await node.evaluate(metrics,undefined,{timeout:3000});
  if(info.height>4200 || info.height<1) throw Error('Unsupported component height');
  const png=(await node.screenshot({timeout:7000,animations:'disabled'})).toString('base64');
  return {...info,...await page.evaluate(analyze,png)};
}
