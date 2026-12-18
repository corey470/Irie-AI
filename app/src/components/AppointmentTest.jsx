import React, { useState } from 'react';
import { api, post } from '../lib/api.js';

export default function AppointmentTest({ path, allowCancel = false }) {
  const [slots, setSlots] = useState([]);
  const [selected, setSelected] = useState('');
  const [confirmed, setConfirmed] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [cancelled, setCancelled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const format = (start) => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(start));

  async function run(book) {
    setBusy(true);
    setError('');
    setCancelled(false);
    try {
      if (book) {
        const { booking } = await post(path, { start: selected });
        setConfirmed(booking);
        setSlots((items) => items.filter((slot) => slot !== selected));
        setSelected('');
      } else {
        const { slots, bookings } = await api(path);
        setBookings(bookings || []);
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

  async function cancel(booking) {
    setBusy(true);
    setError('');
    try {
      await api(path, { method:'DELETE', body:{ id:booking.id } });
      if (confirmed?.id === booking.id) setConfirmed(null);
      setBookings(items=>items.filter(item=>item.id !== booking.id));
      setCancelled(true);
      setSlots([]);
      setSelected('');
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
      {slots.length && !confirmed ? (
        <label className="studio-field">Available time
          <select disabled={busy} value={selected} onChange={(event) => setSelected(event.target.value)}>
            <option value="">Select a time</option>
            {slots.map((slot) => <option key={slot} value={slot}>{format(slot)}</option>)}
          </select>
        </label>
      ) : null}
      {!confirmed && <button className="studio-secondary" type="button" disabled={busy || (Boolean(slots.length) && !selected)}
        onClick={() => run(Boolean(slots.length))}>{busy ? 'Checking…' : slots.length ? 'Confirm test appointment' : 'See test times'}</button>}
      {confirmed && <>
        <p className="studio-success" role="status">Test appointment confirmed for {format(confirmed.start)}.</p>
        {allowCancel && <button className="studio-secondary" type="button" disabled={busy} onClick={()=>cancel(confirmed)}>Cancel test appointment</button>}
        <button className="studio-secondary" type="button" disabled={busy} onClick={() => {
          setConfirmed(null); setSlots([]); setSelected('');
        }}>Try another appointment</button>
      </>}
      {allowCancel && bookings.length > 0 && <div>
        <h4>Saved test appointments</h4>
        {bookings.map(booking=><div key={booking.id} className="irie-actions">
          <span>{format(booking.start)}</span>
          <button className="studio-secondary" type="button" disabled={busy} onClick={()=>cancel(booking)}>Cancel {format(booking.start)}</button>
        </div>)}
      </div>}
      {cancelled && <p className="studio-success" role="status">Test appointment cancelled. The time is available again.</p>}
      {error ? <p className="studio-error" role="alert">{error}</p> : null}
    </section>
  );
}
