import React, { useEffect, useRef, useState } from 'react';
import {
  matchesMiaAppointmentFilter, miaAppointmentFilters, miaBookingOutcomes, miaHistoryDatePresets, miaHistoryPresetDates,
} from '../../../shared/miaCallHistory.js';
import Workspace from '../../components/Workspace.jsx';
import MiaCallTrend, { formatTrendPeriod } from './MiaCallTrend.jsx';
import { api } from '../../lib/api.js';
import { GETDESIGN_SETUP_PATH, miaCallHistoryPath } from '../../lib/projectEntry.js';
import { Link, useQuery, useRouter } from '../../lib/router.jsx';
import { useSession } from '../../lib/session.jsx';
import '../../styles/website-builder.css';
import '../../styles/mia-call-history.css';

const historyApi = '/api/mia/call-history';
const historyRangeDelay = 300;
const statuses = {
  registered: 'Awaiting connection',
  ongoing: 'In progress',
  ended: 'Ended',
  error: 'Call error',
  not_connected: 'Didn’t connect',
};
const callCountFormat = new Intl.NumberFormat();
const bookingRateFormat = new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 1 });
const changeFormat = new Intl.NumberFormat(undefined, { signDisplay: 'exceptZero', maximumFractionDigits: 1 });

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

function HistoryExport({ businessId, appointmentFilter, dateQuery, disabled }) {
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
    const query = new URLSearchParams(dateQuery);
    query.set('appointment', appointmentFilter);
    const url = historyApi + '/' + encodeURIComponent(businessId) + '/export?' + query;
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
    <button type="button" className="studio-secondary" disabled={busy || disabled} onClick={download}>
      {busy ? 'Preparing CSV…' : 'Download CSV'}
    </button>
    {error ? <p className="mia-history-export-error" role="alert">{error}</p> : null}
  </>;
}

function bookedCount(totals) {
  return totals?.trackedCalls > 0 || totals?.totalCalls === 0 ? totals.bookedAppointments : null;
}

function bookingRate(totals) {
  return totals?.trackedCalls > 0 ? totals.bookedAppointments / totals.trackedCalls : null;
}

function PeriodChange({ current, previous, rate = false }) {
  const format = rate ? bookingRateFormat : callCountFormat;
  const difference = current == null || previous == null ? null : (current - previous) * (rate ? 100 : 1);
  return <p className="mia-history-change">
    <span>Previous {previous == null ? '—' : format.format(previous)}</span>
    {difference != null ? <strong>{changeFormat.format(difference)}{rate ? ' percentage points' : ''}</strong> : null}
  </p>;
}

function HistoryOverview({ businessId, dateQuery, boundedDates, selection, onSelect }) {
  const [overview, setOverview] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    const url = historyApi + '/' + encodeURIComponent(businessId) + '/overview' + (dateQuery ? '?' + dateQuery : '');
    const timer = setTimeout(() => {
      api(url, { signal: request.signal }).then((result) => {
        if (!request.signal.aborted) setOverview(result);
      }).catch(() => {
        if (!request.signal.aborted) setFailed(true);
      });
    }, historyRangeDelay);
    return () => {
      clearTimeout(timer);
      request.abort();
    };
  }, [businessId, dateQuery, attempt]);

  const tracked = overview?.trackedCalls || 0;
  const loading = !overview && !failed;
  const previous = overview?.previous;
  const currentUnavailable = overview?.totalCalls === null;
  const previousUnavailable = previous?.totalCalls === null;
  const booked = bookedCount(overview);
  const rate = bookingRate(overview);
  function retryOverview() {
    setOverview(null);
    setFailed(false);
    setAttempt((value) => value + 1);
  }

  return <section className="mia-history-overview" aria-label="Call history overview">
    {previous ? <p className="mia-history-comparison">Compared with {formatTrendPeriod(previous.from, previous.to)}</p> : null}
    <dl className="irie-usage-totals" aria-busy={loading}>
      <div>
        <dt>Total calls</dt>
        <dd>{overview?.totalCalls != null ? callCountFormat.format(overview.totalCalls) : '—'}</dd>
        {previous ? <PeriodChange current={overview.totalCalls} previous={previous.totalCalls} /> : null}
      </div>
      <div>
        <dt>Appointments booked</dt>
        <dd>{booked != null ? callCountFormat.format(booked) : '—'}</dd>
        <p>Tracked test calls</p>
        {previous ? <PeriodChange current={booked} previous={bookedCount(previous)} /> : null}
      </div>
      <div>
        <dt>Booking rate</dt>
        <dd>{rate != null ? bookingRateFormat.format(rate) : '—'}</dd>
        {overview ? <p>{tracked ? `Of ${callCountFormat.format(tracked)} tracked ${tracked === 1 ? 'call' : 'calls'}` : 'No tracked outcomes'}</p> : null}
        {previous ? <PeriodChange current={rate} previous={bookingRate(previous)} rate /> : null}
      </div>
    </dl>
    {loading ? <p role="status">Loading call overview…</p> : null}
    {failed || currentUnavailable || previousUnavailable ? <div className="mia-history-notice irie-actions">
      <p role="status">{failed ? 'Couldn’t load the call overview.'
        : currentUnavailable ? 'Call total unavailable. Booking figures use saved outcomes.'
        : 'Previous period call total unavailable.'}</p>
      <button type="button" className="studio-secondary" onClick={retryOverview}>Retry overview</button>
    </div> : null}
    {overview && !previous ? <p className="mia-history-comparison">
      {boundedDates ? 'No matching earlier period for these dates.' : 'Set a start and end date to compare with the previous period.'}
    </p> : null}
    {overview?.trend || previous?.trend
      ? <MiaCallTrend trend={overview.trend} previous={previous} selection={selection} onSelect={onSelect} /> : null}
  </section>;
}

