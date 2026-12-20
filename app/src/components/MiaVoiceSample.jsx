import React from 'react';

export default function MiaVoiceSample({ sample, label }) {
  return (
    <div className="mia-voice-sample">
      <audio controls preload="none" src={sample.audio} aria-label={label} />
      <details>
        <summary>Transcript</summary>
        <p>{sample.text}</p>
      </details>
    </div>
  );
}
