import React, { useEffect, useRef, useState } from 'react';

const FILM = '/showcase/tonys-clinic-film';
const PHONE = '(max-width: 44rem)';

export default function DentalHeroFilm({ suspended }) {
  const frame = useRef(null);
  const player = useRef(null);
  const [source, setSource] = useState(null);
  const [inView, setInView] = useState(false);
  const [visited, setVisited] = useState(false);
  const [pageVisible, setPageVisible] = useState(() => !document.hidden);
  const [pausedByVisitor, setPausedByVisitor] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [readySource, setReadySource] = useState(null);
  const [failedSource, setFailedSource] = useState(null);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const phone = window.matchMedia(PHONE);
    const connection = navigator.connection;
    const updateSource = () => {
      setSource(reduced.matches || connection?.saveData ? null : `${FILM}${phone.matches ? '-mobile' : ''}.mp4`);
    };
    const updateVisibility = () => setPageVisible(!document.hidden);
    updateSource();
    reduced.addEventListener('change', updateSource);
    phone.addEventListener('change', updateSource);
    connection?.addEventListener?.('change', updateSource);
    document.addEventListener('visibilitychange', updateVisibility);
    return () => {
      reduced.removeEventListener('change', updateSource);
      phone.removeEventListener('change', updateSource);
      connection?.removeEventListener?.('change', updateSource);
      document.removeEventListener('visibilitychange', updateVisibility);
    };
  }, []);

  useEffect(() => {
    if (!source || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      const visible = entry.isIntersecting && entry.intersectionRatio >= 0.18;
      setInView(visible);
      if (visible) setVisited(true);
    }, { threshold: 0.18 });
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, [source]);

  const renderPlayer = Boolean(source && visited && failedSource !== source);
  const canPlay = inView && pageVisible && !suspended;

  useEffect(() => {
    const video = player.current;
    if (!video) return;
    if (canPlay && !pausedByVisitor) {
      // If autoplay is blocked, the still and the Play button remain available.
      video.play().catch(() => {});
    } else {
      video.pause();
    }
    return () => video.pause();
  }, [source, renderPlayer, canPlay, pausedByVisitor]);

  function togglePlayback() {
    const video = player.current;
    if (!video || !canPlay) return;
    if (video.paused) {
      setPausedByVisitor(false);
      video.play().catch(() => {});
    } else {
      setPausedByVisitor(true);
      video.pause();
    }
  }

  return (
    <figure className="dental-photo" ref={frame}>
      <picture>
        <source media={PHONE} srcSet={`${FILM}-mobile-poster.webp`} />
        <img src={`${FILM}-poster.webp`} alt="A teal dental chair in a sunlit treatment room" width="1440" height="810" fetchPriority="high" />
      </picture>
      {renderPlayer && (
        <>
          <video
            className="dental-film"
            data-ready={readySource === source}
            key={source}
            ref={player}
            src={source}
            poster={source.replace('.mp4', '-poster.webp')}
            muted
            loop
            playsInline
            preload="none"
            aria-hidden="true"
            onPlaying={() => {
              setReadySource(source);
              setPlaying(true);
            }}
            onPause={() => setPlaying(false)}
            onError={() => {
              setPlaying(false);
              setFailedSource(source);
            }}
          />
          <button className="dental-film-toggle" type="button" disabled={suspended} onClick={togglePlayback}>
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {playing ? <path d="M7 4.5v11m6-11v11" /> : <path d="m7 4.5 8 5.5-8 5.5z" />}
            </svg>
            {playing ? 'Pause film' : 'Play film'}
          </button>
        </>
      )}
    </figure>
  );
}
