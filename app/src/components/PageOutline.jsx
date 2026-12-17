import {roadPhotos} from '../../shared/authored/openRoad.js';
import React, { useState, useRef } from 'react';
import { Icon, Dialog } from './WorkspaceTools.jsx';
import { orderedSections, menuLinks, usesEntryImages } from '../../shared/pageOutline.js';
import { editSite, visibleSite } from '../../shared/siteEdits.js';

function Row({ id, name, text, icon='copy', images=[], hidden, toggle, children }) {
  const [open,setOpen]=useState(false);
  const expand=event=>{
    const row=event.currentTarget.closest('.outline-row');
    if (!open) requestAnimationFrame(()=>{
      const body=row.closest('.ws-settings-body');
      if (body && row.getBoundingClientRect().bottom > body.getBoundingClientRect().bottom)
        row.scrollIntoView({block:'start',behavior:'instant'});
    });
    setOpen(!open);
  };
  const title=images.length+' '+(images.length===1?'photo':'photos');
  return <section className="outline-row" data-part={id} data-open={open} data-hidden={hidden || false}>
    <div className="outline-summary">
      <button type="button" className="outline-expand" aria-expanded={open} onClick={expand}>
        {images.length ? <span className="outline-stack" title={title}>
          {images.slice(0,3).map((src,i)=><img key={i} alt="" src={src} />)}
        </span> : <span className="outline-tile"><Icon name={icon} size={18} /></span>}
        <span className="outline-caption"><b>{name}</b><span>{hidden?'Hidden':text}</span></span>
        {images.length>1 && <small>{title}</small>}
        <Icon name="down" />
      </button>
      {toggle && <button type="button" className="ws-icon" title={(hidden?'Show ':'Hide ')+name}
        aria-label={(hidden?'Show ':'Hide ')+name} onClick={toggle}><Icon name={hidden?'hidden':'eye'} /></button>}
    </div>
    {open && <div className="outline-fields">{children}</div>}
  </section>;
}

async function readPhoto(file) {
  if(!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size>16000000)
    throw Error('Choose a JPEG, PNG or WebP file up to 16 MB.');
  const image=await createImageBitmap(file);
  try {
    const canvas=document.createElement('canvas');
    for(const size of [1600,1280,960,720]) {
      const scale=Math.min(1,size/Math.max(image.width,image.height));
      canvas.width=Math.max(1,Math.round(image.width*scale));
      canvas.height=Math.max(1,Math.round(image.height*scale));
      const ctx=canvas.getContext('2d');
      ctx.fillStyle='#fff';
      ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(image,0,0,canvas.width,canvas.height);
      const jpeg=canvas.toDataURL('image/jpeg',.85);
      if(jpeg.length<=480000) return jpeg;
    }
    throw Error('Choose a smaller photo.');
  } finally { image.close(); }
}

function Photo({name,src,replacement,change,upload}) {
  const input=useRef(null);
  return <div className="outline-photo">
    {(replacement || src) && <img src={replacement || src} alt={name} />}
    <div>
      <span>{name}</span>
      <input ref={input} hidden type="file" accept="image/jpeg,image/png,image/webp" aria-label={'Choose '+name}
        onChange={e=>{
          const file=e.target.files[0];
          e.target.value='';
          if(file) upload(file,change);
        }}/>
      <button type="button" className="studio-secondary" onClick={()=>input.current.click()}>{src || replacement?'Replace photo':'Add photo'}</button>
      {replacement && <button className="irie-quiet" onClick={()=>change(undefined)}>Undo</button>}
    </div>
  </div>;
}

