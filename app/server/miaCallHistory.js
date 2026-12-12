import { setTimeout as wait } from 'node:timers/promises';
import { getRetellSettings, retellCall } from './retell.js';
import { canSaveMiaTranscript, miaTranscriptRetention, savedMiaTranscripts, summarizeMiaTranscript } from './miaTranscripts.js';
import { projectById, projectsFor } from './store.js';
import { matchesMiaAppointmentFilter, miaAppointmentFilters, miaBookingOutcomes } from '../shared/miaCallHistory.js';

const base = '/api/mia/call-history';
const callIdPattern = /^[\w-]{1,100}$/;
const pageSize = 25;
const fullHistoryPageSize = 250;
const cursorLimit = 2048;
const dayMs = 86_400_000;
const maxTrendPeriods = 14;
const knownStatuses = new Set(['registered', 'ongoing', 'ended', 'error', 'not_connected']);

function hasHistory(project) {
  return Boolean(project?.miaEmbed?.agentId && canSaveMiaTranscript(project.miaEmbed));
}

function businessName(project) {
  return project.websiteFacts?.name || project.name;
}

function filenameBusiness(project) {
  return businessName(project).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'mia';
}

function noStore(_req, res, next) {
  res.set('Cache-Control', 'private, no-store');
  next();
}

function timestamp(value) {
  return Number.isSafeInteger(value) && value > 0 && value <= 8.64e15 ? value : null;
}

function stillOwnsHistory(project, userId, agentId) {
  return projectById(project.id) === project && project.userId === userId
    && hasHistory(project) && project.miaEmbed.agentId === agentId;
}

function validCalendarDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000-')) return false;
  const time = Date.parse(value + 'T00:00:00Z');
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}

function businessDayFormat(project) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: project.miaEmbed.timeZone || 'UTC',
    year: 'numeric', month: '2-digit', day: '2-digit',
  });
}

function dateRange(project, from, to) {
  const format = businessDayFormat(project);
  // Fetch a wider UTC window, then compare business-local calendar dates.
  const lower = from ? Date.parse(from + 'T00:00:00Z') - dayMs : null;
  const upper = to ? Date.parse(to + 'T00:00:00Z') + 2 * dayMs : null;
  const providerFilter = from && to ? { type: 'range', op: 'bt', value: [lower, upper] }
    : from ? { type: 'number', op: 'ge', value: lower } : { type: 'number', op: 'lt', value: upper };
  return {
    from, to, providerFilter,
    includes(startedAt) {
      if (startedAt === null) return false;
      const day = format.format(startedAt);
      return (!from || day >= from) && (!to || day <= to);
    },
  };
}

function historyDateRange(req, res, next) {
  const { from, to } = req.query;
  if ((from !== undefined && !validCalendarDate(from)) || (to !== undefined && !validCalendarDate(to))) {
    return res.status(400).json({ error: 'Use valid start and end dates.' });
  }
  if (from && to && from > to) return res.status(400).json({ error: 'The end date must be on or after the start date.' });
  if (from || to) req.miaHistoryDates = dateRange(req.miaHistoryProject, from, to);
  const request = new AbortController();
  res.once('close', () => request.abort());
  req.miaHistorySignal = request.signal;
  next();
}

function previousDateRange(project, dates) {
  if (!dates?.from || !dates.to) return null;
  // Work with date labels so daylight saving changes don't shorten or extend the comparison.
  const start = Date.parse(dates.from + 'T00:00:00Z');
  const end = Date.parse(dates.to + 'T00:00:00Z');
  const previousStart = new Date(start - (end - start + dayMs)).toISOString().slice(0, 10);
  if (!validCalendarDate(previousStart)) return null;
  const previousEnd = new Date(start - dayMs).toISOString().slice(0, 10);
  return dateRange(project, previousStart, previousEnd);
}

function retryDelay(error) {
  if (error.status !== 429 && !(error.status >= 500) && error.code !== 'retell_timeout') return null;
  if (!error.retryAfter) return 700;
  const seconds = Number(error.retryAfter);
  const delay = Number.isFinite(seconds) ? seconds * 1000 : Date.parse(error.retryAfter) - Date.now();
  return delay > 5000 ? null : Math.max(700, delay || 0);
}

