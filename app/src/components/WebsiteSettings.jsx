import React, { useEffect, useState } from 'react';
import { Link, useRouter } from '../lib/router.jsx';
import { api, del, post } from '../lib/api.js';
import { SITE_MOTION, SITE_STARTERS, siteStarter } from '../../shared/websiteStudio.js';
import { editableSite } from '../../shared/siteEdits.js';
import { Dialog, Icon } from './WorkspaceTools.jsx';
import WebsitePreviewFrame from './WebsitePreviewFrame.jsx';

export function ShareWebsite({ project, close }) {
  const path = '/api/projects/' + project.id;
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let live = true;
    api(path + '/share').then(data => { if (live) setUrl(data.share?.url || ''); })
      .catch(e => { if (live) setError(e.message); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [path]);
  async function change() {
    setBusy(true); setError('');
    try {
      if (url) { await del(path + '/share'); setUrl(''); setCopied(false); }
      else setUrl((await post(path + '/share', {})).share.url);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  return <Dialog label="Share a preview" close={close}>
    <section className="ws-share irie-stack">
      <header><h2>Share {project.name}</h2><button className="ws-icon" onClick={close} aria-label="Close"><Icon name="close" /></button></header>
      <p>Anyone with the preview link can see the latest draft until you stop sharing.</p>
      {url && <><input aria-label="Preview link" readOnly value={url} onFocus={e => e.target.select()} />
        <div className="irie-actions"><button className="studio-primary" onClick={async () => {
          try { await navigator.clipboard.writeText(url); setCopied(true); }
          catch { setError('Select the link and copy it.'); }
        }}>{copied ? 'Copied' : 'Copy link'}</button><a href={url} target="_blank" rel="noreferrer">Open preview ↗</a></div></>}
      <button className="studio-secondary" disabled={busy || loading} onClick={change}>{loading ? 'Checking link…' : url ? 'Stop sharing' : 'Get preview link'}</button>
      {project.site && <>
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
  locked, onSaved, facts, reviewed, changes, setChanges, dirty, onClose }) {
  const [tab, selectTab] = useState(agentTab ? 'Agent' : 'Content');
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
  const galleryIndex = values?.sections.findIndex(section => section.order);
  const gallery = values?.sections[galleryIndex];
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
      const result = await api(path + '/content', {method:'PATCH', body:{...input, updatedAt:project.updatedAt}});
      setChanges(null); onProject(result.project); onSaved();
    });
  }
  function attach(sourceId) {
    save(async () => {
      const result = await post(path + '/web-agent', {sourceId});
      onProject(result.project);
      setAgents(null);
    });
  }
  return <section className="ws-settings irie-canvas" aria-label="Website settings">
    <nav>{['Content','Look','Business','Agent','Site'].map(t =>
      <button key={t} aria-pressed={tab === t} onClick={() => selectTab(t)}>{t}</button>)}</nav>
    <div className="ws-settings-body" key={tab}>
      <h2>{tab}</h2>
      {tab === 'Content' && (values ? <>
        <h3>Parts of the page</h3>
        <details><summary>Top of page <span>{values.headline}</span></summary>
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
        </details>
        {values.sections.map((s,i) => {
          const edit = patch => update({sections:values.sections.map((x,j) => i === j ? {...x,...patch} : x),
            ...(patch.hidden && values.secondary?.destination === s.type ? {secondary:{...values.secondary,destination:'hide'}} : {}),
            ...(patch.hidden && values.destination === s.type ? {destination:'auto'} : {})});
          return <div key={i} className="ws-edit-row">
            <details><summary>{s.type === 'faq' ? 'FAQ' : s.type}<span>{s.hidden ? 'Hidden' : s.heading}</span></summary>
              <label className="studio-field">Heading<input value={s.heading} maxLength={180} onChange={e => edit({heading:e.target.value})} /></label>
              <label className="studio-field">Text<textarea rows="4" value={s.body} maxLength={1600} onChange={e => edit({body:e.target.value})} /></label>
              {s.items && <ItemList section={s} change={items => edit({items})} />}
            </details>
            {'hidden' in s && <button className="irie-quiet" aria-label={(s.hidden ? 'Show ' : 'Hide ') + s.type} onClick={() => edit({hidden:!s.hidden})}>{s.hidden ? 'Show' : 'Hide'}</button>}
          </div>;
        })}
      </> : <p>Build a page or start with a finished template to edit its content.</p>)}
      {tab === 'Look' && <>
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
          <p>Restore text and visibility for this design. Building a new design clears this list.</p>
          {project.contentHistory.map(r => <div key={r.id}>
            <p>{new Date(r.at).toLocaleString()} · {r.headline}</p>
            <button disabled={dirty || busy} className="studio-secondary" onClick={() => saveContent({revision:r.id})}>Restore to draft</button>
          </div>)}
        </details>}
        {gallery && <details className="ws-photos"><summary>Gallery photos · {gallery.order.length} of {site.sections[galleryIndex].photos.length}</summary>
          <p>{gallery.hidden ? 'This gallery is hidden in Content.' : 'Choose which photos visitors see. Removing one keeps it available here.'}</p>
          <GalleryPhotos photos={site.sections[galleryIndex].photos} order={gallery.order}
            change={order => update({ sections:values.sections.map(s => s === gallery ? {...s,order} : s) })} />
        </details>}
        <details><summary>Photos and video</summary>
          <p>{site?.media?.video ? 'Hero video' : site?.media?.image ? 'Generated photo' : site?.example ? 'Template artwork' : site?.design?.business.photo ? 'Business photo' : 'No photo selected'}</p>
          <button className="studio-secondary" disabled={dirty || busy} onClick={() => quickActions('media')}>Manage visuals</button>
        </details>
      </>}
      {tab === 'Business' && <>
        {['name','source','phone','hoursText','address','services'].map(key => <p key={key}><strong>{key === 'hoursText' ? 'Hours' : key === 'source' ? 'Website' : key}</strong> · {Array.isArray(facts?.[key]) ? facts[key].join(', ') : facts?.[key] || '—'}</p>)}
        <div className="irie-actions">
          <button className="studio-secondary" disabled={dirty || busy} onClick={() => quickActions('source')}>Enter business URL</button>
          <button className="studio-primary" disabled={dirty || busy} onClick={() => quickActions('facts')}>Edit business details</button>
        </div>
      </>}
      {tab === 'Agent' && (project.kind === 'both' ? <>
        <p>{project.agent ? 'Review the agent before connecting it to visitors.' : 'Finish the business review and build the website to create your agent.'}</p>
        {project.agent && <button className="studio-primary" disabled={dirty || busy} onClick={onAgentSettings}>Configure agent</button>}
        <button className="studio-secondary" disabled={dirty || busy} onClick={() => quickActions('booking')}>Appointments</button>
      </> : <>
        <p>Prepare a web agent for this draft. An existing agent supplies voice, model and role settings. The new agent uses this website’s business details.</p>
        <div className="irie-actions">
          <button className="studio-primary" disabled={busy || dirty || !site || project.status === 'published'} onClick={() => attach()}>Web Agent</button>
          <button className="studio-secondary" disabled={busy || dirty || project.status === 'published'} onClick={() => save(async () => {
            const result = await api('/api/projects');
            setAgents(result.projects.filter(p => p.kind === 'agent' && p.agent));
          })}>Existing Agent</button>
        </div>
        {agents?.map(a => <button key={a.id} className="studio-secondary" disabled={busy || dirty} onClick={() => attach(a.id)}>Use settings from {a.name}</button>)}
        {agents?.length === 0 && <p>Build an agent first.</p>}
        {project.status === 'published' && <p>Duplicate the live site to set up an agent in a private draft.</p>}
        <Link to="/projects/keys">Manage connections ↗</Link>
      </>)}
      {tab === 'Site' && <>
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
      {error && <p role="alert">{error}</p>}
    </div>
    {dirty && <footer className="irie-actions"><span>Unsaved changes</span>
      <button className="irie-quiet" disabled={pending} onClick={() => { setChanges(null); setError(''); }}>Discard</button>
      <button className="studio-primary" disabled={busy} onClick={() => saveContent({changes})}>Save</button>
    </footer>}
    <button type="button" disabled={dirty} className="irie-quiet irie-compact-only" onClick={onClose}>Back to preview</button>
  </section>;
}

