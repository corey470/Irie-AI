import GuidePicker from '../../components/GuidePicker.jsx';
import { customerWorkspace } from '../../lib/beta.js';
import React, { useRef, useState } from 'react';
import { Link, useRouter } from '../../lib/router.jsx';
import { api, patch, post } from '../../lib/api.js';
import { useSession } from '../../lib/session.jsx';
import { photos } from '../../../shared/photoLibrary.js';
import { originalWebsitePlan, suggestedPhotos } from '../../../shared/templatePhotos.js';
import { businessBrief, websiteDescription } from '../../../shared/businessBrief.js';
import { ANIMATION_LEVELS } from '../../../shared/templates.js';
import { SITE_MOTION, SITE_STARTERS, SITE_STARTS, siteStarter } from '../../../shared/websiteStudio.js';
import WebsitePreviewFrame from '../../components/WebsitePreviewFrame.jsx';
import WebsiteSetupGuide from '../../components/WebsiteSetupGuide.jsx';
import { Logo } from '../../components/Ui.jsx';
import '../../styles/first-site.css';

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
  const lock = useRef(false);
  const move = delta => setIndex(i => (i + delta + layouts.length) % layouts.length);

  async function build(event) {
    event.preventDefault();
    if (lock.current || readingGuide) return;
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
        model:'irie-template', animation, updatedAt:saved.project.updatedAt,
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

  return <main className="first-site">
    <header><Link to="/" aria-label="IRiE AI home"><Logo /></Link><Link to="/projects">My projects</Link></header>
    <section aria-labelledby="first-site-title">
      <div className="first-intro">
        {customerWorkspace && <WebsiteSetupGuide talking={product === 'both'} current="website" />}
        <h1 id="first-site-title">{customerWorkspace ? product === 'both' ? 'Build your talking website' : 'Build your website' : 'Make it yours.'}</h1>
        <p>Describe what you offer and what customers should do next. IRiE will use your details to build the site and Mia’s preview.</p>
        {sourceAgent && <p>This site stays linked to {sourceAgent.rehearsal.name}. Review the business details below before building.</p>}
      </div>
      <form onSubmit={build}>
        <fieldset disabled={!!stage}>
          {customerWorkspace && <label>Project type<select value={product} disabled={!!draft} onChange={e=>setProduct(e.target.value)}>
            <option value="both">Talking website with {sourceAgent?.rehearsal.name || 'Mia'}</option><option value="website">Website only</option>
          </select></label>}
          <label>Business name<input name="business" value={business} onChange={e=>setBusiness(e.target.value)} maxLength={100} required placeholder="Juniper Grill" /></label>
          <label>What do you offer?<textarea name="services" required rows={3} maxLength={1250} value={brief}
            onChange={e=>setBrief(e.target.value)} placeholder="We’re a neighborhood bistro serving smash burgers, hand-cut fries and shakes." /></label>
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
          {!!suggestions.length && <div className="first-photos">
            <span>Sample images · Replace with your own in the editor</span>
            <div>{suggestions.slice(0,6).map(src=><img key={src} alt="" src={src}/>)}</div>
          </div>}
          {brief.trim() && suggestions.every(src=>src===photos.darkWave) && <p className="first-note">This layout starts with graphics or text. You can add your own photos in the editor.</p>}
          <label>Hours (optional)<input name="hours" maxLength={200} defaultValue={savedBusiness?.hoursText}/></label>
          {original && <label>Motion<select value={motion} onChange={event=>setMotion(Number(event.target.value))}>
            {SITE_MOTION.map(item=><option key={item.value} value={item.value}>{item.label}</option>)}
          </select></label>}
          {original && <details className="first-offers">
            <summary>Booking, customer steps and questions</summary>
            <label>Booking or inquiry link<input name="booking" type="url" maxLength={600} placeholder="https://your-business.com/book" /></label>
            <label>Customer phone<input name="phone" type="tel" maxLength={45} /></label>
            <label>How it works · one step per line<textarea name="customerProcess" rows={3} maxLength={3200} placeholder="Choose a service | Tell us which option you need." /></label>
            <label>Common questions · one per line<textarea name="customerQuestions" rows={3} maxLength={3200} placeholder="Do you take walk-ins? | Please book before visiting." /></label>
          </details>}
          <label>City (optional)<input name="city" defaultValue={savedBusiness?.city} maxLength={80} placeholder="Orlando" /></label>
          {original && <GuidePicker onReading={setReadingGuide} guide={guide} change={setGuide}/>}
          <button className="first-build" disabled={readingGuide || user.credits < cost}>{stage || 'Build my preview'}</button>
        </fieldset>
        <p className="first-note" role="status">{stage || (user.credits < cost ? 'You need '+cost+' credits to build this preview.' :
          'Uses '+cost+' of your '+ user.credits +' IRiE credits. No paid model calls.')}</p>
        {error && <p role="alert">{error}</p>}
        {draft && !stage ? <Link to={'/projects/'+draft.id}>Continue in your saved draft →</Link> :
          !stage && (customerWorkspace ? <Link to="/projects">Explore all project types</Link> : <Link to="/projects/new">Open the full builder instead</Link>)}
      </form>
      <div className="first-layout">
        <div className="first-picker">
          <button type="button" disabled={!!draft || !!stage} aria-label="Previous layout" onClick={()=>move(-1)}>←</button>
          <select aria-label="Website layout" disabled={!!draft || !!stage} value={layout.id} onChange={e=>setIndex(layouts.findIndex(x=>x.id===e.target.value))}>
            {layouts.map(l=><option key={l.id} value={l.id}>{l.id === 'original' ? 'Start from scratch' : l.label}</option>)}
          </select>
          <button type="button" disabled={!!draft || !!stage} aria-label="Next layout" onClick={()=>move(1)}>→</button>
        </div>
        {previewLayout ? <>
          <div className="first-frame" inert><WebsitePreviewFrame src={'/starter/'+previewLayout.id} mobile={false}/></div>
          <div className="first-caption">
            <span aria-live="polite">{plan ? `Sample layout · GetDesign ${plan.reference.label}` : `Sample ${index} of ${layouts.length-1}`}</span>
            <a href={plan ? plan.reference.template : '/starter/'+previewLayout.id+'?gallery=1'} target="_blank" rel="noopener noreferrer">
              {plan ? 'View design reference ↗' : 'View full layout ↗'}
            </a>
          </div>
        </> : <p role="status">Add your business details to see a layout recommendation.</p>}
      </div>
    </section>
  </main>;
}