async function retellHistoryPage(agentId, apiKey, cursor, { limit = pageSize, dates, signal } = {}) {
  const options = {
    method: 'POST', timeout: 8000, apiKey, signal,
    body: {
      filter_criteria: {
        agent: [{ agent_id: agentId }],
        ...(dates ? { start_timestamp: dates.providerFilter } : {}),
      },
      sort_order: 'descending', limit,
      ...(cursor ? { pagination_key: cursor } : {}),
    },
  };
  let result;
  try {
    result = await retellCall('/v3/list-calls', options);
  } catch (error) {
    const delay = retryDelay(error);
    if (signal?.aborted || delay === null) throw error;
    await wait(delay, undefined, { signal });
    result = await retellCall('/v3/list-calls', options);
  }
  if (!Array.isArray(result?.items)) throw new Error('Invalid call history response.');
  const calls = [];
  for (const call of result.items) {
    if (call?.agent_id !== agentId || call.call_type !== 'web_call'
      || typeof call.call_id !== 'string' || !callIdPattern.test(call.call_id)) continue;
    calls.push({
      id: call.call_id, startedAt: timestamp(call.start_timestamp),
      durationMs: Number.isFinite(call.duration_ms) && call.duration_ms >= 0 ? call.duration_ms : null,
      status: knownStatuses.has(call.call_status) ? call.call_status : null,
    });
  }
  const next = result.pagination_key;
  const nextCursor = result.has_more && typeof next === 'string' && next.length && next.length <= cursorLimit && next !== cursor
    ? next : null;
  return { calls, nextCursor, hasMore: Boolean(result.has_more) };
}

function historyWithSummaries(project, providerCalls, includeSaved, dates) {
  const saved = new Map(savedMiaTranscripts(project).map((record) => [record.callId, record]));
  const calls = new Map([...providerCalls].map((call) => [call.id, call]));
  if (includeSaved) {
    for (const { callId } of saved.values()) {
      if (!calls.has(callId)) calls.set(callId, { id: callId, startedAt: null, durationMs: null, status: null });
    }
  }
  return [...calls.values()].map((call) => {
    const record = saved.get(call.id);
    return record ? {
      ...call, startedAt: timestamp(record.startedAt) ?? call.startedAt,
      hasTranscript: true, summary: summarizeMiaTranscript(record),
    } : { ...call, hasTranscript: false };
  }).filter((call) => !dates || dates.includes(call.startedAt)).sort((a, b) => b.startedAt - a.startedAt);
}

async function completeHistory(req, res, { dates = req.miaHistoryDates, firstPageOnly = false } = {}) {
  const project = req.miaHistoryProject;
  const agentId = project.miaEmbed.agentId;
  const apiKey = getRetellSettings(req.user.id)?.apiKey;
  const available = () => !res.destroyed && stillOwnsHistory(project, req.user.id, agentId);
  const calls = new Map();
  const seenCursors = new Set();
  let cursor, providerUnavailable = false;
  try {
    do {
      const page = await retellHistoryPage(agentId, apiKey, cursor, {
        dates, signal: req.miaHistorySignal, limit: firstPageOnly ? pageSize : fullHistoryPageSize,
      });
      if (!available()) return null;
      for (const call of page.calls) {
        if (!calls.has(call.id)) calls.set(call.id, call);
      }
      // The first page includes all retained summaries after merging local records.
      if (firstPageOnly) break;
      cursor = page.nextCursor;
      if (page.hasMore && (!cursor || seenCursors.has(cursor))) throw new Error('Call history pagination stalled.');
      if (cursor) seenCursors.add(cursor);
    } while (cursor);
  } catch {
    if (!available()) return null;
    providerUnavailable = true;
    calls.clear();
  }
  return { calls: historyWithSummaries(project, calls.values(), true, dates), providerUnavailable };
}

