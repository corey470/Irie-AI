import React, { useEffect, useRef, useState } from 'react';
import { matchesMiaAppointmentFilter, miaAppointmentFilters, miaBookingOutcomes } from '../../../shared/miaCallHistory.js';
import Workspace from '../../components/Workspace.jsx';
import { api } from '../../lib/api.js';
import { GETDESIGN_SETUP_PATH, miaCallHistoryPath } from '../../lib/projectEntry.js';
import { Link, useQuery, useRouter } from '../../lib/router.jsx';
import { useSession } from '../../lib/session.jsx';
import '../../styles/website-builder.css';
import '../../styles/mia-call-history.css';

const historyApi = '/api/mia/call-history';
const statuses = {
  registered: 'Awaiting connection',
  ongoing: 'In progress',
  ended: 'Ended',
  error: 'Call error',
  not_connected: 'Didn’t connect',
};
function duration(milliseconds) {
  if (milliseconds === null) return '—';
  const seconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(seconds / 60);
  return minutes ? `${minutes}m ${seconds % 60}s` : `${seconds}s`;
}

function Transcript({ endpoint, id }) {
  const [text, setText] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    api(endpoint)
      .then((record) => { if (active) setText(record.text); })
      .catch((failure) => {
        if (active) setError(failure.status === 404 ? 'This transcript is no longer available.' : 'Couldn’t load the transcript.');
      });
    return () => { active = false; };
  }, [endpoint, attempt]);
  return <div id={id} className="mia-history-transcript">
    {error ? <div className="irie-actions">
      <p role="alert">{error}</p>
      <button type="button" className="studio-secondary" onClick={() => { setError(''); setAttempt((value) => value + 1); }}>Try again</button>
    </div> : text === null ? <p role="status">Loading transcript…</p> : <>
      <div className="mia-history-transcript-bar">
        <h2>Transcript</h2>
        <a className="studio-secondary" href={endpoint + '?download=1'} download>Download transcript (.txt)</a>
      </div>
      <pre tabIndex={0} aria-label="Call transcript">{text}</pre>
    </>}
  </div>;
}

function HistoryExport({ businessId, appointmentFilter }) {
  const controller = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => () => controller.current?.abort(), []);

  async function download() {
    if (controller.current) return;
    const request = new AbortController();
    controller.current = request;
    setError('');
    setBusy(true);
    const url = historyApi + '/' + encodeURIComponent(businessId) + '/export?appointment=' + encodeURIComponent(appointmentFilter);
    try {
      const response = await fetch(url, { credentials: 'same-origin', signal: request.signal });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error || 'Couldn’t download the CSV.');
      }
      const blob = await response.blob();
      if (request.signal.aborted) return;
      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = response.headers.get('Content-Disposition')?.match(/filename="([^"]+)"/)?.[1] || 'mia-call-history.csv';
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
    } catch (failure) {
      if (!request.signal.aborted) setError(failure.message);
    } finally {
      controller.current = null;
      if (!request.signal.aborted) setBusy(false);
    }
  }

  return <>
    <button type="button" className="studio-secondary" disabled={busy} onClick={download}>
      {busy ? 'Preparing CSV…' : 'Download CSV'}
    </button>
    {error ? <p className="mia-history-export-error" role="alert">{error}</p> : null}
  </>;
}

