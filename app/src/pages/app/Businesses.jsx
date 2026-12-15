import React, { useEffect, useState } from 'react';
import Workspace from '../../components/Workspace.jsx';
import { api, del, patch, post } from '../../lib/api.js';
import { getDesignBusinessPath, miaCallHistoryPath, operatorEntry, projectPath } from '../../lib/projectEntry.js';
import { Link, useQuery, useRouter } from '../../lib/router.jsx';
import { useSession } from '../../lib/session.jsx';
import '../../styles/website-builder.css';
import '../../styles/operator-businesses.css';

const base = '/api/operator/businesses';
const stages = {
  prospect: 'Prospect',
  'draft-ready': 'Draft ready',
  'demo-sent': 'Demo sent',
  'client-live': 'Client live',
};

async function encodeBuild(list) {
  const files = Array.from(list);
  const folder = files[0]?.webkitRelativePath.split('/')[0];
  if (!files.length || files.length > 350 || files.reduce((size, file) => size + file.size, 0) > 15 * 1024 * 1024) {
    throw new Error('Choose a built site up to 15 MB with no more than 350 files.');
  }
  if (!folder && files.length===1 && /\.zip$/i.test(files[0].name)) {
    const {clientArchive}=await import('../../lib/clientArchive.js');
    const entries=clientArchive(new Uint8Array(await files[0].arrayBuffer()));
    return entries.map(({name,bytes})=>{
      let binary='';
      for (let i=0;i<bytes.length;i+=16384) binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
      return {name,data:btoa(binary)};
    });
  }
  if (!folder && (files.length !== 1 || !/\.html$/i.test(files[0].name))) {
    throw new Error('Choose a built site folder or one self-contained HTML file.');
  }
  return Promise.all(files.map(file => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ name: folder ? file.webkitRelativePath.slice(folder.length + 1) : 'index.html', data: reader.result.split(',')[1] });
    reader.onerror = () => reject(new Error('Could not read a file from that folder.'));
    reader.readAsDataURL(file);
  })));
}