function historyTotals({ calls, providerUnavailable }) {
  let bookedAppointments = 0;
  let trackedCalls = 0;
  for (const { summary } of calls) {
    if (summary?.bookingStatus === 'booked') {
      bookedAppointments++;
      trackedCalls++;
    } else if (summary?.bookingStatus === 'not_booked') trackedCalls++;
  }
  return { totalCalls: providerUnavailable ? null : calls.length, bookedAppointments, trackedCalls };
}

function callTrend(project, calls, dates) {
  const format = businessDayFormat(project);
  const datedCalls = [];
  let first = Infinity, last = -Infinity;
  for (const call of calls) {
    if (call.startedAt === null) continue;
    // UTC arithmetic here operates on local date labels and keeps DST from stretching a period.
    const day = Date.parse(format.format(call.startedAt) + 'T00:00:00Z');
    if (!Number.isFinite(day)) continue;
    datedCalls.push({ day, outcome: call.summary?.bookingStatus });
    first = Math.min(first, day);
    last = Math.max(last, day);
  }
  const undatedCalls = calls.length - datedCalls.length;
  if (dates?.from) first = Date.parse(dates.from + 'T00:00:00Z');
  if (dates?.to) last = Date.parse(dates.to + 'T00:00:00Z');
  if (!Number.isFinite(first) || !Number.isFinite(last)) return { daysPerPeriod: 1, periods: [], undatedCalls };

  const days = (last - first) / dayMs + 1;
  const daysPerPeriod = days <= maxTrendPeriods ? 1 : 7 * Math.ceil(days / (maxTrendPeriods * 7));
  const periodMs = daysPerPeriod * dayMs;
  const periods = Array.from({ length: Math.ceil(days / daysPerPeriod) }, (_, index) => {
    const start = first + index * periodMs;
    const end = Math.min(last, start + periodMs - dayMs);
    return {
      start: new Date(start).toISOString().slice(0, 10),
      end: new Date(end).toISOString().slice(0, 10),
      calls: 0, booked: 0, tracked: 0,
    };
  });
  for (const { day, outcome } of datedCalls) {
    const period = periods[Math.floor((day - first) / periodMs)];
    period.calls++;
    if (outcome === 'booked' || outcome === 'not_booked') period.tracked++;
    if (outcome === 'booked') period.booked++;
  }
  return {
    daysPerPeriod, undatedCalls,
    periods: periods.map(({ tracked, ...period }) => ({ ...period, booked: period.calls && !tracked ? null : period.booked })),
  };
}

