// Calendar access.
//
// Two backends:
//
//   sandbox — records test bookings in this server's data folder. Every
//             event is stamped as a test so it can never be mistaken for a
//             real appointment. This is how the flow is verified before a
//             live calendar is connected.
//
//   calcom  — the real Cal.com API. Writes happen only with an API key the
//             business supplied and an explicit approval.
//
// The calendar is the authority. Nothing here reports a booking as confirmed
// unless the calendar returned it.

import fs from 'node:fs';
import path from 'node:path';
import { providerById } from '../shared/calendarConfig.js';

const DATA_DIR = path.join(process.cwd(), 'data');
const SETTINGS_FILE = path.join(DATA_DIR, 'calendar-settings.json');
const SANDBOX_FILE = path.join(DATA_DIR, 'calendar-sandbox.json');

/* ------------------------------------------------------------------ */
/* Settings                                                            */
/* ------------------------------------------------------------------ */

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJson(file, value) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 1), { mode: 0o600 });
  fs.renameSync(tmp, file);
}

export function getCalendarSettings(userId) {
  return readJson(SETTINGS_FILE, {})[userId] || null;
}

export function setCalendarSettings(userId, settings) {
  const all = readJson(SETTINGS_FILE, {});
  const next = { ...(all[userId] || {}) };
  if (settings.provider !== undefined) {
    next.provider = String(settings.provider || '').trim() || 'sandbox';
  }
  if (settings.apiKey !== undefined) {
    const value = String(settings.apiKey || '').trim();
    if (value) next.apiKey = value;
    else delete next.apiKey;
  }
  if (settings.eventTypeId !== undefined) {
    const value = String(settings.eventTypeId || '').trim();
    if (value) next.eventTypeId = value;
    else delete next.eventTypeId;
  }
  if (settings.approved !== undefined) next.approved = Boolean(settings.approved);
  all[userId] = next;
  writeJson(SETTINGS_FILE, all);
  return next;
}

export function clearCalendarSettings(userId) {
  const all = readJson(SETTINGS_FILE, {});
  delete all[userId];
  writeJson(SETTINGS_FILE, all);
}


/**
 * Parse a time the model gave us.
 *
 * Times are handled in UTC throughout — the slots the availability tool
 * returns are UTC, and a naive time from the model means the same UTC time.
 * Without this, "10:00" offered to a visitor would be booked five hours
 * later in the calendar.
 */
