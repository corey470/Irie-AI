import BrandBoardFields from './BrandBoardFields.jsx';
import { customerWorkspace, freeBeta } from '../lib/beta.js';
import PageOutline, { GalleryPhotos } from './PageOutline.jsx';
import React, { useEffect, useState } from 'react';
import { Link, useRouter } from '../lib/router.jsx';
import { api, del, post } from '../lib/api.js';
import { SITE_MOTION, SITE_STARTERS, siteStarter } from '../../shared/websiteStudio.js';
import { editableSite } from '../../shared/siteEdits.js';
import { getPresentation, SITE_PRESENTATIONS } from '../../shared/sitePresentation.js';
import { Dialog, Icon } from './WorkspaceTools.jsx';
import WebsitePreviewFrame from './WebsitePreviewFrame.jsx';

export function ShareWebsite({ project, close }) {
  const path = '/api/projects/' + project.id;
  const [review,setReview]=useState(null);
  const [include,setInclude]=useState(false);
  const [acceptRequests,setAcceptRequests]=useState(false);
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let live = true;
    api(path + '/share').then(data => { if (live) { setUrl(data.share?.url || ''); setReview(data); } })
      .catch(e => { if (live) setError(e.message); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [path]);
  async function change() {
    setBusy(true); setError('');
    try {
      if (url) {
        await del(path + '/share'); setUrl(''); setInclude(false); setAcceptRequests(false); setCopied(false); setReview(null);
        setReview(await api(path+'/share'));
      }
      else {
        const result = await post(path + '/share', include ? {includeDemo:true,updatedAt:review.updatedAt,acceptRequests} : {});
        setUrl(result.share.url);
        setReview(null);
        const saved = await api(path + '/share');
        setReview(saved);
        setUrl(saved.share?.url || '');
      }
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  return <Dialog label="Share a preview" close={close}>
    <section className="ws-share irie-stack">
      <header><h2>Share {project.name}</h2><button className="ws-icon" onClick={close} aria-label="Close"><Icon name="close" /></button></header>
      <p>Anyone with the link can see {project.site?'the latest website draft':'the agent demo'} until you stop sharing.</p>
      {customerWorkspace && !url && project.site && <h3>Choose what the link opens</h3>}
      {customerWorkspace && review?.demo && <div className="demo-review">
        {!url ? <label><input type="checkbox" checked={include} onChange={e=>{setInclude(e.target.checked);if(!e.target.checked)setAcceptRequests(false);}}/> Include a scripted demo of {review.demo.name}</label>
          : <strong>Includes a scripted demo of {review.demo.name}</strong>}
        {!url && include && review.canAcceptRequests && <label>
          <input type="checkbox" checked={acceptRequests} onChange={e=>setAcceptRequests(e.target.checked)}/>
          Let visitors send inquiries and estimate requests to Mia’s inbox
        </label>}
        {!url && include && acceptRequests && <small>Confirmed requests also send an email to your account address.</small>}
        {url && review.acceptsRequests && <p>Visitors can send requests to this project’s Mia inbox.</p>}
        <p>{review.demo.business} · {review.demo.role} · {review.demo.tone}</p>
        <p>{[review.demo.services,review.demo.hours,review.demo.location].filter(Boolean).join(' · ')}</p>
        {review.recordedCount>0 && <p>Approved Mia recordings will play for matching answers ({review.recordedCount} available).</p>}
        <small>The demo uses these saved details and the visible website guide. Custom greetings, notes and messages stay private. To update the demo, stop sharing and create a new link.</small>
      </div>}
      {customerWorkspace && url && review && !review.demo && <p>Website only. To include Mia, stop sharing and create a new link.</p>}
      {url && <><input aria-label="Preview link" readOnly value={url} onFocus={e => e.target.select()} />
        <div className="irie-actions"><button className="studio-primary" onClick={async () => {
          try { await navigator.clipboard.writeText(url); setCopied(true); }
          catch { setError('Select the link and copy it.'); }
        }}>{copied ? 'Copied' : 'Copy link'}</button><a href={url} target="_blank" rel="noreferrer">Open preview ↗</a></div></>}
      <button className="studio-secondary" disabled={busy || loading || (!url && customerWorkspace && (!review || !project.site && !include))} onClick={change}>{loading ? 'Checking link…' : url ? 'Stop sharing' : 'Get preview link'}</button>
      {project.site && <>
        <h3>Export website files</h3>
        <a className="studio-primary" href={path + '/export?format=zip'}>Download website ZIP</a>
        <p>{project.site.design?.catalog && !project.site.media?.scene
          ? 'Includes React components, editable content, local assets and an offline build script.'
          : 'Includes the static HTML source and a file manifest.'}</p>
        <a className="studio-secondary" href={path + '/export'}>Download HTML</a>
      </>}
      {error && <p role="alert">{error}</p>}
    </section>
  </Dialog>;
}

export function TemplatePicker({ current, choose, close, busy }) {
  const [search, setSearch] = useState('');
  const [preview, setPreview] = useState(null);
  const [phone, setPhone] = useState(false);
  const shown = SITE_STARTERS.filter(item =>
    [item.label,item.detail,item.id].join(' ').toLowerCase().includes(search.trim().toLowerCase()));
  return <Dialog label="Templates" close={close} className="ws-picker">
    <header className="ws-picker-bar">
      {preview ? <>
        <button className="ws-icon" aria-label="Back to templates" onClick={() => setPreview(null)}><Icon name="prev" /></button>
        <h2>{preview.label}</h2>
        <div className="ws-device">{['Desktop','Phone'].map((mode,i) =>
          <button key={mode} aria-pressed={phone === Boolean(i)} aria-label={mode} onClick={() => setPhone(Boolean(i))}>
            <Icon name={mode.toLowerCase()} /></button>)}</div>
        <button className="ws-primary" disabled={busy || current === preview.id} onClick={() => choose(preview.id)}>
          {current === preview.id ? 'In use' : 'Use template'}</button>
      </> : <><h2>Templates</h2><input type="search" aria-label="Find a template" placeholder="Search by name or industry" value={search}
        onChange={e=>setSearch(e.target.value)} /></>}
      <button className="ws-icon" aria-label="Close" onClick={close}><Icon name="close" /></button>
    </header>
    {preview ? <div className="ws-large-preview"><WebsitePreviewFrame mobile={phone} src={'/starter/' + preview.id} /></div> : <>
      <p>Choose a layout for your next build. Your current draft stays in place until the build succeeds.</p>
      <section>{shown.map(item => <article key={item.id} data-selected={current===item.id}>
        <button className="ws-thumbnail" aria-label={'Preview '+item.label} onClick={() => setPreview(item)}>
          <span inert><WebsitePreviewFrame src={'/starter/' + item.id} mobile={false} lazy /></span>
          <span>Preview</span>
        </button>
        <header><h3>{item.label}</h3><a href={'/starter/' + item.id} target="_blank" rel="noreferrer">Full screen ↗</a></header>
        <p>{item.detail}</p>
        <button className="studio-secondary" disabled={busy || current === item.id} onClick={() => choose(item.id)}>
          {current === item.id ? 'In use' : 'Use this template'}
        </button>
      </article>)}</section>
      {!shown.length && <p role="status">No matching templates. <button onClick={() => setSearch('')}>Clear search</button></p>}
    </>}
  </Dialog>;
}

export default function WebsiteSettings({ agentTab, project, setup, onProject, onChoose, onMotion, quickActions, onAgentSettings,
  locked, onSaved, facts, reviewed, businessForm, businessDirty, changes, setChanges, dirty, onClose }) {
  const [tab, selectTab] = useState(agentTab ? 'Agent' : 'Content');
  useEffect(()=>{if(agentTab)selectTab('Agent')},[agentTab]);
  const [picker, setPicker] = useState(false);
  const [agents, setAgents] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const { navigate } = useRouter();
  const path = '/api/projects/' + project.id;
  const busy = locked || pending;
  const site = project.site;
  const starter = siteStarter(setup.start);
  const [mode, setMode] = useState(starter ? 'template' : 'scratch');
  useEffect(() => { setMode(starter ? 'template' : 'scratch'); }, [starter]);
  const values = changes || editableSite(site);
  const presentation = values?.presentation;
  const treatment = presentation && getPresentation({...site,design:{...site.design,presentation}});
  const galleryIndex = values?.sections.findIndex(section => section.order);
  const gallery = values?.sections[galleryIndex];
  const cover=values?.cover || site?.media?.image || site?.design?.business?.photo;
  const update = fields => setChanges({ ...values, ...fields });
  function field(key, label, max, rows) {
    const Tag = rows ? 'textarea' : 'input';
    return <label className="studio-field">{label}<Tag value={values[key]} rows={rows} maxLength={max}
      onChange={e => update({ [key]:e.target.value })} /></label>;
  }
  async function save(task) {
    setPending(true); setError('');
    try { await task(); }
    catch (e) { setError(e.message); }
    finally { setPending(false); }
  }
  function saveContent(input) {
    save(async () => {
      if (new Blob([JSON.stringify(input)]).size > 2050000) throw Error('Undo one photo change, save, then add the next photo.');
      const result = await api(path + '/content', {method:'PATCH', body:{...input, updatedAt:project.updatedAt}});
      setChanges(null); onProject(result.project); onSaved();
    });
  }
  function attach(sourceId,unlink = false) {
    save(async () => {
      const result = await post(path + '/web-agent', {sourceId,unlink,updatedAt:project.updatedAt});
      onProject(result.project);
      setAgents(null);
    });
  }
  function chooseAgent() {
    save(async () => {
      const result = await api('/api/projects');
      setAgents(result.projects.filter(p => p.kind === 'agent' && p.agent &&
        (!customerWorkspace || p.rehearsal && p.status === 'draft') && p.id !== project.linkedAgent?.id));
    });
  }
  const agentChoices = agents && <>
    {agents.map(a => <button key={a.id} className="studio-secondary" disabled={busy || dirty} onClick={() => attach(a.id)}>{customerWorkspace ? 'Link ' : 'Use settings from '}{a.name}</button>)}
    {agents.length === 0 && <p>No other saved agents. <Link to="/projects/new?kind=agent">Create an agent</Link>.</p>}
  </>;
  return <section className="ws-settings irie-canvas" aria-label="Website settings">
    <nav>{['Content','Look','Business','Agent','Site'].map(t =>
      <button key={t} disabled={pending || businessDirty && tab!==t} aria-pressed={tab === t} onClick={() => selectTab(t)}><Icon name={t}/>{t}</button>)}</nav>
    <div className="ws-settings-body" key={tab}>
      <h2>{tab}</h2>
      {tab === 'Content' && (values ? <>
        <PageOutline {...{site,values,update,field,save,busy,dirty}} />
      </> : <p>Build a page or start with a finished template to edit its content.</p>)}
      {tab === 'Look' && <>
        {values && <BrandBoardFields value={values.brandBoard} disabled={busy} onChange={brandBoard=>update({brandBoard})} />}
        <h3>Build</h3>
        <div className="irie-actions">
          <button className="studio-secondary" disabled={busy || dirty} aria-pressed={mode === 'scratch'} onClick={() => { setMode('scratch'); onChoose('original'); }}>Start from scratch</button>
          <button className="studio-secondary" disabled={busy || dirty} aria-pressed={mode === 'template'} onClick={() => setMode('template')}>Use a template</button>
        </div>
        {mode === 'template' ? <button className="studio-secondary" disabled={busy || dirty} onClick={() => setPicker(true)}>{starter ? starter.label + ' template' : 'Choose a template'}</button>
          : <div className="irie-actions" role="group" aria-label="Build effort">{SITE_MOTION.map(item => <button key={item.value} className="studio-secondary" disabled={busy || dirty}
            aria-pressed={setup.animation === item.value} onClick={() => onMotion(item)}>Level {item.value} · {item.label}</button>)}</div>}
        {picker && <TemplatePicker current={setup.start} busy={busy} choose={id => { setPicker(false); onChoose(id); }} close={() => setPicker(false)} />}
        <button className="studio-primary" disabled={busy || dirty || (mode === 'template' && !starter)} onClick={() => quickActions(reviewed ? 'build' : 'source')}>{site ? 'Change the design' : 'Build website'}</button>
        {presentation && !site.example && <details>
          <summary>Site film and background</summary>
          <label className="studio-field">Design treatment
            <select value={presentation.kit} disabled={busy}
              onChange={e => update({presentation:{...presentation,kit:e.target.value}})}>
              <option value="auto">Match the website</option>
              {Object.entries(SITE_PRESENTATIONS).map(([id, style]) => <option key={id} value={id}>{style.label}</option>)}
              <option value="off">Hide film and background</option>
            </select>
          </label>
          {treatment && <>
            <p><a href={treatment.template} target="_blank" rel="noreferrer">{treatment.label} reference</a>
              {' · '}<a href={treatment.film} target="_blank" rel="noreferrer">Video template</a></p>
            {presentation.kit === 'auto' && <p>{treatment.plan.idea}</p>}
            <p>The intro uses your website content and photos. You can replace it with a finished clip.</p>
            <label className="studio-field">Video file link
              <input type="url" value={presentation.video || ''} maxLength={700} disabled={busy}
                placeholder="https://…/intro.mp4" onChange={e => update({presentation:{...presentation,video:e.target.value}})}/>
            </label>
          </>}
        </details>}
        {project.designRecords?.length > 0 && <details className="ws-records"><summary>Approved design files</summary>
          <p>These are the original files from the last four approved reviews.</p>
          {project.designRecords.map(r=><div key={r.id}>
            <strong>{new Date(r.createdAt).toLocaleString()}</strong>
            <p>{r.changes.map(c=>c.label).join(' · ')}</p>
            {r.files.map(file=><a key={file} target="_blank" rel="noreferrer" href={path+'/reviews/'+r.id+'/'+file}>
              {file==='source.zip'?'Source ZIP':file==='report.json'?'Review report':file.replace('.jpg','').replace('-',' px · ')}</a>)}
          </div>)}
        </details>}
        {project.designHistory?.length > 0 && <details><summary>Previous designs</summary>
          <p>Open an earlier design as a separate private website. Your current draft stays unchanged.</p>
          {project.designHistory.map(r => <div key={r.id}>
            <p>{r.template} · {new Date(r.at).toLocaleString()}</p><strong>{r.headline}</strong>
            <button className="studio-secondary" disabled={dirty || busy} onClick={() => save(async () => {
              const result = await post(path+'/design-history/'+r.id+'/copy',{});
              navigate('/projects/'+result.project.id);
            })}>Open as new draft</button>
          </div>)}
        </details>}
        {project.contentHistory?.length > 0 && <details><summary>Version history</summary>
          <p>Restore content, photos and page order for this design. Building a new design clears this list.</p>
          {project.contentHistory.map(r => <div key={r.id}>
            <p>{new Date(r.at).toLocaleString()} · {r.headline}</p>
            <button disabled={dirty || busy} className="studio-secondary" onClick={() => saveContent({revision:r.id})}>Restore to draft</button>
          </div>)}
        </details>}
        {gallery && <details className="ws-photos"><summary>Gallery photos · {gallery.order.length} of {site.sections[galleryIndex].photos.length}</summary>
          <p>{gallery.hidden ? 'This gallery is hidden in Content.' : 'Choose which photos visitors see. Removing one keeps it available here.'}</p>
          <GalleryPhotos photos={site.sections[galleryIndex].photos.map((src,id)=>gallery.photos?.[id] || src)} order={gallery.order}
            change={order => update({ sections:values.sections.map(s => s === gallery ? {...s,order} : s) })} />
        </details>}
        <details><summary>Photos and video</summary>
          {site?.media?.video ? <video controls preload="metadata" src={site.media.video} poster={cover}/>
            : cover && <img className="ws-look-cover" src={cover} alt="Current cover"/>}
          {cover && !site?.media?.video && !site?.media?.scene && (values?.frame || site?.design?.sourceTemplate) &&
            <p>To replace this photo, open Top of page in Content.</p>}
          {!freeBeta && <button className="studio-secondary" disabled={dirty || busy} onClick={() => quickActions('media')}>Create visuals with fal</button>}
        </details>
      </>}
      {tab === 'Business' && <>
        <p>{changes ? 'Save or discard the page edits before updating business details.' : 'Approve these details for the next build. Your existing page stays as it is until you rebuild.'}</p>
        {businessForm}
        <div className="irie-actions">
          <button className="studio-secondary" disabled={dirty || busy} onClick={() => quickActions('source')}>{facts?.source || setup.source ? 'Change business URL' : 'Enter business URL'}</button>
          {(facts?.source || setup.source) && <span>{facts?.source || setup.source}</span>}
          {reviewed && !businessDirty && <span role="status">Details approved</span>}
        </div>
      </>}
      {tab === 'Agent' && (project.kind === 'both' ? <>
        {project.linkedAgent ? <p>Linked to <Link to={'/projects/'+project.linkedAgent.id}>{project.linkedAgent.name}</Link>. {project.linkedAgent.usesAgentFacts ? 'Business details come from the linked agent.' : 'This website supplies its own facts because the business names differ.'}</p> :
          <p>{project.agent ? 'Configure your agent and try a private conversation.' : 'Finish the business review and build the website to create your agent.'}</p>}
        {project.agent && <button className="studio-primary" disabled={dirty || busy} onClick={onAgentSettings}>{project.linkedAgent ? 'View agent and functions' : 'Configure agent'}</button>}
        {customerWorkspace && project.status === 'draft' && site && !site.example && <>
          <button className="studio-secondary" disabled={dirty || busy} onClick={chooseAgent}>{project.linkedAgent ? 'Change linked agent' : 'Link an existing agent'}</button>
          {project.linkedAgent && <button className="studio-secondary" disabled={dirty || busy} onClick={()=>attach(null,true)}>Unlink and keep settings</button>}
          {agentChoices}
        </>}
        <button className="studio-secondary" disabled={dirty || busy} onClick={() => quickActions('booking')}>Appointments</button>
      </> : <>
        <p>Prepare a web agent for this draft. Use a linked agent’s saved details when business names match. Otherwise Mia uses this website’s details.</p>
        <div className="irie-actions">
          <button className="studio-primary" disabled={busy || dirty || !site || (customerWorkspace && site.example) || project.status === 'published'} onClick={() => attach()}>{customerWorkspace?'Add Mia':'Web Agent'}</button>
          <button className="studio-secondary" disabled={busy || dirty || (customerWorkspace && site?.example) || project.status === 'published'} onClick={chooseAgent}>{customerWorkspace?'Link an existing agent':'Existing Agent'}</button>
        </div>
        {agentChoices}
        {project.status === 'published' && <p>Duplicate the live site to set up an agent in a private draft.</p>}
        <Link to="/projects/keys">Manage connections ↗</Link>
      </>)}
      {tab === 'Site' && <>
        <h3>Website address</h3>
        {project.slug && project.status === 'published' ? <a href={'/s/'+project.slug} target="_blank" rel="noreferrer">{location.origin}/s/{project.slug} ↗</a>
          : <p>{freeBeta ? 'Your site is a draft. Use Share to create a preview link.' : 'This website is unpublished. Publish to get its public address.'}</p>}
        {values && <><h3>On Google</h3>{field('title','Google title',180)}{field('description','Google description',500,3)}</>}
        {project.slug && project.status === 'published' && <a href={'/s/' + project.slug} target="_blank" rel="noreferrer">Open published site ↗</a>}
        <div className="irie-actions">
          <button className="studio-secondary" disabled={dirty || busy} onClick={() => save(async () => navigate('/projects/' + (await post(path + '/duplicate',{})).project.id))}>Duplicate</button>
          <button className="studio-secondary ws-danger" disabled={busy || dirty} onClick={() => setConfirm(true)}>Delete website</button>
        </div>
        {confirm && <Dialog label="Delete website" close={() => setConfirm(false)}><div className="ws-share irie-stack">
          <h2>Delete {project.name}?</h2><p>This permanently removes the draft and its live page.</p>
          <button className="studio-secondary" onClick={() => setConfirm(false)}>Cancel</button>
          <button className="studio-secondary ws-danger" disabled={busy} onClick={() => save(async () => {
            setConfirm(false); await del(path); navigate('/projects');
          })}>Delete project</button>
        </div></Dialog>}
      </>}
    </div>
    {error && <p className="ws-save-error" role="alert">{error}</p>}
    {changes && <footer className="irie-actions"><span>Unsaved changes</span>
      <button className="irie-quiet" disabled={pending} onClick={() => { setChanges(null); setError(''); }}>Discard</button>
      <button className="studio-primary" disabled={busy} onClick={() => saveContent({changes})}>Save</button>
    </footer>}
    <button type="button" disabled={dirty || busy} className="irie-quiet irie-compact-only" onClick={onClose}>Back to preview</button>
  </section>;
}