// Scripts stay disabled. The parent maps a click on rendered content to its editor.
function Preview({html,close,outline}) {
  const frame=useRef(null);
  const [ready,setReady]=useState(false);
  React.useEffect(()=>{
    // srcdoc initially exposes about:blank. Bind once the real DOM is parsed,
    // without waiting for load (which can wait for every external photo).
    let tick;
    const controller=new AbortController();
    function connect() {
      const doc=frame.current?.contentDocument;
      if (!doc || doc.URL!=='about:srcdoc' || doc.readyState==='loading') {
        tick=requestAnimationFrame(connect);
        return;
      }
      wire(doc,controller.signal);
      setReady(true);
    }
    connect();
    return ()=>{ cancelAnimationFrame(tick); controller.abort(); };
  },[html,outline]);
  function wire(doc,signal) {
    const selectors={
      menu:'.designed-nav,nav.nav',hero:'.designed-hero,section.intro,section.hero',
      footer:'footer',release:'#reveal,#details',services:'#services,#trips',visit:'#visit,#contact',
    };
    for(const row of outline.current.querySelectorAll('[data-part]')) {
      const key=row.dataset.part;
      for(const el of doc.querySelectorAll(selectors[key] || '#'+CSS.escape(key))) {
        el.setAttribute('data-editable',row.querySelector('b').textContent);
        el.addEventListener('click',e=>{
          e.preventDefault();
          e.stopPropagation();
          close();
          requestAnimationFrame(()=>{
            const button=row.querySelector('.outline-expand');
            if(button.getAttribute('aria-expanded')!=='true') button.click();
            button.focus({preventScroll:true});
            row.scrollIntoView({block:'start',behavior:'instant'});
          });
        },{capture:true,signal});
      }
    }
    doc.addEventListener('click',e=>e.preventDefault(),{signal});
  }
  const [mobile,setMobile]=useState(false);
  return <Dialog label="Draft preview" className="outline-preview" close={close}>
    <header><h2>{ready?'Click a section to edit':'Loading preview…'}</h2>
      <div className="ws-device">{['Desktop','Phone'].map((device,i)=><button key={device} aria-label={device}
        aria-pressed={mobile===Boolean(i)} onClick={()=>setMobile(Boolean(i))}><Icon name={device.toLowerCase()}/></button>)}</div>
      <button className="ws-icon" aria-label="Back to editing" onClick={close}><Icon name="close"/></button>
    </header>
    <iframe title="Unsaved website" sandbox="allow-same-origin" ref={frame} style={{visibility:ready?'visible':'hidden'}} data-mobile={mobile}
      srcDoc={html.replace('</head>','<style>[data-editable]:hover{outline:3px solid #48a8ff;outline-offset:-3px}[data-editable], [data-editable] *{cursor:pointer!important}html{scroll-behavior:auto!important}*,*::before,*::after{animation:none!important;transition:none!important}.rv{opacity:1!important;transform:none!important}</style></head>')}/>
  </Dialog>;
}

const names={services:'Services',faq:'FAQ',gallery:'Gallery',about:'About',steps:'Steps',pricing:'Pricing',visit:'Visit',reviews:'Reviews'};
const move=(list,i,j)=>{
  const next=[...list];
  [next[i],next[j]]=[next[j],next[i]];
  return next;
};

