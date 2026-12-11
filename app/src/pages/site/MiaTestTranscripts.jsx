import React, { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';

export default function MiaTestTranscripts({ endpoint, finishedCallId }) {
  const [transcripts, setTranscripts] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let active = true;
    let timer;
    let tries = finishedCallId ? 12 : 1;
    setLoading(true);
    async function load() {
      let found = false;
      try {
        const result = await api(endpoint + '/transcripts');
        if (!active) return;
        setTranscripts(result.transcripts);
        setError('');
        found = result.transcripts.some((call) => call.callId === finishedCallId);
      } catch (failure) {
        if (!active) return;
        setError(failure.message);
      }
      if (!found && --tries > 0) timer = setTimeout(load, 2000);
      else setLoading(false);
    }
    load();
    return () => { active = false; clearTimeout(timer); };
  }, [endpoint, finishedCallId, refresh]);

  const waiting = finishedCallId && !error && !transcripts.some((call) => call.callId === finishedCallId);
  return <details className="mia-transcripts" open={finishedCallId ? true : undefined}>
    <summary>Recent test call transcripts</summary>
    {error ? <p role="alert">{error}</p> : null}
    {waiting && loading ? <p role="status">Waiting for the test call transcript…</p> : null}
    {waiting && !loading ? <p>Retell hasn’t delivered this transcript yet.</p> : null}
    {!loading && (waiting || error) ? <button className="mia-text" type="button" onClick={() => setRefresh((value) => value + 1)}>Check again</button> : null}
    {!loading && !waiting && !error && !transcripts.length ? <p>No saved transcripts yet.</p> : null}
    {transcripts.map(({ callId, startedAt, text }) => <details key={callId} open={callId === finishedCallId ? true : undefined}>
      <summary>{new Date(startedAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</summary>
      <pre>{text}</pre>
    </details>)}
  </details>;
}
