import React,{useState} from 'react';
import {readReplies,maxBatch,maxReplies,formatReplies} from '../../shared/miaApproved.js';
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
    </>}
    <button type="button" onClick={onCancel}>Cancel</button>
  </section>;
}

export function ReplySearch({rows,profile}){
  const [input,setInput]=useState('');
  const result=input.trim()?recordedAnswer({...profile,ownerReplies:rows},input):null;
  return <section className="mia-training">
    <label>Test a visitor question
      <input value={input} maxLength={250} onChange={e=>setInput(e.target.value)} placeholder="Type the words a visitor might use"/>
    </label>
    {result && <p role="status">{result.clarification || result.answer}</p>}
    <details><summary>Copy approved replies as Markdown</summary>
      <textarea readOnly rows={6} aria-label="Approved replies only" onFocus={e=>e.target.select()} value={formatReplies(rows)}/>
    </details>
  </section>;
}
