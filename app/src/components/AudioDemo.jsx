import React, { useEffect, useRef, useState } from 'react';

const BARS = [6, 11, 17, 9, 22, 14, 7, 19, 24, 12, 8, 16, 21, 10, 6, 14, 23, 18, 9, 13, 20, 11, 7, 16, 12, 18, 8, 14];

const fmt = (s) => {
  if (!s || !Number.isFinite(s)) return '0:10';
  const m = Math.floor(s / 60);
  const sec = Math.round(s % 60);
  return `${m}:${String(sec).padStart(2, '0')}`;
};

// A recorded demo call, played in place. The waveform is the progress bar:
// bars before the playhead are dark, the rest are light.
export default function AudioDemo({ item, onUse, useLabel = 'Use this agent' }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return undefined;
    const onTime = () => setProgress(audio.duration ? audio.currentTime / audio.duration : 0);
    const onEnd = () => {
      setPlaying(false);
      setProgress(0);
    };
    const onMeta = () => setDuration(audio.duration || 0);
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('ended', onEnd);
    audio.addEventListener('loadedmetadata', onMeta);
    return () => {
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('ended', onEnd);
      audio.removeEventListener('loadedmetadata', onMeta);
    };
  }, []);

  const toggle = async () => {
    const audio = audioRef.current;
    if (!audio || !item.audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
      return;
    }
    try {
      await audio.play();
      setPlaying(true);
    } catch {
      setPlaying(false);
    }
  };

  const initial = (item.business || 'Irie').trim().charAt(0);

  return (
    <article className="au-tile">
      <div className="au-top">
        <span className="au-avatar" aria-hidden="true">
          {initial}
        </span>
        <div className="min-w-0">
          <p className="au-biz">{item.business}</p>
          <p className="au-job">{item.job}</p>
        </div>
        <span className="au-tag">{item.tag}</span>
      </div>

      {item.audio ? (
        <>
          <button type="button" className="au-play" onClick={toggle} aria-pressed={playing}>
            <span className="au-play-icon" aria-hidden="true">
              {playing ? (
                <svg width="10" height="10" viewBox="0 0 256 256" fill="currentColor">
                  <rect x="72" y="48" width="40" height="160" rx="8" />
                  <rect x="144" y="48" width="40" height="160" rx="8" />
                </svg>
              ) : (
                <svg width="10" height="10" viewBox="0 0 256 256" fill="currentColor">
                  <path d="M232,128a8,8,0,0,1-3.1,6.3l-136,88A8,8,0,0,1,80,216V40a8,8,0,0,1,12.9-6.3l136,88A8,8,0,0,1,232,128Z" />
                </svg>
              )}
            </span>
            {playing ? 'Playing the demo' : 'Hear a demo call'}
            <span className="au-time">{playing ? '' : fmt(duration)}</span>
          </button>
          <div className="au-wave" aria-hidden="true">
            {BARS.map((h, i) => (
              <i
                key={i}
                style={{ height: `${h}px`, opacity: i / BARS.length <= progress ? 1 : 0.22 }}
              />
            ))}
          </div>
          <audio ref={audioRef} src={item.audio} preload="none" />
        </>
      ) : (
        <p className="au-soon">A recorded call for this line is not published yet.</p>
      )}

      <div className="au-foot">
        <span className="au-template">{item.title}</span>
        {onUse ? (
          <button type="button" className="sc-use" onClick={() => onUse(item)}>
            {useLabel}
          </button>
        ) : null}
      </div>
    </article>
  );
}