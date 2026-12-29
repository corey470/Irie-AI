'use client';
import React, { useState } from 'react';
import {interviewTurn} from '../../shared/mia/flows.js';
import {useMiaSession} from './useMiaSession.js';
import './teach-conversation.css';

// The browser handles audio. Only the reviewed text is submitted to the operator.
export default function TeachConversation({ business, questions, agent, submit, busy, limit }) {
  const [answers, setAnswers] = useState(() => questions.map(() => ''));
  const [index, setIndex] = useState(0);
  const [review, setReview] = useState(false);
  const [guided,setGuided]=useState(false);
  const completed=answers.filter(a=>a.trim()).length;
  const {engine,audio,idle,phase,partial,message}=useMiaSession(interviewTurn,(words,result)=>{
    if(result.dictated){
      replace([answers[index].trim(),words].filter(Boolean).join(' '));
    }else{
      setAnswers(result.context.answers);
      setIndex(result.context.index);
      setReview(result.context.index===questions.length);
      if(result.done)setGuided(false);
    }
  });
  function replace(value){
    setAnswers(previous=>previous.map((answer,i)=>i===index?value:answer));
  }
  function navigate(i){
    engine.current.reset();
    setGuided(false);
    setIndex(i);
    setReview(i===questions.length);
  }
  function begin(mode){
    setGuided(mode==='guided');
    engine.current.start({mode,prompt:questions[index],initial:{index,questions,answers,limit}});
  }
  const status={speaking:'Mia is speaking',listening:'Listening…',finishing:'Finishing your answer…',
    thinking:'Preparing a reply…',paused:'Paused. Tap to continue.',complete:'Ready for review.'}[phase];
  return <section className="owner-teach" aria-label={'Teach ' + agent}>
    <small>{business} · {completed} of {questions.length} answered</small>
    {!idle && <div className="lesson-row">
      <button type="button" onClick={()=>engine.current.pause()}>Pause</button>
      {phase==='listening' && <button className="lesson-primary" type="button" onClick={()=>engine.current.finish()}>Finish answer</button>}
    </div>}
    {status && <small role="status">{status}</small>}
    {!idle && !review && index>0 && <details><summary>Last answer</summary>
      <p>{answers[index-1]}</p>
    </details>}
    {message && <p role="alert">{message}</p>}
    {review ? <>
      <h2>Is this what you meant?</h2>
      {questions.map((question, i) => <div className="lesson-recap" key={i}>
        <b>{question}</b>
        <p>{answers[i].trim() || 'Skipped'}</p>
        <button type="button" disabled={busy || !idle} onClick={() => navigate(i)}>Edit answer {i + 1}</button>
      </div>)}
      <p>Your operator will check these answers before {agent} uses them.</p>
      <button className="lesson-primary" type="button" disabled={busy || !idle || !completed || answers.some(a=>a.length>limit)}
        onClick={() => submit(answers.map(a=>a.trim()))}>{busy ? 'Sending…' : 'Send for review'}</button>
    </> : <>
      <h2 aria-live="polite">{questions[index]}</h2>
      {idle && <div className="lesson-row">
        {audio.voice && audio.mic && <button type="button" className="lesson-primary" onClick={()=>begin('guided')}>
          {guided?'Resume interview':'Start hands-free interview'}</button>}
        {audio.voice && <button type="button" onClick={()=>begin('read')}>Hear the question</button>}
        {audio.mic && <button type="button" onClick={()=>begin('dictate')}>Speak your answer</button>}
      </div>}
      <small>{audio.mic ? 'Your browser may process speech online. In hands-free mode, answer after Mia finishes. Pause for a couple of seconds to continue, or say “Repeat the question,” “Go back,” “Skip this question,” or “Stop listening.” You’ll review everything before sending.' :
        'Type here or tap the microphone on your keyboard to dictate.'} Leave out private customer details.</small>
      <label>Your answer
        <textarea disabled={!idle} rows={5} maxLength={limit} value={[answers[index],partial].filter(Boolean).join(' ')}
          onChange={event=>replace(event.target.value)} placeholder="Tell me what usually happens, and when it’s different." />
      </label>
      {answers[index].length > limit && <p role="alert">Shorten the answer to {limit} characters. You can edit it above.</p>}
      <div className="lesson-row">
        {!!index && <button type="button" disabled={!idle} onClick={()=>navigate(index-1)}>Back</button>}
        <button type="button" className="lesson-primary" disabled={!idle || answers[index].length > limit}
          onClick={()=>navigate(index+1)}>{index===questions.length-1 ? 'Review answers' : answers[index].trim()?'Next question':'Skip for now'}</button>
      </div>
    </>}
  </section>;
}
