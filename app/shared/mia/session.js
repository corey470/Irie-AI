// Transport-independent half-duplex turns. One engine belongs to one conversation.
// Each hardware operation owns its callbacks, including any delayed "end".
export const resting = {phase:'idle',partial:'',error:'',reply:''};

export function createMiaSession({listen,speak,respond,notify=()=>{},onReply=()=>{},
  clock=globalThis, silenceMs=2400, turnMs=60000, stopMs=3500, responseMs=12000}) {
  let state=resting, context, mode, operation, disposed=false;
  function report(phase,fields={}){
    state={...state,phase,partial:'',error:'',...fields};
    if (!disposed) notify(state);
  }
  function release(){
    const old=operation;
    operation=null;
    if (!old) return;
    for(const timer of old.timers.values()) clock.clearTimeout(timer);
    old.controller.abort();
  }
  function pause(error='',phase='paused'){
    release();
    report(phase,{error});
  }
  function begin(phase){
    release();
    const op={controller:new AbortController(),timers:new Map()};
    operation=op;
    report(phase);
    return op;
  }
  function later(op,name,ms,fn){
    clock.clearTimeout(op.timers.get(name));
    op.timers.set(name,clock.setTimeout(()=>{if(operation===op)fn()},ms));
  }
  function play(words,then){
    if (!words || !speak) return then();
    const op=begin('speaking');
    const fail=()=>{if(operation===op)pause('playback')};
    later(op,'voice',Math.min(120000,10000+words.length*135),fail);
    try{
      speak(words,{signal:op.controller.signal,done(){
        if(operation!==op)return;
        release();
        then();
      },fail});
    }catch{fail()}
  }
  function answer(text){
    const op=begin('thinking');
    const fail=()=>{if(operation===op)pause('response')};
    later(op,'reply',responseMs,fail);
    try{
      Promise.resolve(respond(text,context,{signal:op.controller.signal})).then(result=>{
        if(operation!==op)return;
        if(typeof result?.reply!=='string' || !result.reply.trim())return fail();
        release();
        context=result.context;
        state={...state,reply:result.reply};
        try{onReply(text,result)}catch{return pause('response')}
        if(disposed || operation || state.phase!=='thinking')return;
        const next=()=>result.done ? report('complete') : mode==='guided' ? hear() : report('idle');
        if(mode==='guided')play(result.reply,next);
        else next();
      }).catch(fail);
    }catch{fail()}
  }
  function finish(){
    const op=operation;
    if(!op || state.phase!=='listening')return;
    const pending=state.partial;
    report('finishing',{partial:pending});
    later(op,'finish',stopMs,()=>pause('interrupted'));
    try{op.finish?.()}catch{pause('interrupted')}
  }
  function hear(){
    if(!listen)return pause('unavailable');
    const op=begin('listening');
    let final='',interim='';
    later(op,'limit',turnMs,finish);
    const fail=reason=>{
      if(operation===op)pause(['denied','offline','silent','unavailable','interrupted'].includes(reason)?reason:'interrupted');
    };
    try{
      op.finish=listen({
        signal:op.controller.signal,fail,
        transcript(committed,draft=''){
          if(operation!==op)return;
          final=committed.trim();
          interim=draft.trim();
          report(state.phase,{partial:[final,interim].filter(Boolean).join(' ')});
          if(state.phase==='listening' && mode==='guided' && final && !interim)
            later(op,'quiet',silenceMs,finish);
          else clock.clearTimeout(op.timers.get('quiet'));
        },
        done(){
          if(operation!==op)return;
          if(mode==='guided' && !interim && /^(?:please )?(?:stop listening|pause (?:the )?(?:interview|conversation))[.?! ]*$/i.test(final))
            return pause();
          if(!final || interim)return pause(interim?'interrupted':'silent');
          release();
          if(mode==='dictate'){
            report('idle');
            onReply(final,{dictated:true});
          }else answer(final);
        }
      });
    }catch{fail('unavailable')}
  }
  return {
    get state(){return state},
    get context(){return context},
    start({prompt='',initial,mode:choice='guided'}={}){
      if(disposed || operation)return;
      mode=choice;
      context=initial;
      state=resting;
      if(mode==='dictate')hear();
      else play(prompt,mode==='read'?()=>report('idle'):hear);
    },
    send(text){
      if(disposed || operation || !text?.trim())return;
      mode='typed';
      answer(text.trim());
    },
    finish,
    pause(){if(!disposed)pause()},
    reset(){if(!disposed){context=undefined;state=resting;pause('','idle')}},
    dispose(){disposed=true;release();context=undefined;state=resting}
  };
}