function csvField(text) {
  // Caller text is untrusted, including when a spreadsheet opens the file.
  const safe = /^[\t\r\n]|^[\s\p{Cc}\p{Cf}]*[=+\-@＝＋－＠]/u.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function addMiaCallHistoryRoutes(app, auth) {
  const owned = (req, res, next) => {
    const project = projectById(req.params.projectId);
    if (!hasHistory(project) || project.userId !== req.user.id) return res.sendStatus(404);
    req.miaHistoryProject = project;
    next();
  };

  app.get(base, noStore, auth, (req, res) => {
    const businesses = projectsFor(req.user.id).filter(hasHistory).map((project) => ({
      id: project.id, name: businessName(project), timeZone: project.miaEmbed.timeZone,
    })).sort((a, b) => a.name.localeCompare(b.name));
    return res.json({ businesses, retention: miaTranscriptRetention });
  });

  app.get(base + '/:projectId', noStore, auth, owned, historyDateRange, async (req, res) => {
    const project = req.miaHistoryProject;
    const agentId = project.miaEmbed.agentId;
    const cursor = req.query.cursor;
    if (cursor !== undefined && (typeof cursor !== 'string' || !cursor.length || cursor.length > cursorLimit)) {
      return res.status(400).json({ error: 'Invalid call history page.' });
    }
    const dates = req.miaHistoryDates;
    const apiKey = getRetellSettings(req.user.id)?.apiKey;
    let history, nextCursor = cursor;
    const seen = new Set();
    try {
      do {
        if (nextCursor) seen.add(nextCursor);
        const page = await retellHistoryPage(agentId, apiKey, nextCursor, { dates, signal: req.miaHistorySignal });
        if (res.destroyed) return;
        if (!stillOwnsHistory(project, req.user.id, agentId)) return res.sendStatus(404);
        history = historyWithSummaries(project, page.calls, !cursor, dates);
        nextCursor = page.nextCursor;
        if (dates && page.hasMore && (!nextCursor || seen.has(nextCursor))) throw new Error('Call history pagination stalled.');
      } while (dates && !history.length && nextCursor);
    } catch {
      if (res.destroyed) return;
      if (!stillOwnsHistory(project, req.user.id, agentId)) return res.sendStatus(404);
      return res.json({
        calls: historyWithSummaries(project, [], !cursor, dates), nextCursor: null, providerUnavailable: true,
      });
    }
    return res.json({ calls: history, nextCursor, providerUnavailable: false });
  });

  app.get(base + '/:projectId/overview', noStore, auth, owned, historyDateRange, async (req, res) => {
    const project = req.miaHistoryProject;
    const agentId = project.miaEmbed.agentId;
    const previous = previousDateRange(project, req.miaHistoryDates);
    const [history, earlier] = await Promise.all([
      completeHistory(req, res),
      previous && completeHistory(req, res, { dates: previous }),
    ]);
    if (res.destroyed) return;
    if (!history || (previous && !earlier) || !stillOwnsHistory(project, req.user.id, agentId)) return res.sendStatus(404);
    return res.json({
      ...historyTotals(history),
      trend: history.providerUnavailable ? null : callTrend(project, history.calls, req.miaHistoryDates),
      ...(earlier && {
        previous: {
          from: previous.from, to: previous.to, ...historyTotals(earlier),
          trend: earlier.providerUnavailable ? null : callTrend(project, earlier.calls, previous),
        },
      }),
    });
  });

  app.get(base + '/:projectId/export', noStore, auth, owned, historyDateRange, async (req, res) => {
    const filter = req.query.appointment ?? 'all';
    if (!miaAppointmentFilters.some(({ value }) => value === filter)) {
      return res.status(400).json({ error: 'Invalid appointment outcome.' });
    }
    const project = req.miaHistoryProject;
    const dates = req.miaHistoryDates;
    const history = await completeHistory(req, res, { firstPageOnly: filter !== 'all' });
    if (!history) return res.destroyed ? undefined : res.sendStatus(404);
    if (filter === 'all' && history.providerUnavailable) {
      return res.status(502).json({ error: 'Couldn’t export all calls from Retell. Try again.' });
    }
    const rows = history.calls
      .filter((call) => matchesMiaAppointmentFilter(call, filter))
      .map((call) => [
        call.startedAt ? new Date(call.startedAt).toISOString() : '',
        call.summary?.request || '',
        miaBookingOutcomes[call.summary?.bookingStatus] || miaBookingOutcomes.unknown,
      ].map(csvField).join(','));
    const bookingSuffix = filter === 'all' ? '' : '-' + filter.replaceAll('_', '-');
    const dateSuffix = (dates?.from ? '-from-' + dates.from : '') + (dates?.to ? '-through-' + dates.to : '');
    res.attachment(filenameBusiness(project) + '-call-history' + bookingSuffix + dateSuffix + '.csv');
    res.set('X-Content-Type-Options', 'nosniff');
    return res.type('text/csv').send('\uFEFF' + ['Call date (UTC),Summary,Booking outcome', ...rows].join('\r\n') + '\r\n');
  });

  app.get(base + '/:projectId/transcripts/:callId', noStore, auth, owned, (req, res) => {
    const project = req.miaHistoryProject;
    const callId = req.params.callId;
    if (!callIdPattern.test(callId)) return res.sendStatus(404);
    const record = savedMiaTranscripts(project).find((item) => item.callId === callId);
    if (!record || !timestamp(record.startedAt)) return res.sendStatus(404);
    const { startedAt, text } = record;
    if (req.query.download === '1') {
      const date = new Date(startedAt).toISOString().slice(0, 10);
      res.attachment(filenameBusiness(project) + '-' + date + '-' + callId.slice(-8) + '.txt');
      res.set('X-Content-Type-Options', 'nosniff');
      return res.type('text/plain').send(text);
    }
    return res.json({ startedAt, text });
  });
}
