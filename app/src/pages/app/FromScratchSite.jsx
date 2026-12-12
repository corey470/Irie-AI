import React, { useEffect, useRef, useState } from 'react';
import { Link } from '../../lib/router.jsx';
import { api, post } from '../../lib/api.js';
import WebsiteModelConnection from '../../components/WebsiteModelConnection.jsx';
import WebsiteMedia from '../../components/WebsiteMedia.jsx';
import WebsitePreviewFrame from '../../components/WebsitePreviewFrame.jsx';
import MiaEmbedSettings from '../../components/MiaEmbedSettings.jsx';
import { SITE_MOTION, SITE_STARTS, SITE_STARTERS, normaliseStudio, siteStarter } from '../../../shared/websiteStudio.js';
import '../../styles/website-builder.css';

function isWebsiteAddress(value) {
  return /^(?:https?:\/\/|[\w.-]+\.[a-z]{2,}(?:[/?#]|$))/i.test(value) && !/\s/.test(value);
}

const fields = [
  ['name', 'Business name'],
  ['description', 'What does the business do?', 3],
  ['city', 'City or service area'],
  ['phone', 'Public phone'],
  ['address', 'Address'],
  ['hoursText', 'Published hours'],
  ['services', 'Services, one per line', 3],
];

const questions = {
  source: 'What business are we building for?',
  facts: 'Review the business details.',
  start: 'How should the site take shape?',
  starters: 'Pick a layout to start with.',
  motion: 'How much motion should the site have?',
  build: 'Ready to generate your website.',
  booking: 'Where should visitors book?',
  media: 'Create website media',
  done: 'Your website draft is ready.',
};

function businessFields(facts) {
  return {
    ...Object.fromEntries(fields.map(([key]) => [key, facts?.[key] || ''])),
    services: (facts?.services || []).join('\n'),
    photoApproved: Boolean(facts?.photoApproved),
    sourceMaterialApproved: Boolean(facts?.sourceMaterial && facts.sourceMaterialApproved !== false),
  };
}

function draftStage(project, facts, job, manual) {
  if (job?.state === 'running') return 'source';
  if (project.websiteBuilding) return 'build';
  if (project.site?.design && !project.site.example) return 'done';
  if (facts?.reviewedForWebsite) {
    const starter = siteStarter(project.studio?.start);
    return starter && (!starter.needsPhoto || (facts.photo && facts.photoApproved)) ? 'motion' : 'start';
  }
  return facts || manual ? 'facts' : 'source';
}

function Canvas({ project, mobile, setMobile, version, setVersion, starter, reading, building, onShowChat }) {
  const [reload, setReload] = useState(0);
  const site = project.site;
  const isDraft = Boolean(site && version === 'draft');
  const revision = encodeURIComponent(project.updatedAt || site?.generation?.createdAt);
  const preview = isDraft ? `/draft/${project.id}?v=${revision}` : `/starter/${starter}?v=1`;
  return (
    <section className="irie-canvas" aria-label="Website preview">
      <header className="irie-canvas-bar">
        <div className="irie-canvas-title">
          <button className="irie-compact-only irie-quiet" type="button" onClick={onShowChat}>Builder</button>
          {site ? (
            <select aria-label="Preview version" value={version} onChange={(event) => setVersion(event.target.value)}>
              <option value="draft">{site.example ? 'Template draft' : 'Draft preview'}</option>
              <option value="starter">Starter preview</option>
            </select>
          ) : <span>Starter preview</span>}
        </div>
        <div className="irie-canvas-controls">
          <div className="studio-switch" role="group" aria-label="Preview viewport">
            <button type="button" aria-pressed={!mobile} onClick={() => setMobile(false)}>Desktop</button>
            <button type="button" aria-pressed={mobile} onClick={() => setMobile(true)}>Mobile</button>
          </div>
          <a className="irie-quiet irie-open-preview" href={preview} target="_blank" rel="noreferrer">Open preview ↗</a>
          <button className="irie-quiet" type="button" onClick={() => setReload((value) => value + 1)}>Refresh</button>
        </div>
      </header>
      <div className="irie-canvas-bed">
        <WebsitePreviewFrame src={`${preview}&r=${reload}`} mobile={mobile} />
      </div>
      <footer className="irie-canvas-foot" aria-live="polite">
        {building ? 'Building a new draft' : reading ? 'Reading the source website' : isDraft
          ? site.generation ? `Built with ${site.generation.model} · Level ${site.animation}` : site.example ? 'Template example · Add your business details' : 'Saved draft'
          : `${siteStarter(starter)?.label || 'Layout'} · ${siteStarter(starter)?.hasSampleDraft ? 'Farline Orbital' : 'Tony’s Dental'} example`}
      </footer>
    </section>
  );
}

function AppointmentTest({ path }) {
  const [slots, setSlots] = useState([]);
  const [selected, setSelected] = useState('');
  const [confirmed, setConfirmed] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const format = (start) => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(start));

  async function run(book) {
    setBusy(true);
    setError('');
    setConfirmed('');
    try {
      if (book) {
        const { booking } = await post(path, { start: selected });
        setConfirmed(booking.start);
        setSlots((items) => items.filter((slot) => slot !== selected));
        setSelected('');
      } else {
        const { slots } = await api(path);
        setSlots(slots);
        setSelected(slots[0] || '');
        if (!slots.length) setError('There are no test times available.');
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="studio-test">
      <h3>Test an appointment</h3>
      <p>Choose a time and confirm a booking in the test calendar.</p>
      {slots.length ? (
        <label className="studio-field">Available time
          <select disabled={busy} value={selected} onChange={(event) => setSelected(event.target.value)}>
            <option value="">Select a time</option>
            {slots.map((slot) => <option key={slot} value={slot}>{format(slot)}</option>)}
          </select>
        </label>
      ) : null}
      <button className="studio-secondary" type="button" disabled={busy || (Boolean(slots.length) && !selected)}
        onClick={() => run(Boolean(slots.length))}>{busy ? 'Checking…' : slots.length ? 'Confirm test appointment' : 'See test times'}</button>
      {confirmed ? <p className="studio-success" role="status">Test appointment confirmed for {format(confirmed)}.</p> : null}
      {error ? <p className="studio-error" role="alert">{error}</p> : null}
    </section>
  );
}

export default function FromScratchSite({ project, onProject, onBuilt, initialDirection, initialUrl, manual, onAgentSettings, publishing, onPublish }) {
  const projectPath = `/api/projects/${project.id}`;
  const talking = project.kind === 'both';
  const factsKey = talking ? 'websiteFacts' : 'facts';
  const jobKey = talking ? 'websiteResearchJob' : 'researchJob';
  const facts = project[factsKey];
  const job = project[jobKey];
  const [phase, setPhase] = useState(() => draftStage(project, facts, job, manual));
  const [setup, setSetup] = useState(() => normaliseStudio({
    animation: project.site?.animation, booking: project.site?.booking, ...project.studio,
    direction: project.studio?.direction || project.site?.generation?.direction || initialDirection,
  }));
  const [draft, setDraft] = useState(() => businessFields(facts || project.business));
  const [typed, setTyped] = useState(() => job ? '' : initialUrl || '');
  const [turns, setTurns] = useState([]);
  const [provider, setProvider] = useState(null);
  const [talkingPreview, setTalkingPreview] = useState('');
  const [showMiaEmbed, setShowMiaEmbed] = useState(false);
  const [connectModel, setConnectModel] = useState(false);
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [since, setSince] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [canStop, setCanStop] = useState(false);
  const [version, setVersion] = useState(project.site ? 'draft' : 'starter');
  const [sampleStart, setSampleStart] = useState(null);
  const [mobile, setMobile] = useState(() => window.matchMedia('(max-width: 780px)').matches);
  const [pane, setPane] = useState('builder');
  const [chatWidth, setChatWidth] = useState(400);
  const transcript = useRef(null);
  const composer = useRef(null);
  const resizeStart = useRef(null);
  const models = provider?.models || [];
  const model = models.some(({ id }) => id === setup.model) ? setup.model : provider?.model;
  const reading = pending === 'read' || job?.state === 'running';
  const building = pending === 'build' || project.websiteBuilding;
  const locked = Boolean(pending || reading || building);
  const reviewed = facts?.approved && facts?.reviewedForWebsite && facts.reviewedJobId === (job?.id || null);
  const motion = SITE_MOTION.find(({ value }) => value === setup.animation);
  const layout = SITE_STARTS.find(({ id }) => id === setup.start);
  const hasApprovedPhoto = Boolean(facts?.photo && facts?.photoApproved);

  useEffect(() => {
    let active = true;
    api('/api/llm/status?purpose=website')
      .then((value) => { if (active) setProvider(value); })
      .catch(() => { if (active) setProvider({ connected: false, reason: 'The model connection is unavailable.' }); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (job?.state !== 'running' && (!project.websiteBuilding || pending === 'build')) return;
    let active = true;
    let timer;
    const poll = async () => {
      try {
        const { project: current } = await api(projectPath);
        if (!active) return;
        onProject(current);
        if (job?.state === 'running' && current[jobKey]?.state !== 'running') {
          if (current[jobKey]?.state === 'done') {
            setDraft(businessFields(current[factsKey]));
            setPhase('facts');
          } else setPhase('source');
          return;
        }
        if (!current.websiteBuilding && current[jobKey]?.state !== 'running') {
          if (current.site?.generation?.createdAt !== project.site?.generation?.createdAt) {
            setPhase('done');
            setVersion('draft');
          }
          return;
        }
      } catch {
        if (active) setStatus('Waiting for the studio connection.');
      }
      if (active) timer = setTimeout(poll, 1200);
    };
    timer = setTimeout(poll, 650);
    return () => { active = false; clearTimeout(timer); };
  }, [job?.state, jobKey, factsKey, onProject, pending, project.websiteBuilding, project.site?.generation?.createdAt, projectPath]);

  useEffect(() => {
    if (!(reading || building)) return;
    const time = since || (reading && Date.parse(job?.startedAt)) || Date.now();
    const tick = () => setElapsed(Math.floor((Date.now() - time) / 1000));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [reading, building, since, job?.startedAt]);

  useEffect(() => {
    const log = transcript.current;
    log?.scrollTo({ top: log.scrollHeight });
  }, [phase, turns.length, reading, building, status, error, connectModel]);

  function move(next) { setPhase(next); setError(''); setStatus(''); }
  function record(prompt, answer) { setTurns((items) => [...items, { prompt, answer }].slice(-24)); }
  function update(key, value) { setSetup((old) => ({ ...old, [key]: value })); }

  async function work(kind, task) {
    setPending(kind); setError(''); setStatus('');
    if (kind === 'read' || kind === 'build') setSince(Date.now());
    try { await task(); }
    catch (error) {
      if (error.code === 'build_stopped') setStatus('Build stopped.');
      else setError(error.message);
    } finally { setPending(''); }
  }

  function read(url, selectedModel = model) {
    if (!selectedModel) { setConnectModel(true); return; }
    move('source');
    work('read', async () => {
      const result = await post(`${projectPath}/research`, { url, mode: 'from-scratch', model: selectedModel });
      record(questions.source, result.job.url);
      setTyped('');
      onProject((current) => ({ ...current, [jobKey]: result.job }));
    });
  }

  function enterDetails(name = '') {
    if (name) setDraft((value) => ({ ...value, name: name.slice(0, 120) }));
    setTyped('');
    move('facts');
  }

  function send(event) {
    event.preventDefault();
    const value = typed.trim();
    if (!value || locked) return;
    if (isWebsiteAddress(value)) {
      read(value);
      return;
    }
    if (phase === 'source' && job?.state === 'failed' && /\bwhy\b|couldn.t|can.t read/i.test(value)) {
      record(value, '');
      setStatus(`The reader reported: ${job.error || 'It could not reach that page.'} Try another public page or enter the details below.`);
      setTyped('');
      return;
    }
    if (phase === 'source') {
      record(questions.source, value);
      enterDetails(value);
      return;
    }
    if (!reviewed) {
      setError('Approve the business details before adding a design brief.');
      return;
    }
    update('direction', value);
    record('What should change in the design?', value);
    setTyped('');
    move('build');
  }

  function approve(event) {
    event.preventDefault();
    work('approve', async () => {
      const { project: current } = await api(`${projectPath}/facts`, {
        method: 'PATCH', body: { ...draft, mode: 'from-scratch', services: draft.services.split('\n') },
      });
      onProject(current);
      setDraft(businessFields(current[factsKey]));
      const approved = current[factsKey];
      record(questions.facts, `Use the details for ${approved.name}.`);
      const starter = siteStarter(setup.start);
      const needsPhoto = starter?.needsPhoto && !(approved.photo && approved.photoApproved);
      move(starter && !needsPhoto ? 'motion' : 'start');
      if (needsPhoto) setStatus(`${starter.label} needs an approved photo. Choose Type-led or review the photo.`);
    });
  }

  async function persistSetup(changes = {}) {
    const { project: current } = await api(`${projectPath}/studio`, {
      method: 'PUT', body: { ...setup, ...changes, model: model || '' },
    });
    onProject(current);
    setSetup(current.studio);
    return current.studio;
  }

  function chooseStart(id) {
    const item = SITE_STARTS.find((option) => option.id === id);
    setVersion('starter');
    work('save', async () => {
      await persistSetup({ start: id });
      setSampleStart(null);
      record(id === 'original' ? questions.start : questions.starters, item.label);
      move('motion');
    });
  }

  function chooseMotion(item) {
    work('save', async () => {
      await persistSetup({ animation: item.value });
      record(questions.motion, `Level ${item.value} · ${item.label}`);
      move('build');
    });
  }

  function saveBooking(event) {
    event.preventDefault();
    work('save', async () => {
      const saved = await persistSetup();
      record(questions.booking, saved.booking ? 'Use this scheduling page.' : 'Skip for now.');
      if (project.site && (saved.riseCalendar || project.site.riseCalendar)) {
        setVersion('draft');
        move(project.site.example ? 'build' : 'done');
      } else move('build');
    });
  }

  function build() {
    work('build', async () => {
      const { model, animation, direction } = await persistSetup();
      if (project.site) setVersion('draft');
      setCanStop(true);
      try {
        const { project: current } = await post(`${projectPath}/design-site`, { model, animation, direction });
        onProject(current);
        setVersion('draft');
        record(questions.build, `Generate with ${models.find(({ id }) => id === model)?.label || model}.`);
        move('done');
        onBuilt();
      } finally { setCanStop(false); }
    });
  }

  async function shareTalkingPreview() {
    setPending('share');
    setError('');
    try {
      await post(`${projectPath}/mia/share-demo`, {});
      const { share } = await post(`${projectPath}/share`, {});
      setTalkingPreview(share.url);
    } catch (failure) { setError(failure.message); }
    finally { setPending(''); }
  }

  function stop() {
    post(`${projectPath}/design-site/stop`, {}).catch((error) => setError(error.message));
  }

  function startResize(event) {
    event.currentTarget.setPointerCapture(event.pointerId);
    resizeStart.current = { x: event.clientX, width: chatWidth };
  }

  function resize(width) { setChatWidth(Math.max(315, Math.min(width, 530))); }
  const starter = sampleStart || (setup.start === 'original' ? 'cover' : setup.start);
  const quickActions = (id) => {
    move(id);
    setPane('builder');
  };

  return (
    <section className="irie-editor" aria-label="Website builder">
      <header className="irie-editor-bar">
        <div className="irie-project-name"><strong>{project.name}</strong><span>{project.status === 'published' ? 'Published' : 'Draft'}</span></div>
        <div className="irie-editor-actions">
          {talking && project.agent ? <button className="irie-quiet irie-wide-only" type="button" onClick={onAgentSettings}>Agent settings</button> : null}
          {project.site ? <a className="irie-quiet irie-wide-only" href={`${projectPath}/export`}>Download</a> : null}
          <button type="button" className="studio-primary" onClick={onPublish} disabled={publishing || locked || !project.site || project.site.example}>
            {publishing ? 'Publishing…' : 'Publish'}
          </button>
        </div>
      </header>
      <div className="irie-compact-tabs studio-switch" role="group" aria-label="Workspace pane">
        <button type="button" aria-pressed={pane === 'builder'} onClick={() => setPane('builder')}>Builder</button>
        <button type="button" aria-pressed={pane === 'preview'} onClick={() => setPane('preview')}>Preview</button>
      </div>
      <div className="irie-edit-body" data-pane={pane} style={{ '--irie-chat-width': `${chatWidth}px` }}>
        <section className="irie-conversation" aria-label="Build conversation">
          <div className="irie-conversation-head">
            <h2>Builder</h2>
            <div className="irie-actions">
              <button type="button" className="irie-quiet" aria-pressed={phase === 'media'} onClick={() => quickActions('media')}>fal visuals</button>
              <button type="button" className="irie-quiet" aria-pressed={phase === 'booking'} onClick={() => quickActions('booking')}>Appointments</button>
              {talking && reviewed ? <button type="button" className="irie-quiet" aria-expanded={showMiaEmbed}
                onClick={() => setShowMiaEmbed((visible) => !visible)}>Voice embed</button> : null}
            </div>
          </div>
          <div className="irie-transcript" ref={transcript}>
            {turns.map(({ prompt, answer }, index) => (
              <div className="irie-turn" key={index}>
                {answer ? <p className="irie-question">{prompt}</p> : null}
                <p className="irie-answer">{answer || prompt}</p>
              </div>
            ))}
            {turns.length === 0 && job?.url ? <p className="irie-answer">{job.url}</p> : null}
            <div className="irie-current">
              <h1>{reading ? 'Reading the business website' : building ? 'Building your website' : questions[phase]}</h1>
              {reading || building ? (
                <div className="irie-progress" role="status"><span />{reading ? 'Reading and extracting details' : 'Writing and composing the site'} · {elapsed}s
                  {building && (canStop || project.websiteBuilding) ? <button type="button" className="irie-quiet" onClick={stop}>Stop</button> : null}
                </div>
              ) : null}
              {!reading && !building && phase === 'source' ? (
                <>
                  {job?.state === 'failed' ? (
                    <p className="studio-error">I couldn’t read that site. {job.error}</p>
                  ) : <p>{project.site?.example ? 'Your template draft is ready to preview. Add your business website or type your details to make it yours.' : 'Paste the public website in the message box, or enter the details yourself.'}</p>}
                  <div className="irie-actions">
                    <button type="button" className="studio-secondary" onClick={() => enterDetails()}>Type business details</button>
                    {job?.state === 'failed' ? <button type="button" className="irie-quiet" onClick={() => { setTyped(job.url); composer.current?.focus(); }}>Try again</button> : null}
                  </div>
                </>
              ) : null}
              {!reading && !building && phase === 'facts' ? (
                <form onSubmit={approve} className="irie-stack">
                  {job?.state === 'done' ? <p>I found these details on the website. Check them before building.</p> : null}
                  {fields.map(([key, label, rows]) => {
                    const props = {
                      value: draft[key], disabled: locked,
                      onChange: (event) => setDraft((current) => ({ ...current, [key]: event.target.value })),
                    };
                    return <label key={key} className="studio-field">{label}
                      {rows ? <textarea {...props} rows={rows} maxLength={key === 'services' ? 1200 : 450} /> : <input {...props} required={key === 'name'} maxLength={240} />}
                    </label>;
                  })}
                  {facts?.sourceMaterial ? (
                    <details className="irie-stack" open>
                      <summary>Material from the business website</summary>
                      <ul>
                        {facts.sourceMaterial.pages.map(page => (
                          <li key={page.url}><a href={page.url} target="_blank" rel="noreferrer">{page.title || new URL(page.url).pathname} ↗</a></li>
                        ))}
                      </ul>
                      <p>{facts.sourceMaterial.assets.length} media assets · {facts.sourceMaterial.staff.length} team entries · {facts.sourceMaterial.reviews.length} sourced reviews</p>
                      {facts.sourceMaterial.links.some(link => link.verified) ? (
                        <div>
                          <strong>Visitor links</strong>
                          <ul>{facts.sourceMaterial.links.filter(link => link.verified).map(link => (
                            <li key={link.action}><a href={link.url} target="_blank" rel="noreferrer">{link.title} ↗</a></li>
                          ))}</ul>
                        </div>
                      ) : null}
                      {facts.sourceMaterial.links.some(link => link.action === 'booking')
                        ? <p>The builder can use the existing booking link. Set a different link in Appointments if needed.</p> : null}
                      <label className="irie-media-check">
                        <input type="checkbox" checked={draft.sourceMaterialApproved} disabled={locked}
                          onChange={(event) => setDraft(value => ({ ...value, sourceMaterialApproved: event.target.checked }))} />
                        Use material and links from these pages
                      </label>
                    </details>
                  ) : null}
                  {facts?.photo ? <label className="studio-photo">
                    <img src={facts.photo} alt="Photo from the business website" />
                    <span>Use this photo</span>
                    <input type="checkbox" checked={draft.photoApproved} disabled={locked}
                      onChange={(event) => setDraft((value) => ({ ...value, photoApproved: event.target.checked }))} />
                  </label> : null}
                  <button className="studio-primary" type="submit" disabled={locked || !draft.name.trim()}>Approve details</button>
                </form>
              ) : null}
              {!reading && !building && phase === 'start' ? (
                <div className="irie-actions">
                  <button type="button" className="studio-primary" disabled={locked} onClick={() => chooseStart('original')}>Start from scratch</button>
                  <button type="button" className="studio-secondary" disabled={locked} onClick={() => move('starters')}>Use a starter</button>
                </div>
              ) : null}
              {!reading && !building && phase === 'starters' ? (
                <div className="irie-stack irie-starter-list">
                  {SITE_STARTS.filter(({ id }) => id !== 'original').map(({ id, label, detail }) => (
                    <div key={id} className="irie-option">
                      <button type="button" onClick={() => { update('start', id); setVersion('starter'); setPane('preview'); }} aria-pressed={setup.start === id}>
                        <strong>{label}</strong><span>{detail}</span>
                      </button>
                      <button type="button" className="irie-quiet" disabled={locked} onClick={() => chooseStart(id)} aria-label={`Use ${label}`}>Use layout</button>
                    </div>
                  ))}
                  <button className="irie-quiet" type="button" onClick={() => move('start')}>Back to starting point</button>
                </div>
              ) : null}
              {!reading && !building && phase === 'motion' ? (
                <div className="irie-stack">
                  {SITE_MOTION.map((item) => (
                    <button type="button" key={item.value} className="irie-pick" disabled={locked} onClick={() => chooseMotion(item)}>
                      <strong>{item.label}</strong><span>{item.detail}</span>
                    </button>
                  ))}
                  <button type="button" className="irie-quiet" onClick={() => move('start')}>Change starting layout</button>
                </div>
              ) : null}
              {!reading && !building && phase === 'build' ? (
                <>
                  <p>{layout.label} · Level {setup.animation} {motion.label}</p>
                  {setup.direction ? <p className="irie-brief">{setup.direction}</p> : null}
                  <div className="irie-actions">
                    {reviewed ? <button type="button" className="studio-primary" disabled={locked || !model} onClick={build}>Generate website</button>
                      : <button type="button" className="studio-primary" onClick={() => move(facts ? 'facts' : 'source')}>Review business details</button>}
                    <button type="button" className="studio-secondary" onClick={() => move('booking')}>{setup.booking ? 'Edit booking link' : 'Add booking link'}</button>
                  </div>
                </>
              ) : null}
              {!reading && !building && phase === 'done' ? (
                <>
                  <p>Scroll through the draft. Tell the builder what to change, or open a setting below.</p>
                  {project.site?.design?.pagePlan?.visualDirection ? (
                    <details>
                      <summary>DESIGN.md · {project.site.design.pagePlan.visualDirection.name}</summary>
                      {project.site.design.visualReason ? <p>{project.site.design.visualReason}</p> : null}
                      <a download="DESIGN.md" href={`data:text/markdown;charset=utf-8,${encodeURIComponent(project.site.design.pagePlan.visualDirection.markdown)}`}>
                        Download DESIGN.md
                      </a>
                    </details>
                  ) : null}
                  <div className="irie-actions">
                    <button type="button" className="studio-secondary" onClick={() => move('facts')}>Business details</button>
                    <button type="button" className="studio-secondary" onClick={() => move('start')}>Design and motion</button>
                    <button type="button" className="studio-secondary" onClick={() => move('media')}>Create visuals with fal</button>
                    <button type="button" className="studio-secondary" onClick={() => move('booking')}>Appointments</button>
                    {talking && (!project.miaPreview || project.voiceDemo) && !talkingPreview ? (
                      <button type="button" className="studio-secondary" onClick={shareTalkingPreview} disabled={locked}>
                        {pending === 'share' ? 'Preparing voice preview…' : 'Share talking preview'}
                      </button>
                    ) : null}
                    {talking && project.agent ? <button type="button" className="studio-secondary" onClick={onAgentSettings}>Configure Mia</button> : null}
                  </div>
                  {talkingPreview ? (
                    <label className="studio-field">Talking preview link
                      <input type="url" readOnly value={talkingPreview} onFocus={(event) => event.target.select()} />
                      <a className="irie-quiet" href={talkingPreview} target="_blank" rel="noreferrer">Open talking preview ↗</a>
                    </label>
                  ) : null}
                </>
              ) : null}
              {!reading && !building && phase === 'media' ? (
                <WebsiteMedia path={projectPath} onApplied={(next) => {
                  onProject(next);
                  if (next.site) { setVersion('draft'); setPane('preview'); }
                }} />
              ) : null}
              {!reading && !building && phase === 'booking' ? (
                <>
                  <form className="irie-stack" onSubmit={saveBooking}>
                    <label className="studio-field">Booking page
                      <input type="url" value={setup.booking} onChange={(event) => update('booking', event.target.value)}
                        placeholder="https://cal.com/your-business/consultation" maxLength={600} disabled={locked} />
                    </label>
                    <label className="irie-media-check">
                      <input type="checkbox" checked={Boolean(setup.riseCalendar)} disabled={locked}
                        onChange={(event) => update('riseCalendar', event.target.checked)} />
                      Show the Rise calendar
                    </label>
                    <p>Use your existing booking page to show available times.</p>
                    <button className="studio-primary" type="submit" disabled={locked}>Save booking setup</button>
                  </form>
                  {project.miaPreview ? (
                    <>
                      <p>Manage the Cal.com event or try a voice booking in your draft preview.</p>
                      <a className="studio-primary" href={`/draft/${project.id}`} target="_blank" rel="noreferrer">Open Mia preview ↗</a>
                    </>
                  ) : <AppointmentTest path={`${projectPath}/appointment-test`} />}
                  <Link className="irie-quiet irie-connection-link" to="/projects/keys#calendar">Calendar connections ↗</Link>
                </>
              ) : null}
              {talking && reviewed && showMiaEmbed ? <MiaEmbedSettings key={`${project.id}:${facts.approvedAt}`} projectId={project.id} /> : null}
              {connectModel ? (
                <div className="irie-connect-inline">
                  <h3>Connect a build model</h3>
                  <WebsiteModelConnection focusKey onCancel={() => setConnectModel(false)} onConnected={(connection) => {
                    setProvider(connection);
                    update('model', connection.model);
                    setConnectModel(false);
                    const url = typed.trim();
                    if (phase === 'source' && isWebsiteAddress(url)) read(url, connection.model);
                    else {
                      setStatus('The build model is connected.');
                      composer.current?.focus();
                    }
                  }} />
                </div>
              ) : null}
              {status ? <p className="studio-note" role="status">{status}</p> : null}
              {error ? <p className="studio-error" role="alert">{error}</p> : null}
            </div>
          </div>
          <form className="irie-composer" onSubmit={send}>
            <div className="irie-compose-box">
              <input ref={composer} aria-label="Message the builder" value={typed} onChange={(event) => setTyped(event.target.value)}
                placeholder={phase === 'source' ? 'Paste a website or type a business name' : 'Tell the builder what to change'} maxLength={600} disabled={locked} />
              <button className="studio-primary" type="submit" disabled={locked || !typed.trim()} aria-label="Send message">Send</button>
            </div>
            <div className="irie-composer-foot">
              <select aria-label="Build model" value={model || ''} disabled={locked || !models.length} onChange={(event) => update('model', event.target.value)}>
                {!models.length ? <option value="">{provider ? 'Model connection needed' : 'Checking model access…'}</option> : null}
                {models.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
              </select>
              {provider && !provider.connected && !connectModel ? (
                <button className="studio-secondary" type="button" onClick={() => setConnectModel(true)}>Connect a model</button>
              ) : null}
            </div>
          </form>
        </section>
        <div className="irie-resize" role="separator" aria-label="Resize builder panel" aria-orientation="vertical" tabIndex={0}
          aria-valuemin={315} aria-valuemax={530} aria-valuenow={chatWidth}
          onPointerDown={startResize} onPointerMove={(event) => { if (resizeStart.current) resize(resizeStart.current.width + event.clientX - resizeStart.current.x); }}
          onPointerUp={() => { resizeStart.current = null; }} onLostPointerCapture={() => { resizeStart.current = null; }}
          onKeyDown={(event) => {
            if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
            event.preventDefault();
            resize(chatWidth + (event.key === 'ArrowRight' ? 20 : -20));
          }} />
        <Canvas project={project} mobile={mobile} setMobile={setMobile} version={version} setVersion={setVersion} starter={starter}
          reading={reading} building={building} onShowChat={() => setPane('builder')} />
      </div>
    </section>
  );
}
