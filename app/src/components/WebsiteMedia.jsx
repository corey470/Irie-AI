import React, { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { Link } from '../lib/router.jsx';

const pending = (job) => ['submitting', 'queued', 'running'].includes(job?.state);
const fieldPriority = ({ name, required }) => name === 'prompt' ? 0 : required ? 1 : 2;

function Field({ field, value = '', onChange, skip }) {
  const { name, label, description, type, values, required, defaultValue } = field;
  const hint = defaultValue === undefined ? undefined : typeof defaultValue === 'object' ? JSON.stringify(defaultValue) : String(defaultValue);
  const attrs = { value, onChange: (event) => onChange(name, event.target.value), required: required && !skip, disabled: skip };
  const selectValues = values?.length ? values : type === 'boolean' ? [true, false] : null;
  return (
    <label className="studio-field">
      <span>{label}{required ? ' *' : ''}</span>
      {selectValues ? (
        <select {...attrs}>
          <option value="">{hint ? `Default · ${hint}` : 'Choose a value'}</option>
          {selectValues.map((item) => <option key={JSON.stringify(item)} value={JSON.stringify(item)}>{String(item)}</option>)}
        </select>
      ) : type === 'number' || type === 'integer' ? (
        <input type="number" step={type === 'integer' ? 1 : 'any'} placeholder={hint} {...attrs} />
      ) : name === 'prompt' || type !== 'string' ? (
        <textarea rows={name === 'prompt' ? 4 : 2} placeholder={hint || (type === 'array' ? '[]' : type === 'object' ? '{}' : '')} {...attrs} />
      ) : <input type="text" placeholder={hint} {...attrs} />}
      {description ? <small>{description}</small> : null}
    </label>
  );
}

function readValue(field, value) {
  if (field.type === 'string' && !field.values?.length) return value;
  try { return JSON.parse(value); }
  catch {
    if (!field.type) return value;
    throw new Error(`Enter a valid ${field.type} for ${field.label}.`);
  }
}

function ResultFile({ file, index, apply, busy }) {
  const link = <a href={file.url} className="irie-quiet" target="_blank" rel="noreferrer">Open result {index + 1} ↗</a>;
  return (
    <div className="irie-media-result">
      {file.kind === 'image' ? <img src={file.url} alt={`Generated result ${index + 1}`} loading="lazy" /> : null}
      {file.kind === 'video' ? <video src={file.url} controls playsInline preload="metadata" /> : null}
      {file.kind === 'audio' ? <audio src={file.url} controls preload="none" /> : null}
      <div className="irie-actions">
        {['image', 'video'].includes(file.kind) ? <button type="button" className="studio-secondary" onClick={() => apply(index)} disabled={busy}>Use as hero</button> : null}
        {link}
      </div>
    </div>
  );
}

export default function WebsiteMedia({ path, onApplied }) {
  const [connection, setConnection] = useState(null);
  const [media, setMedia] = useState(null);
  const [query, setQuery] = useState('');
  const [deprecated, setDeprecated] = useState(false);
  const [catalog, setCatalog] = useState({ models: [], cursor: null });
  const [loading, setLoading] = useState(true);
  const [browseError, setBrowseError] = useState('');
  const [id, setId] = useState('');
  const [model, setModel] = useState(null);
  const [fields, setFields] = useState({});
  const [raw, setRaw] = useState(false);
  const [json, setJson] = useState('{}');
  const [usePhoto, setUsePhoto] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const mediaPath = `${path}/media`;

  useEffect(() => {
    let active = true;
    api('/api/fal/connection').then((value) => { if (active) setConnection(value); })
      .catch((reason) => { if (active) setError(reason.message); });
    return () => { active = false; };
  }, []);

  const needsPoll = pending(media?.job);
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const value = await api(mediaPath);
        if (active) setMedia(value);
      } catch (reason) { if (active) setError(reason.message); }
    }
    if (!needsPoll) {
      if (media === null) load();
      return () => { active = false; };
    }
    const timer = setInterval(load, 4000);
    return () => { active = false; clearInterval(timer); };
  }, [mediaPath, needsPoll]);

  const [pageCursor, setPageCursor] = useState('');
  const [reloadCatalog, setReloadCatalog] = useState(0);
  useEffect(() => {
    let active = true;
    const search = new URLSearchParams({ q: query, deprecated: deprecated ? '1' : '0', cursor: pageCursor });
    const timer = setTimeout(async () => {
      try {
        const value = await api(`/api/fal/models?${search}`);
        if (active) {
          setCatalog((previous) => {
            const before = pageCursor ? previous.models : [];
            return { ...value, models: [...new Map([...before, ...value.models].map((item) => [item.id, item])).values()] };
          });
        }
      } catch (reason) { if (active) setBrowseError(reason.message); }
      finally { if (active) setLoading(false); }
    }, pageCursor ? 0 : 250);
    return () => { active = false; clearTimeout(timer); };
  }, [query, deprecated, pageCursor, reloadCatalog]);

  function search(nextQuery, showDeprecated) {
    setLoading(true);
    setBrowseError('');
    setQuery(nextQuery);
    setDeprecated(showDeprecated);
    setPageCursor('');
  }

  useEffect(() => {
    if (!id) return undefined;
    let active = true;
    api(`/api/fal/model?id=${encodeURIComponent(id)}`).then((value) => {
      if (active) { setModel(value); setRaw(value.fields.length === 0); }
    }).catch((reason) => { if (active) setError(reason.message); });
    return () => { active = false; };
  }, [id]);

  function pick(value) {
    setId(value);
    setModel(null);
    setFields({});
    setRaw(false);
    setJson('{}');
    setUsePhoto(false);
    setError('');
    setNotice('');
  }

  async function run(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const input = raw ? JSON.parse(json) : Object.fromEntries(model.fields
        .filter((field) => fields[field.name]?.trim() && (!usePhoto || field.name !== model.photoField))
        .map((field) => [field.name, readValue(field, fields[field.name])]));
      if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Enter a JSON object.');
      setMedia(await api(mediaPath, { method: 'POST', body: { id, input, usePhoto } }));
    } catch (reason) { setError(reason.message); }
    finally { setBusy(false); }
  }

  async function apply(index) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await api(mediaPath, { method: 'PUT', body: { jobId: media.job.id, index } });
      setMedia(result);
      onApplied(result.project);
      setNotice(result.project.site ? 'Hero updated in the draft preview.' : 'Hero saved for your next website build.');
    } catch (reason) { setError(reason.message); }
    finally { setBusy(false); }
  }

  const selected = catalog.models.some((item) => item.id === id);
  const sorted = [...(model?.fields || [])].sort((a, b) => fieldPriority(a) - fieldPriority(b));
  const essential = sorted.filter((field) => fieldPriority(field) < 2);
  const advanced = sorted.filter((field) => fieldPriority(field) === 2);
  const renderField = (field) => <Field key={field.name} field={field} value={fields[field.name]} skip={usePhoto && field.name === model.photoField}
    onChange={(name, value) => setFields((previous) => ({ ...previous, [name]: value }))} />;

  return (
    <div className="irie-stack irie-media">
      <p>Search fal for image, video, audio, 3D, text, and other models.</p>
      <label className="studio-field">Search fal models
        <input type="search" placeholder="Nano Banana 3, GPT Image, Veo…" value={query} onChange={(event) => search(event.target.value, deprecated)} />
      </label>
      <label className="irie-media-check"><input type="checkbox" checked={deprecated} onChange={(event) => search(query, event.target.checked)} /> Include older models</label>
      <label className="studio-field">fal model
        <select aria-label="fal model" value={id} onChange={(event) => pick(event.target.value)}>
          <option value="">{loading && !catalog.models.length ? 'Loading catalog…' : 'Select a model'}</option>
          {id && !selected ? <option value={id}>{model?.label || id}</option> : null}
          {catalog.models.map((item) => <option key={item.id} value={item.id}>{item.label} · {item.id}</option>)}
        </select>
      </label>
      {!loading && !catalog.models.length && !browseError ? <p role="status">No models found for this search.</p> : null}
      {browseError ? <p role="alert">{browseError} <button className="irie-quiet" type="button" onClick={() => { setBrowseError(''); setLoading(true); setReloadCatalog((value) => value + 1); }}>Retry</button></p> : null}
      {catalog.cursor ? <button type="button" disabled={loading} className="studio-secondary" onClick={() => {
        setLoading(true); setPageCursor(catalog.cursor);
      }}>{loading ? 'Loading…' : 'Load more models'}</button> : null}
      {id && !model && !error ? <p role="status">Loading model inputs…</p> : null}
      {model ? (
        <form className="irie-stack" onSubmit={run}>
          {model.description ? <p>{model.description}</p> : null}
          <a className="irie-quiet" href={`https://fal.ai/models/${model.id}`} target="_blank" rel="noreferrer">Model guide and pricing ↗</a>
          {model.photoField && media?.hasPhoto ? <label className="irie-media-check"><input type="checkbox" checked={usePhoto} onChange={(event) => setUsePhoto(event.target.checked)} /> Use the approved business photo</label> : null}
          {model.fields.length ? <label className="irie-media-check"><input type="checkbox" checked={raw} onChange={(event) => setRaw(event.target.checked)} /> Edit inputs as JSON</label> : null}
          {raw ? (
            <label className="studio-field">Model inputs (JSON)
              <textarea rows={6} value={json} onChange={(event) => setJson(event.target.value)} spellCheck={false} required />
            </label>
          ) : (
            <>
              {essential.map(renderField)}
              {advanced.length ? <details><summary>More model settings</summary><div className="irie-stack">{advanced.map(renderField)}</div></details> : null}
            </>
          )}
          <button type="submit" className="studio-primary" disabled={!connection?.connected || busy || needsPoll}>Run model</button>
          <p>Runs use your fal credits.</p>
        </form>
      ) : null}
      {connection?.connected === false ? <Link className="studio-secondary" to="/projects/keys#fal">Connect fal API key</Link> : null}
      {error ? <p role="alert">{error}</p> : null}
      {notice ? <p role="status">{notice}</p> : null}
      {needsPoll ? <p role="status">{media.job.label} · {media.job.state === 'running' ? 'Running' : 'Queued'}</p> : null}
      {media?.job?.state === 'failed' ? <p role="alert">{media.job.error}</p> : null}
      {media?.job?.state === 'ready' ? (
        <section className="irie-stack" aria-label="Latest fal result">
          <h2>{media.job.label} results</h2>
          {media.job.files.map((file, index) => <ResultFile key={file.url} file={file} index={index} apply={apply} busy={busy} />)}
          {media.job.metadata ? <details open={!media.job.files.length}><summary>Result data</summary><pre>{media.job.metadata}</pre></details> : null}
        </section>
      ) : null}
    </div>
  );
}
