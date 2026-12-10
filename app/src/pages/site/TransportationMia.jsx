import React, { useEffect, useRef, useState } from 'react';
import MiaCallPanel from './MiaCallPanel.jsx';
import { api } from '../../lib/api.js';
import { Link, useQuery } from '../../lib/router.jsx';
import { useSession } from '../../lib/session.jsx';
import '../../styles/transportation-mia.css';

const endpoint = '/api/transportation-mia';
export default function TransportationMia() {
  const { user, ready } = useSession();
  const setup = useQuery().get('calendar') === '1';
  const [open, setOpen] = useState(setup);
  const [settings, setSettings] = useState(null);
  const [failure, setFailure] = useState('');
  const frame = useRef(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    api(endpoint)
      .then((value) => { if (active) setSettings(value); })
      .catch((error) => { if (active) setFailure(error.message); });
    return () => { active = false; };
  }, [user]);

  useEffect(() => {
    const handler = (event) => {
      if (event.source === frame.current?.contentWindow && event.data === 'irie-open-mia') setOpen(true);
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, []);

  if (!ready || (user && !settings && !failure)) return <main className="mia-access"><p role="status">Opening your preview…</p></main>;
  if (!user) return (
    <main className="mia-access">
      <h1>Irie Transportation</h1>
      <p>Sign in to your Irie AI account to try Mia and the test calendar.</p>
      <Link className="mia-primary" to={setup ? "/login?preview=mia-calendar" : "/login?preview=mia"}>Sign in to preview</Link>
    </main>
  );
  if (!settings) return <main className="mia-access"><h1>Irie Transportation</h1><p role="alert">{failure}</p></main>;

  return (
    <main className="mia-preview">
      <iframe ref={frame} title="Irie Transportation website" src={`${endpoint}/website?live=${settings.calendarUrl ? 1 : 0}`} sandbox={settings.rideBookingUrl ? "allow-scripts allow-popups allow-popups-to-escape-sandbox" : "allow-scripts"} />
      <MiaCallPanel
        endpoint={endpoint} businessName="Irie Transportation"
        settings={settings} open={open} setOpen={setOpen} setup={setup}
        onCalendarChange={(calendarUrl) => setSettings({ ...settings, calendarUrl })}
      />
    </main>
  );
}
