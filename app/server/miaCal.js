const slotVersion = '2024-09-04';
const bookingVersion = '2026-02-25';

export const miaTimeZone = 'America/New_York';
const slug = /^[a-z0-9][a-z0-9_.-]{0,99}$/i;
const fail = (status, message) => Object.assign(new Error(message), { status });

export function normaliseMiaTimeZone(value) {
  const timeZone = typeof value === 'string' && value.trim() ? value.trim() : miaTimeZone;
  try {
    return new Intl.DateTimeFormat('en', { timeZone }).resolvedOptions().timeZone;
  } catch {
    throw new Error('Enter a valid time zone, such as America/Chicago.');
  }
}

export function calEventLink(value) {
  if (typeof value !== 'string' || value.length > 350) throw fail(400, 'Enter a public Cal.com appointment link.');
  let url;
  try { url = new URL(value.trim()); } catch { throw fail(400, 'Enter the full HTTPS Cal.com appointment link.'); }
  const host = url.hostname.toLowerCase();
  const organization = host.match(/^([a-z0-9-]+)\.cal\.com$/)?.[1];
  const publicHost = host === 'cal.com' || host === 'www.cal.com';
  if (url.protocol !== 'https:' || url.port || url.username || url.password
    || (!publicHost && (!organization || ['app', 'api', 'www', 'help', 'docs', 'site', 'website'].includes(organization)))) {
    throw fail(400, 'Enter a public Cal.com appointment link.');
  }
  const pieces = url.pathname.replace(/^\/|\/$/g, '').split('/');
  const team = pieces.length === 3 && pieces[0] === 'team';
  const owner = pieces[team ? 1 : 0];
  const eventTypeSlug = pieces[team ? 2 : 1];
  if ((!team && pieces.length !== 2) || !slug.test(owner || '') || !slug.test(eventTypeSlug || '')) {
    throw fail(400, 'Use the link to a specific appointment type in Cal.com.');
  }
  return {
    url: `https://${publicHost ? 'cal.com' : host}/${pieces.join('/')}`,
    selector: {
      eventTypeSlug,
      ...(team ? { teamSlug: owner } : { username: owner }),
      ...(!publicHost ? { organizationSlug: organization } : {}),
    },
  };
}

async function calRequest(endpoint, version, { query, body } = {}) {
  const url = new URL(`https://api.cal.com/v2/${endpoint}`);
  if (query) url.search = new URLSearchParams(query);
  let response;
  try {
    response = await fetch(url, {
      method: body ? 'POST' : 'GET',
      headers: { 'cal-api-version': version, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      redirect: 'error',
      signal: AbortSignal.timeout(10_000),
    });
  } catch { throw fail(502, 'Cal.com did not respond.'); }
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.status !== 'success') {
    const message = result?.error?.message;
    const status = response.ok ? 502 : response.status;
    const error = fail(status, 'Cal.com could not complete the request.');
    if (typeof message === 'string' && status === 400) {
      if (/attendeePhoneNumber|phoneNumber/i.test(message)) error.code = 'phone_required';
      else if (/attendeeEmail|attendee.email/i.test(message)) error.code = 'email_required';
      else if (/is not available|no longer available|already booked|meeting in the past/i.test(message)) error.code = 'slot_unavailable';
    }
    throw error;
  }
  return result.data;
}

function dateFormat(timeZone) {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
}

export function miaToday(timeZone = miaTimeZone) {
  return dateFormat(timeZone).format(new Date());
}

export async function liveMiaSlots(event, start, end, timeZone = miaTimeZone) {
  const data = await calRequest('slots', slotVersion, { query: { ...event.selector, start, end, timeZone } });
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw fail(502, 'Cal.com returned an unrecognized availability response.');
  const slots = Object.values(data).flat().map((item) => Date.parse(typeof item === 'string' ? item : item?.start || item?.time));
  const now = Date.now();
  const localDate = dateFormat(timeZone);
  return [...new Set(slots
    .filter((date) => Number.isFinite(date) && date > now)
    .filter((date) => { const day = localDate.format(date); return day >= start && day <= end; })
    .sort((first, second) => first - second)
    .map((date) => new Date(date).toISOString()))];
}

export function miaAttendee(input = {}, phoneOnly = false, timeZone = miaTimeZone) {
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const email = typeof input.email === 'string' ? input.email.trim() : '';
  const phone = typeof input.phone === 'string' ? input.phone.trim().replace(/[\s().-]/g, '') : '';
  const phoneNumber = phoneOnly && /^\d{10}$/.test(phone) ? `+1${phone}`
    : phoneOnly && /^1\d{10}$/.test(phone) ? `+${phone}` : phone;
  if (phoneOnly) {
    if (!name || name.length > 120 || !/^\+[1-9]\d{6,14}$/.test(phoneNumber)) {
      throw fail(400, 'Give Mia your name and a valid phone number. Include the country code for numbers outside the US and Canada.');
    }
    return { name, phoneNumber, timeZone };
  }
  if (!name || name.length > 120 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || (phoneNumber && !/^\+[1-9]\d{6,14}$/.test(phoneNumber))) {
    throw fail(400, 'Enter your name, a valid email address, and an international phone number if needed.');
  }
  return { name, email, ...(phoneNumber ? { phoneNumber } : {}), timeZone };
}

export async function bookLiveMia(event, start, attendee, source = 'irie-transportation-mia') {
  const data = await calRequest('bookings', bookingVersion, {
    body: { ...event.selector, start, attendee, metadata: { source } },
  });
  if (!data?.uid || Date.parse(data.start) !== Date.parse(start) || !['accepted', 'confirmed', 'pending'].includes(data.status)) {
    throw fail(502, 'Cal.com did not return a booking confirmation.');
  }
  return {
    id: data.uid,
    start: data.start,
    status: data.status === 'accepted' || data.status === 'confirmed' ? 'confirmed' : 'pending',
  };
}
