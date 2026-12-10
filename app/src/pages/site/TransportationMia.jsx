import React, { useEffect, useRef, useState } from 'react';
import { api, post } from '../../lib/api.js';
import { Link, useQuery } from '../../lib/router.jsx';
import { useSession } from '../../lib/session.jsx';
import '../../styles/transportation-mia.css';

const endpoint = '/api/transportation-mia';
const statusCopy = {
  starting: 'Connecting to Mia…',
  live: 'You’re on the call with Mia.',
  ended: 'Call ended. You can start another test.',
};

export default function TransportationMia() {
  const { user, ready } = useSession();
  const setup = useQuery().get('calendar') === '1';
  const [available, setAvailable] = useState(null);
  const [open, setOpen] = useState(setup);
  const [calendarOpen, setCalendarOpen] = useState(setup);
  const [calendarUrl, setCalendarUrl] = useState('');
  const [rideBookingUrl, setRideBookingUrl] = useState('');
  const [calendarInput, setCalendarInput] = useState('');
  const [calendarBusy, setCalendarBusy] = useState(false);
  const [calendarError, setCalendarError] = useState('');
  const [testCall, setTestCall] = useState(false);
  const [state, setState] = useState('ready');
  const [error, setError] = useState('');
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [callId, setCallId] = useState('');
  const [booking, setBooking] = useState(null);
  const [proposed, setProposed] = useState(null);
  const [bookingBusy, setBookingBusy] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const frame = useRef(null);
  const client = useRef(null);
  const attempt = useRef(0);
  const busy = state === 'starting' || state === 'live';
  const useLive = Boolean(calendarUrl && !testCall);

  useEffect(() => {
    if (!user) return;
    let active = true;
    api(endpoint).then((value) => {
      if (!active) return;
      setAvailable(true);
      setRideBookingUrl(value.rideBookingUrl || '');
      setCalendarUrl(value.calendarUrl || '');
      setCalendarInput(value.calendarUrl || '');
    }).catch((failure) => {
      if (active) setAvailable(failure.message);
    });
    return () => { active = false; };
  }, [user]);

  useEffect(() => {
    const handler = (event) => {
      if (event.source === frame.current?.contentWindow && event.data === 'irie-open-mia') setOpen(true);
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, []);

  useEffect(() => () => { ++attempt.current; client.current?.stopCall(); }, []);

  useEffect(() => {
    if (!callId) return;
    let active = true;
    async function update() {
      try {
        const value = await api(`${endpoint}/booking/${encodeURIComponent(callId)}`);
        if (active) {
          if (value.booking) setBooking(value.booking);
          setProposed(value.proposed);
        }
      } catch { /* Call audio and the booking response are independent. */ }
    }
    update();
    const timer = busy ? setInterval(update, 2000) : null;
    return () => { active = false; clearInterval(timer); };
  }, [callId, busy]);

  async function start() {
    const current = ++attempt.current;
    setError('');
    setBooking(null);
    setProposed(null);
    setBookingError('');
    setCallId('');
    setAudioBlocked(false);
    setState('starting');
    try {
      const { RetellWebClient } = await import('retell-client-js-sdk');
      if (attempt.current !== current) return;
      const options = await post(`${endpoint}/call`, { live: useLive });
      if (attempt.current !== current) return;
      const voice = new RetellWebClient();
      client.current = voice;
      voice.on('call_started', () => {
        if (attempt.current !== current) return;
        setState('live');
        voice.startAudioPlayback().catch(() => {
          if (attempt.current === current) setAudioBlocked(true);
        });
      });
      voice.on('call_ended', () => { if (attempt.current === current) setState('ended'); });
      voice.on('error', () => {
        if (attempt.current !== current) return;
        stop();
        setError('The call stopped. Check microphone permission and try again.');
      });
      setCallId(options.callId);
      await voice.startCall(options);
      if (attempt.current !== current) voice.stopCall();
    } catch (failure) {
      if (attempt.current !== current) return;
      stop();
      setError(failure.name === 'NotAllowedError'
        ? 'Allow microphone access in your browser, then try again.'
        : failure.status ? failure.message : 'Could not connect the microphone. Try again in Safari or Chrome.');
    }
  }

  async function connectCalendar(remove = false) {
    setCalendarError('');
    setCalendarBusy(true);
    try {
      const result = await api(`${endpoint}/calendar`, remove ? { method: 'DELETE' }
        : { method: 'PUT', body: { url: calendarInput } });
      setCalendarUrl(result.calendarUrl || '');
      setCalendarInput(result.calendarUrl || '');
      setTestCall(false);
      setProposed(null);
      setCalendarOpen(!result.calendarUrl);
    } catch (failure) { setCalendarError(failure.message); }
    finally { setCalendarBusy(false); }
  }

  async function confirmAppointment(event) {
    event.preventDefault();
    const details = Object.fromEntries(new FormData(event.currentTarget));
    setBookingBusy(true);
    setBookingError('');
    try {
      const result = await post(`${endpoint}/booking/${encodeURIComponent(callId)}`, { ...details, start: proposed.start });
      setBooking(result.booking);
      setProposed(null);
    } catch (failure) { setBookingError(failure.message); }
    finally { setBookingBusy(false); }
  }

  function stop() {
    ++attempt.current;
    client.current?.stopCall();
    client.current = null;
    setState('ended');
  }

  function close() {
    if (busy) stop();
    setOpen(false);
  }

  if (!ready || (user && available === null)) return <main className="mia-access"><p role="status">Opening your preview…</p></main>;
  if (!user) return (
    <main className="mia-access">
      <h1>Irie Transportation</h1>
      <p>Sign in to your Irie AI account to try Mia and the test calendar.</p>
      <Link className="mia-primary" to={setup ? "/login?preview=mia-calendar" : "/login?preview=mia"}>Sign in to preview</Link>
    </main>
  );
  if (available !== true) return <main className="mia-access"><h1>Irie Transportation</h1><p role="alert">{available}</p></main>;

  return (
    <main className="mia-preview">
      <iframe ref={frame} title="Irie Transportation website" src={`${endpoint}/website?live=${calendarUrl ? 1 : 0}`} sandbox={rideBookingUrl ? "allow-scripts allow-popups allow-popups-to-escape-sandbox" : "allow-scripts"} />
      <section className="mia-dock" aria-label="Mia voice test">
        {open ? (
          <div className="mia-panel">
            <header>
              <div><h1>Talk to Mia</h1><p>{useLive ? 'Irie Transportation · Cal.com' : 'Irie Transportation · Test calendar'}</p></div>
              <button type="button" className="mia-close" aria-label="Close Mia" onClick={close}>×</button>
            </header>
            <p role="status">{state === 'ready'
              ? useLive ? 'Ask Mia for an appointment time.' : 'Start a call and ask Mia for a test appointment.'
              : statusCopy[state]}</p>
            {rideBookingUrl ? (
              <a className="mia-text" href={rideBookingUrl} target="_blank" rel="noreferrer">Request a ride ↗</a>
            ) : null}
            {!rideBookingUrl && !busy && !proposed ? (
              <div className="mia-calendar-controls">
                <button type="button" className="mia-text" aria-expanded={calendarOpen} onClick={() => setCalendarOpen(!calendarOpen)}>
                  {calendarUrl ? 'Cal.com settings' : 'Connect Cal.com'}
                </button>
                {calendarUrl ? <label className="mia-check"><input type="checkbox" checked={testCall} onChange={(event) => {
                  setTestCall(event.target.checked);
                  setBooking(null);
                }} /> Use test calendar</label> : null}
              </div>
            ) : null}
            {!rideBookingUrl && calendarOpen && !busy && !proposed ? (
              <form className="mia-form" onSubmit={(event) => { event.preventDefault(); connectCalendar(); }}>
                <label>Public Cal.com event link
                  <input type="url" required placeholder="https://cal.com/your-business/appointment"
                    value={calendarInput} onChange={(event) => setCalendarInput(event.target.value)} disabled={calendarBusy} />
                </label>
                <button type="submit" className="mia-secondary" disabled={calendarBusy}>{calendarBusy ? 'Checking availability…' : 'Connect for live booking'}</button>
                {calendarUrl ? <button type="button" className="mia-text" onClick={() => connectCalendar(true)} disabled={calendarBusy}>Disconnect calendar</button> : null}
              </form>
            ) : null}
            {calendarError ? <p role="alert">{calendarError}</p> : null}
            {error ? <p role="alert">{error}</p> : null}
            {booking ? <p className="mia-confirmation" role="status"><strong>{booking.test ? 'Test appointment confirmed'
              : booking.status === 'confirmed' ? 'Appointment confirmed' : 'Appointment request sent'}</strong><br />{booking.display}</p> : null}
            {proposed && !booking ? (
              <form className="mia-form" onSubmit={confirmAppointment}>
                <p><strong>Review your appointment</strong><br />{proposed.display}</p>
                <label>Name<input name="name" autoComplete="name" required maxLength={120} /></label>
                <label>Email<input type="email" name="email" autoComplete="email" required maxLength={254} /></label>
                <label>Phone (if required by your event)<input type="tel" name="phone" autoComplete="tel" placeholder="+1 555 123 4567" maxLength={30} /></label>
                <button className="mia-primary" type="submit" disabled={bookingBusy}>{bookingBusy ? 'Booking…' : 'Confirm appointment'}</button>
              </form>
            ) : null}
            {bookingError ? <p role="alert">{bookingError} {calendarUrl ? (
              <a href={calendarUrl} target="_blank" rel="noreferrer">Open Cal.com ↗</a>
            ) : null}</p> : null}
            {audioBlocked && busy ? <button type="button" className="mia-secondary" onClick={() => {
              client.current?.startAudioPlayback().then(() => setAudioBlocked(false)).catch(() => {
                setError('Your browser is blocking playback. Try opening this link directly in Safari or Chrome.');
              });
            }}>Enable audio</button> : null}
            {busy ? <button type="button" className="mia-secondary" onClick={stop}>{state === 'starting' ? 'Cancel call' : 'End call'}</button>
              : <button type="button" className="mia-primary" disabled={calendarBusy || bookingBusy} onClick={start}>Start voice call</button>}
          </div>
        ) : <button type="button" className="mia-primary" aria-expanded={open} onClick={() => setOpen(true)}>Talk to Mia</button>}
      </section>
    </main>
  );
}
