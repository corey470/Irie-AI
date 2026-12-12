export const miaAppointmentFilters = [
  { value: 'all', label: 'All calls' },
  { value: 'booked', label: 'Booked' },
  { value: 'not_booked', label: 'No appointment confirmed' },
];

export const miaBookingOutcomes = {
  booked: 'Test appointment booked',
  not_booked: 'No appointment confirmed',
  unknown: 'Booking wasn’t tracked for this call',
};

export const miaHistoryDatePresets = [
  { label: 'Last 7 days', days: 7 },
  { label: 'Last 30 days', days: 30 },
  { label: 'This month' },
];

export function miaHistoryPresetDates({ days }, timeZone, now = new Date()) {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: timeZone || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const { year, month, day } = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  const to = `${year}-${month}-${day}`;

  // Shift business-local date labels by calendar days, including today.
  const start = new Date(to + 'T00:00:00Z');
  start.setUTCDate(days ? start.getUTCDate() - days + 1 : 1);
  return { from: start.toISOString().slice(0, 10), to };
}

export function matchesMiaAppointmentFilter(call, filter) {
  return filter === 'all' || call.summary?.bookingStatus === filter;
}
