// A restored tab may still have a fetch or timer from before it was frozen.
// Give each foreground session one request at a time and ignore late results.
export function observeMiaReplies({token,revision,talking,update,expired}) {
  let tag=revision;
  let timer,active,disposed=false,suspended=false,failures=0;
  const interval=talking ? 4000 : 15000;

  function cancel(){
    clearTimeout(timer);
    if (!active) return;
    clearTimeout(active.deadline);
    active.controller.abort();
    active=null;
  }

  function ready(){
    return !disposed && !suspended && !document.hidden && navigator.onLine!==false;
  }

  function schedule(ms){
    clearTimeout(timer);
    if (ready()) timer=setTimeout(check,ms);
  }

  function finish(request,success){
    if (request!==active) return;
    cancel();
    failures=success ? 0 : Math.min(failures+1,6);
    schedule(success ? interval : Math.min(1000*2**(failures-1),30000));
  }

  async function check(){
    if (!ready() || active) return;
    const request={controller:new AbortController()};
    active=request;
    // A suspended browser may never settle a pre-lock fetch. Advance the
    // retry schedule even if abort doesn't immediately reject its promise.
    request.deadline=setTimeout(()=>finish(request,false),10000);
    let success=false;
    try {
      const res=await fetch('/api/preview/'+encodeURIComponent(token)+'/replies',{
        credentials:'omit',cache:'no-store',headers:{'If-None-Match':tag},signal:request.controller.signal,
      });
      if (active!==request || !ready()) return;
      if (res.status===404 || res.status===410) {
        disposed=true;
        expired();
        return;
      }
      if (res.status===304) {success=true;return}
      if (!res.ok) return;
      const next=res.headers.get('ETag');
      if (!next) return;
      if (next!==tag) {
        const {recordings,ownerReplies}=await res.json();
        if (active!==request || !ready() || !Array.isArray(recordings) || !Array.isArray(ownerReplies)) return;
        update({recordings,ownerReplies});
        tag=next;
      }
      success=true;
    } catch {
      // Keep the last good answers and retry after a transient outage.
    } finally {
      finish(request,success);
    }
  }

  function suspend(){
    suspended=true;
    cancel();
  }
  function wake(){
    if (disposed) return;
    suspended=false;
    cancel();
    // Coalesce pageshow, focus and visibility events from the same unlock.
    schedule(60);
  }
  function visibility(){
    if (document.hidden) suspend();
    else wake();
  }
  const events=[
    [window,'pagehide',suspend],[window,'offline',cancel],[window,'online',wake],
    [window,'pageshow',wake],[window,'focus',wake],
    [document,'visibilitychange',visibility],[document,'freeze',suspend],[document,'resume',wake],
  ];
  for (const [target,event,handler] of events) target.addEventListener(event,handler);
  schedule(talking ? 0 : interval);
  return ()=>{
    disposed=true;
    cancel();
    for (const [target,event,handler] of events) target.removeEventListener(event,handler);
  };
}
