import {profileFor,canBook,canCancel} from '../../../shared/rehearsal.js';
import {draftCommand} from '../../../shared/draftCommand.js';
import GuidePicker from '../../components/GuidePicker.jsx';
import {approvedGuide} from '../../../shared/importedGuide.js';
import AppointmentTest from '../../components/AppointmentTest.jsx';
import { customerWorkspace, freeBeta } from '../../lib/beta.js';
import {reviewCostLabel} from '../../../shared/reviewCosts.js';
import {isFalModel} from '../../../shared/studioModels.js';
import {specialDesign} from '../../../shared/specialDesign.js';
import {canCompose} from '../../../shared/components.js';
import DesignComparison from '../../components/DesignComparison.jsx';
import React, { useEffect, useRef, useState } from 'react';
import { Link } from '../../lib/router.jsx';
import { api, post } from '../../lib/api.js';
import WebsiteModelConnection from '../../components/WebsiteModelConnection.jsx';
import { Dialog, Icon, ProjectMark } from '../../components/WorkspaceTools.jsx';
import WebsiteSettings, { ShareWebsite, TemplatePicker } from '../../components/WebsiteSettings.jsx';
import WebsiteSetupGuide from '../../components/WebsiteSetupGuide.jsx';
import { useSession } from '../../lib/session.jsx';
import WebsiteMedia from '../../components/WebsiteMedia.jsx';
import WebsitePreviewFrame from '../../components/WebsitePreviewFrame.jsx';
import PrivateDraftDemo from '../../components/PrivateDraftDemo.jsx';
import MiaEmbedSettings from '../../components/MiaEmbedSettings.jsx';
import {presentationPlan,SITE_PRESENTATIONS} from '../../../shared/sitePresentation.js';
import { originalWebsitePlan, suggestedPhotos } from '../../../shared/templatePhotos.js';
import { templateCover } from '../../../shared/websiteStudio.js';
import { ANIMATION_LEVELS } from '../../../shared/templates.js';
import { SITE_MOTION, SITE_STARTS, normaliseStudio, siteStarter } from '../../../shared/websiteStudio.js';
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
    return starter && (!starter.needsPhoto || templateCover(starter.id) || (facts.photo && facts.photoApproved)) ? 'motion' : 'start';
  }
  return facts || manual ? 'facts' : 'source';
}

const showcase = ['mono','terra','katachi','fizz','essence','spacex','stillness','optimus'];

