import React, { useEffect, useRef, useState } from 'react';

// The build, in one take.
//
// The homepage is a tour of the product, so the page itself should feel
// like the product: one pinned scene that moves as you scroll, rather than
// a stack of sections that fade in. Three beats — the brief, the build,
// the handover — share one stage and one continuous camera move.
//
// Native on purpose: one passive scroll listener, one rect read per frame,
// transform and opacity only. No GSAP, no Lenis, no layout work in the tick.
// It downgrades to a normal three-step section under reduced motion.

const CHAPTERS = [
  {
    n: '01',
    label: 'The brief',
    title: 'It starts with a sentence',
    body: 'No form, no wizard. Say what the business is and Irie writes the brief: the services, the hours, the tone, the words on the page.',
  },
  {
    n: '02',
    label: 'The build',
    title: 'The site writes itself',
    body: 'A finished one-page site on a template you choose — real copy from the real details, every section in place, editable line by line.',
  },
  {
    n: '03',
    label: 'The handover',
    title: 'And it answers the phone',
    body: 'Attach the receptionist and the site can talk: it books, it answers, and it hands the customer to you with the details already written down.',
  },
];

const BOUNDS = [
  [-0.06, 0.32],
  [0.28, 0.66],
  [0.62, 1.06],
];

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (p, a, b) => clamp((p - a) / (b - a), 0, 1);
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

