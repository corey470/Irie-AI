import React, { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';

export default function PrivateDraftInvite({ endpoint }) {
  const [invite, setInvite] = useState(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const urlField = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    api(endpoint, { signal: controller.signal })
      .then(value => { if (!controller.signal.aborted) setInvite(value.invite); })
      .catch(() => { if (!controller.signal.aborted) setError('Could not load the private link.'); })
      .finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [endpoint]);

  async function change(method) {
    setBusy(true);
    setError('');
    setCopied(false);
    try {
      const result = await api(endpoint, { method, ...(method === 'POST' && { body: {} }) });
      setInvite(result?.invite || null);
    } catch {
      setError('Could not update the private link. Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(invite.url);
      setCopied(true);
    } catch {
      urlField.current.focus();
      urlField.current.select();
    }
  }

  return (
    <section className="private-estimates" aria-label="Share private demo">
      <h2>Share private demo</h2>
      <p>Anyone with the link can try Mia without an account. The link expires after seven days and includes five calls in total.</p>
      {error && <p role="alert">{error}</p>}
      {invite ? <div className="private-draft-invite">
        <label>Guest link<input ref={urlField} value={invite.url} readOnly onFocus={event => event.target.select()} /></label>
        <div className="irie-actions">
          <button type="button" className="studio-primary" onClick={copy} disabled={busy}>Copy private link</button>
          <button type="button" className="studio-secondary" disabled={busy} onClick={() => change('DELETE')}>Revoke link</button>
        </div>
        <p>{invite.callsRemaining} calls left · Expires {new Date(invite.expiresAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}</p>
        {copied && <p role="status">Private link copied.</p>}
      </div> : <button type="button" className="studio-primary" disabled={busy} onClick={() => change('POST')}>Create private link</button>}
    </section>
  );
}