export default function Businesses({ id }) {
  const { user, ready } = useSession();
  const { navigate } = useRouter();
  const query = useQuery();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState('');
  const [stage, setStage] = useState('');
  useEffect(() => {
    if (ready && !user) navigate(operatorEntry(null, { source: query.get('source'), business: id }, '/login'), { replace: true });
  }, [ready, user, navigate, query, id]);
  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    api(base, { signal: controller.signal }).then(setData).catch(err => {
      if (!controller.signal.aborted) setError(err.message);
    });
    return () => controller.abort();
  }, [user, id]);

  const business = data?.businesses.find(item => item.id === id);
  const match = data?.businesses.filter(item => (!stage || item.stage === stage) &&
    [item.name, item.website, item.niche].some(value => value.toLowerCase().includes(filter.toLowerCase().trim())));
  async function add(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    const input = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const { business: saved } = await post(base, { ...input, name: input.name.trim() || input.website.trim() });
      setData(previous => ({ ...previous, businesses: [saved, ...previous.businesses.filter(item => item.id !== saved.id)] }));
      navigate('/businesses/' + saved.id);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  function update(saved) {
    setData(previous => ({ ...previous, businesses: previous.businesses.map(item => item.id === saved.id ? saved : item) }));
  }

  if (!user) return null;
  return <Workspace active="businesses">
    <div className="operator-page">
      {error && <p role="alert" className="studio-error">{error}</p>}
      {id ? business ? <Business key={id} business={business} projects={data.projects} onUpdate={update} />
        : <p role="status">{data ? 'Business not found.' : 'Opening business…'}</p> : <>
        <header><h1>Businesses</h1><p>Build previews, follow up with owners, and manage your clients.</p></header>
        <form className="operator-intake getdesign-panel" onSubmit={add}>
          <label className="studio-field">Business website<input name="website" placeholder="example.com" defaultValue={query.get('source') || ''} inputMode="url" maxLength={600} required /></label>
          <label className="studio-field">Business name<input name="name" placeholder="Optional if you’re starting with a URL" maxLength={240} /></label>
          <button className="studio-primary" disabled={busy}>{busy ? 'Saving…' : 'Add business'}</button>
        </form>
        <div className="operator-filters">
          <label className="studio-field">Find a business<input type="search" value={filter} onChange={event => setFilter(event.target.value)} /></label>
          <label className="studio-field">Stage<select value={stage} onChange={event => setStage(event.target.value)}><option value="">All stages</option>
            {Object.entries(stages).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        </div>
        {!data ? <p role="status">Opening your businesses…</p> : match.length ? <ul className="operator-list">
          {match.map(item => <li key={item.id}><Link to={'/businesses/' + item.id}>
            <span><strong>{item.name}</strong><small>{item.niche || new URL(item.website).hostname}</small></span>
            <span>{stages[item.stage]}</span>
            <span>{item.followUp ? 'Follow up ' + item.followUp : ''}</span>
          </Link></li>)}
        </ul> : <p>{data.businesses.length ? 'No businesses match these filters.' : 'Add a business website to start a talking preview.'}</p>}
      </>}
    </div>
  </Workspace>;
}

function Business({ business, projects, onUpdate }) {
  const url = base + '/' + business.id;
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [fileList, setFileList] = useState(null);
  const [linkProject, setLinkProject] = useState('');
  const previewLink = business.share && new URL(business.share.path, window.location.origin).href;

  async function run(label, action, success) {
    if (busy) return;
    setBusy(label);
    setError('');
    setNotice('');
    try {
      const result = await action();
      if (result?.business) onUpdate(result.business);
      if (success) setNotice(success);
    } catch (err) { setError(err.message); }
    finally { setBusy(''); }
  }

  return <>
    <header>
      <Link to="/businesses" className="irie-quiet">← Businesses</Link>
      <h1>{business.name}</h1>
      <p><a href={business.website} target="_blank" rel="noreferrer">{new URL(business.website).hostname} ↗</a> · {stages[business.stage]}</p>
    </header>
    {error && <p className="studio-error" role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    <section className="getdesign-panel irie-stack">
      <h2>Talking website</h2>
      {!business.project && !business.jackiePractice ? <>
        <p>Import details from the website, then pick a design and review what Mia should know.</p>
        <div className="irie-actions">
          <button type="button" className="studio-secondary" disabled={Boolean(busy)}
            onClick={() => run('import', () => post(url + '/research', {}), 'Website details are ready to review in GetDesign setup.')}>
            {busy === 'import' ? 'Reading website…' : business.research ? 'Read website again' : 'Read business website'}
          </button>
          <Link className="studio-primary" to={getDesignBusinessPath(business.id)}>Choose a GetDesign template</Link>
        </div>
        {projects.length > 0 && <details>
          <summary>Use an existing GetDesign project</summary>
          <div className="irie-actions">
            <label className="studio-field">Project<select value={linkProject} onChange={event => setLinkProject(event.target.value)}>
              <option value="">Choose a project</option>{projects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}
            </select></label>
            <button type="button" className="studio-secondary" disabled={!linkProject || Boolean(busy)}
              onClick={() => run('link', () => patch(url, { projectId: linkProject }), 'Project linked.')}>Link project</button>
          </div>
        </details>}
      </> : <>
        <div className="irie-actions">
          {business.jackiePractice ? <p>Jackie takes practice pickup orders for this preview.</p> : <>
            <Link className="studio-secondary" to={projectPath({ ...business.project, getDesign: true })}>Edit design and Mia</Link>
            <Link className="studio-secondary" to={miaCallHistoryPath(business.project.id)}>Call history</Link>
          </>}
          {business.build && <a className="studio-secondary" href={'/client-preview/' + business.id} target="_blank" rel="noreferrer">Open private preview ↗</a>}
        </div>
        <form className="irie-stack" onSubmit={event => {
          event.preventDefault();
          run('upload', async () => api(url + '/build', { method: 'PUT', body: { files: await encodeBuild(fileList) } }), 'Website saved to this business.');
        }}>
          <label className="studio-field">Built website folder
            <input type="file" webkitdirectory="" onChange={event => setFileList(event.target.files)} />
          </label>
          <label className="studio-field">Or choose a static ZIP or self-contained HTML file
            <input type="file" accept=".zip,application/zip,.html,text/html" onChange={event => setFileList(event.target.files)} />
          </label>
          <p>Export a static site with index.html and relative assets. ZIPs can contain one enclosing folder. The unpacked limit is 350 files and 15 MB.</p>
          {fileList?.length>0 && <p role="status">Selected {fileList.length===1?fileList[0].name:fileList.length+' files'}</p>}
          {business.share && <p>Replacing this build will close the current prospect link.</p>}
          <div className="irie-actions"><button className="studio-secondary" disabled={!fileList?.length || Boolean(busy)}>{busy === 'upload' ? 'Uploading…' : 'Upload website build'}</button>
          {business.build && <small>Build saved · {business.build.fileCount} files</small>}</div>
        </form>
      </>}
    </section>
    {(business.project || business.jackiePractice) && <section className="getdesign-panel irie-stack">
      <h2>Prospect preview</h2>
      {previewLink ? <>
        <label className="studio-field">Seven-day preview link<input readOnly value={previewLink} onFocus={event => event.target.select()} /></label>
        <p>Expires {new Date(business.share.expiresAt).toLocaleDateString()}. {business.jackiePractice ? 'Jackie takes practice orders.' : 'Mia uses this business’s test calendar.'}</p>
        <div className="irie-actions">
          <button type="button" className="studio-primary" disabled={Boolean(busy)} onClick={() => run('copy', () => navigator.clipboard.writeText(previewLink), 'Preview link copied.')}>Copy preview link</button>
          <a className="studio-secondary" href={previewLink} target="_blank" rel="noreferrer">Open prospect preview ↗</a>
          {!business.live && <button type="button" className="studio-secondary" disabled={Boolean(busy)} onClick={() => run('sent', () => patch(url, { stage: 'demo-sent' }), 'Marked as sent.')}>Mark as sent</button>}
          <button type="button" className="studio-secondary" disabled={Boolean(busy)} onClick={() => run('revoke', () => del(url + '/share'), 'Preview link turned off.')}>Turn off link</button>
        </div>
      </> : <>
        <p>{business.build && (business.miaReady || business.jackiePractice) ? 'Give the owner a link they can open without signing in.' :
          business.jackiePractice ? 'Upload the website to share a practice preview.' : 'Upload the website and set up Mia with the reviewed business hours to share a preview.'}</p>
        <div><button type="button" className="studio-primary" disabled={!business.build || (!business.miaReady && !business.jackiePractice) || Boolean(busy)}
          onClick={() => run('share', () => post(url + '/share', {}), 'Preview link ready to send.')}>Create seven-day preview</button></div>
      </>}
    </section>}
    {business.build && !business.jackiePractice && <section className="getdesign-panel irie-stack">
      <h2>Client website</h2>
      {business.live && <div className="irie-actions">
        <a className="studio-secondary" href={business.live.path} target="_blank" rel="noreferrer">Open live website ↗</a>
        <button type="button" className="studio-secondary" disabled={Boolean(busy)}
          onClick={() => run('unpublish', () => del(url + '/live'), 'Client website taken offline.')}>Take website offline</button>
      </div>}
      <form className="irie-stack" onSubmit={event => {
        event.preventDefault();
        const { calendarUrl } = Object.fromEntries(new FormData(event.currentTarget));
        run('publish', () => post(url + '/live', { calendarUrl }), 'The client website is live.');
      }}>
        <label className="studio-field">Client’s Cal.com event URL
          <input name="calendarUrl" type="url" required defaultValue={business.live?.calendarUrl} placeholder="https://cal.com/business/appointment" />
        </label>
        <p>Publish the approved build with real bookings. The prospect link still uses the test calendar.</p>
        <div><button className="studio-secondary" disabled={!business.miaReady || Boolean(busy)}>
          {busy === 'publish' ? 'Checking calendar…' : business.live ? 'Publish changes' : 'Publish client website'}
        </button></div>
      </form>
    </section>}
    <form key={business.stage + ':' + business.followUp} className="getdesign-panel irie-stack" onSubmit={event => {
      event.preventDefault();
      const input = Object.fromEntries(new FormData(event.currentTarget));
      run('save', () => patch(url, input), 'Business saved.');
    }}>
      <h2>Business and follow-up</h2>
      <div className="getdesign-fields">
        <label className="studio-field">Business name<input name="name" required defaultValue={business.name} maxLength={240} /></label>
        <label className="studio-field">Business website<input name="website" required readOnly={Boolean(business.project)} defaultValue={business.website} maxLength={600} /></label>
        <label className="studio-field">Niche<input name="niche" defaultValue={business.niche} maxLength={120} /></label>
        <label className="studio-field">Contact name<input name="contact" defaultValue={business.contact} maxLength={240} /></label>
        <label className="studio-field">Contact email<input name="email" type="email" defaultValue={business.email} maxLength={254} /></label>
        <label className="studio-field">Follow-up date<input name="followUp" type="date" defaultValue={business.followUp} /></label>
        <label className="studio-field">Stage<select name="stage" defaultValue={business.stage}>
          {Object.entries(stages).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <label className="studio-field">Live client website<input name="liveUrl" type="url" defaultValue={business.liveUrl} maxLength={600} /></label>
      </div>
      <label className="studio-field">Notes<textarea name="notes" rows={3} defaultValue={business.notes} maxLength={4000} /></label>
      <div><button className="studio-primary" disabled={Boolean(busy)}>{busy === 'save' ? 'Saving…' : 'Save business'}</button></div>
    </form>
  </>;
}