export default function PageOutline({site,values,update,field,save,busy,dirty}) {
  const outline=useRef(null);
  const [preview,setPreview]=useState('');
  const {frame,pageOrder}=values;
  const {design,media}=site;
  const rows=orderedSections({...design,pageOrder},values.sections);
  const links=design.sourceTemplate ? [] : menuLinks({...site,design:{...design,frame:null}},values.sections);
  const cover=media?.image || design.business?.photo;
  const landscapes='footerNote' in values && (site.example || design.templateArt) && !media ? roadPhotos.slice(0,design.roadPhotos?.length ?? 2).map((entry,i)=>({
    ...entry,title:design.roadPhotos && !site.example ? 'View '+(i+2) : entry.title,src:design.roadPhotos?.[i] || entry.src,replacement:values.landscapes?.[i],
  })) : [];
  const changeFrame=patch=>update({frame:{...frame,...patch}});
  const upload=(file,change)=>save(async()=>{
    const jpeg=await readPhoto(file);
    if (new Blob([JSON.stringify(values)]).size + jpeg.length > 1950000)
      throw Error('Save the photos you selected before adding another.');
    change(jpeg);
  });
  const showPreview=()=>save(async()=>{
    const draft=visibleSite(editSite(site,values));
    const {exportSiteHtml}=await import('../../shared/exportSite.js');
    setPreview(exportSiteHtml(draft));
  });
  return <>
    <div className="outline-toolbar"><h3>Parts of the page</h3>
      <button type="button" className="studio-secondary" onClick={showPreview} disabled={busy}><Icon name="eye"/> {dirty?'Preview changes':'Preview'}</button>
    </div>
    {preview && <Preview outline={outline} html={preview} close={()=>setPreview('')}/>}
    <fieldset ref={outline} className="page-outline" disabled={busy} aria-label="Page sections">
      {frame && <Row id="menu" name={design.sourceTemplate?'Header':'Menu'} icon="menu" text={frame.brand || design.business.name}
        hidden={frame.hideMenu} toggle={()=>changeFrame({hideMenu:!frame.hideMenu})}>
        <label className="studio-field">Site name<input value={frame.brand} placeholder={design.business.name} maxLength={100}
          onChange={e=>changeFrame({brand:e.target.value})}/></label>
        {links.map(([key,label])=><label className="studio-field" key={key}>{names[key] || 'Showcase'} link
          <input value={frame.labels[key] || ''} placeholder={label} maxLength={60}
            onChange={e=>changeFrame({labels:{...frame.labels,[key]:e.target.value}})}/></label>)}
        {site.booking && <p>Manage the booking link in Appointments.</p>}
      </Row>}
      <Row id="hero" name="Top of page" icon="photo" text={values.headline} images={[values.cover || cover,...landscapes.map(l=>l.replacement || l.src)].filter(Boolean)}>
        {media?.video ? <video controls preload="metadata" src={media.video} poster={cover}/> :
          cover && !media?.scene && (frame || design.sourceTemplate) &&
          <Photo name="Cover photo" src={cover} replacement={values.cover} change={cover=>update({cover})} upload={upload}/>}
        {landscapes.map(({src,title,replacement},i)=><Photo key={title} name={title} src={src} replacement={replacement} upload={upload}
          change={value=>update({landscapes:{...values.landscapes,[i]:value}})}/>)}
        {values.secondary && field('kicker','Small label',110)}
          {field('headline','Headline',160)}{field('intro','Text',800,3)}
          {values.destination && <>
            {field('action','Button',80)}
            <label className="studio-field">Button action
              <select value={values.destination} onChange={e => update({destination:e.target.value})}>
                <option value="auto">Automatic</option>
                {site.design.business.phone && <option value="call">Call the business</option>}
                {values.sections.filter(s => ['services','about','faq','gallery','visit','pricing','steps','reviews','showcase'].includes(s.type) && !s.hidden).map(s =>
                  <option key={s.type} value={s.type}>Scroll to {s.heading}</option>)}
                <option value="link">Open a link</option><option value="hide">Hide the button</option>
              </select>
            </label>
            {values.destination === 'link' && field('link','HTTPS link',1000)}
            {values.secondary && <>
              <label className="studio-field">Second button
                <select value={values.secondary.destination} onChange={e => update({secondary:{...values.secondary,destination:e.target.value}})}>
                  <option value="hide">Hidden</option>
                  {values.sections.filter(s => !s.hidden).map(s => <option key={s.type} value={s.type}>Scroll to {s.heading}</option>)}
                </select>
              </label>
              {values.secondary.destination !== 'hide' && <label className="studio-field">Second button label
                <input value={values.secondary.label} maxLength={80} onChange={e => update({secondary:{...values.secondary,label:e.target.value}})} />
              </label>}
            </>}
          </>}
      </Row>
      {values.release && <Row id="release" name="Product reveal" text={values.release.offer}>
        <label className="studio-field">Product<input value={values.release.offer} maxLength={160}
          onChange={e=>update({release:{...values.release,offer:e.target.value}})}/></label>
        {values.release.proof.map((text,i)=><label className="studio-field" key={i}>Detail {i+1}
          <input value={text} maxLength={160} onChange={e=>update({release:{...values.release,
            proof:values.release.proof.map((v,j)=>i===j?e.target.value:v)}})}/></label>)}
      </Row>}
      {rows.map((s,position)=>{
        const i=values.sections.indexOf(s), source=site.sections[i];
        const name=s.type==='showcase'?source.nav || 'Showcase':
          s.type==='services' && design.catalog==='bistro' ? 'Food menu' : names[s.type] || s.type;
        const edit=patch=>update({sections:values.sections.map(x=>x===s?{...x,...patch}:x),
          ...(patch.hidden && values.secondary?.destination===s.type ? {secondary:{...values.secondary,destination:'hide'}} : {}),
          ...(patch.hidden && values.destination===s.type ? {destination:'auto'} : {})});
        const single=s.type==='about'?design.business?.chapter:source.mode==='checklist'?source.photo:null;
        const images=s.order?s.order.map(id=>s.photos?.[id] || source.photos[id]):
          single?[s.replacement || single]:s.type==='showcase' && usesEntryImages(s.mode)?
          s.items.map(row=>row.replacement || source.items[row.source].image).filter(Boolean):[];
        return <Row key={s.type} id={s.type} name={name} text={s.heading} images={images} hidden={s.hidden}
          toggle={'hidden' in s ? ()=>edit({hidden:!s.hidden}):null}>
          {pageOrder && rows.length>1 && <div className="outline-move"><span>Section {position+1} of {rows.length}</span>
            <button className="irie-quiet" disabled={!position} onClick={()=>update({pageOrder:move(pageOrder,position,position-1)})}>Move up</button>
            <button className="irie-quiet" disabled={position===rows.length-1} onClick={()=>update({pageOrder:move(pageOrder,position,position+1)})}>Move down</button>
          </div>}
          <label className="studio-field">Heading<input value={s.heading} maxLength={180} onChange={e=>edit({heading:e.target.value})}/></label>
          <label className="studio-field">Text<textarea rows="3" value={s.body} maxLength={1600} onChange={e=>edit({body:e.target.value})}/></label>
          {single && <Photo name={name+' photo'} upload={upload} src={single} replacement={s.replacement} change={replacement=>edit({replacement})}/>}
          {s.order && <GalleryPhotos photos={source.photos} order={s.order} change={order=>edit({order})}
            renderPhoto={id=><Photo name={'Photo '+(id+1)} upload={upload} src={source.photos[id]} replacement={s.photos?.[id]}
              change={src=>edit({photos:{...s.photos,[id]:src}})}/>}/>}
          {s.items && <ItemList section={s} change={items=>edit({items})} upload={upload} source={source}/>}
        </Row>;
      })}
      {'footerNote' in values && <Row id="footer" icon="footer" name="Footer" text={values.footerNote || 'Template credits'}>
        {field('footerNote','Footer text',100)}
        <p>Template credits stay in the footer.</p>
      </Row>}
      {frame && <Row id="footer" icon="footer" name="Footer" text={frame.footer || design.business.name}
        hidden={frame.hideFooter} toggle={()=>changeFrame({hideFooter:!frame.hideFooter})}>
        <label className="studio-field">Footer text<input value={frame.footer} placeholder={design.business.name} maxLength={100}
          onChange={e=>changeFrame({footer:e.target.value})}/></label>
        {site.example && <p>Template previews keep their sample label.</p>}
      </Row>}
    </fieldset>
  </>;
}

