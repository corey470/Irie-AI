// Speaking the receptionist's replies in the browser.
//
// This uses the Web Speech API, which Chrome, Safari and Edge all support. It
// needs no key and no server, so the talking site works the moment it is
// published. If the browser cannot speak, the reply is still shown as text —
// nothing is lost, and nothing is faked.

const VOICE_HINTS = {
  brynne: ['samantha', 'zira', 'victoria', 'female'],
  marcus: ['alex', 'daniel', 'fred', 'male'],
  june: ['samantha', 'zira', 'female'],
  sol: ['daniel', 'alex', 'male'],
  ada: ['samantha', 'zira', 'google'],
};

export const speechAvailable = () =>
  typeof window !== 'undefined' &&
  'speechSynthesis' in window &&
  typeof window.SpeechSynthesisUtterance !== 'undefined';

/** Pick the closest installed voice for the agent's voice setting. */
function pickVoice(voiceId) {
  const voices = window.speechSynthesis.getVoices?.() || [];
  if (!voices.length) return null;
  const hints = VOICE_HINTS[voiceId];
  if (hints) {
    const match = voices.find((v) => hints.some((h) => v.name?.toLowerCase().includes(h)));
    if (match) return match;
  }
  return voices.find((v) => v.lang?.startsWith('en')) || voices[0] || null;
}

/**
 * Speak some text.
 *
 * Returns a stop function. On error, the caller shows the text instead.
 */
export function speak(text, { voiceId, onEnd, onError } = {}) {
  if (!speechAvailable()) {
    onError?.(new Error('This browser cannot speak.'));
    return () => {};
  }
  const synth = window.speechSynthesis;
  synth.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  const voice = pickVoice(voiceId);
  if (voice) utterance.voice = voice;
  utterance.rate = 1;
  utterance.pitch = 1;
  utterance.onend = () => onEnd?.();
  utterance.onerror = (e) => {
    // A cancel is not a failure worth reporting.
    if (e.error === 'canceled' || e.error === 'interrupted') return;
    onError?.(new Error(e.error || 'Speech failed.'));
  };

  synth.speak(utterance);
  return () => synth.cancel();
}

export function stopSpeaking() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

/**
 * Speak a line using the server's voice, when one is connected.
 *
 * Returns the object URL of the audio so it can be revoked, or null when
 * there is no server voice or the request failed — in which case the caller
 * falls back to the browser.
 */
export async function speakViaServer(text, { voice } = {}) {
  const res = await fetch('/api/tts/speak', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text, voice }),
  });
  if (!res.ok) return null;
  const blob = await res.blob();
  if (!blob.size) return null;
  return URL.createObjectURL(blob);
}

/** Play an audio URL, resolving when it finishes. */
export function playAudio(url) {
  return new Promise((resolve, reject) => {
    const audio = new Audio(url);
    audio.onended = () => resolve();
    audio.onerror = () => reject(new Error('The audio could not be played.'));
    audio.play().catch(reject);
  });
}