function parseWhen(value) {
  if (!value) return null;
  const text = String(value).trim();
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/i.test(text);
  const date = new Date(hasZone ? text : `${text}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/* ------------------------------------------------------------------ */
/* Sandbox calendar                                                    */
/* ------------------------------------------------------------------ */

function sandboxFile(namespace) {
  if (!namespace) return SANDBOX_FILE;
  if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(namespace)) throw new Error('Invalid calendar namespace.');
  return path.join(DATA_DIR, `calendar-sandbox-${namespace}.json`);
}

function sandboxStore(namespace) {
  return readJson(sandboxFile(namespace), { bookings: [] });
}

function sandboxSave(store, namespace) {
  writeJson(sandboxFile(namespace), store);
}

// A simple set of weekday slots, so the sandbox behaves like a real calendar.
function slotsForDay(date, timeZone) {
  const day = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(day.getTime())) return [];
  const weekday = day.getUTCDay();
  if (weekday === 0) return [];
  const hours = weekday === 6 ? [10, 11, 13, 14] : [9, 10, 11, 13, 14, 15, 16];
  const offset = timeZone
    ? new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' })
      .formatToParts(new Date(`${date}T12:00:00Z`)).find(part => part.type === 'timeZoneName').value.slice(3)
    : '';
  return hours.map(hour => new Date(`${date}T${String(hour).padStart(2, '0')}:00:00${offset || 'Z'}`).toISOString());
}

const testSlotMinutes = 30;
const minuteMs = 60_000;

function localCalendarDate(timeZone) {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
}

function businessHoursSlots(date, timeZone, hours) {
  const midnight = Date.parse(date + 'T00:00:00Z');
  const windows = hours?.[new Date(midnight).getUTCDay()] || [];
  if (!windows.length) return [];
  const offsetFormat = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' });
  const localOffset = (time) => {
    const zone = offsetFormat.formatToParts(time).find(({ type }) => type === 'timeZoneName').value;
    const match = zone.match(/^GMT([+-])(\d{2}):(\d{2})$/);
    return match ? (match[1] === '-' ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3])) * minuteMs : 0;
  };
  const dayMs = 24 * 60 * minuteMs;
  const offsets = new Set([midnight - dayMs, midnight, midnight + dayMs].map(localOffset));
  const starts = [];
  for (const [open, close] of windows) {
    for (let minute = open; minute + testSlotMinutes <= close; minute += testSlotMinutes) {
      const wallTime = midnight + minute * minuteMs;
      for (const offset of offsets) {
        const start = wallTime - offset;
        if (localOffset(start) === offset && localOffset(start + testSlotMinutes * minuteMs) === offset) {
          starts.push(start);
        }
      }
    }
  }
  return starts.sort((a, b) => a - b).map((start) => new Date(start).toISOString());
}

/* ------------------------------------------------------------------ */
/* Cal.com                                                            */
/* ------------------------------------------------------------------ */

async function calcomFetch(path, { apiKey, method = 'GET', body, query } = {}) {
  if (!apiKey) {
    const err = new Error('No Cal.com API key is connected.');
    err.code = 'calendar_not_configured';
    throw err;
  }
  const url = new URL(`https://api.cal.com/v2${path}`);
  for (const [key, value] of Object.entries(query || {})) {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value));
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);
  try {
    const res = await fetch(url, {
      method,
      headers: {
        'cal-api-key': apiKey,
        'content-type': 'application/json',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      throw new Error(`Cal.com returned an unreadable response (${res.status}).`);
    }
    if (!res.ok) {
      const message =
        data?.message || data?.error?.message || data?.message || `${res.status} ${res.statusText}`;
      const err = new Error(String(message));
      err.status = res.status;
      throw err;
    }
    return data;
  } catch (err) {
    if (err.name === 'AbortError') throw new Error('The calendar did not respond in time.');
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

/** What is connected, and whether it may write. */
export function calendarStatus(userId) {
  const settings = getCalendarSettings(userId);
  if (!settings) {
    return { connected: false, provider: null, live: false, approved: false, reason: 'No calendar is connected.' };
  }
  const provider = providerById(settings.provider) || providerById('sandbox');
  const live = Boolean(provider?.live);
  return {
    connected: true,
    provider: provider?.id || 'sandbox',
    providerLabel: provider?.label || 'Calendar',
    live,
    approved: Boolean(settings.approved),
    // A live provider may only write once a human has approved it.
    canWrite: live ? Boolean(settings.approved) : true,
    eventTypeId: settings.eventTypeId || null,
    reason: live && !settings.approved
      ? 'This live calendar has not been approved for bookings yet.'
      : null,
  };
}

/**
 * Free times on a date.
 *
 * The result is the calendar's own answer. If it cannot be reached, the
 * error is returned rather than an invented list.
 */
export async function checkAvailability(userId, { date, sandboxNamespace, sandboxTimeZone, sandboxHours }) {
  const settings = sandboxNamespace ? null : getCalendarSettings(userId);
  const provider = providerById(settings?.provider) || providerById('sandbox');

  if (provider.id === 'calcom') {
    const data = await calcomFetch('/slots/available', {
      apiKey: settings.apiKey,
      query: {
        eventTypeId: settings.eventTypeId,
        startTime: `${date}T00:00:00.000Z`,
        endTime: `${date}T23:59:59.999Z`,
        timeZone: 'UTC',
      },
    });
    const raw = data?.data?.slots || data?.data || [];
    const slots = (Array.isArray(raw) ? raw : [])
      .map((s) => (typeof s === 'string' ? s : s?.start || s?.time))
      .filter(Boolean);
    return { slots, source: 'cal.com' };
  }

  // Sandbox.
  const store = sandboxStore(sandboxNamespace);
  const taken = new Set(
    store.bookings.filter((b) => (sandboxTimeZone || b.date === date) && b.status !== 'cancelled').map((b) => b.start)
  );
  const options = sandboxHours === undefined ? slotsForDay(date, sandboxTimeZone)
    : businessHoursSlots(date, sandboxTimeZone, sandboxHours);
  const slots = options.filter((s) => !taken.has(s));
  return { slots, source: 'sandbox' };
}

/**
 * Book an appointment.
 *
 * Returns `{ confirmed: true, booking }` only when the calendar accepted it.
 * A failure throws, and the caller must not tell the visitor it worked.
 */
export async function bookAppointment(userId, { name, email, phone, start, notes, sandboxNamespace, sandboxTimeZone, sandboxHours }) {
  const settings = sandboxNamespace ? null : getCalendarSettings(userId);
  const provider = providerById(settings?.provider) || providerById('sandbox');

  if (provider.id === 'calcom') {
    if (!settings.approved) {
      const err = new Error('This live calendar has not been approved for bookings yet.');
      err.code = 'calendar_not_approved';
      throw err;
    }
    if (!settings.eventTypeId) {
      const err = new Error('No Cal.com event type is set.');
      err.code = 'calendar_not_configured';
      throw err;
    }
    const startDate = parseWhen(start);
    if (!startDate) {
      const err = new Error('That appointment time is not a valid date.');
      err.code = 'calendar_bad_input';
      throw err;
    }
    const data = await calcomFetch('/bookings', {
      apiKey: settings.apiKey,
      method: 'POST',
      body: {
        start: startDate.toISOString(),
        attendee: {
          name: name || 'Visitor',
          email: email || undefined,
          phoneNumber: phone || undefined,
          timeZone: 'UTC',
          language: 'en',
          notes: notes || undefined,
        },
        eventTypeId: Number(settings.eventTypeId),
        metadata: { source: 'irie-ai' },
      },
    });
    const booking = data?.data;
    if (!booking?.uid && !booking?.id) {
      const err = new Error('The calendar did not confirm the booking.');
      err.code = 'calendar_unconfirmed';
      throw err;
    }
    return {
      confirmed: true,
      source: 'cal.com',
      booking: {
        id: booking.uid || booking.id,
        start: booking.start || startDate.toISOString(),
        name: name || 'Visitor',
        email: email || null,
        phone: phone || null,
        status: 'confirmed',
        test: false,
      },
    };
  }

  // Sandbox.
  const store = sandboxStore(sandboxNamespace);
  const startDate = parseWhen(start);
  if (!startDate) {
    const err = new Error('That appointment time is not a valid date.');
    err.code = 'calendar_bad_input';
    throw err;
  }
  if (sandboxHours !== undefined) {
    const localDate = localCalendarDate(sandboxTimeZone).format(startDate);
    const slots = businessHoursSlots(localDate, sandboxTimeZone, sandboxHours);
    if (startDate <= Date.now() || !slots.includes(startDate.toISOString())) {
      const err = new Error('Choose an available time within the business’s hours.');
      err.code = 'calendar_conflict';
      throw err;
    }
  }
  const date = startDate.toISOString().slice(0, 10);
  const taken = store.bookings.find((b) => b.date === date && b.start === startDate.toISOString() && b.status !== 'cancelled');
  if (taken) {
    const err = new Error('That time is no longer free.');
    err.code = 'calendar_conflict';
    throw err;
  }
  const booking = {
    id: `test_${Date.now().toString(36)}`,
    start: startDate.toISOString(),
    date,
    name: name || 'Visitor',
    email: email || null,
    phone: phone || null,
    notes: notes || null,
    status: 'confirmed',
    test: true,
    createdAt: new Date().toISOString(),
  };
  store.bookings.push(booking);
  sandboxSave(store, sandboxNamespace);
  return { confirmed: true, source: 'sandbox', booking };
}

/** Existing bookings for a visitor. */
export async function lookupAppointments(userId, { email }) {
  const settings = getCalendarSettings(userId);
  const provider = providerById(settings?.provider) || providerById('sandbox');

  if (provider.id === 'calcom') {
    const data = await calcomFetch('/bookings', {
      apiKey: settings.apiKey,
      query: { attendeeEmail: email, count: 20 },
    });
    return {
      bookings: (data?.data || []).map((b) => ({
        id: b.uid || b.id,
        start: b.start,
        status: b.status,
        test: false,
      })),
      source: 'cal.com',
    };
  }

  const store = sandboxStore();
  return {
    bookings: store.bookings
      .filter((b) => (email ? b.email === email : true) && b.status !== 'cancelled')
      .map((b) => ({ id: b.id, start: b.start, status: b.status, test: true })),
    source: 'sandbox',
  };
}

/** Move an appointment. */
export async function rescheduleAppointment(userId, { id, start }) {
  const settings = getCalendarSettings(userId);
  const provider = providerById(settings?.provider) || providerById('sandbox');

  if (provider.id === 'calcom') {
    if (!settings.approved) {
      const err = new Error('This live calendar has not been approved for changes yet.');
      err.code = 'calendar_not_approved';
      throw err;
    }
    const data = await calcomFetch(`/bookings/${encodeURIComponent(id)}/reschedule`, {
      apiKey: settings.apiKey,
      method: 'POST',
      body: { start: new Date(start).toISOString(), reason: 'Moved by the visitor' },
    });
    if (!data?.data?.uid && !data?.data?.id) {
      const err = new Error('The calendar did not confirm the change.');
      err.code = 'calendar_unconfirmed';
      throw err;
    }
    return {
      confirmed: true,
      source: 'cal.com',
      booking: { id: data.data.uid || data.data.id, start: data.data.start || start, status: 'confirmed', test: false },
    };
  }

  const store = sandboxStore();
  const booking = store.bookings.find((b) => b.id === id);
  if (!booking) {
    const err = new Error('That booking was not found.');
    err.code = 'calendar_not_found';
    throw err;
  }
  const next = parseWhen(start);
  if (!next) {
    const err = new Error('That appointment time is not a valid date.');
    err.code = 'calendar_bad_input';
    throw err;
  }
  booking.start = next.toISOString();
  booking.date = next.toISOString().slice(0, 10);
  booking.status = 'confirmed';
  sandboxSave(store);
  return { confirmed: true, source: 'sandbox', booking: { ...booking, test: true } };
}

/** Cancel an appointment. */
export async function cancelAppointment(userId, { id, reason, sandboxNamespace }) {
  const settings = sandboxNamespace ? null : getCalendarSettings(userId);
  const provider = providerById(settings?.provider) || providerById('sandbox');

  if (provider.id === 'calcom') {
    if (!settings.approved) {
      const err = new Error('This live calendar has not been approved for changes yet.');
      err.code = 'calendar_not_approved';
      throw err;
    }
    await calcomFetch(`/bookings/${encodeURIComponent(id)}/cancel`, {
      apiKey: settings.apiKey,
      method: 'POST',
      body: { reason: reason || 'Cancelled by the visitor' },
    });
    return { confirmed: true, source: 'cal.com', booking: { id, status: 'cancelled', test: false } };
  }

  const store = sandboxStore(sandboxNamespace);
  const booking = store.bookings.find((b) => b.id === id);
  if (!booking) {
    const err = new Error('That booking was not found.');
    err.code = 'calendar_not_found';
    throw err;
  }
  booking.status = 'cancelled';
  booking.reason = reason || null;
  sandboxSave(store, sandboxNamespace);
  return { confirmed: true, source: 'sandbox', booking: { ...booking, test: true } };
}

/** The test bookings recorded so far, for the builder's test panel. */
export function sandboxBookings(userId) {
  const store = sandboxStore();
  return store.bookings.slice(-20).reverse();
}

export function clearSandbox(userId) {
  sandboxSave({ bookings: [] });
}
