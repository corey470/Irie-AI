import React, { useEffect, useRef, useState } from 'react';
import { api } from '../../lib/api.js';
import SiteRenderer from '../../components/SiteRenderer.jsx';
import AgentInvitation from '../../components/AgentInvitation.jsx';
import { speak, speechAvailable, stopSpeaking } from '../../lib/speech.js';
import { Spinner } from '../../components/Ui.jsx';
import { useMiaGreeting } from '../../components/useMiaGreeting.jsx';
import MiaCallPanel from './MiaCallPanel.jsx';

// The talking-site widget. It talks to the real model through the API —
// the agent's own prompt is the system message, so the reply comes from that
// business's agent, not a script.
//
// The public conversation endpoint uses the business's provider settings.
export function TalkWidget({ agent, brand, slug, projectId, open, setOpen, inviteFor }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [voiceOn, setVoiceOn] = useState(false);
  const [listening, setListening] = useState(false);
  const [speechError, setSpeechError] = useState('');
  const recognitionRef = useRef(null);
  const voiceOnRef = useRef(false);
  const launcher = useRef(null);
  const panelTitle = useRef(null);
  const inputRef = useRef(null);
  const transcript = useRef(null);
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  useEffect(() => {
    if (open) panelTitle.current?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    const log = transcript.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [open, messages, busy]);

  const stopDictation = () => {
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    recognition?.abort();
  };

  useEffect(() => () => {
    stopDictation();
    stopSpeaking();
  }, []);

  const greeting = useMiaGreeting(agent?.persona || (projectId ? 'Mia' : ''));
  function openTalk() {
    if (!messages.length) greeting.play();
    setOpen(true);
  }

  const closeTalk = () => {
    greeting.stop();
    stopDictation();
    setListening(false);
    setSpeechError('');
    voiceOnRef.current = false;
    setVoiceOn(false);
    stopSpeaking();
    setOpen(false);
    launcher.current?.focus();
  };

  const dictate = () => {
    greeting.stop();
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      return;
    }

    stopSpeaking();
    setSpeechError('');
    const recognition = new Recognition();
    recognition.lang = document.documentElement.lang || 'en-US';
    recognition.onresult = (event) => {
      if (recognitionRef.current !== recognition) return;
      const words = event.results[0][0].transcript.trim();
      if (words) setText((draft) => [draft.trim(), words].filter(Boolean).join(' ').slice(0, 2000));
      inputRef.current?.focus();
    };
    recognition.onerror = (event) => {
      if (recognitionRef.current !== recognition) return;
      setSpeechError(event.error === 'not-allowed' || event.error === 'service-not-allowed'
        ? 'Microphone access is unavailable. You can type your question below.'
        : 'Could not capture your speech. Try again or type your question.');
    };
    recognition.onend = () => {
      if (recognitionRef.current !== recognition) return;
      recognitionRef.current = null;
      setListening(false);
    };

    try {
      recognitionRef.current = recognition;
      recognition.start();
      setListening(true);
    } catch {
      recognitionRef.current = null;
      setSpeechError('Could not start the microphone. You can type your question below.');
    }
  };

  const send = async (e) => {
    e.preventDefault();
    const value = text.trim();
    if (!value || busy || listening) return;
    greeting.stop();

    const history = messages
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .map((m) => ({ role: m.role, content: m.content }));
    const userMsg = { id: `u${Date.now()}`, role: 'user', content: value };
    setMessages((m) => [...m, userMsg]);
    setText('');
    setBusy(true);

    const replyId = `a${Date.now()}`;
    let reply = '';

    try {
      // The endpoint streams Server-Sent Events; read them and grow the
      // message as the model writes it.
      const endpoint = projectId ? `/api/projects/${encodeURIComponent(projectId)}/talk` : `/api/sites/${encodeURIComponent(slug)}/talk`;
      const res = await fetch(endpoint, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ message: value, history, ...(projectId ? { websitePreview: true } : {}) }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('text/event-stream')) {
        // A plain JSON response means the request failed before streaming.
        const data = await res.json().catch(() => ({}));
        throw Object.assign(new Error(data.error || `Request failed (${res.status})`), {
          code: data.code,
        });
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value: chunk } = await reader.read();
        if (done) break;
        buffer += decoder.decode(chunk, { stream: true });

        let split;
        while ((split = buffer.indexOf('\n\n')) >= 0) {
          const block = buffer.slice(0, split);
          buffer = buffer.slice(split + 2);
          const line = block.split('\n').find((l) => l.startsWith('data:'));
          if (!line) continue;
          let event;
          try {
            event = JSON.parse(line.slice(5).trim());
          } catch {
            continue;
          }
          if (event.type === 'delta') {
            reply += event.text;
            setMessages((m) => {
              const existing = m.find((x) => x.id === replyId);
              if (existing) {
                return m.map((x) => (x.id === replyId ? { ...x, content: x.content + event.text } : x));
              }
              return [...m, { id: replyId, role: 'assistant', content: event.text }];
            });
          } else if (event.type === 'done') {
            const finalReply = event.reply || reply;
            if (finalReply && finalReply !== reply) {
              setMessages((m) => [...m.filter((entry) => entry.id !== replyId), { id: replyId, role: 'assistant', content: finalReply }]);
            }
            reply = finalReply;
            if (voiceOnRef.current && reply) {
              speak(reply, { onError: () => setSpeechError('Audio is unavailable. The reply is shown above.') });
            }
          } else if (event.type === 'error') {
            throw Object.assign(new Error(event.error), { code: event.code });
          }
        }
      }

      // Keep the streamed text if the model sent no final payload.
      if (!reply) throw new Error('The model returned an empty reply.');
    } catch (err) {
      setMessages((m) => [
        ...m.filter((x) => x.id !== replyId),
        {
          id: `e${Date.now()}`,
          role: 'error',
          content:
            err.code === 'llm_not_configured'
              ? 'The receptionist is unavailable right now.'
              : err.code === 'rate_limited'
                ? 'Too many messages. Please wait a moment and try again.'
                : 'The receptionist could not reply. Please try again.',
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const recordingNotice = Boolean(agent?.recordsCalls);

  return (
    <>
      <button
        type="button"
        ref={launcher}
        onClick={() => open ? closeTalk() : openTalk()}
        aria-expanded={open}
        className="fixed bottom-6 right-6 z-[100] inline-flex items-center gap-2 rounded-full py-2 pl-2 pr-5 shadow-floating"
        style={{ background: '#1E1E22' }}
      >
        <span
          aria-hidden="true"
          className="size-5 shrink-0 rounded-full"
          style={{
            background: 'linear-gradient(135deg, var(--brand), #7C5CFF)',
          }}
        />
        <span className="text-sm font-medium text-white">{projectId ? `Try ${agent.persona || 'Mia'}` : 'Talk to us'}</span>
      </button>

      {inviteFor && <AgentInvitation projectId={inviteFor} active={open} onOpen={openTalk} />}
      {open ? (
        <section aria-label="Talk to the receptionist" onKeyDown={(event) => {
          if (event.key === 'Escape') closeTalk();
        }} className="public-talk-panel z-[100] flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-floating">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div className="min-w-0">
              <h2 tabIndex={-1} ref={panelTitle} className="truncate text-sm font-medium">{brand?.name || 'Assistant'}</h2>
              <p className="truncate text-micro text-muted-foreground">
                {agent?.persona || 'Receptionist'}
              </p>
              {recordingNotice && <p className="text-micro text-muted-foreground">Voice calls are recorded.</p>}
            </div>
            {greeting.control}
            <button
              type="button"
              onClick={closeTalk}
              aria-label="Close"
              className="size-8 shrink-0 rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="mx-auto size-4">
                <path d="M205.66,194.34a8,8 0,0 1-11.32 0L128,128l-66.34,66.34a8,8 0,0 1-11.32 -11.32L116.69,116.69,50.34,64.49a8,8 0,0 1,11.32 -11.32L128,116.69l63.51-63.52a8,8 0,0 1,11.32 11.32L139.31,116.69l66.35,66.35a8,8 0,0 1,0 11.3Z" />
              </svg>
            </button>
          </div>

          <div className="r-scroll flex-1 space-y-3 overflow-y-auto p-4" ref={transcript}>
            {messages.length === 0 ? (
              <p className="py-4 text-sm leading-relaxed text-muted-foreground">
                {agent?.greeting || 'Ask a question.'}
              </p>
            ) : null}
            {messages.map((m) => (
              <div key={m.id} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                <p role={m.role === 'error' ? 'status' : undefined}
                  className={
                    m.role === 'user'
                      ? 'max-w-[85%] rounded-2xl bg-foreground px-3 py-2 text-sm text-background'
                      : m.role === 'error'
                        ? 'max-w-[90%] rounded-2xl border border-border px-3 py-2 text-sm leading-relaxed text-destructive'
                        : 'max-w-[90%] rounded-2xl bg-secondary px-3 py-2 text-sm leading-relaxed text-foreground'
                  }
                >
                  {m.content}
                </p>
              </div>
            ))}
            {busy ? (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Spinner className="size-3.5" />
                <span className="text-micro">Thinking…</span>
              </div>
            ) : null}
          </div>

          <form onSubmit={send} className="border-t border-border p-3">
            {speechAvailable() ? (
              <label className="mb-2 flex items-center gap-2 text-micro text-muted-foreground">
                <input
                  type="checkbox"
                  checked={voiceOn}
                  onChange={(e) => {
                    voiceOnRef.current = e.target.checked;
                    setVoiceOn(e.target.checked);
                    setSpeechError('');
                    if (!e.target.checked) stopSpeaking();
                  }}
                  className="size-3.5 accent-[var(--brand)]"
                />
                Speak the replies
              </label>
            ) : null}
            <div className="flex gap-2">
              <input
                ref={inputRef}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Ask a question…"
                aria-label="Ask a question"
                maxLength={2000}
                disabled={busy}
                className="h-10 min-w-0 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none placeholder:text-faint focus:border-border-strong disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={busy || listening || !text.trim()}
                className="inline-flex h-10 shrink-0 items-center rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-foreground disabled:opacity-40"
              >
                Send
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {Recognition && <p className="w-full text-xs text-muted-foreground">Mia is an AI assistant. If you choose Use microphone, your browser’s speech service processes your audio. Review the text before sending or type instead.</p>}
              {Recognition && (
                <button type="button" aria-pressed={listening} disabled={busy} onClick={dictate} className="mt-2 inline-flex h-10 items-center rounded-lg border border-border px-3 text-sm hover:bg-secondary disabled:opacity-50">
                  {listening ? 'Finish dictation' : 'Use microphone'}
                </button>
              )}
              {messages.length > 0 && !busy && !listening && (
                <button type="button" onClick={() => {
                  stopSpeaking();
                  setMessages([]);
                  inputRef.current?.focus();
                }} className="mt-2 inline-flex h-10 items-center rounded-lg px-3 text-sm hover:bg-secondary">New conversation</button>
              )}
            </div>
            <p className="mt-2 text-micro text-muted-foreground" role="status">
              {speechError || (listening ? 'Listening. Review your words before sending.' : '')}
            </p>
          </form>
        </section>
      ) : null}
    </>
  );
}

export default function PublishedSite({ slug }) {
  const [data, setData] = useState(null);
  const [talkOpen, setTalkOpen] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = data?.site?.meta?.title || 'Irie AI';
    if (data?.site?.meta?.description) {
      const tag = document.querySelector('meta[name="description"]');
      if (tag) tag.setAttribute('content', data.site.meta.description);
    }
    // Paint the page behind the site with the template's own background.
    const bg = data?.site?.theme?.bg || null;
    document.body.style.backgroundColor = bg || '';
    return () => {
      document.body.style.backgroundColor = '';
    };
  }, [data]);

  useEffect(() => {
    let alive = true;
    api(`/api/sites/${slug}`)
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-muted-foreground">
        <Spinner />
      </div>
    );
  }

  if (error || (!data?.site && !data?.agent)) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center text-foreground">
        <h1 className="text-2xl font-semibold tracking-tight">This site is not live</h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          {error || 'The project may be a draft, or the link may have changed.'}
        </p>
        <a href="/" className="text-sm font-medium underline underline-offset-4">
          Go to Irie AI
        </a>
      </div>
    );
  }

  const site = data.site;
  const brand = site?.brand || { name: data.agent?.name || data.project?.name, phone: '', city: '' };

  // An agent-only project gets a simple call page — the product is the voice.
  if (!site) {
    return (
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-6 py-24 text-center">
          <p className="text-compact text-muted-foreground">AI receptionist</p>
          <h1 className="mt-4 text-balance text-[clamp(1.75rem,5vw,2.75rem)] font-semibold leading-[1.1] tracking-tight">
            {data.agent.name}
          </h1>
          <p className="mt-4 max-w-md text-body leading-relaxed text-muted-foreground">
            {data.agent.greeting}
          </p>
          {brand.phone ? (
            <a
              href={`tel:${String(brand.phone).replace(/[^\d+]/g, '')}`}
              className="mt-8 inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground"
            >
              Call {brand.phone}
            </a>
          ) : null}
          {data.agent.faqs?.length ? (
            <div className="mt-12 w-full space-y-3 text-left">
              {data.agent.faqs.map((f) => (
                <div key={f.q} className="rounded-xl border border-border bg-card p-4">
                  <p className="text-sm font-medium">{f.q}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
                </div>
              ))}
            </div>
          ) : null}
        </main>
        <TalkWidget
          agent={data.agent}
          brand={brand}
          slug={data.project?.slug}
          open={talkOpen}
          setOpen={setTalkOpen}
          inviteFor={data.project?.id}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: site.theme?.bg || '#fff' }}>
      <SiteRenderer site={site} brand={brand} />
      {data.voice && <PublishedVoice slug={slug} />}
      {data.agent ? (
        <>
          <TalkWidget
            agent={data.agent}
            brand={brand}
            slug={data.project?.slug}
            open={talkOpen}
            setOpen={setTalkOpen}
            inviteFor={data.project?.id}
          />
        </>
      ) : null}
    </div>
  );
}

function PublishedVoice({ slug }) {
  const [settings, setSettings] = useState(null);
  const [open, setOpen] = useState(false);
  const endpoint = `/api/sites/${encodeURIComponent(slug)}/mia`;
  useEffect(() => {
    let active = true;
    api(endpoint).then(value => { if (active) setSettings(value); }).catch(() => {});
    return () => { active = false; };
  }, [endpoint]);
  return settings && <MiaCallPanel endpoint={endpoint} businessName={settings.businessName}
    settings={settings} open={open} setOpen={setOpen} />;
}