function ItemList({ section, change }) {
  const { items, type } = section;
  const [title, description] = ({showcase:['Title','Caption'],faq:['Question','Answer'],steps:['Step','Description'],pricing:['Plan','Monthly price']})[type] || ['Service','Description'];
  const update = (index, values) => change(items.map((row,i) => i === index ? {...row, ...values} : row));
  return <>
    {items.map((row,i) => <fieldset key={i}>
      <label className="studio-field">{title} {i+1}
        <input value={row.name} maxLength={type==='showcase'?100:240} onChange={e => update(i,{name:e.target.value})} /></label>
      <label className="studio-field">{description} {i+1}
        <textarea rows="2" value={row.detail} maxLength={type==='showcase'?180:1000} onChange={e => update(i,{detail:e.target.value})} /></label>
      {type === 'showcase' && <label className="studio-field">{section.mode==='schedule'?'One row per line (time | event | room)':'Story'} {i+1}
        <textarea rows="4" value={row.story} maxLength={1200} onChange={e=>update(i,{story:e.target.value})} /></label>}
      {type === 'pricing' && <label className="studio-field">Annual price {i+1}
        <input value={row.annual || ''} maxLength={240} onChange={e=>update(i,{annual:e.target.value})} /></label>}
      <div className="irie-actions">
        <button className="irie-quiet" disabled={!i} onClick={() => {
          const next = items.slice();
          [next[i-1],next[i]] = [row,next[i-1]];
          change(next);
        }}>Move up</button>
        <button className="irie-quiet" disabled={items.length < 2} onClick={() => change(items.filter((_,j) => i !== j))}>Remove</button>
      </div>
    </fieldset>)}
    {type!=='showcase' && <button className="studio-secondary" disabled={items.length >= 30} onClick={() => change([...items,{name:'',detail:''}])}>
      Add {title.toLowerCase()}
    </button>}
  </>;
}

function GalleryPhotos({ photos, order, change }) {
  const available = photos.map((_,i) => i).filter(i => !order.includes(i));
  return [...order,...available].map((id,position) => {
    const selected = position < order.length;
    return <div key={id} className="irie-actions">
      <img width="64" height="48" src={photos[id]} alt={'Photo ' + (id+1)} />
      {selected && <button disabled={!position} className="irie-quiet" onClick={() => {
        const next = order.slice();
        [next[position-1],next[position]] = [id,order[position-1]];
        change(next);
      }}>Move up</button>}
      <button className="irie-quiet" disabled={selected && order.length === 1}
        onClick={() => change(selected ? order.filter(n => n !== id) : [...order,id])}>
        {selected ? 'Remove photo' : 'Add back'}
      </button>
    </div>;
  });
}