function BusinessCalls({ business, retention, appointmentFilter, dateQuery }) {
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
    timeZoneName: 'short', timeZone: business.timeZone || 'UTC',
  });

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams(dateQuery);
    if (request.cursor) query.set('cursor', request.cursor);
    const suffix = query.size ? '?' + query : '';
    const timer = setTimeout(() => {
      api(endpoint + suffix, { signal: controller.signal }).then((result) => {
        if (controller.signal.aborted) return;
        setCalls((previous) => {
          const merged = new Map((request.cursor ? previous : []).map((call) => [call.id, call]));
          for (const call of result.calls) merged.set(call.id, call);
          return [...merged.values()].sort((a, b) => b.startedAt - a.startedAt);
        });
        setNextCursor(result.nextCursor);
        setNotice(result.providerUnavailable ? 'Retell call records are unavailable. Saved transcripts are still accessible.' : '');
      }).catch(() => {
        if (!controller.signal.aborted) setNotice('Couldn’t load call history.');
      }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }, request.cursor ? 0 : historyRangeDelay);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [endpoint, request, dateQuery]);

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
    </ul> : !loading && !notice ? <div className="mia-history-empty" role={showAll && !dateQuery ? undefined : 'status'}>
      {showAll && !dateQuery ? <><h2>No calls yet</h2><p>Start a test call to add it to this history.</p></>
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
  const [dateRange, setDateRange] = useState({ from: '', to: '' });
  const [periodSelection, setPeriodSelection] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const resultsHeading = useRef(null);
  const chartTrigger = useRef(null);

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

  useEffect(() => {
    if (!periodSelection || !resultsHeading.current) return;
    resultsHeading.current.focus({ preventScroll: true });
    resultsHeading.current.scrollIntoView({ block: 'start' });
  }, [periodSelection]);

  if (!user) return null;
  const owned = history?.owner === user.id ? history : null;
  const business = owned?.businesses.find(({ id }) => id === selected) || owned?.businesses[0];
  const { from: fromDate, to: toDate } = dateRange.preset
    ? miaHistoryPresetDates(dateRange.preset, business?.timeZone) : dateRange;
  const dateError = Boolean(fromDate && toDate && fromDate > toDate);
  const dateParams = new URLSearchParams();
  if (fromDate) dateParams.set('from', fromDate);
  if (toDate) dateParams.set('to', toDate);
  const dateQuery = dateParams.toString();
  const chartScope = business?.id + ':' + dateQuery;
  const selectedPeriod = periodSelection?.scope === chartScope ? periodSelection : null;
  const resultDateQuery = selectedPeriod ? new URLSearchParams({ from: selectedPeriod.start, to: selectedPeriod.end }).toString() : dateQuery;
  const resultAppointmentFilter = selectedPeriod ? (selectedPeriod.series === 'booked' ? 'booked' : 'all') : appointmentFilter;
  const businessTimeZone = business && new Intl.DateTimeFormat(undefined, {
    timeZone: business.timeZone || 'UTC', timeZoneName: 'longGeneric',
  }).formatToParts(new Date()).find(({ type }) => type === 'timeZoneName')?.value;

  function selectPeriod({ start, end }, series, trigger) {
    chartTrigger.current = trigger;
    setPeriodSelection({ scope: chartScope, start, end, series });
  }

  function clearChartSelection() {
    setPeriodSelection(null);
    chartTrigger.current?.focus();
    chartTrigger.current = null;
  }

  function changeDates(range) {
    setPeriodSelection(null);
    setDateRange(range);
  }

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
        <div className="mia-history-controls mia-history-scope">
          <label className="studio-field">Business
            <select value={business.id} onChange={(event) => {
              setPeriodSelection(null);
              navigate(miaCallHistoryPath(event.target.value), { replace: true, scroll: false });
            }}>
              {owned.businesses.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
          <fieldset className="mia-history-date-range" aria-describedby={dateError ? 'mia-history-date-error' : 'mia-history-date-note'}>
            <legend>Call dates</legend>
            <div className="mia-history-date-presets" role="group" aria-label="Quick date ranges">
              {miaHistoryDatePresets.map((preset) => <button key={preset.label} type="button" className="studio-secondary"
                aria-pressed={dateRange.preset === preset} onClick={() => changeDates({ preset })}>
                {preset.label}
              </button>)}
            </div>
            <div className="mia-history-date-fields">
              <label className="studio-field">Start date
                <input type="date" min="0001-01-01" max="9999-12-31" value={fromDate} aria-invalid={dateError || undefined}
                  onChange={(event) => changeDates({ from: event.target.value, to: toDate })} />
              </label>
              <label className="studio-field">End date
                <input type="date" min="0001-01-01" max="9999-12-31" value={toDate} aria-invalid={dateError || undefined}
                  onChange={(event) => changeDates({ from: fromDate, to: event.target.value })} />
              </label>
              {dateQuery ? <button type="button" className="studio-secondary"
                onClick={() => changeDates({ from: '', to: '' })}>Clear dates</button> : null}
            </div>
            <p id="mia-history-date-note">Dates include both days and use {businessTimeZone || 'the business’s time zone'}.</p>
            {dateError ? <p id="mia-history-date-error" role="alert">The end date must be on or after the start date.</p> : null}
          </fieldset>
        </div>
        {!dateError ? <HistoryOverview key={'overview:' + chartScope} businessId={business.id} dateQuery={dateQuery} boundedDates={Boolean(fromDate && toDate)}
          selection={selectedPeriod} onSelect={selectPeriod} /> : null}
        <div className="mia-history-controls">
          <label className="studio-field mia-history-outcome">Appointment outcome
            <select value={resultAppointmentFilter} onChange={(event) => {
              setPeriodSelection(null);
              setAppointmentFilter(event.target.value);
            }}>
              {miaAppointmentFilters.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <HistoryExport key={business.id + ':' + resultAppointmentFilter + ':' + resultDateQuery} businessId={business.id}
            appointmentFilter={resultAppointmentFilter} dateQuery={resultDateQuery} disabled={dateError} />
          <a className="studio-secondary" href={'/mia/private/' + encodeURIComponent(business.id)}>Open Mia</a>
        </div>
        {!dateError ? <section id="mia-call-history-results" aria-label={selectedPeriod ? undefined : 'Call history results'}
          aria-labelledby={selectedPeriod ? 'mia-history-period-heading' : undefined}>
          {selectedPeriod ? <div className="mia-history-period-selection">
            <h2 ref={resultsHeading} id="mia-history-period-heading" tabIndex={-1}>
              {selectedPeriod.series === 'booked' ? 'Test bookings' : 'Calls'} for {formatTrendPeriod(selectedPeriod.start, selectedPeriod.end)}
            </h2>
            <button type="button" className="studio-secondary" onClick={clearChartSelection}>Clear chart selection</button>
          </div> : null}
          <BusinessCalls key={'calls:' + business.id + ':' + resultDateQuery} business={business}
            retention={owned.retention} appointmentFilter={resultAppointmentFilter} dateQuery={resultDateQuery} />
        </section> : null}
      </> : null}
    </section>
  </Workspace>;
}
