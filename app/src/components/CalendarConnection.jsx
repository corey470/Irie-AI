import React, { useEffect, useState } from 'react';
import { api, post } from '../lib/api.js';

export default function CalendarConnection({onSaved}) {
  const [calendar, setCalendar] = useState(null);
  const [provider, setProvider] = useState('calcom');
  const [apiKey, setKey] = useState('');
  const [eventTypeId, setEventTypeId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    api('/api/calendar/status').then((result) => {
      if (!active) return;
      setCalendar(result);
      if (result.provider) setProvider(result.provider);
      if (result.eventTypeId) setEventTypeId(result.eventTypeId);
    }).catch((error) => { if (active) setError(error.message); });
    return () => { active = false; };
  }, []);

  async function save(body) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await api('/api/calendar/settings', { method: 'PUT', body });
      setCalendar(result);
      if (body.provider) onSaved?.(body.provider === 'calcom');
      setKey('');
    } catch (error) { setError(error.message); }
    finally { setBusy(false); }
  }

  function connect(event) {
    event.preventDefault();
    save(provider === 'calcom'
      ? { provider, apiKey, eventTypeId, approved: false }
      : { provider, apiKey: '', eventTypeId: '', approved: false });
  }

  async function test() {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const date = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10);
      const { booking } = await post('/api/calendar/test-booking', { date });
      const time = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(booking.start));
      setNotice(`Test appointment confirmed for ${time}.`);
    } catch (error) { setError(error.message); }
    finally { setBusy(false); }
  }

  return (
    <div className="irie-stack">
      <p className="studio-note">
        {calendar?.live ? calendar.approved ? 'Cal.com credentials saved and bookings approved.' : 'Cal.com credentials saved. Approve live bookings when ready.'
          : calendar?.connected ? 'The test calendar is selected.' : 'Connect a calendar for your receptionists.'}
      </p>
      <form className="irie-stack" onSubmit={connect}>
        <label className="studio-field">Calendar provider
          <select value={provider} onChange={(event) => setProvider(event.target.value)} disabled={busy}>
            <option value="calcom">Cal.com</option>
            <option value="sandbox">Test calendar</option>
          </select>
        </label>
        {provider === 'calcom' ? <>
          <label className="studio-field">Cal.com API key
            <input type="password" autoComplete="off" value={apiKey} onChange={(event) => setKey(event.target.value)} required />
          </label>
          <label className="studio-field">Event type ID
            <input inputMode="numeric" pattern="[1-9][0-9]*" value={eventTypeId} onChange={(event) => setEventTypeId(event.target.value)} required />
          </label>
        </> : null}
        <button type="submit" className="studio-secondary" disabled={busy}>
          {provider === 'calcom' ? 'Save Cal.com connection' : 'Use test calendar'}
        </button>
      </form>
      {provider === 'calcom' && calendar?.live && !calendar.approved ? (
        <button type="button" className="studio-primary" disabled={busy} onClick={() => save({ approved: true })}>Approve live bookings</button>
      ) : null}
      {calendar?.provider === 'sandbox' ? <button type="button" className="studio-secondary" disabled={busy} onClick={test}>Make a test booking</button> : null}
      {notice ? <p role="status" className="studio-success">{notice}</p> : null}
      {error ? <p role="alert" className="studio-error">{error}</p> : null}
    </div>
  );
}
