import React, { useState } from 'react';
import { api, post } from '../lib/api.js';

export default function AppointmentTest({ path }) {
  const [slots, setSlots] = useState([]);
  const [selected, setSelected] = useState('');
  const [confirmed, setConfirmed] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const format = (start) => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(start));

  async function run(book) {
    setBusy(true);
    setError('');
    setConfirmed('');
    try {
      if (book) {
        const { booking } = await post(path, { start: selected });
        setConfirmed(booking.start);
        setSlots((items) => items.filter((slot) => slot !== selected));
        setSelected('');
      } else {
        const { slots } = await api(path);
        setSlots(slots);
        setSelected(slots[0] || '');
        if (!slots.length) setError('There are no test times available.');
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="studio-test">
      <h3>Test an appointment</h3>
      <p>Choose a time and confirm a booking in the test calendar.</p>
      {slots.length ? (
        <label className="studio-field">Available time
          <select disabled={busy} value={selected} onChange={(event) => setSelected(event.target.value)}>
            <option value="">Select a time</option>
            {slots.map((slot) => <option key={slot} value={slot}>{format(slot)}</option>)}
          </select>
        </label>
      ) : null}
      <button className="studio-secondary" type="button" disabled={busy || (Boolean(slots.length) && !selected)}
        onClick={() => run(Boolean(slots.length))}>{busy ? 'Checking…' : slots.length ? 'Confirm test appointment' : 'See test times'}</button>
      {confirmed ? <p className="studio-success" role="status">Test appointment confirmed for {format(confirmed)}.</p> : null}
      {error ? <p className="studio-error" role="alert">{error}</p> : null}
    </section>
  );
}
