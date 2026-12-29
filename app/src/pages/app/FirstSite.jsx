import StyleCanvas, { ViewSwitch } from '../../components/StyleCanvas.jsx';
import GuidePicker from '../../components/GuidePicker.jsx';
import { customerWorkspace } from '../../lib/beta.js';
import React, { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, useRouter } from '../../lib/router.jsx';
import { api, patch, post } from '../../lib/api.js';
import { useSession } from '../../lib/session.jsx';
import { photos } from '../../../shared/photoLibrary.js';
import { originalWebsitePlan, suggestedPhotos } from '../../../shared/templatePhotos.js';
import { businessBrief, websiteDescription } from '../../../shared/businessBrief.js';
import { ANIMATION_LEVELS } from '../../../shared/templates.js';
import { SITE_MOTION, SITE_STARTERS, SITE_STARTS, siteStarter } from '../../../shared/websiteStudio.js';
import WebsitePreviewFrame from '../../components/WebsitePreviewFrame.jsx';
import { Logo } from '../../components/Ui.jsx';
import BrandBoardFields from '../../components/BrandBoardFields.jsx';
import { emptyBrandBoard } from '../../../shared/brandBoard.js';
import '../../styles/first-site.css';

const samples = [photos.kilnShelf, photos.mugs, photos.clay, photos.porcelain];
const layouts = [SITE_STARTS[0], ...SITE_STARTERS.filter(item => item.hasSampleDraft)];
export default function FirstSite({ starter, sourceAgent, initialBrief='', kind='both' }) {
  const { user, refresh } = useSession();
  const { navigate } = useRouter();
  const [index,setIndex] = useState(() => layouts.findIndex(x => x.id === (starter?.id || (customerWorkspace ? 'original' : 'bistro'))));
  const layout = layouts[index] || layouts[0];
  const original = layout.id === 'original';
  const [guide,setGuide]=useState(null);
  const [readingGuide,setReadingGuide]=useState(false);
  const [motion,setMotion] = useState(2);
  const animation = original ? motion : 1;
  const cost = Math.round(10 * ANIMATION_LEVELS.find(item => item.level === animation).credits);
  const [error,setError] = useState('');
  const [stage,setStage] = useState('');
  const [brandBoard,setBrandBoard]=useState(emptyBrandBoard);
  const [draft,setDraft] = useState(null);
  const savedBusiness=sourceAgent?.business;
  const [brief,setBrief] = useState(savedBusiness?.description || savedBusiness?.services?.join('\n') || initialBrief);
  const [product,setProduct]=useState(kind);
  const [override,setOverride] = useState(savedBusiness?.services?.length ? savedBusiness.services.join('\n') : null);
  const descriptionInput = original ? websiteDescription(brief) : brief;
  const parsed = businessBrief(descriptionInput);
  const services = override===null ? parsed.services : [...new Set(override.split('\n').map(s=>s.trim()).filter(Boolean))];
  const [business,setBusiness]=useState(savedBusiness?.name || '');
  const facts = {name:business,description:parsed.description,services};
  const plan = original && descriptionInput.trim() ? originalWebsitePlan(facts) : null;
  const previewLayout = plan ? siteStarter(plan.layout) : original ? null : layout;
  const suggestions = previewLayout && descriptionInput.trim() ? suggestedPhotos(previewLayout.id,facts) : [];
  const [phone,setPhone]=useState(false);
  const [sample,setSample]=useState(0);
  const [designOpen,setDesignOpen]=useState(false);
  const [candidate,setCandidate]=useState(null);
  const [city,setCity]=useState(savedBusiness?.city || '');
  const more=useRef(null);
  const lock = useRef(false);

  async function build(event) {
    event.preventDefault();
    if (lock.current || readingGuide || more.current?.open) return;
    const fields = new FormData(event.currentTarget);
    const name = fields.get('business').trim();
    if (!name || !descriptionInput.trim()) return setError('Add your business name and describe what you offer.');
    if (services.length > 12 || services.some(s => s.length > 100)) return setError('Edit the list to include up to 12 offerings, up to 100 characters each.');
    if (descriptionInput.length>450 && (parsed.description || !services.length)) return setError('Keep your business description to 450 characters or fewer.');
    const description = parsed.description || (!services.length ? descriptionInput.trim() : '');
    lock.current = true;
    setError('');
    try {
      setStage('Saving your details…');
      const project = draft || (await post('/api/projects', {
        name, kind:product, fromAgent:sourceAgent && product==='both' ? {id:sourceAgent.id,updatedAt:sourceAgent.updatedAt} : undefined, studio:{start:layout.id,manual:true}
      })).project;
      setDraft(project);
      const booking = original ? fields.get('booking').trim() : '';
      const path='/api/projects/'+project.id;
      const configured = booking || project.studio?.booking
        ? (await api(path+'/studio',{method:'PUT',body:{booking,updatedAt:project.updatedAt}})).project : project;
      setDraft(configured);
      const saved = await patch(path+'/facts', {
        name, description, services, mode:'from-scratch', city:fields.get('city').trim(), hoursText:fields.get('hours')?.trim() || '',
        ...(original ? {phone:fields.get('phone'),customerProcess:fields.get('customerProcess'),customerQuestions:fields.get('customerQuestions')} : {}),
        updatedAt:configured.updatedAt
      });
      setDraft(saved.project);
      setStage('Building your preview…');
      await post('/api/projects/'+project.id+'/design-site', {
        model:'irie-template', animation, brandBoard, updatedAt:saved.project.updatedAt,
        ...(original && guide ? {importedGuide:guide} : {}),
        ...(!original ? {templatePhoto:true, templateArt:true} : {})
      });
      await refresh();
      navigate('/projects/'+project.id+'?view=preview',{replace:true});
    } catch (err) {
      setError(err.message || 'We couldn’t build the preview. Open your draft to continue.');
      setStage('');
      lock.current = false;
    }
  }

  const activeStyle=original ? candidate || guide : null;
  const sampleSite=!descriptionInput.trim() && !business.trim();
  const travel=/\b(?:airport (?:transportation|transfer|pickup)|private (?:driver|car service)|chauffeur|cruise transfer)s?\b/i.test(descriptionInput);

  const matches=suggestions.filter(src=>src!==photos.darkWave);
  const images=sampleSite ? samples : original && travel ? [photos.rideCarnival,photos.rideBuzz,photos.ridePort] : matches;
  const locked=!!draft || !!stage || readingGuide;
  function chooseLayout(value) {
    if (locked) return;
    setSample(0);
    setIndex(value);
  }
  return <main className="first-site">
    <header><Link to="/" aria-label="IRiE AI home"><Logo /></Link><Link to="/projects">My projects <span aria-hidden="true">↗</span></Link></header>
    <section aria-labelledby="first-site-title">
      <form onSubmit={build} onInvalidCapture={event=>{
        if (designOpen) flushSync(()=>setDesignOpen(false));
        if (more.current?.contains(event.target) && !more.current.open) more.current.showModal();
      }}>
        <fieldset data-panel={original ? designOpen ? "design" : "business" : "all"} className="first-settings" disabled={!!stage} aria-label="Website details">
          <div className="first-intro">
            <h1 id="first-site-title">{customerWorkspace ? product === 'both' ? 'Build your talking website' : 'Build your website' : 'Make it yours.'}</h1>
            {sourceAgent && <p>This site stays linked to {sourceAgent.rehearsal.name}. Review the business details below before building.</p>}
          </div>
          {original && <div className="first-switch" role="group" aria-label="Builder controls">
            <button type="button" aria-pressed={!designOpen} onClick={()=>setDesignOpen(false)}>Business details</button>
            <button type="button" aria-pressed={designOpen} onClick={()=>setDesignOpen(true)}>Design guide{guide ? ' ✓' : ''}</button>
          </div>}
          <div className="first-pair">
            <label>Business name<input name="business" value={business} onChange={e=>{setBusiness(e.target.value);if(!brief.trim())setSample(0)}} maxLength={100} required placeholder="Juniper Grill" /></label>
            {customerWorkspace && <label>Project type<select value={product} disabled={!!draft} onChange={e=>setProduct(e.target.value)}>
              <option value="both">Talking website with {sourceAgent?.rehearsal.name || 'Mia'}</option><option value="website">Website only</option>
            </select></label>}
          </div>
          <label>What do you offer?<textarea name="services" required rows={2} maxLength={1250} value={brief}
            onChange={e=>{setSample(0);setBrief(e.target.value)}} placeholder="We’re a neighborhood bistro serving smash burgers, hand-cut fries and shakes." /></label>
          {brief.trim() && <div className="first-offers">
            {override===null ? <>
              <div><strong>{services.length ? 'Offerings' : 'Description only'}</strong>
                <button type="button" onClick={()=>setOverride(services.join('\n'))}>{services.length ? 'Edit list' : 'Add offerings'}</button></div>
              <ul>{services.map(s=><li key={s}>{s}</li>)}</ul>
            </> : <>
              <label>Offerings · one per line<textarea rows={3} placeholder="Pancakes: ricotta and orange zest" value={override} onChange={e=>setOverride(e.target.value)} /></label>
              <button type="button" onClick={()=>setOverride(null)}>Use detected list</button>
            </>}
          </div>}
          <div className="first-pair">
            <label>City (optional)<input name="city" value={city} onChange={e=>setCity(e.target.value)} maxLength={80} placeholder="Orlando" /></label>
            <label>Hours (optional)<input name="hours" maxLength={200} placeholder="Tue–Sat, 9–5" defaultValue={savedBusiness?.hoursText}/></label>
          </div>
          {original && <>
            <button className="first-extra" aria-haspopup="dialog" type="button" onClick={()=>more.current.showModal()}>Booking, phone &amp; FAQs <span aria-hidden="true">+</span></button>
            <dialog ref={more} onKeyDown={e=>{if(e.key==='Enter' && e.target.tagName==='INPUT'){e.preventDefault();more.current.close();}}} className="first-dialog" aria-label="More business details">
              <div className="first-bar"><strong>More business details</strong>
                <button type="button" aria-label="Close business details" onClick={()=>more.current.close()}>×</button>
              </div>
              <label>Booking or inquiry link<input name="booking" type="url" maxLength={600} placeholder="https://your-business.com/book" /></label>
              <label>Customer phone<input name="phone" type="tel" maxLength={45} /></label>
              <label>How it works · one step per line<textarea name="customerProcess" rows={3} maxLength={3200} placeholder="Choose a service | Tell us which option you need." /></label>
              <label>Common questions · one per line<textarea name="customerQuestions" rows={3} maxLength={3200} placeholder="Do you take walk-ins? | Please book before visiting." /></label>
              <button type="button" className="first-build first-done" onClick={()=>more.current.close()}>Done</button>
            </dialog>
          </>}
          <details className="first-note"><summary>Brand colors and direction</summary>
            <BrandBoardFields value={brandBoard} onChange={setBrandBoard} disabled={!!stage} />
          </details>
          {original && <GuidePicker compact preview={setCandidate} onReading={setReadingGuide} guide={guide} change={setGuide}/>}
        </fieldset>
        <div className="first-submit">
          {error && <p role="alert">{error}</p>}
          {draft && !stage && <Link to={'/projects/'+draft.id}>Continue in your saved draft →</Link>}
          <button type="submit" className="first-build" disabled={!!stage || readingGuide || user.credits < cost}>
            {stage || 'Build my preview'} <span aria-hidden="true">→</span>
          </button>
          <p className="first-note" role="status">{stage || (readingGuide ? candidate ? 'Apply or cancel the design guide to continue.' : 'Reading design…'
            : user.credits < cost ? 'You need '+cost+' credits to build this preview.' : cost+' of '+ user.credits +' IRiE credits · No paid model calls')}</p>
        </div>
      </form>
      <div className="first-layout" aria-label="Design workspace" role="region">
        <div className="first-tools">
          <div className="first-picker">
            <button type="button" disabled={locked} aria-label="Previous layout" onClick={()=>chooseLayout((index-1+layouts.length)%layouts.length)}>←</button>
            <select aria-label="Website layout" disabled={locked} value={layout.id} onChange={e=>chooseLayout(layouts.findIndex(x=>x.id===e.target.value))}>
              {layouts.map(l=><option key={l.id} value={l.id}>{l.id === 'original' ? 'Start from scratch' : l.label}</option>)}
            </select>
            <button type="button" disabled={locked} aria-label="Next layout" onClick={()=>chooseLayout((index+1)%layouts.length)}>→</button>
          </div>
          {original && <label className="first-motion">Motion<select disabled={!!stage} aria-label="Motion" value={motion} onChange={event=>setMotion(Number(event.target.value))}>
            {SITE_MOTION.map(item=><option key={item.value} value={item.value}>{item.label}</option>)}
          </select></label>}
          <ViewSwitch phone={phone} change={setPhone}/>
        </div>
        <div className="first-stage" data-phone={phone}>
          {original ? <StyleCanvas business={business} services={services} city={city} guide={activeStyle}
            description={parsed.description} image={images[sample] || images[0]} example={sampleSite} />
            : <div className="first-frame" inert><WebsitePreviewFrame src={'/starter/'+previewLayout.id} mobile={phone}/></div>}
        </div>
        <div className="first-caption">
          <span aria-live="polite">{original ? (activeStyle ? 'Style sample · '+activeStyle.family : sampleSite ? 'Sample site · Ceramics studio' :
            plan ? 'Style sample · '+plan.reference.label : 'Style sample · Your business')
            : plan ? 'Suggested layout · '+plan.reference.label : 'Sample '+index+' of '+(layouts.length-1)}</span>
          {previewLayout && (plan || !original) && <a href={plan ? plan.reference.template : '/starter/'+previewLayout.id+'?gallery=1'} target="_blank" rel="noopener noreferrer">
              {plan ? 'View design reference ↗' : 'View full layout ↗'}
            </a>}
        </div>
        {images.length>0 && <div className="first-photos">
          <div>{images.slice(0,6).map((src,i)=>original ?
            <button type="button" key={src} aria-label={'Preview sample photo '+(i+1)} aria-pressed={i===sample}
              onClick={()=>setSample(i)}><img src={src} alt=""/></button>
            : <img key={src} src={src} alt=""/>)}</div>
          <span>{sampleSite ? 'Try a different cover' : 'Sample images · Change photos in the editor'}</span>
        </div>}
        {brief.trim() && !images.length && <p className="first-note">Type-led sample · Add your own photos in the editor.</p>}
        <div className="first-links">{!stage && (customerWorkspace ? <Link to="/projects">Explore all project types</Link> : <Link to="/projects/new">Open the full builder instead</Link>)}</div>
      </div>
    </section>
  </main>;
}
