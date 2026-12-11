import React, { useEffect, useRef, useState } from 'react';
import Workspace from '../../components/Workspace.jsx';
import { api } from '../../lib/api.js';
import { GETDESIGN_SETUP_PATH, miaCallHistoryPath, projectPath } from '../../lib/projectEntry.js';
import { Link, useRouter } from '../../lib/router.jsx';
import { useSession } from '../../lib/session.jsx';
import { parseBusinessHours } from '../../../shared/businessHours.js';
import { GETDESIGN_CATALOG, GETDESIGN_TEMPLATES, getDesignTemplateUrl } from '../../../shared/getDesignTemplates.js';
import { getMiaWidgetSetup } from '../../../shared/miaWidget.js';
import '../../styles/website-builder.css';

const requestKey = 'irie-getdesign-setup-request';

function initialValues(project) {
  const facts = project?.websiteFacts || {};
  const templateUrl = project?.getDesign?.templateUrl || '';
  return {
    template: templateUrl && !GETDESIGN_TEMPLATES.some((item) => item.url === templateUrl) ? 'custom' : templateUrl,
    customUrl: templateUrl,
    timeZone: project?.getDesign?.timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York',
    name: facts.name || '', city: facts.city || '', address: facts.address || '', phone: facts.phone || '',
    hoursText: facts.hoursText || '', description: facts.description || '', services: facts.services?.join('\n') || '',
    pricingNotes: facts.pricingNotes || '',
  };
}

function draftRequestId() {
  try {
    const previous = sessionStorage.getItem(requestKey);
    if (previous) return previous;
    const id = crypto.randomUUID();
    sessionStorage.setItem(requestKey, id);
    return id;
  } catch { return crypto.randomUUID(); }
}

