import React, { useEffect, useRef, useState } from 'react';
import { api, post } from '../../lib/api.js';
import MiaTestTranscripts from './MiaTestTranscripts.jsx';
import '../../styles/transportation-mia.css';

const statusCopy = {
  starting: 'Connecting to Mia…',
  live: 'You’re on the call with Mia.',
  ended: 'Call ended. You can start another call.',
};

export default function MiaCallPanel({ endpoint, businessName, settings, open, setOpen, onCalendarChange, setup = false, launcher = true }) {
  const [calendarOpen, setCalendarOpen] = useState(setup);
  const [calendarUrl, setCalendarUrl] = useState(settings.calendarUrl || '');
  const rideBookingUrl = settings.rideBookingUrl;
  const [calendarInput, setCalendarInput] = useState(settings.calendarUrl || '');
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
  const [voiceConsent,setVoiceConsent]=useState(false);
  const [saveTranscript, setSaveTranscript] = useState(false);
  const [transcriptCallId, setTranscriptCallId] = useState('');
  const client = useRef(null);
  const consent = useRef(null);
  const attempt = useRef(0);
  const busy = state === 'starting' || state === 'live';
  const useLive = Boolean(calendarUrl && !testCall);
  const useVoiceBooking = useLive && settings.voiceBooking;

  useEffect(() => {
    if (open && settings.estimatePreview) consent.current?.focus();
  }, [open, settings.estimatePreview]);

  useEffect(() => () => { ++attempt.current; client.current?.stopCall(); }, []);

  useEffect(() => {
    if (!callId || settings.estimatePreview) return;
    let active = true;
    async function update() {
      try {
        const value = await api(`${endpoint}/booking/${encodeURIComponent(callId)}`);
        if (active) {
          if (value.booking) setBooking(value.booking);
          setProposed(value.proposed);
          if (useVoiceBooking) {
            setBookingError(value.bookingError || '');
            setBookingBusy(value.bookingPending);
          }
        }
      } catch { /* Call audio and the booking response are independent. */ }
    }
    update();
    const timer = busy || useVoiceBooking ? setInterval(update, 2000) : null;
    const cutoff = busy ? null : setTimeout(() => clearInterval(timer), 12_000);
    return () => { active = false; clearInterval(timer); clearTimeout(cutoff); };
  }, [endpoint, callId, busy, useVoiceBooking, settings.estimatePreview]);

  async function start() {
    if (!voiceConsent) return;
    setVoiceConsent(false);
    const current = ++attempt.current;
    const transcriptRequested = settings.testTranscripts && saveTranscript && !useLive;
    setError('');
    setBooking(null);
    setProposed(null);
    setBookingError('');
    setBookingBusy(false);
    setCallId('');
    setTranscriptCallId('');
    setSaveTranscript(false);
    setAudioBlocked(false);
    setState('starting');
    try {
      const { RetellWebClient } = await import('retell-client-js-sdk');
      if (attempt.current !== current) return;
      const options = await post(`${endpoint}/call`, {
        live: useLive, ...(settings.published || settings.estimatePreview ? {voiceConsent:true} : {}), ...(transcriptRequested ? { saveTranscript: true } : {}),
        ...(settings.takeMessages ? { messageNotice: true } : {}),
      });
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
      if (transcriptRequested) setTranscriptCallId(options.callId);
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
      onCalendarChange?.(result.calendarUrl);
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
    setVoiceConsent(false);
    setSaveTranscript(false);
    if (busy) stop();
    setOpen(false);
  }

  if (!open && !launcher) return null;
  return (
    <section className="mia-dock" aria-label={settings.embedded ? 'Mia voice receptionist' : 'Mia voice test'}>
    {open ? (
      <div className="mia-panel">
        <header>
          <div><h1>Talk to Mia</h1><p>{businessName} · {useLive ? 'Cal.com' : settings.estimatePreview ? 'Private voice preview' : settings.published ? 'AI receptionist' : 'Test calendar'}</p></div>
          <button type="button" className="mia-close" aria-label="Close Mia" onClick={close}>×</button>
        </header>
        <p role="status">{state === 'ready'
          ? settings.estimatePreview ? 'Ask about painting or say “I’d like to try an estimate.” Use sample project details.'
            : useVoiceBooking ? 'Ask Mia for a time and book by voice.'
            : useLive ? 'Ask Mia for an appointment time.' : settings.published ? 'Ask a question about the business.'
              : settings.demoOnly ? 'Ask a question about the business or try scheduling a practice visit.' : 'Start a call and ask Mia for a test appointment.'
          : statusCopy[state]}</p>
        {rideBookingUrl ? (
          <a className="mia-text" href={rideBookingUrl} target="_blank" rel="noreferrer">Request a ride ↗</a>
        ) : null}
        {!settings.embedded && !settings.demoOnly && !rideBookingUrl && !busy && !proposed ? (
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
        {!settings.embedded && !settings.demoOnly && !rideBookingUrl && calendarOpen && !busy && !proposed ? (
          <form className="mia-form" onSubmit={(event) => { event.preventDefault(); connectCalendar(); }}>
            <label>Public Cal.com event link
              <input type="url" required placeholder="https://cal.com/your-business/appointment"
                value={calendarInput} onChange={(event) => setCalendarInput(event.target.value)} disabled={calendarBusy} />
            </label>
            {settings.voiceBooking ? <p>Use an event set to collect a phone number in Cal.com.</p> : null}
            <button type="submit" className="mia-secondary" disabled={calendarBusy}>{calendarBusy ? 'Checking availability…' : 'Connect for live booking'}</button>
            {calendarUrl ? <button type="button" className="mia-text" onClick={() => connectCalendar(true)} disabled={calendarBusy}>Disconnect calendar</button> : null}
          </form>
        ) : null}
        {calendarError ? <p role="alert">{calendarError}</p> : null}
        {error ? <p role="alert">{error}</p> : null}
        {booking ? <p className="mia-confirmation" role="status"><strong>{booking.test ? 'Test appointment confirmed'
          : booking.status === 'confirmed' ? 'Appointment confirmed' : 'Appointment request sent'}</strong><br />{booking.display}</p> : null}
        {proposed && !booking && useVoiceBooking ? (
          <p role="status"><strong>Selected time</strong><br />{proposed.display}<br />
            {bookingBusy ? 'Waiting for Cal.com…' : busy ? 'Confirm the time aloud with Mia.'
              : bookingError ? 'Check the booking status before trying again.' : 'Start another call to finish booking.'}</p>
        ) : null}
        {proposed && !booking && !useVoiceBooking ? (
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
        {!busy && <label className="mia-check">
          <input ref={consent} type="checkbox" checked={voiceConsent} onChange={event=>setVoiceConsent(event.target.checked)} />
          I agree to let Retell process my microphone audio for this call with Mia, an AI assistant. IRiE AI asks Retell to keep only basic call details. Close this panel to decline.
          {settings.takeMessages && (settings.privatePreview
            ? ' A confirmed message goes to the project’s private inbox. Use fictional test details.'
            : ' If I confirm a message with Mia, IRiE AI shares it and any callback details I provide with this business.')}
        </label>}
        {settings.testTranscripts && !useLive && !busy ? <label className="mia-check">
          <input type="checkbox" checked={saveTranscript} onChange={(event) => setSaveTranscript(event.target.checked)} />
          Save a text transcript of this test call for seven days
        </label> : null}
        {busy ? <button type="button" className="mia-secondary" onClick={stop}>{state === 'starting' ? 'Cancel call' : 'End call'}</button>
          : <button type="button" className="mia-primary" disabled={!voiceConsent || calendarBusy || bookingBusy} onClick={start}>Start voice call</button>}
        {settings.testTranscripts ? <MiaTestTranscripts endpoint={endpoint}
          finishedCallId={state === 'ended' ? transcriptCallId : ''} /> : null}
      </div>
    ) : <button type="button" className="mia-primary" aria-expanded={open} onClick={() => setOpen(true)}>Talk to Mia</button>}
  </section>
  );
}
