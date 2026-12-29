import React,{useState} from 'react';
import {readReplies,maxBatch,maxReplies,formatReplies} from '../../shared/miaApproved.js';
import {businessTurn} from '../../shared/mia/flows.js';
import {useMiaSession} from './useMiaSession.js';
import {recordedAnswer} from '../../shared/miaReplyLibrary.js';

export function ReplyBatch({data,onSave,onCancel}){
  const [raw,setRaw]=useState('');
  const [rows,setRows]=useState(null);
  const [error,setError]=useState('');
  const [approve,setApprove]=useState(false);
  function inspect(){
    try{
      const parsed=readReplies(raw);
      if(data.replies.length+parsed.length>maxReplies) throw Error('There is room for '+(maxReplies-data.replies.length)+' more replies.');
      setRows(parsed);
      setError('');
    }catch(e){setError(e.message)}
  }
  return <section className="mia-training">
    <h4>Teach Mia several answers</h4>
    {rows ? <>
      <p>These words will be visible to visitors. Check each answer, exception and date. Remove private details.</p>
      {rows.map((row,i)=><div className="mia-inbox-row" key={i}>
        <strong>{row.question}</strong>
        {row.aliases.map((q,k)=><small key={k}>{q}</small>)}
        <span>{row.text}</span>
      </div>)}
      <button type="button" onClick={()=>{setRows(null);setApprove(false)}}>Edit wording</button>
      <label><input type="checkbox" checked={approve} onChange={e=>setApprove(e.target.checked)}/> I approve all {rows.length} replies for {data.live?'everyone with this link':'visitors'}.</label>
      <button type="button" className="agent-save" disabled={!approve} onClick={()=>onSave(rows)}>Approve {rows.length} replies</button>
    </> : <>
      <p>Paste up to {maxBatch} new public replies. Start a question with ### and each alternative with &gt;. Put the answer on a single line. Keep private notes in MIA.md.</p>
      <label>Public replies in Markdown
        <textarea rows={10} maxLength={26000} value={raw} onChange={e=>setRaw(e.target.value)}
          placeholder={'### Are there lockers?\n> Where can I leave my bag?\nAsk at the front desk for a locker key.'}/>
      </label>
      {error && <p role="alert">{error}</p>}
      <button type="button" disabled={!raw.trim()} onClick={inspect}>Review replies</button>
    <button type="button" onClick={onCancel}>Cancel</button>
    </>}
  </section>;
}

export function ReplySearch({rows,profile,panel}){
  const [input,setInput]=useState('');
  const [turns,setTurns]=useState([]);
  const {engine,audio,phase,idle,partial,message}=useMiaSession(
    (words,prior)=>businessTurn({...profile,ownerReplies:rows},words,prior),
    (words,result)=>setTurns(previous=>[...previous.slice(-3),{words,answer:result.reply}]),panel
  );
  const result=!turns.length && input.trim()?recordedAnswer({...profile,ownerReplies:rows},input):null;
  return <section className="mia-training">
    <label>Test a visitor question
      <input disabled={!idle} value={input} maxLength={250} onChange={e=>setInput(e.target.value)} placeholder="Type the words a visitor might use"/>
    </label>
    {result && <p role="status">{result.clarification || result.answer}</p>}
    <div className="mia-inbox-row mia-practice">
        <strong>Private conversation practice</strong>
        <small>Ask a follow-up about the same service. Only this practice chat keeps the context.</small>
        {audio.voice && audio.mic && <small>Your browser may process speech online. Leave out personal details. Tap Pause or say “Stop listening” between questions.</small>}
        {turns.map(({words,answer},i)=><div key={i}><small>{words}</small><div>{answer}</div></div>)}
        <small role="status">{message || partial || ({listening:'Listening…',speaking:'Mia is speaking',finishing:'Finishing…',thinking:'Checking replies…',paused:'Paused'})[phase]}</small>
        {idle && <button type="button" disabled={!input.trim()} onClick={()=>{engine.current.send(input);setInput('')}}>Ask in conversation</button>}
        {idle && audio.voice && audio.mic && <button type="button" onClick={()=>engine.current.start({prompt:'What would you like to ask?',initial:engine.current.context})}>Practice by voice</button>}
        {!idle && <button type="button" onClick={()=>engine.current.pause()}>Pause conversation</button>}
        {phase==='listening' && <button type="button" onClick={()=>engine.current.finish()}>Finish question</button>}
        {turns.length>0 && <button type="button" onClick={()=>{engine.current.reset();setInput('');setTurns([])}}>Clear practice</button>}
      </div>
    <details><summary>Copy approved replies as Markdown</summary>
      <textarea readOnly rows={6} aria-label="Approved replies only" onFocus={e=>e.target.select()} value={formatReplies(rows)}/>
    </details>
  </section>;
}