export default function ScrollFilm() {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const cardRef = useRef(null);
  const talkRef = useRef(null);
  const publishRef = useRef(null);
  const copyRefs = useRef([]);
  const ghostRefs = useRef([]);
  const cueRef = useRef(null);
  const railRef = useRef(null);
  const [reduced, setReduced] = useState(false);
  const [chapter, setChapter] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const on = (e) => setReduced(e.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  useEffect(() => {
    if (reduced) return undefined;
    let raf = 0;
    let last = -1;

    const tick = () => {
      raf = 0;
      const section = sectionRef.current;
      const stage = stageRef.current;
      if (!section || !stage) return;

      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const span = Math.max(1, rect.height - vh);
      const p = clamp(-rect.top / span, 0, 1);
      if (Math.abs(p - last) < 0.0006) return;
      last = p;

      stage.style.setProperty('--p', p.toFixed(4));

      const card = cardRef.current;
      if (card) {
        const y = 6.5 * (1 - p) - 2 * p;
        const scale = 0.94 + 0.06 * ease(clamp(p / 0.72, 0, 1));
        const rot = -1.2 + 2.4 * p;
        card.style.transform = `translate3d(0, ${y.toFixed(3)}vh, 0) scale(${scale.toFixed(4)}) rotate(${rot.toFixed(3)}deg)`;
      }

      const t = smooth(p, 0.3, 0.52);
      if (talkRef.current) {
        talkRef.current.style.opacity = t.toFixed(3);
        talkRef.current.style.transform = `translate3d(0, ${(24 * (1 - t)).toFixed(1)}px, 0)`;
      }

      const q = smooth(p, 0.62, 0.8);
      if (publishRef.current) {
        publishRef.current.style.opacity = q.toFixed(3);
        publishRef.current.style.transform = `translate3d(0, ${(16 * (1 - q)).toFixed(1)}px, 0)`;
      }

      copyRefs.current.forEach((node, k) => {
        if (!node) return;
        const [a, b] = BOUNDS[k];
        const arriving = k === 0 ? 1 : smooth(p, a, a + 0.05);
        const leaving = k < BOUNDS.length - 1 ? 1 - smooth(p, b - 0.05, b) : 1;
        const alpha = Math.min(arriving, leaving);
        node.style.opacity = alpha.toFixed(3);
        node.style.transform = `translate3d(0, ${(12 * (1 - alpha)).toFixed(1)}px, 0)`;
        node.style.visibility = alpha < 0.01 ? 'hidden' : 'visible';
      });

      ghostRefs.current.forEach((g, k) => {
        if (g) g.style.transform = `translate3d(0, ${(p * 48 - k * 8).toFixed(1)}px, 0)`;
      });

      if (railRef.current) railRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
      if (cueRef.current) cueRef.current.style.opacity = (1 - smooth(p, 0.02, 0.08)).toFixed(3);

      const idx = p < 0.3 ? 0 : p < 0.64 ? 1 : 2;
      setChapter((c) => (c === idx ? c : idx));
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    tick();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [reduced]);

  if (reduced) {
    return (
      <section className="film film-static" aria-labelledby="film-title">
        <div className="film-inner">
          <p className="film-kicker">The build, in one take</p>
          <h2 id="film-title" className="film-title-static">
            Three beats, one workspace
          </h2>
          <div className="film-steps">
            {CHAPTERS.map((c) => (
              <div key={c.n} className="film-step">
                <span className="film-step-n">{c.n}</span>
                <h3>{c.title}</h3>
                <p>{c.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section ref={sectionRef} className="film" aria-labelledby="film-title">
      <div ref={stageRef} className="film-stage" data-chapter={chapter}>
        <div className="film-head">
          <p className="film-kicker">
            <span className="film-dot" aria-hidden="true" />
            The build, in one take
          </p>
          <p className="film-count">
            <span>{CHAPTERS[chapter].n}</span> / 03
          </p>
        </div>

        <div className="film-body">
          <div className="film-copy">
            <h2 id="film-title" className="sr-only">
              How an Irie build works
            </h2>
            {CHAPTERS.map((c, i) => (
              <div
                key={c.n}
                className="film-beat"
                ref={(node) => {
                  copyRefs.current[i] = node;
                }}
                aria-hidden={i !== chapter}
              >
                <p className="film-beat-label">
                  <span>{c.n}</span>
                  {c.label}
                </p>
                <h3 className="film-beat-title">{c.title}</h3>
                <p className="film-beat-body">{c.body}</p>
              </div>
            ))}
          </div>

          <div className="film-visual" aria-hidden="true">
            <span className="film-ghost" data-i="0" ref={(n) => { ghostRefs.current[0] = n; }}>
              01
            </span>
            <span className="film-ghost" data-i="1" ref={(n) => { ghostRefs.current[1] = n; }}>
              02
            </span>
            <span className="film-ghost" data-i="2" ref={(n) => { ghostRefs.current[2] = n; }}>
              03
            </span>

            <div className="film-browser" ref={cardRef}>
              <div className="film-browser-bar">
                <span className="film-dots">
                  <i />
                  <i />
                  <i />
                </span>
                <span className="film-url">tonys-dental.com</span>
                <span className="film-live">
                  <i />
                  Live
                </span>
              </div>
              <img
                src="/showcase/tonys-dental-preview.webp"
                alt=""
                width="960"
                height="616"
                draggable="false"
              />
            </div>

            <div className="film-talk" ref={talkRef}>
              <div className="film-talk-head">
                <span className="film-avatar">TD</span>
                <div>
                  <p className="film-talk-name">Tony&apos;s Dental</p>
                  <p className="film-talk-state">
                    <i />
                    Answering
                  </p>
                </div>
                <div className="film-wave" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                </div>
              </div>
              <p className="film-talk-line">
                &ldquo;Thanks for calling — I can book you in Thursday at 9. Shall I hold it?&rdquo;
              </p>
            </div>

            <div className="film-publish" ref={publishRef}>
              <span className="film-published">
                <i />
                Published
              </span>
              <span className="film-publish-url">tonys-dental.irie.site</span>
            </div>
          </div>
        </div>

        <div className="film-caption" aria-hidden="true">
          <span className="film-caption-n">{CHAPTERS[chapter].n}</span>
          <span className="film-caption-label">{CHAPTERS[chapter].label}</span>
          <span className="film-caption-title">{CHAPTERS[chapter].title}</span>
        </div>

        <div className="film-foot">
          <span
            className="film-cue"
            ref={cueRef}
          >
            Scroll to build
            <svg width="12" height="12" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">
              <path d="M216,128a88,88,0,1,1-88-88A88.1,88.1,0,0,1,216,128ZM40,128a72,72,0,1,0,72-72A72.08,72.08,0,0,0,40,128Zm88,40a8,8,0,0,1-8-8V102.63L101.66,120.9a8,8,0,0,1-11.32-11.32l32-32a8,8,0,0,1,11.32,0l32,32A8,8,0,0,1,154.34,120.9L136,102.63V160A8,8,0,0,1,128,168Z" />
            </svg>
          </span>
          <div className="film-rail" aria-hidden="true">
            <i ref={railRef} />
          </div>
          <span className="film-foot-note">Three steps, one project</span>
        </div>
      </div>
    </section>
  );
}
