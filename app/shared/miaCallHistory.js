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

export function matchesMiaAppointmentFilter(call, filter) {
  return filter === 'all' || call.summary?.bookingStatus === filter;
}
