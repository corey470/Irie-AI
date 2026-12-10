import React, { useCallback, useEffect, useRef, useState } from 'react';

// The agent's invitation.
//
// The source video looped a prompt every five seconds. That is an unvalidated
// setting, so this one is deliberately restrained:
//
//   - off until the business turns it on, and the facts have been reviewed
//   - the first invitation waits, instead of appearing over the hero
//   - a dismissal is remembered for the session, and the invitation never
//     comes back
//   - it never interrupts while the visitor is already talking
//   - the phone number and the booking link are always there, so a visitor
//     can reach the business without using the agent at all
//
// The invitation is text. The conversation is the visitor's choice to start.

export default function AgentInvitation({ projectId, active, onOpen }) {
  const [state, setState] = useState(null);
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const timers = useRef([]);
  const started = useRef(false);

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  const schedule = useCallback(
    (config) => {
      clearTimers();
      if (started.current || !config?.enabled || config.dismissed) return;

      const { firstDelayMs = 20_000, maxPrompts = 3 } = config.schedule || {};
      const shown = config.promptsShown || 0;
      if (shown >= maxPrompts) return;

      // Give the visitor time to look around before offering to help.
      timers.current.push(
        setTimeout(() => {
          setVisible(true);
          fetch(`/api/projects/${projectId}/invitation/shown`, {
            method: 'POST',
            credentials: 'same-origin',
          }).catch(() => {});
        }, firstDelayMs)
      );
    },
    [projectId]
  );

  useEffect(() => {
    if (!active) return;
    started.current = true;
    setVisible(false);
    clearTimers();
  }, [active]);

  useEffect(() => {
    let alive = true;
    fetch(`/api/projects/${projectId}/invitation`, { credentials: 'same-origin' })
      .then((r) => r.json())
      .then((config) => {
        if (!alive) return;
        setState(config);
        setDismissed(Boolean(config.dismissed));
        schedule(config);
      })
      .catch(() => {});
    return () => {
      alive = false;
      clearTimers();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  const dismiss = async () => {
    setVisible(false);
    setDismissed(true);
    clearTimers();
    try {
      await fetch(`/api/projects/${projectId}/agent/dismiss`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: '{}',
      });
    } catch {
      /* the invitation stays hidden either way */
    }
  };

  if (!state || active || state.blocked || dismissed || !state.enabled) return null;

  const outcomeLine =
    state.outcome === 'call'
      ? 'Would you like the number?'
      : state.outcome === 'message'
        ? 'Can I take a message?'
        : 'Would you like to book an appointment?';

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[80] flex justify-end px-4 pb-4 sm:pr-6">
      {visible ? (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-auto relative w-full max-w-sm rounded-2xl p-4 shadow-floating sm:w-auto sm:max-w-xs"
          style={{ background: '#F5F1E8', color: '#56514B' }}
        >
          <span
            aria-hidden="true"
            className="absolute -bottom-1.5 right-8 size-3 rotate-45"
            style={{ background: '#F5F1E8' }}
          />
          <div className="flex items-start gap-3">
            <span
              className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
              style={{ background: 'var(--brand)', color: '#062a31' }}
              aria-hidden="true"
            >
              {String(state.name || 'A').charAt(0)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground">
                Hey, this is {state.name}.
              </p>
              <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{outcomeLine}</p>
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setVisible(false);
                    onOpen?.();
                  }}
                  className="inline-flex h-8 items-center rounded-lg bg-[#1E1E22] px-3 text-sm font-medium text-white"
                >
                  Talk
                </button>
                {state.alternatives?.book ? (
                  <a
                    href={state.alternatives.book}
                    className="inline-flex h-8 items-center rounded-lg border border-[#56514B40] px-3 text-sm text-[#56514B] transition-colors hover:border-[#56514B]"
                  >
                    Book instead
                  </a>
                ) : null}
                {state.alternatives?.phone ? (
                  <a
                    href={`tel:${String(state.alternatives.phone).replace(/[^\d+]/g, '')}`}
                    className="inline-flex h-8 items-center rounded-lg px-2 text-sm text-[#56514B] transition-colors hover:text-[#1E1E22]"
                  >
                    Call instead
                  </a>
                ) : null}
                <button
                  type="button"
                  onClick={dismiss}
                  aria-label="Do not show this again"
                  className="ml-auto inline-flex size-8 items-center justify-center rounded-lg text-[#56514B] transition-colors hover:bg-[#56514B10]"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="size-4">
                    <path d="M205.66,194.34a8,8 0,0 1,-11.32 0L128,128l-66.34,66.34a8,8 0,0 1,-11.32 -11.32L116.69,116.69,50.34,50.34a8,8 0,0 1,11.32 -11.32L128,116.69l66.34,-66.35a8,8 0,0 1,11.32 11.32L139.31,116.69l66.35,66.35a8,8 0,0 1,0 11.3Z" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
