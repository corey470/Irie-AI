import React from 'react';
import { Link } from '../lib/router.jsx';

export default function AgentFunctions({ profile, onChange, linkedAgent, savedProject }) {
  const editable = Boolean(onChange) && !linkedAgent;
  return <section className="agent-functions" aria-label="Agent functions">
    <div className="agent-functions-title">
      <h2>Functions</h2>
      <Link to="/projects/keys">Connections</Link>
    </div>
    {linkedAgent && <p>Managed by <Link to={'/projects/'+linkedAgent.id}>{linkedAgent.name}</Link>. Changes update this draft.</p>}
    <dl>
      <div><dt>Answer questions</dt><dd>Ready to rehearse</dd></div>
      <div>
        <dt>Book and cancel appointments</dt>
        <dd>{profile.role === 'assistant' ? 'Receptionist only' : 'Private test calendar'}</dd>
      </div>
    </dl>
    {profile.role === 'receptionist' && (editable ?
      <label>Appointment permissions
        <select value={profile.appointments} onChange={event=>onChange('appointments',event.target.value)}>
          <option value="off">Off</option>
          <option value="book">Book</option>
          <option value="book-and-cancel">Book and cancel</option>
        </select>
      </label> : <p>{profile.appointments === 'book-and-cancel' ? 'Booking and cancellation are on.' :
        profile.appointments === 'book' ? 'Booking is on.' : 'Appointments are off.'}</p>)}
    {profile.role === 'receptionist' && <>
      {editable ? <>
        <label>Transfer destination
          <input value={profile.transferTarget} maxLength={80} placeholder="Front desk"
            onChange={event=>onChange('transferTarget',event.target.value)}/>
        </label>
        <small>Enter a team or desk name to rehearse a transfer.</small>
        <label className="agent-function-check">
          <input type="checkbox" checked={profile.takeMessages}
            onChange={event=>onChange('takeMessages',event.target.checked)}/>
          Take test messages
        </label>
      </> : <dl>
        <div><dt>Transfer destination</dt><dd>{profile.transferTarget || 'Off'}</dd></div>
        <div><dt>Take test messages</dt><dd>{profile.takeMessages ? 'On' : 'Off'}</dd></div>
      </dl>}
    </>}
    {savedProject && <small>Use Test calls to rehearse and view the latest 50 records.</small>}
    <details>
      <summary>Live functions</summary>
      <dl>
        <div><dt>Voice calls</dt><dd>Retell · Paused</dd></div>
        <div><dt>Customer calendar</dt><dd>Cal.com · Paused</dd></div>
      </dl>
    </details>
  </section>;
}