export default function GetDesignSetup({ id }) {
  const { user, ready } = useSession();
  const { navigate } = useRouter();
  const [project, setProject] = useState(null);
  const [values, setValues] = useState(() => initialValues());
  const [voice, setVoice] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [copied, setCopied] = useState('');
  const request = useRef(null);
  const linkInput = useRef(null);
  const instructionsInput = useRef(null);
  const widgetDetails = useRef(null);
  const saveAttempt = useRef(null);
  useEffect(() => () => { saveAttempt.current = null; }, []);

  useEffect(() => {
    if (ready && !user) navigate(`/login?getdesign=${encodeURIComponent(id || 'new')}`, { replace: true });
  }, [id, navigate, ready, user]);

  useEffect(() => {
    if (!user || id === project?.id) return;
    if (!id) {
      setProject(null);
      setValues(initialValues());
      setVoice(null);
      setDirty(false);
      setError('');
      setLoadError('');
      return;
    }
    let active = true;
    setLoadError('');
    Promise.all([api(`/api/projects/${id}`), api(`/api/projects/${id}/mia-embed`)]).then(([result, setup]) => {
      if (!active) return;
      if (!result.project?.getDesign) throw new Error('GetDesign setup not found.');
      setProject(result.project);
      setValues(initialValues(result.project));
      setVoice(setup);
      setDirty(false);
      setError('');
      setCopied('');
    }).catch((failure) => { if (active) setLoadError(failure.message); });
    return () => { active = false; };
  }, [id, project?.id, user]);

  const templateUrl = getDesignTemplateUrl(values.template === 'custom' ? values.customUrl : values.template);
  const privateLink = !dirty && voice?.ready && voice.ownerOnly && !voice.liveEnabled ? voice.link : '';
  const widget = getMiaWidgetSetup(privateLink);

  function change(field, value) {
    setValues((previous) => ({ ...previous, [field]: value }));
    setDirty(true);
    setCopied('');
  }

  async function save(event) {
    event.preventDefault();
    if (busy) return;
    setError('');
    if (!templateUrl) {
      setError('Choose a template or paste its GetDesign template page URL.');
      return;
    }
    setBusy(true);
    setCopied('');
    const { name, city, address, phone, hoursText, description, services, pricingNotes, timeZone } = values;
    let setupPath = id ? projectPath({ id, getDesign: true }) : GETDESIGN_SETUP_PATH;
    const attempt = Symbol();
    saveAttempt.current = attempt;
    const isCurrentSetup = () => saveAttempt.current === attempt && window.location.pathname.replace(/\/+$/, '') === setupPath;
    let factsSaved = false;
    try {
      if (!id && !request.current) request.current = draftRequestId();
      const result = await api(id ? `/api/projects/${id}/getdesign` : '/api/projects/getdesign', {
        method: id ? 'PUT' : 'POST',
        body: { templateUrl, timeZone, business: { name, city, address, phone, hoursText, description, pricingNotes, services: services.split('\n') },
          ...(!id ? { requestId: request.current } : {}) },
      });
      if (!isCurrentSetup()) return;
      factsSaved = true;
      setProject(result.project);
      setValues(initialValues(result.project));
      setVoice(null);
      setDirty(false);
      if (!id) {
        try { sessionStorage.removeItem(requestKey); } catch { /* The project already exists. */ }
        request.current = null;
        setupPath = projectPath(result.project);
        navigate(setupPath, { replace: true, scroll: false });
      }
      const setup = await api(`/api/projects/${result.project.id}/mia-embed`, { method: 'PUT', body: {} });
      if (isCurrentSetup()) setVoice(setup);
    } catch (failure) {
      if (isCurrentSetup()) setError(factsSaved ? 'Your business details are saved. ' + failure.message : failure.message);
    }
    finally { setBusy(false); }
  }

  async function copy(value, kind, input) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(kind);
    } catch {
      if (kind === 'setup' && widgetDetails.current) widgetDetails.current.open = true;
      input.current?.focus();
      input.current?.select();
    }
  }

  if (!user) return null;
  const loading = id && project?.id !== id;
  return <Workspace active="editor" studio currentProject={!loading ? project : null}>
    <div className="getdesign-setup">
      <header>
        <Link className="irie-quiet" to="/projects">← Projects</Link>
        <h1>GetDesign voice setup</h1>
        <p>Choose a website template and set up a floating Mia assistant with its own private test calendar.</p>
      </header>
      {loading ? <p role={loadError ? 'alert' : 'status'}>{loadError || 'Opening setup…'}</p> : <>
        <form className="irie-stack" onSubmit={save}>
          <fieldset disabled={busy} className="getdesign-panel irie-stack">
            <legend>Website template</legend>
            <div className="studio-field">
              <label htmlFor="getdesign-template">GetDesign template</label>
              <select id="getdesign-template" required value={values.template} onChange={(event) => change('template', event.target.value)}>
                <option value="">Choose a template</option>
                {GETDESIGN_TEMPLATES.map(({ label, url }) => <option key={url} value={url}>{label}</option>)}
                <option value="custom">Use another GetDesign template</option>
              </select>
            </div>
            {values.template === 'custom' ? <label className="studio-field">GetDesign template page URL
              <input type="url" required maxLength={400} value={values.customUrl}
                placeholder="https://getdesign.md/website-templates/…" onChange={(event) => change('customUrl', event.target.value)} />
            </label> : null}
            <div className="irie-actions">
              <a className="irie-quiet" href={GETDESIGN_CATALOG} target="_blank" rel="noreferrer">Browse GetDesign templates ↗</a>
              {templateUrl && !widget ? <a className="irie-quiet" href={templateUrl} target="_blank" rel="noreferrer">Open selected template ↗</a> : null}
            </div>
          </fieldset>
          <fieldset disabled={busy} className="getdesign-panel irie-stack">
            <legend>Business details</legend>
            <div className="getdesign-fields">
              {[
                ['name', 'Business name', true], ['city', 'City or service area'], ['hoursText', 'Business hours'],
                ['phone', 'Public phone'], ['address', 'Public address'], ['timeZone', 'Business time zone', true],
              ].map(([field, label, required]) => <label className="studio-field" key={field}>{label}
                <input type={field === 'phone' ? 'tel' : 'text'} required={required} maxLength={240} value={values[field]}
                  list={field === 'timeZone' ? 'getdesign-time-zones' : undefined}
                  placeholder={field === 'hoursText' ? 'Mon–Fri 8 am–4 pm' : undefined}
                  onChange={(event) => change(field, event.target.value)} />
              </label>)}
              <datalist id="getdesign-time-zones">
                {['America/New_York', 'America/Chicago', 'America/Denver', 'America/Phoenix', 'America/Los_Angeles', 'Europe/London', 'UTC'].map((zone) => <option key={zone} value={zone} />)}
              </datalist>
            </div>
            {!parseBusinessHours(values.hoursText) ? <p className="irie-quiet">Set regular business hours to enable test bookings. Use a format like Mon–Fri 8 am–4 pm.</p> : null}
            <label className="studio-field">Services, one per line
              <textarea rows={3} maxLength={1416} value={values.services} onChange={(event) => change('services', event.target.value)} />
            </label>
            <label className="studio-field">What should Mia know?
              <textarea rows={3} maxLength={450} value={values.description} onChange={(event) => change('description', event.target.value)} />
            </label>
            <label className="studio-field">Approved pricing or quote process
              <textarea rows={2} maxLength={600} value={values.pricingNotes}
                placeholder="Add published prices or explain how customers get a quote."
                onChange={(event) => change('pricingNotes', event.target.value)} />
            </label>
          </fieldset>
          <div className="irie-actions">
            <button className="studio-primary" type="submit" disabled={busy}>
              {busy ? 'Setting up Mia…' : voice?.ready ? 'Update Mia setup' : 'Create private Mia setup'}
            </button>
            <Link className="irie-quiet" to="/settings#keys">Retell connection ↗</Link>
          </div>
          {error ? <p className="studio-error" role="alert">{error}</p> : null}
        </form>
        {privateLink ? <section className="getdesign-panel irie-stack" aria-label="Private Mia setup" aria-live="polite">
          <h2>{widget ? 'Floating Mia assistant' : 'Private Mia link'}</h2>
          {widget ? <>
            <p>Open the template as a private GetDesign draft, then paste the setup into its editor. Install it once in the shared layout and every page gets Talk to Mia.</p>
            <div className="irie-actions">
              <button type="button" className="studio-primary" onClick={() => copy(widget.instructions, 'setup', instructionsInput)}>
                {copied === 'setup' ? 'Setup copied' : 'Copy GetDesign setup'}
              </button>
              <a className="studio-secondary" href={templateUrl} target="_blank" rel="noreferrer">Open selected template ↗</a>
            </div>
            <details ref={widgetDetails} className="getdesign-widget-details">
              <summary>Preview and setup instructions</summary>
              <iframe title="Floating Mia widget preview" className="getdesign-widget-preview" loading="lazy"
                sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
                srcDoc={'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><body>' + widget.script + '</body></html>'} />
              <label className="studio-field">GetDesign setup prompt
                <textarea ref={instructionsInput} rows={5} readOnly value={widget.instructions} onFocus={(event) => event.target.select()} />
              </label>
            </details>
          </> : null}
          <label className="studio-field">Mia link
            <input ref={linkInput} type="url" readOnly value={privateLink} onFocus={(event) => event.target.select()} />
          </label>
          <div className="irie-actions">
            <button type="button" className="studio-secondary" onClick={() => copy(privateLink, 'link', linkInput)}>{copied === 'link' ? 'Link copied' : 'Copy link'}</button>
            <a className="studio-secondary" href={privateLink} target="_blank" rel="noreferrer">Test Mia ↗</a>
            <Link className="studio-secondary" to={miaCallHistoryPath(project?.id || id)}>Call history</Link>
          </div>
        </section> : null}
      </>}
    </div>
  </Workspace>;
}