function Canvas({ cycle, choose, locked, project, mobile, setMobile, version, setVersion, starter, reading, building }) {
  const [reload, setReload] = useState(0);
  const site = project.site;
  const current = showcase.indexOf(starter);
  if ((version === 'private-demo' && !project.privateDemo) || (version === 'proposal' && !project.proposal)) {
    version = 'draft';
  }
  const privateDemo = version === 'private-demo';
  const proposed = version === 'proposal' && project.proposal;
  const isDraft = Boolean(site && version === 'draft');
  const revision = encodeURIComponent(project.updatedAt || site?.generation?.createdAt);
  const preview = privateDemo ? `/draft/${project.id}?view=private-demo` : proposed ? `/draft/${project.id}?v=${revision}&proposal=${project.proposal.id}` : isDraft ? `/draft/${project.id}?v=${revision}` : `/starter/${starter}?v=1`;
  return (
    <section className="irie-canvas" aria-label="Website preview">
      <header className="irie-canvas-bar">
        <div className="irie-canvas-title">
          {site ? (
            <select aria-label="Preview version" value={version} onChange={(event) => setVersion(event.target.value)}>
              {project.privateDemo && <option value="private-demo">Private demo</option>}
              <option value="draft">{project.privateDemo ? 'Editable draft' : site.example ? 'Template draft' : 'Draft preview'}</option>
              {project.proposal && <option value="proposal">Proposed design</option>}
              <option value="starter">Starter preview</option>
            </select>
          ) : <span>Starter preview</span>}
        </div>
        <div className="irie-canvas-controls">
          <div className="studio-switch" role="group" aria-label="Preview viewport">
            <button type="button" aria-pressed={!mobile} onClick={() => setMobile(false)} aria-label="Desktop" title="Desktop"><Icon name="desktop" /></button>
            <button type="button" aria-pressed={mobile} onClick={() => setMobile(true)} aria-label="Phone" title="Phone"><Icon name="phone" /></button>
          </div>
          <a className="irie-quiet irie-open-preview" href={preview} target="_blank" rel="noreferrer">Preview ↗</a>
          <button className="irie-quiet" type="button" onClick={() => setReload((value) => value + 1)} aria-label="Refresh" title="Refresh"><Icon name="refresh" /></button>
        </div>
      </header>
      <div className="irie-canvas-bed">
        {privateDemo ? <PrivateDraftDemo id={project.id} name={project.name} voice={project.privateDemoVoice} mobile={mobile} reload={reload} />
          : <WebsitePreviewFrame src={`${preview}&r=${reload}`} mobile={mobile} />}
      </div>
      <footer className="irie-canvas-foot" aria-live="polite">
        {building ? 'Checking your website' : proposed ? 'Private proposal · Awaiting your approval' : reading ? 'Reading the source website' : privateDemo ? 'Private demo · Try Mia on the site' : isDraft
          ? site.generation ? `Built with ${site.generation.model} · Level ${site.animation}` : site.example ? 'Template example · Add your business details' : 'Saved draft'
          : <>
            <button aria-label="Previous template" className="ws-icon" onClick={() => cycle(showcase[(current + showcase.length - 1) % showcase.length])}><Icon name="prev" /></button>
            {siteStarter(starter)?.label}
            <button aria-label="Next template" className="ws-icon" onClick={() => cycle(showcase[(current + 1) % showcase.length])}><Icon name="next" /></button>
            <button className="studio-secondary" disabled={locked || project.studio?.start === starter} onClick={() => choose(starter)}>{project.studio?.start === starter ? 'Selected' : 'Use template'}</button>
          </>}
      </footer>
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
  const [phase, setPhase] = useState(() => project.proposal ? 'redesign' : draftStage(project, facts, job, manual));
  const [brief,setBrief] = useState('');
  const canRedesign = canCompose(project.site) || specialDesign(project.site);
  const [setup, setSetup] = useState(() => normaliseStudio({
    animation: project.site?.animation, booking: project.site?.booking, ...project.studio,
    direction: project.studio?.direction || project.site?.generation?.direction || initialDirection,
  }));
  const [draft, setDraft] = useState(() => businessFields(facts || project.business));
  const [typed, setTyped] = useState(() => job ? '' : initialUrl || '');
  const [suggestion,setSuggestion]=useState(null);
  const [turns, setTurns] = useState([]);
  const {user} = useSession();
  const [budget,setBudget] = useState(null);
  const paid = !freeBeta && user && user.plan !== 'free';
  const ai = paid && budget?.limits.daily && budget?.limits.monthly;
  const aiLink = freeBeta ? <Link className="irie-quiet" to="/usage">Workspace guide</Link> : <Link className="irie-quiet" to={paid ? '/settings#ai-budget' : '/settings#billing'}>
    {paid ? 'Set AI spending limits' : 'Upgrade for AI generation'}
  </Link>;
  const [provider, setProvider] = useState(null);
  const [talkingPreview, setTalkingPreview] = useState('');
  const [showMiaEmbed, setShowMiaEmbed] = useState(false);
  const [connectModel, setConnectModel] = useState(false);
  const [pending, setPending] = useState('');
  const [imported,setImported] = useState(null);
  const guide = imported?.id===project.id ? imported.value : approvedGuide(project.site?.design?.importedGuide);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [since, setSince] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [canStop, setCanStop] = useState(false);
  const [version, setVersion] = useState(project.privateDemo ? 'private-demo' : project.proposal ? 'proposal' : project.site ? 'draft' : 'starter');
  const [sampleStart, setSampleStart] = useState(null);
  const [mobile, setMobile] = useState(() => window.matchMedia('(max-width: 780px)').matches);
  const [pane, setPane] = useState(() => phase === 'done' && new URLSearchParams(window.location.search).get('view') === 'preview' ? 'preview' : 'builder');
  const [chatWidth, setChatWidth] = useState(420);
  const [agentTab, setAgentTab] = useState(0);
  const [settings, setSettings] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [reviewPublication, setReviewPublication] = useState(false);
  const [picker, setPicker] = useState(false);
  const [changes, setChanges] = useState(null);
  const [businessEdit,setBusinessEdit] = useState(null);
  const dirty = Boolean(changes || businessEdit);
  const [coverChoice, setCoverChoice] = useState(null);
  const [activity, setActivity] = useState(project.designRun);
  const reviewCost = reviewCostLabel(activity);
  const [sourceOpen, setSourceOpen] = useState(false);
  useEffect(() => {
    if (!dirty) return;
    const warn = event => { event.preventDefault(); event.returnValue = ''; };
    const leaving = event => {
      const link = event.target.closest('a[href]');
      if (!link || link.target === '_blank' || link.download || event.metaKey || event.ctrlKey) return;
      if (!window.confirm('Discard unsaved website changes?')) { event.preventDefault(); event.stopPropagation(); }
    };
    window.addEventListener('beforeunload', warn);
    document.addEventListener('click', leaving, true);
    return () => { window.removeEventListener('beforeunload', warn); document.removeEventListener('click', leaving, true); };
  }, [dirty]);
  const transcript = useRef(null);
  const composer = useRef(null);
  const resizeStart = useRef(null);
  const falDesign = ai && budget.limits.falMonthly && budget.limits.falPerCall ? provider?.falDesign : null;
  const routes=falDesign?.routes || [];
  const models = [...(provider?.models || []), ...routes.filter(r=>r.eligible).map(r=>({id:'fal:'+r.id,label:r.label+' · fal'}))];
  const model = models.some(({ id }) => id === setup.model) ? setup.model : isFalModel(setup.model)?null:provider?.model;
  const reading = pending === 'read' || job?.state === 'running';
  const designing = pending === 'redesign' || (project.websiteBuilding && activity?.operation === 'redesign');
  const building = designing || pending === 'build' || pending === 'check' || project.websiteBuilding;
  const checking = pending === 'check' || (project.websiteBuilding && activity?.operation === 'check');
  const [guideReading,setGuideReading]=useState(false);
  const locked = Boolean(pending || reading || building || guideReading);
  const reviewed = facts?.approved && facts?.reviewedForWebsite && (facts.reviewedJobId ?? null) === (job?.id ?? null);
  const motion = SITE_MOTION.find(({ value }) => value === setup.animation);
  const layout = siteStarter(setup.start) || SITE_STARTS[0];
  const original = setup.start === 'original';
  const localOriginal = original && (freeBeta || !ai || !model);
  const localPlan = localOriginal && facts ? originalWebsitePlan(facts) : null;
  const designReference = localPlan?.reference || (facts ? presentationPlan({design:layout.design,templateId:layout.id},facts) : null);
  const localBuild = localOriginal || layout.hasSampleDraft;
  const buildCost = Math.max(1,Math.round((project.site && !project.site.example ? 5 : 10) *
    (ANIMATION_LEVELS.find(item=>item.level === setup.animation)?.credits || 1)));
  const hasApprovedPhoto = Boolean(facts?.photo && facts?.photoApproved);
  const cover = !hasApprovedPhoto && !project.site?.media?.image && !project.site?.media?.video &&
    (freeBeta && layout.hasSampleDraft && facts ? !facts.sourceMaterialApproved && suggestedPhotos(layout.id,facts)[0] : templateCover(layout.id));

  const missingCover = layout.needsPhoto && !hasApprovedPhoto && !(cover && coverChoice===setup.start);
  useEffect(() => {
    let active = true;
    if (!paid) { setProvider(null); return; }
    api('/api/ai-budget').then(data=>{
      if (active) setBudget(data);
      if (!data.limits.daily || !data.limits.monthly) return null;
      return api('/api/llm/status?purpose=website');
    })
      .then((value) => { if (active) setProvider(value); })
      .catch(() => { if (active) setProvider({ connected: false, reason: 'The model connection is unavailable.' }); });
    return () => { active = false; };
  }, [paid]);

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
          if (current.proposal) { setVersion('proposal'); setPhase('redesign'); }
          else if (current.site?.generation?.createdAt !== project.site?.generation?.createdAt) {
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
    if (!building) { setActivity(project.designRun); return; }
    let active = true;
    let timer;
    const poll = async () => {
      try {
        const {run} = await api(projectPath + '/design-activity');
        if (active && run) setActivity(run);
      } catch { /* A later read or the final build response will refresh it. */ }
      if (active) timer = setTimeout(poll,900);
    };
    timer = setTimeout(poll,350);
    return () => { active = false; clearTimeout(timer); };
  },[projectPath,building,project.designRun]);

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
    log?.scrollTo({ top: phase === 'redesign' && !error ? 0 : log.scrollHeight });
  }, [phase, suggestion, turns.length, reading, building, status, error, connectModel]);

  function move(next) { setSuggestion(null); setPhase(next); setError(''); setStatus(''); }
  function record(prompt, answer) { setTurns((items) => [...items, { prompt, answer }].slice(-24)); }
  function update(key, value) { setSetup((old) => ({ ...old, [key]: value })); }

  async function work(kind, task) {
    setPending(kind); setError(''); setStatus('');
    if (['read','build','check','redesign'].includes(kind)) setSince(Date.now());
    try { await task(); }
    catch (error) {
      if (error.code === 'build_stopped') setStatus('Build stopped.');
      else setError(error.message);
    } finally { setPending(''); }
  }

  function read(url, selectedModel = model) {
    if (!ai) { setError('Website imports use paid AI. Enter business details to build from a template.'); return; }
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
    if (customerWorkspace && phase==='done') {
      const proposed=draftCommand(project,value);
      if (proposed) {
        setError(''); setStatus('');
        setSuggestion({...proposed,updatedAt:project.updatedAt});
        setTyped('');
        return;
      }
      if (freeBeta || !canRedesign) {
        setSuggestion(null);
        setError('Try “Headline: Your new title” or “Hide gallery” if your layout has one. Open Edit page for other changes.');
        return;
      }
    }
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
    if (phase === 'done' && canRedesign && !project.proposal) {
      setBrief(value);
      setTyped('');
      quickActions('redesign');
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

  function applySuggestion(){
    work('save',async()=>{
      const {project:next}=await api(projectPath+'/'+suggestion.route,{method:'PATCH',
        body:{updatedAt:suggestion.updatedAt,...suggestion.body}});
      onProject(next);
      setSuggestion(null);
      setSettings(false);
      setVersion('draft');
      setPane('preview');
      record('Saved to the draft',suggestion.label);
      setStatus('Saved. No credits used.');
    });
  }

  function businessForm(draft,setDraft,inline) {
    return (
      <form onSubmit={event=>approve(event,inline)} className={inline?'irie-stack ws-business-form':'irie-stack'}>
        {job?.state === 'done' ? <p>I found these details on the website. Check them before building.</p> : null}
        {fields.map(([key, label, rows]) => {
          const props = {
            value: draft[key], disabled: locked || Boolean(changes),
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
              <input type="checkbox" checked={draft.sourceMaterialApproved} disabled={locked || Boolean(changes)}
                onChange={(event) => setDraft(value => ({ ...value, sourceMaterialApproved: event.target.checked }))} />
              Use material and links from these pages
            </label>
          </details>
        ) : null}
        {facts?.photo ? <label className="studio-photo">
          <img src={facts.photo} alt="Photo from the business website" />
          <span>Use this photo</span>
          <input type="checkbox" checked={draft.photoApproved} disabled={locked || Boolean(changes)}
            onChange={(event) => setDraft((value) => ({ ...value, photoApproved: event.target.checked }))} />
        </label> : null}
        <button className="studio-primary" type="submit" disabled={locked || Boolean(changes) || !draft.name.trim()}>Approve details</button>
        {inline && businessEdit && <button type="button" className="studio-secondary" disabled={locked} onClick={()=>setBusinessEdit(null)}>Discard</button>}
        {inline && error && <p role="alert">{error}</p>}
      </form>
    );
  }

  function approve(event,inline) {
    event.preventDefault();
    work('approve', async () => {
      const details = inline && businessEdit ? businessEdit : draft;
      const { project: current } = await api(`${projectPath}/facts`, {
        method: 'PATCH', body: { ...details, updatedAt:project.updatedAt, mode: 'from-scratch', services: details.services.split('\n') },
      });
      onProject(current);
      setDraft(businessFields(current[factsKey]));
      setBusinessEdit(null);
      const approved = current[factsKey];
      record(questions.facts, `Use the details for ${approved.name}.`);
      const starter = siteStarter(setup.start);
      const needsPhoto = starter?.needsPhoto && !templateCover(starter.id) && !(approved.photo && approved.photoApproved);
      move(starter && !needsPhoto ? 'motion' : 'start');
      if (needsPhoto) setStatus(`${starter.label} needs an approved photo. Choose Type-led or review the photo.`);
    });
  }

  async function persistSetup(changes = {}) {
    const { project: current } = await api(`${projectPath}/studio`, {
      method: 'PUT', body: { ...setup, ...changes, model: model || '', updatedAt:project.updatedAt },
    });
    onProject(current);
    setSetup(current.studio);
    return current.studio;
  }

  function chooseStart(id) {
    const item = siteStarter(id) || SITE_STARTS[0];
    setPicker(false);
    setVersion(id === 'original' && project.site && !project.site.example ? 'draft' : 'starter');
    work('save', async () => {
      await persistSetup({ start: id });
      setSampleStart(null);
      record(id === 'original' ? questions.start : questions.starters, item.label);
      move(reviewed ? 'motion' : 'source');
    });
  }

  function chooseMotion(item) {
    work('save', async () => {
      await persistSetup({ animation: item.value });
      record(questions.motion, `Level ${item.value} · ${item.label}`);
      move(reviewed ? 'build' : 'source');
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

  async function refreshActivity() {
    try {
      const {run} = await api(projectPath + '/design-activity');
      onProject(current => ({...current,designRun:run}));
    } catch { /* Preserve the original build error on network loss. */ }
  }
  function redesign(selected,options={}) {
    work('redesign',async()=>{
      setCanStop(true);
      try {
        const {project:next} = await post(projectPath+'/redesign',{...options,brief,model:selected,updatedAt:project.updatedAt});
        onProject(next);
        setSettings(false);
        setVersion('proposal');
        setPane('preview');
      } catch (error) { await refreshActivity(); throw error; }
      finally { setCanStop(false); }
    });
  }
  function decide(action) {
    work('decision',async()=>{
      const {project:next} = await post(projectPath+'/redesign/'+project.proposal.id,{action,updatedAt:project.updatedAt});
      onProject(next);
      setVersion('draft');
      if (action==='apply') {
        setBrief('');
        move(draftStage(next,facts,job,manual));
        setStatus('Applied to your draft. The previous design is available in Settings.');
      } else setStatus('Proposal discarded. Your draft is unchanged.');
    });
  }
  function checkDraft() {
    work('check',async () => {
      setCanStop(true);
      try {
        const {run} = await post(projectPath + '/check-design',{updatedAt:project.updatedAt});
        onProject(current => ({...current,designRun:run}));
      } catch (e) { await refreshActivity(); throw e; }
      finally { setCanStop(false); }
    });
  }
  function build(templateOnly = false) {
    work('build', async () => {
      const {project:saved} = await api(projectPath + '/studio',{
        method:'PUT', body:{...setup,model:model || '',updatedAt:project.updatedAt},
      });
      onProject(saved);
      setSetup(saved.studio);
      const {animation,direction} = saved.studio;
      if (project.site) setVersion('draft');
      setCanStop(true);
      try {
        const { project: current } = await post(`${projectPath}/design-site`, {
          ...(original && templateOnly ? {importedGuide:guide} : {}),
          model:templateOnly ? 'irie-template' : model, animation, direction, updatedAt:saved.updatedAt,
          templatePhoto:Boolean(cover && coverChoice === setup.start), templateArt:templateOnly && coverChoice===setup.start,
        });
        onProject(current);
        setVersion('draft');
        record(questions.build, templateOnly ? (original ? 'Build with the GetDesign direction' : 'Use approved details') : `Generate with ${models.find(({ id }) => id === model)?.label || model}.`);
        move('done');
        onBuilt();
      } catch (e) { await refreshActivity(); throw e; }
      finally { setCanStop(false); }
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
  const starter = sampleStart || (original ? localPlan?.layout || 'mono' : setup.start);
  const quickActions = (id) => {
    if (dirty) return;
    setSettings(false);
    if (id === 'source') setSourceOpen(true);
    move(id);
    setPane('builder');
  };
  const showSetup = customerWorkspace && project.status === 'draft' && project.site && !project.site.example;
  const needsMia = talking && !project.rehearsal;
  const nextSetup = needsMia ? {
    title: 'Your draft is ready for Mia.',
    description: 'Choose how Mia greets visitors, then try a question.',
    action: 'Continue to Mia setup',
    onAction: onAgentSettings,
  } : {
    title: project.hasPreviewLink ? 'Your preview link is ready.' : 'Ready to show your website?',
    description: project.hasPreviewLink
      ? 'Copy your link again or stop sharing at any time.'
      : talking ? 'Create a link and choose whether to include a scripted Mia demo.' : 'Create a link anyone can use to see your draft.',
    action: project.hasPreviewLink ? 'Manage preview link' : 'Share preview',
    onAction: () => setSharing(true),
  };

  return (
    <section className="irie-editor" aria-label="Website builder">
      <header className="irie-editor-bar">
        <div className="irie-project-name"><ProjectMark project={project} /><strong>{project.name}</strong><span>{project.status === 'published' ? 'Published' : 'Draft'}</span></div>
        <div className="ws-view-tabs" role="group" aria-label="Website workspace">
          <button className="irie-workspace-action irie-editor-builder" type="button" disabled={dirty} aria-pressed={pane === 'builder'}
            onClick={() => setPane('builder')}>Builder</button>
          <button className="irie-workspace-action" type="button" disabled={dirty} aria-pressed={!settings && pane === 'preview'}
            onClick={() => { setSettings(false); setPane('preview'); }}>Preview</button>
          <button className="irie-workspace-action ws-open-settings" type="button" aria-pressed={settings && !agentTab}
            onClick={() => { setAgentTab(false); setSettings(true); setPane('preview'); }}>{project.site ? 'Edit page' : 'Settings'}</button>
          {customerWorkspace && project.site && !project.site.example && <button className="irie-workspace-action agent-open" type="button"
            disabled={dirty || locked} aria-pressed={settings && !!agentTab}
            onClick={() => { if (talking && project.agent) onAgentSettings(); else { setAgentTab(value => Number(value) + 1); setPane('preview'); setSettings(true); } }}>
            {talking ? 'Set up Mia' : 'Add Mia'}
          </button>}
          <button className="irie-workspace-action irie-share-action" type="button" disabled={!project.site || dirty || locked}
            onClick={() => setSharing(true)}>Share &amp; export</button>
        </div>
        <div className="irie-editor-actions">
          {!freeBeta && <button type="button" className="studio-primary" onClick={() => customerWorkspace ? setReviewPublication(true) : onPublish()}
            disabled={publishing || dirty || locked || !project.site || project.site.example}>
            {publishing ? 'Publishing…' : customerWorkspace ? project.status === 'published' ? 'Publish changes' : 'Publish website' : 'Publish'}
          </button>}
        </div>
      </header>
      {showSetup && <WebsiteSetupGuide talking={talking} siteReady miaReady={Boolean(project.rehearsal)}
        linkReady={project.hasPreviewLink} disabled={dirty || locked || (needsMia && !project.agent)} {...nextSetup} />}
      {reviewPublication && <Dialog label="Review website publication" close={() => setReviewPublication(false)}>
        <section className="ws-share irie-stack">
          <header><h2>Publish {project.name}</h2><button className="ws-icon" aria-label="Close" onClick={() => setReviewPublication(false)}><Icon name="close" /></button></header>
          <p>The latest saved website pages will be available at a public address.</p>
          {project.publicMiaEnabled && <p>To publish with Mia, first save her voice setup for this website.</p>}
          <div className="irie-actions">
            <button className="studio-primary" type="button" onClick={() => { setReviewPublication(false); onPublish('website'); }}>Publish website pages</button>
            {project.publicMiaEnabled && <button className="studio-secondary" type="button" onClick={() => {
              setReviewPublication(false);
              onPublish('talking');
            }}>Publish with Mia</button>}
            <button className="studio-secondary" type="button" onClick={() => setReviewPublication(false)}>Keep editing</button>
          </div>
          {project.status === 'published' && <>
            <p>Unpublishing takes the public site and its Mia voice widget offline. The draft stays in your workspace.</p>
            <button className="studio-secondary" type="button" onClick={() => {
              setReviewPublication(false);
              onPublish('unpublish');
            }}>Unpublish website</button>
          </>}
        </section>
      </Dialog>}
      {sharing && <ShareWebsite project={project} close={() => setSharing(false)}
        onShareChange={hasPreviewLink => onProject(current => ({ ...current, hasPreviewLink }))} />}
      {picker && <TemplatePicker current={setup.start} choose={chooseStart} busy={locked} close={() => setPicker(false)} />}
      <div className="irie-edit-body" data-pane={pane} style={{ '--irie-chat-width': `${chatWidth}px` }}>
        <section className="irie-conversation" inert={dirty} aria-label="Build conversation">
          <div className="irie-conversation-head">
            <h2>Builder</h2>
            <div className="irie-actions">
              {canRedesign && <button className="irie-quiet" disabled={locked || dirty} aria-pressed={phase==='redesign'}
                onClick={()=>quickActions('redesign')}>{project.proposal?'Compare':'Redesign'}</button>}
              {project.site?.design && <button className="irie-quiet" disabled={locked || dirty} onClick={checkDraft}>Check design</button>}
              {!freeBeta && <button type="button" className="irie-quiet" aria-pressed={phase === 'media'} onClick={() => quickActions('media')}>fal visuals</button>}
              <button type="button" className="irie-quiet" aria-pressed={phase === 'booking'} onClick={() => quickActions('booking')}>Appointments</button>
              {!freeBeta && talking && reviewed ? <button type="button" className="irie-quiet" aria-expanded={showMiaEmbed}
                onClick={() => setShowMiaEmbed((visible) => !visible)}>Voice setup</button> : null}
            </div>
          </div>
          <div className="irie-transcript" ref={transcript}>
            {phase!=='redesign' && turns.map(({ prompt, answer }, index) => (
              <div className="irie-turn" key={index}>
                {answer ? <p className="irie-question">{prompt}</p> : null}
                <p className="irie-answer">{answer || prompt}</p>
              </div>
            ))}
            {phase!=='redesign' && turns.length === 0 && job?.url ? <p className="irie-answer">{job.url}</p> : null}
            <div className="irie-current">
              <h1>{phase === 'redesign' ? designing ? 'Checking the new design' : project.proposal ? 'Compare designs' : 'Change the design' : phase === 'source' && project.site?.example && !reading ? `${project.site.templateLabel} is ready to explore.` : reading ? 'Reading the business website' : checking ? 'Checking your website' : building ? 'Building your website' : questions[phase]}</h1>
              {reading || building ? (
                <div className="irie-progress" role="status"><span />{reading ? 'Reading and extracting details' : designing ? 'Preparing a private preview' : checking ? 'Checking the saved draft' : 'Writing and composing the site'} · {elapsed}s
                  {building && (canStop || project.websiteBuilding) ? <button type="button" className="irie-quiet" onClick={stop}>Stop</button> : null}
                </div>
              ) : null}
              {!building && canRedesign && phase==='redesign' && <DesignComparison project={project}
                brief={brief} setBrief={setBrief} model={provider?.connected && !isFalModel(model) ? model : null} falDesign={falDesign} selected={model} locked={locked}
                localVision={provider?.localVision} request={redesign} decide={decide} version={version}
                compare={value=>{setVersion(value);setSettings(false);setPane('preview');}}
                back={()=>{setVersion('draft');move(draftStage(project,facts,job,manual));}} />}
              {!reading && !building && phase === 'source' ? (
                <>
                  {job?.state === 'failed' ? (
                    <p className="studio-error">I couldn’t read that site. {job.error}</p>
                  ) : <p>{project.site?.example ? 'Keep this demo as a draft or use your client’s business details.' : 'Enter your business details to customize a template.'}</p>}
                  {project.site?.example && !sourceOpen && !job ? <div className="irie-actions">
                    <button type="button" className="studio-secondary" onClick={() => setSourceOpen(true)}>Make it my client’s</button>
                    {!freeBeta && !talking && <button type="button" className="studio-secondary" onClick={() => { setAgentTab(true); setSettings(true); setPane('preview'); }}>Add the web agent</button>}
                  </div> : <div className="irie-actions">
                    {Boolean(ai) && <button type="button" className="studio-secondary" onClick={() => { setSourceOpen(true); composer.current?.focus(); }}>Enter business URL</button>}
                    <button type="button" className="studio-secondary" onClick={() => enterDetails()}>Type business details</button>
                    {!project.site && <button type="button" className="studio-secondary" onClick={() => setPicker(true)}>Use a template</button>}
                    {job?.state === 'failed' ? <button type="button" className="irie-quiet" onClick={() => { setTyped(job.url); composer.current?.focus(); }}>Try again</button> : null}
                  </div>}
                </>
              ) : null}
              {!reading && !building && phase === 'facts' ? (
                businessForm(draft,setDraft,false)
              ) : null}
              {!reading && !building && phase === 'start' ? (
                <div className="irie-actions">
                  <button type="button" className="studio-primary" disabled={locked} onClick={() => chooseStart('original')}>Start from scratch</button>
                  <button type="button" className="studio-secondary" disabled={locked} onClick={() => setPicker(true)}>Use a template</button>
                </div>
              ) : null}
              {!reading && !building && phase === 'motion' ? (
                <div className="irie-stack">
                  {SITE_MOTION.map((item) => (
                    <button type="button" key={item.value} className="irie-pick" disabled={locked} onClick={() => chooseMotion(item)}>
                      <strong>{item.label}</strong><span>{item.value === 3 && localOriginal
                        ? 'A motion-led opening and an animated intro built from your content and photos.' : item.detail}</span>
                    </button>
                  ))}
                  <button type="button" className="irie-quiet" onClick={() => move('start')}>Change starting layout</button>
                </div>
              ) : null}
              {!reading && !building && phase === 'build' ? (
                <>
                  <p>{layout.label} · Level {setup.animation} {motion.label} · {buildCost} credits</p>
                  {reviewed && localOriginal && <GuidePicker key={project.id} onReading={setGuideReading} guide={guide} change={value=>setImported({id:project.id,value})}/>}
                  {reviewed && !guide && designReference && <details>
                    <summary>GetDesign inspiration · {designReference.label}</summary>
                    <p>{designReference.idea}</p>
                    <a href={designReference.template} target="_blank" rel="noreferrer">Website reference</a>
                    {(!localPlan || !designReference.composition) && <>{' · '}<a href={designReference.film || SITE_PRESENTATIONS[designReference.kit].film}
                      target="_blank" rel="noreferrer">Video reference</a>
                    {' · '}{SITE_PRESENTATIONS[designReference.kit].effect}</>}
                  </details>}
                  {localBuild && <p>Desktop and phone checks run before saving. A failed check keeps the last draft and uses no Irie build credits.</p>}
                  {cover && <label className="ws-cover"><img alt="" src={cover} />
                    <span>Use template artwork<small>Confirm you can use it before publishing.</small></span>
                    <input type="checkbox" checked={coverChoice === setup.start} onChange={e=>setCoverChoice(e.target.checked ? setup.start : null)} />
                  </label>}
                  {missingCover && <p role="status">Choose the template cover or approve a business photo to use this layout.</p>}
                  {setup.direction ? <p className="irie-brief">{setup.direction}</p> : null}
                  <div className="irie-actions">
                    {reviewed ? !localOriginal && Boolean(ai) && <button type="button" className="studio-primary" disabled={locked || !model || missingCover} onClick={() => build()}>Generate website</button>
                      : <button type="button" className="studio-primary" onClick={() => move(facts ? 'facts' : 'source')}>Review business details</button>}
                    {reviewed && localBuild && <button className={ai && !localOriginal ? 'studio-secondary' : 'studio-primary'} disabled={locked || missingCover}
                      onClick={() => build(true)}>{localOriginal ? 'Build website' : 'Build from template'}</button>}
                    <button type="button" className="studio-secondary" onClick={() => move('booking')}>{setup.booking ? 'Edit booking link' : 'Add booking link'}</button>
                  </div>
                </>
              ) : null}
              {!reading && !building && phase === 'done' ? (
                <>
                  {customerWorkspace ? <>
                    <p>Type a new headline, intro or site title below. You can also hide or show a section{talking?' and edit the agent’s greeting':''}.</p>
                    <div className="irie-actions">
                      {['Headline: ',talking?'Greeting: ':'Intro: ',project.site.sections?.some(s=>s.type==='gallery')?'Hide gallery':'Site title: '].map(example=>
                        <button type="button" className="studio-secondary" key={example} onClick={()=>{setTyped(example);setSuggestion(null);composer.current?.focus()}}>{example.replace(': ','')}</button>)}
                    </div>
                  </> : <p>Scroll through the draft. Tell the builder what to change, or open a setting below.</p>}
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
                    {!freeBeta && <button type="button" className="studio-secondary" onClick={() => move('media')}>Create visuals with fal</button>}
                    <button type="button" className="studio-secondary" onClick={() => move('booking')}>Appointments</button>
                    {!freeBeta && talking && (!project.miaPreview || project.voiceDemo) && !talkingPreview ? (
                      <button type="button" className="studio-secondary" onClick={shareTalkingPreview} disabled={locked}>
                        {pending === 'share' ? 'Preparing voice preview…' : 'Share talking preview'}
                      </button>
                    ) : null}
                    {talking && project.agent ? <button type="button" className="studio-secondary" onClick={onAgentSettings}>Configure {project.rehearsal?.name || 'Mia'}</button> : null}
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
                !ai || !budget?.limits.falMonthly || !budget?.limits.falPerCall ? <div>Generating media requires a paid plan and fal limits. {aiLink}</div> :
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
                  {!freeBeta && project.miaPreview ? (
                    <>
                      <p>Manage the Cal.com event or try a voice booking in your draft preview.</p>
                      <a className="studio-primary" href={`/draft/${project.id}`} target="_blank" rel="noreferrer">Open Mia preview ↗</a>
                    </>
                  ) : !freeBeta || !talking || canBook(profileFor(project)) ?
                    <AppointmentTest path={`${projectPath}/appointment-test`} allowCancel={freeBeta && talking && canCancel(profileFor(project))}/> :
                    <p>Booking is off for this agent. Open Functions to change it.</p>}
                  {!freeBeta && <Link className="irie-quiet irie-connection-link" to="/projects/keys#calendar">Calendar connections ↗</Link>}
                </>
              ) : null}
              {talking && reviewed && showMiaEmbed ? <MiaEmbedSettings key={`${project.id}:${facts.approvedAt}`} projectId={project.id} /> : null}
              {connectModel ? (
                <div className="irie-connect-inline">
                  <h3>Connect a build model</h3>
                  <WebsiteModelConnection focusKey onCancel={() => setConnectModel(false)} onConnected={(connection) => {
                    setProvider(old=>({...old,...connection}));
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
              {phase === 'build' && !building && reviewed && localBuild && <p className="studio-note">
                {localOriginal ? `Uses ${buildCost} IRiE credits. No paid model calls.`
                  : `${freeBeta ? 'Build from template uses' : 'Both build options use'} ${buildCost} credits.`}</p>}
              {activity && <details className="ws-activity" key={activity.id + activity.state} open={activity.state === 'failed' || activity.state === 'running'}>
                <summary>{activity.operation === 'redesign' ? 'Redesign' : activity.operation === 'check' ? 'Design check' : 'Build'} · {activity.state}
                  {activity.state === 'completed' ? ' · ' + activity.cost + ' Irie credits' : ''}
                  {reviewCost && ' · ' + reviewCost}</summary>
                {activity.steps.map((step,i) => <div key={i}><time>{new Date(step.at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',second:'2-digit'})}</time>{step.label}</div>)}
                {activity.modelCalls?.map((call,i)=><p className="ws-usage" key={i}>
                  {call.round?'Round '+call.round+' · ':''}{call.role==='author'?'Design':'Review'} · {call.model} · {call.images} images · {call.usage?.total_tokens!=null?call.usage.total_tokens+' tokens':'Usage pending'} · {call.usage?.cost!=null?'$'+call.usage.cost.toFixed(4):'Cost unknown'}
                </p>)}
                {activity.passes?.length > 0 && <p>Offline layout checks cover anchors, labels, overflow and solid button colors. External media and links need a live review.</p>}
                {!building && (activity.savedAt || activity.revision) !== project.updatedAt && <p>This result belongs to an earlier revision.</p>}
              </details>}
              {suggestion && <div className="demo-review" role="status">
                <strong>Review this edit</strong><p>{suggestion.label}</p>
                <div className="irie-actions">
                  <button type="button" className="studio-primary" disabled={locked} onClick={applySuggestion}>Apply edit</button>
                  <button type="button" className="studio-secondary" disabled={locked} onClick={()=>setSuggestion(null)}>Discard edit</button>
                </div>
              </div>}
              {status ? <p className="studio-note" role="status">{status}</p> : null}
              {error ? <p className="studio-error" role="alert">{error}</p> : null}
            </div>
          </div>
          {phase!=='redesign' && <form className="irie-composer"  onSubmit={send}>
            <div className="irie-compose-box">
              <input ref={composer} aria-label="Message the builder" value={typed} onChange={(event) => {setSuggestion(null);setTyped(event.target.value)}}
                placeholder={customerWorkspace && phase==='done'?'Headline: Fresh every morning':phase === 'source' ? ai ? 'Paste a website or type a business name' : 'Type a business name' : 'Tell the builder what to change'} maxLength={600} disabled={locked} />
              <button className="studio-primary" type="submit" disabled={locked || !typed.trim()} aria-label="Send message">Send</button>
            </div>
            <div className="irie-composer-foot">
              {!ai ? <><span>{original ? 'GetDesign mode' : 'Template mode'}</span>{aiLink}</> : <>
              <select aria-label="Build model" value={model || ''} disabled={locked || !models.length} onChange={(event) => update('model', event.target.value)}>
                {models.length>0 && !model && <option value="">Choose a build model</option>}
                {!models.length ? <option value="">{provider ? 'Model connection needed' : 'Checking model access…'}</option> : null}
                {models.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
              </select>
              {provider && !models.length && !connectModel ? (
                <button className="studio-secondary" type="button" onClick={() => setConnectModel(true)}>Connect a model</button>
              ) : null}
              <Link className="irie-quiet" to="/settings#ai-budget">Limits</Link>
              </>}
            </div>
            {isFalModel(model) && <p className="studio-note">Website research and writing use your fal credits through OpenRouter. Model access is confirmed on the first call.</p>}
          </form>}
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
        {settings ? <WebsiteSettings project={project} setup={setup} onProject={onProject} agentTab={agentTab}
          facts={facts} reviewed={reviewed} businessDirty={Boolean(businessEdit)}
          businessForm={businessForm(businessEdit || draft,patch=>setBusinessEdit(prev=>patch(prev || draft)),true)} onAgentSettings={onAgentSettings} dirty={dirty} changes={changes} setChanges={setChanges}
          locked={locked} onChoose={chooseStart} onMotion={chooseMotion} quickActions={quickActions}
          onClose={() => { if (!dirty) setSettings(false); }} onSaved={() => { setVersion('draft'); setSettings(false); }} />
          : <Canvas cycle={setSampleStart} choose={chooseStart} locked={locked} project={project} mobile={mobile} setMobile={setMobile} version={version} setVersion={setVersion} starter={starter}
          reading={reading} building={building} />}
      </div>
    </section>
  );
}
