import React, { useEffect, useRef, useState } from 'react';
import { Link } from '../lib/router.jsx';

// A template tile: the poster is a real screenshot of the template, and
// the loop is the same site moving. The video is only fetched once the
// pointer actually arrives (or the tile is focused), so the first paint
// stays light.
export default function ShowcaseTile({
  item,
  to,
  onUse,
  useLabel = 'Use template',
  className = '',
}) {
  const videoRef = useRef(null);
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !armed) return;
    video.play().catch(() => {
      /* the poster stays; autoplay may be blocked */
    });
    return () => {
      video.pause();
    };
  }, [armed]);

  const arm = () => setArmed(true);

  const media = (
    <>
      <img
        className="sc-poster"
        src={item.poster}
        alt={`${item.title} template preview`}
        width="960"
        height="616"
        loading="lazy"
        decoding="async"
        draggable="false"
      />
      {armed && item.loop ? (
        <video
          ref={videoRef}
          className="sc-loop"
          src={item.loop}
          poster={item.poster}
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
        />
      ) : null}
      <span className="sc-open">
        <svg width="12" height="12" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">
          <path d="M204,64V168a12,12,0,0,1-24,0V93L72.49,200.49a12,12,0,0,1-17-17L163,76H88a12,12,0,0,1,0-24H192A12,12,0,0,1,204,64Z" />
        </svg>
        Open demo
      </span>
    </>
  );

  return (
    <article
      className={`sc-tile ${className}`}
      onPointerEnter={arm}
      onFocus={arm}
    >
      {to ? (
        <Link to={to} className="sc-media" aria-label={`${item.title} — open the live demo`}>
          {media}
        </Link>
      ) : (
        <div className="sc-media">{media}</div>
      )}
      <div className="sc-meta">
        <div className="min-w-0">
          <p className="sc-title">{item.title}</p>
          <p className="sc-sub">
            {item.kind === 'talking' ? 'Talking website' : 'Website'}
            <span aria-hidden="true"> · </span>
            {item.templateLabel || item.templateId}
          </p>
        </div>
        {onUse ? (
          <button type="button" className="sc-use" onClick={() => onUse(item)}>
            {useLabel}
          </button>
        ) : null}
      </div>
    </article>
  );
}
