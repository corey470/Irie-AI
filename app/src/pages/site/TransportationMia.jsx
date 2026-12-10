import React, { useEffect, useRef, useState } from 'react';
import { api, post } from '../../lib/api.js';
import { Link } from '../../lib/router.jsx';
import { useSession } from '../../lib/session.jsx';
import '../../styles/transportation-mia.css';

const endpoint = '/api/transportation-mia';
const statusCopy = {
  ready: 'Start a call and ask Mia for a test appointment.',
  starting: 'Connecting to Mia…',
  live: 'You’re on the call with Mia.',
  ended: 'Call ended. You can start another test.',
};

export default function TransportationMia() {
  const { user, ready } = useSession();
  const [available, setAvailable] = useState(null);
  const [open, setOpen] = useState(false);
  const [state, setState] = useState('ready');
  const [error, setError] = useState('');
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [callId, setCallId] = useState('');
  const [booking, setBooking] = useState(null);
  const frame = useRef(null);
  const client = useRef(null);
  const attempt = useRef(0);
  const busy = state === 'starting' || state === 'live';

  useEffect(() => {
    if (!user) return;
    let active = true;
    api(endpoint).then(() => { if (active) setAvailable(true); }).catch((failure) => {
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
        if (active && value.booking) setBooking(value.booking);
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
    setCallId('');
    setAudioBlocked(false);
    setState('starting');
    try {
      const { RetellWebClient } = await import('retell-client-js-sdk');
      if (attempt.current !== current) return;
      const options = await post(`${endpoint}/call`, {});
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
        setError('The voice connection stopped. Check microphone permission and try again.');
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
      <Link className="mia-primary" to="/login?preview=mia">Sign in to preview</Link>
    </main>
  );
  if (available !== true) return <main className="mia-access"><h1>Irie Transportation</h1><p role="alert">{available}</p></main>;

  return (
    <main className="mia-preview">
      <iframe ref={frame} title="Irie Transportation website" src={`${endpoint}/website`} sandbox="allow-scripts" />
      <section className="mia-dock" aria-label="Mia voice test">
        {open ? (
          <div className="mia-panel">
            <header>
              <div><h1>Talk to Mia</h1><p>Irie Transportation · Test preview</p></div>
              <button type="button" className="mia-close" aria-label="Close Mia" onClick={close}>×</button>
            </header>
            <p role="status">{statusCopy[state]}</p>
            {error ? <p role="alert">{error}</p> : null}
            {booking ? <p className="mia-confirmation"><strong>Test appointment confirmed</strong><br />{booking.display}</p> : null}
            {audioBlocked && busy ? <button type="button" className="mia-secondary" onClick={() => {
              client.current?.startAudioPlayback().then(() => setAudioBlocked(false)).catch(() => {
                setError('Your browser is blocking playback. Try opening this link directly in Safari or Chrome.');
              });
            }}>Enable audio</button> : null}
            {busy ? <button type="button" className="mia-secondary" onClick={stop}>{state === 'starting' ? 'Cancel call' : 'End call'}</button>
              : <button type="button" className="mia-primary" onClick={start}>Start voice call</button>}
          </div>
        ) : <button type="button" className="mia-primary" aria-expanded={open} onClick={() => setOpen(true)}>Talk to Mia</button>}
      </section>
    </main>
  );
}
