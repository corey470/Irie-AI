'use client';
import React, { useEffect, useRef, useState } from 'react';
import './teach-conversation.css';

// The browser handles audio. Only the reviewed text is submitted to the operator.
export default function TeachConversation({ business, questions, agent, submit, busy, limit }) {
  const [answers, setAnswers] = useState(() => questions.map(() => ''));
  const [index, setIndex] = useState(0);
  const [review, setReview] = useState(false);
  const [error, setError] = useState('');
  const [listening, setListening] = useState(false);
  const [audio, setAudio] = useState({ speak: false, mic: false });
  const recognition = useRef(null);
  const talking = useRef(false);
  const completed = answers.filter(a => a.trim()).length;
  useEffect(() => {
    setAudio({ speak: !!window.speechSynthesis, mic: !!(window.SpeechRecognition || window.webkitSpeechRecognition) });
    return () => {
      const active = recognition.current;
      recognition.current = null;
      active?.abort();
      if (talking.current) window.speechSynthesis?.cancel();
    };
  }, []);
  function replace(value) {
    setAnswers(previous => previous.map((answer, i) => i === index ? value : answer));
  }
  function navigate(i) {
    window.speechSynthesis?.cancel();
    setError('');
    setIndex(i);
    setReview(i === questions.length);
  }
  function ask() {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(questions[index]);
    talking.current = true;
    utterance.onend = utterance.onerror = () => { talking.current = false; };
    window.speechSynthesis.speak(utterance);
  }
  function dictate() {
    if (recognition.current) {
      recognition.current.stop();
      return;
    }
    const mic = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
    window.speechSynthesis?.cancel();
    setError('');
    recognition.current = mic;
    mic.lang = navigator.language || 'en-US';
    mic.continuous = true;
    mic.interimResults = false;
    mic.onresult = event => {
      if (recognition.current !== mic) return;
      for (let n = event.resultIndex; n < event.results.length; n++) {
        if (!event.results[n].isFinal) continue;
        const words = event.results[n][0].transcript.trim();
        setAnswers(previous => previous.map((a, i) => i === index ? [a, words].filter(Boolean).join(' ') : a));
      }
    };
    mic.onend = () => {
      if (recognition.current === mic) {
        recognition.current = null;
        setListening(false);
      }
    };
    mic.onerror = () => {
      if (recognition.current !== mic) return;
      setError('Couldn’t hear that. Check microphone access or type your answer.');
      mic.onend();
    };
    try { setListening(true); mic.start(); } catch { mic.onerror(); }
  }
  return <section className="owner-teach" aria-label={'Teach ' + agent}>
    <small>{business} · {completed} of {questions.length} answered</small>
    {review ? <>
      <h2>Is this what you meant?</h2>
      {questions.map((question, i) => <div className="lesson-recap" key={i}>
        <b>{question}</b>
        <p>{answers[i].trim() || 'Skipped'}</p>
        <button type="button" disabled={busy} onClick={() => navigate(i)}>Edit answer {i + 1}</button>
      </div>)}
      <p>Your operator will check these answers before {agent} uses them.</p>
      <button className="lesson-primary" type="button" disabled={busy || !completed}
        onClick={() => submit(answers.map(a=>a.trim()))}>{busy ? 'Sending…' : 'Send for review'}</button>
    </> : <>
      <h2 aria-live="polite">{questions[index]}</h2>
      <div className="lesson-row">
        {audio.speak && <button type="button" disabled={listening} onClick={ask}>Hear the question</button>}
        {audio.mic && <button type="button" className="lesson-primary" aria-pressed={listening} onClick={dictate}>
          {listening ? 'Stop listening' : 'Speak your answer'}</button>}
      </div>
      <small>{audio.mic ? 'Your browser may process speech online. Stop and check the text before moving on.' :
        'Type here or tap the microphone on your keyboard to dictate.'} Leave out private customer details.</small>
      <label>Your answer
        <textarea disabled={listening} rows={5} maxLength={limit} value={answers[index]}
          onChange={event=>replace(event.target.value)} placeholder="Tell me what usually happens, and when it’s different." />
      </label>
      {error && <p role="alert">{error}</p>}
      {answers[index].length > limit && <p role="alert">Shorten the answer to {limit} characters. You can edit it above.</p>}
      <div className="lesson-row">
        {!!index && <button type="button" disabled={listening} onClick={()=>navigate(index-1)}>Back</button>}
        <button type="button" className="lesson-primary" disabled={listening || answers[index].length > limit}
          onClick={()=>navigate(index+1)}>{index===questions.length-1 ? 'Review answers' : answers[index].trim()?'Next question':'Skip for now'}</button>
      </div>
    </>}
  </section>;
}