function ItemList({ section, change, upload, source }) {
  const { items, type } = section;
  const [title, description] = ({showcase:['Title','Caption'],faq:['Question','Answer'],steps:['Step','Description'],pricing:['Plan','Monthly price']})[type] || ['Service','Description'];
  const update = (index, values) => change(items.map((row,i) => i === index ? {...row, ...values} : row));
  return <>
    {items.map((row,i) => <fieldset key={row.source ?? i}>
      {type==='showcase' && usesEntryImages(section.mode) && <Photo name={'Photo '+(i+1)} src={source.items[row.source].image}
        replacement={row.replacement} upload={upload} change={replacement=>update(i,{replacement})}/>}
      <label className="studio-field">{title} {i+1}
        <input value={row.name} maxLength={type==='showcase'?100:240} onChange={e => update(i,{name:e.target.value})} /></label>
      <label className="studio-field">{description} {i+1}
        <textarea rows="2" value={row.detail} maxLength={type==='showcase'?180:1000} onChange={e => update(i,{detail:e.target.value})} /></label>
      {type === 'showcase' && <label className="studio-field">{section.mode==='schedule'?'One row per line (time | event | room)':'Story'} {i+1}
        <textarea rows="4" value={row.story} maxLength={1200} onChange={e=>update(i,{story:e.target.value})} /></label>}
      {type === 'pricing' && <label className="studio-field">Annual price {i+1}
        <input value={row.annual || ''} maxLength={240} onChange={e=>update(i,{annual:e.target.value})} /></label>}
      <div className="irie-actions">
        <button className="irie-quiet" disabled={!i} onClick={()=>change(move(items,i,i-1))}>Move up</button>
        <button className="irie-quiet" disabled={i===items.length-1} onClick={()=>change(move(items,i,i+1))}>Move down</button>
        <button className="irie-quiet" disabled={items.length < 2} onClick={() => change(items.filter((_,j) => i !== j))}>Remove</button>
      </div>
    </fieldset>)}
    {type!=='showcase' && <button className="studio-secondary" disabled={items.length >= 30} onClick={() => change([...items,{name:'',detail:''}])}>
      Add {title.toLowerCase()}
    </button>}
  </>;
}

export function GalleryPhotos({ photos, order, change, renderPhoto }) {
  const available = photos.map((_,i) => i).filter(i => !order.includes(i));
  return [...order,...available].map((id,position) => {
    const selected = position < order.length;
    return <div key={id} className="irie-actions">
      {renderPhoto ? renderPhoto(id) : <img width="64" height="48" src={photos[id]} alt={'Photo ' + (id+1)} />}
      {selected && <button disabled={!position} className="irie-quiet" onClick={()=>change(move(order,position,position-1))}>Move up</button>}
      {selected && <button disabled={position===order.length-1} className="irie-quiet"
        onClick={()=>change(move(order,position,position+1))}>Move down</button>}
      <button className="irie-quiet" disabled={selected && order.length === 1}
        onClick={() => change(selected ? order.filter(n => n !== id) : [...order,id])}>
        {selected ? 'Remove photo' : 'Add back'}
      </button>
    </div>;
  });
}