function BusinessCalls({ business, retention, appointmentFilter }) {
  const [calls, setCalls] = useState([]);
  const [request, setRequest] = useState({ cursor: null });
  const [nextCursor, setNextCursor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [expanded, setExpanded] = useState(null);
  // The first history page includes every retained call summary for this business.
  const showAll = appointmentFilter === 'all';
  const visibleCalls = showAll ? calls : calls.filter((call) => matchesMiaAppointmentFilter(call, appointmentFilter));
  const endpoint = historyApi + '/' + encodeURIComponent(business.id);
  const formatter = new Intl.DateTimeFormat(undefined, {
    year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
    timeZoneName: 'short', timeZone: business.timeZone,
  });

  useEffect(() => {
    let active = true;
    const suffix = request.cursor ? '?cursor=' + encodeURIComponent(request.cursor) : '';
    api(endpoint + suffix).then((result) => {
      if (!active) return;
      setCalls((previous) => {
        const merged = new Map((request.cursor ? previous : []).map((call) => [call.id, call]));
        for (const call of result.calls) merged.set(call.id, call);
        return [...merged.values()].sort((a, b) => b.startedAt - a.startedAt);
      });
      setNextCursor(result.nextCursor);
      setNotice(result.providerUnavailable ? 'Retell call records are unavailable. Saved transcripts are still accessible.' : '');
    }).catch(() => {
      if (active) setNotice('Couldn’t load call history.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [endpoint, request]);

  function load(cursor) {
    setNotice('');
    setLoading(true);
    setRequest({ cursor });
  }

  return <>
    <p className="mia-history-retention">Irie AI keeps up to {retention.limit} opt-in transcripts and their summaries per business for {retention.days} days.</p>
    {notice ? <div className="mia-history-notice irie-actions">
      <p role="alert">{notice}</p>
      <button type="button" className="studio-secondary" onClick={() => load(request.cursor)}>Try again</button>
    </div> : null}
    {!showAll && !loading && visibleCalls.length > 0 ? <p className="sr-only" role="status">
      {visibleCalls.length === 1 ? '1 matching call' : `${visibleCalls.length} matching calls`}
    </p> : null}
    {visibleCalls.length ? <ul aria-label="Mia’s calls" className="mia-history-list">
      {visibleCalls.map((call) => {
        const open = call.id === expanded && call.hasTranscript;
        const transcriptId = 'mia-transcript-' + call.id;
        const date = call.startedAt ? new Date(call.startedAt) : null;
        return <li key={call.id}>
          <div className="mia-history-call">
            <div className="mia-history-call-time">
              {date ? <time dateTime={date.toISOString()}>{formatter.format(date)}</time> : <span>Time unavailable</span>}
            </div>
            <div className="mia-history-call-details">
              <span>{statuses[call.status] || (call.hasTranscript ? 'Transcript saved' : 'Status unavailable')}</span>
              <span aria-label={call.durationMs === null ? 'Duration unavailable' : `Duration ${duration(call.durationMs)}`}>{duration(call.durationMs)}</span>
            </div>
            {call.hasTranscript ? <button type="button" className="studio-secondary"
              aria-expanded={open} aria-controls={open ? transcriptId : undefined}
              onClick={() => setExpanded(open ? null : call.id)}>
              {open ? 'Hide transcript' : 'View transcript'}
            </button> : <span className="mia-history-no-transcript">No saved transcript</span>}
          </div>
          {call.summary ? <dl className="mia-history-summary">
            <div>
              <dt>Caller’s request</dt>
              <dd>{call.summary.request || 'No request captured'}</dd>
            </div>
            <div>
              <dt>Appointment</dt>
              <dd>{miaBookingOutcomes[call.summary.bookingStatus]}
                {call.summary.appointmentTime ? <span>{call.summary.appointmentTime}</span> : null}
              </dd>
            </div>
          </dl> : null}
          {open ? <Transcript id={transcriptId} endpoint={endpoint + '/transcripts/' + encodeURIComponent(call.id)} /> : null}
        </li>;
      })}
    </ul> : !loading && !notice ? <div className="mia-history-empty" role={showAll ? undefined : 'status'}>
      {showAll ? <><h2>No calls yet</h2><p>Start a test call to add it to this history.</p></>
        : <h2>No calls match this filter</h2>}
    </div> : null}
    {loading ? <p role="status" className="mia-history-more">Loading calls…</p> : null}
    {showAll && nextCursor && !notice ? <div className="mia-history-more">
      <button type="button" className="studio-secondary" disabled={loading} onClick={() => load(nextCursor)}>Load more calls</button>
    </div> : null}
  </>;
}

export default function MiaCallHistory() {
  const { user, ready } = useSession();
  const { navigate } = useRouter();
  const selected = useQuery().get('business');
  const [history, setHistory] = useState(null);
  const [appointmentFilter, setAppointmentFilter] = useState('all');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!ready || user) return;
    const query = new URLSearchParams({ history: '1' });
    if (selected) query.set('business', selected);
    navigate('/login?' + query, { replace: true });
  }, [navigate, ready, selected, user]);

  useEffect(() => {
    if (!user) return undefined;
    let active = true;
    api(historyApi)
      .then((result) => { if (active) setHistory({ ...result, owner: user.id }); })
      .catch(() => { if (active) setError('Couldn’t load your Mia businesses.'); });
    return () => { active = false; };
  }, [attempt, user]);

  if (!user) return null;
  const owned = history?.owner === user.id ? history : null;
  const business = owned?.businesses.find(({ id }) => id === selected) || owned?.businesses[0];
  return <Workspace active="call-history" studio>
    <section className="irie-workspace-page mia-history-page">
      <header><h1>Call history</h1></header>
      {error ? <div className="irie-actions">
        <p role="alert">{error}</p>
        <button type="button" className="studio-secondary" onClick={() => { setError(''); setAttempt((value) => value + 1); }}>Try again</button>
      </div> : null}
      {!owned && !error ? <p role="status">Loading businesses…</p> : null}
      {owned && !business ? <div className="mia-history-empty">
        <h2>No private Mia businesses yet</h2>
        <Link className="studio-secondary" to={GETDESIGN_SETUP_PATH}>Set up Mia</Link>
      </div> : null}
      {business ? <>
        <div className="mia-history-controls">
          <label className="studio-field">Business
            <select value={business.id} onChange={(event) => navigate(miaCallHistoryPath(event.target.value), { replace: true, scroll: false })}>
              {owned.businesses.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
          <label className="studio-field mia-history-outcome">Appointment outcome
            <select value={appointmentFilter} onChange={(event) => setAppointmentFilter(event.target.value)}>
              {miaAppointmentFilters.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <HistoryExport key={business.id + ':' + appointmentFilter} businessId={business.id} appointmentFilter={appointmentFilter} />
          <a className="studio-secondary" href={'/mia/private/' + encodeURIComponent(business.id)}>Open Mia</a>
        </div>
        <BusinessCalls key={business.id} business={business} retention={owned.retention} appointmentFilter={appointmentFilter} />
      </> : null}
    </section>
  </Workspace>;
}
