import React, { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { Link } from '../lib/router.jsx';
import MiaMessageInbox from './MiaMessageInbox.jsx';

export default function MiaEmbedSettings({ projectId }) {
  const endpoint = `/api/projects/${encodeURIComponent(projectId)}/mia-embed`;
  const [setup, setSetup] = useState(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api(endpoint).then((result) => { if (active) setSetup(result); })
      .catch((failure) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, [endpoint]);

  function update(field, value) {
    setSetup((previous) => ({ ...previous, [field]: value }));
  }

  async function save(method) {
    setPending(true);
    setError('');
    try {
      const { calendarUrl, timeZone, siteOrigin, liveEnabled, ownerOnly, takeMessages, hostedOnly } = setup;
      setSetup(await api(endpoint, {
        method, body: method === 'PUT' ? { calendarUrl, timeZone, siteOrigin, liveEnabled, ownerOnly, takeMessages, hostedOnly } : undefined,
      }));
    } catch (failure) { setError(failure.message); }
    finally { setPending(false); }
  }

  return <section className="irie-stack" aria-labelledby="mia-embed-title">
    <h3 id="mia-embed-title">Mia voice setup</h3>
    <p>Mia uses this project’s reviewed business details.</p>
    <Link className="irie-quiet" to="/settings#keys">Retell connection ↗</Link>
    {error ? <p className="studio-error" role="alert">{error}</p> : null}
    {!setup && !error ? <p role="status">Loading voice setup…</p> : null}
    {setup ? <>
      {setup.needsRefresh ? <p role="status">Business details changed. Save to update Mia and restore this link.</p> : null}
      <form className="irie-stack" onSubmit={(event) => { event.preventDefault(); save('PUT'); }}>
        <label className="studio-field">Business time zone
          <input required value={setup.timeZone} placeholder="America/Chicago" disabled={pending}
            onChange={(event) => update('timeZone', event.target.value)} />
        </label>
        <label className="studio-field">Cal.com event link
          <input type="url" value={setup.calendarUrl} placeholder="https://cal.com/your-business/consultation" disabled={pending}
            required={setup.liveEnabled} onChange={(event) => update('calendarUrl', event.target.value)} />
        </label>
        <label className="mia-check"><input type="checkbox" checked={setup.ownerOnly} disabled={pending}
          onChange={(event) => update('ownerOnly', event.target.checked)} /> Require Irie AI owner sign-in</label>
        {!setup.ownerOnly && setup.allowHosted ? <label className="mia-check">
          <input type="checkbox" checked={setup.hostedOnly} disabled={pending}
            onChange={(event) => update('hostedOnly', event.target.checked)} /> Only allow voice on this published IRiE AI website
        </label> : null}
        {!setup.ownerOnly && !setup.hostedOnly ? <label className="studio-field">Website origin for iframe (optional)
          <input type="url" value={setup.siteOrigin} placeholder="https://your-website.example" disabled={pending}
            onChange={(event) => update('siteOrigin', event.target.value)} />
        </label> : null}
        <label className="mia-check"><input type="checkbox" checked={setup.liveEnabled} disabled={pending}
          onChange={(event) => update('liveEnabled', event.target.checked)} /> Allow real appointments through this link</label>
        <label className="mia-check"><input type="checkbox" checked={setup.takeMessages} disabled={pending}
          onChange={(event) => update('takeMessages', event.target.checked)} /> Let Mia save confirmed messages to this project’s inbox</label>
        <p>{setup.ownerOnly ? 'Open the private link in its own tab to rehearse.'
          : setup.hostedOnly ? 'Choose Publish with Mia to let visitors call. Real appointments require a connected calendar.'
            : 'Anyone with the link can start a voice call. The link uses sample appointments unless you enable real bookings.'}</p>
        <div className="irie-actions">
          <button type="submit" className="studio-primary" disabled={pending}>
            {pending ? 'Saving…' : 'Save voice setup'}
          </button>
          {setup.ready || setup.needsRefresh ? <button type="button" className="studio-secondary" disabled={pending}
            onClick={() => save('DELETE')}>Turn off voice</button> : null}
        </div>
      </form>
      {setup.link ? <label className="studio-field">Voice link
        <input type="url" readOnly value={setup.link} onFocus={(event) => event.target.select()} />
        <a className="irie-quiet" href={setup.link} target="_blank" rel="noreferrer">Open Mia ↗</a>
      </label> : null}
      {setup.iframe ? <label className="studio-field">Iframe code
        <textarea rows={3} readOnly value={setup.iframe} onFocus={(event) => event.target.select()} />
      </label> : null}
    </> : null}
    <MiaMessageInbox key={projectId} projectId={projectId}/>
  </section>;
}
