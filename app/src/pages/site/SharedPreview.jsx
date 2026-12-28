import React, { useEffect, useState, useMemo } from 'react';
import { api } from '../../lib/api.js';
import { Link } from '../../lib/router.jsx';
import {Conversation,DraftAgent} from '../../components/AgentStudio.jsx';
import {useWebsiteMia} from '../../components/useMiaGreeting.jsx';
import SiteRenderer from '../../components/SiteRenderer.jsx';
import {previewProfile} from '../../../shared/rehearsal.js';
import MiaCallPanel from './MiaCallPanel.jsx';
import { Spinner } from '../../components/Ui.jsx';

// A shared draft, opened by someone who is not signed in. The token is the
// credential and it can be revoked; this page never exposes the account.
export default function SharedPreview({ token }) {
  return <VisitorSite key={token} token={token}/>;
}

function VisitorSite({token}) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [talkOpen, setTalkOpen] = useState(false);
  const [revision,setRevision]=useState(null);
  const voiceProfile = useMemo(()=>data?.demo && previewProfile(data.demo,data.site),[data?.demo,data?.site]);
  const session = useWebsiteMia(voiceProfile?.name,voiceProfile);
  const [heroTalkVisible, setHeroTalkVisible] = useState(true);

  useEffect(() => {
    if (!data) return undefined;
    const previous = document.title;
    document.title = data.site?.meta?.title || data.project?.name || 'Shared preview';
    return () => {
      document.title = previous;
    };
  }, [data?.site,data?.project]);

  useEffect(() => {
    let alive = true;
    fetch(`/api/preview/${encodeURIComponent(token)}`, { credentials: 'omit' })
      .then((r) => r.json().then((body) => ({ ok: r.ok, body, initial:r.headers.get('X-Mia-Revision') })))
      .then(({ ok, body, initial }) => {
        if (!alive) return;
        if (!ok) setError(body?.error || 'This preview link is not available.');
        else {setData(body);setRevision(initial)}
      })
      .catch(() => alive && setError('Could not load this preview.'));
    return () => {
      alive = false;
    };
  }, [token]);

  // Preserve the site, open conversation and any in-progress request.
  // Fetch a small conditional update, never reload the preview or play audio.
  const talking=Boolean(session.request);
  useEffect(()=>{
    if (!revision) return;
    let tag=revision;
    let timer,active,done=false;
    const pause=()=>{
      clearTimeout(timer);
      active?.abort();
      active=null;
    };
    async function check(){
      if (done || active || document.hidden || !navigator.onLine) return;
      clearTimeout(timer);
      const request=new AbortController();
      active=request;
      const timeout=setTimeout(()=>request.abort(),10000);
      try {
        const res=await fetch('/api/preview/'+encodeURIComponent(token)+'/replies',{
          credentials:'omit',cache:'no-store',headers:{'If-None-Match':tag},signal:request.signal,
        });
        if (active!==request || res.status===304) return;
        if (res.status===404 || res.status===410) {
          done=true;
          setData(null);
          setError('This preview link is no longer active.');
          return;
        }
        if (!res.ok) return;
        const next=res.headers.get('ETag');
        if (!next || next===tag) return;
        const {recordings,ownerReplies}=await res.json();
        if (active!==request || !Array.isArray(recordings) || !Array.isArray(ownerReplies)) return;
        tag=next;
        setData(current=>current && {...current,demo:{...current.demo,recordings,ownerReplies}});
      } catch {
        // A transient outage leaves the last good conversation usable.
      } finally {
        clearTimeout(timeout);
        if (active===request) {
          active=null;
          if (!done) timer=setTimeout(check,talking?4000:15000);
        }
      }
    }
    function sync(){
      if (document.hidden || !navigator.onLine) pause();
      else check();
    }
    const events=['pageshow','focus','online','offline'];
    for (const event of events) window.addEventListener(event,sync);
    document.addEventListener('visibilitychange',sync);
    if (talking) sync();
    else timer=setTimeout(check,15000);
    return ()=>{
      done=true;
      pause();
      for (const event of events) window.removeEventListener(event,sync);
      document.removeEventListener('visibilitychange',sync);
    };
  },[token,revision,talking]);

  useEffect(() => {
    if (!data?.voiceDemo || !(data.site?.design?.cinematic || data.site?.design?.pagePlan)) return;
    const hero = document.querySelector('.cine-hero, .plan-hero');
    if (!hero || !window.IntersectionObserver) { setHeroTalkVisible(false); return; }
    const observer = new IntersectionObserver(([entry]) => setHeroTalkVisible(entry.isIntersecting));
    observer.observe(hero);
    return () => observer.disconnect();
  }, [data?.site,data?.voiceDemo]);

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center px-6 text-center">
        <div>
          <p className="text-micro uppercase tracking-widest text-muted-foreground">Preview</p>
          <h1 className="mt-3 text-2xl font-semibold">This link is not active.</h1>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">{error}</p>
          <Link to="/" className="mt-6 inline-flex h-10 items-center rounded-full bg-foreground px-5 text-sm text-background">
            Irie AI
          </Link>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted-foreground">
        <Spinner />
      </div>
    );
  }

  const sendVisitorRequest = data.acceptsRequests ? async body => {
    const result = await api('/api/preview/'+encodeURIComponent(token)+'/requests',{method:'POST',body,credentials:'omit'});
    if (result?.saved !== true) throw new Error('I couldn’t confirm that the request was saved. Please try again.');
  } : undefined;
  const name = data.project?.name || data.site?.brand?.name || 'Shared preview';

  return (
    <div className="demo-page">
      {data.voiceDemo ? <div className="mia-share-label">Irie AI website preview · Practice appointments</div> : null}
      {data.demo && !data.site ? <main className="shared-agent"><h1>{data.demo.business}</h1><Conversation shared profile={data.demo}/></main> : data.site ? (
        <SiteRenderer site={data.site} brand={data.site.brand} onTalk={data.voiceDemo ? () => setTalkOpen(true) : undefined}
          mia={data.demo?.name} acceptsRequests={Boolean(sendVisitorRequest)} onAsk={data.demo
            ? session.open : undefined} />
      ) : (
        <div className="flex min-h-screen items-center justify-center px-6 text-center">
          <div className="max-w-md">
            <p className="text-micro uppercase tracking-widest text-muted-foreground">Agent preview</p>
            <h1 className="mt-3 text-3xl font-semibold">{data.agent?.name || name}</h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {data.agent?.greeting || 'This agent is ready for its first call.'}
            </p>
            <p className="mt-4 text-xs text-muted-foreground">
              This is the receptionist only — the full experience is on the published site.
            </p>
          </div>
        </div>
      )}

      {data.demo ? (data.site ? <DraftAgent shared questionPath={'/api/preview/'+encodeURIComponent(token)+'/questions'} profile={voiceProfile} session={session} sendVisitorRequest={sendVisitorRequest}/> : null) : data.voiceDemo ? (
        <MiaCallPanel endpoint={`/api/preview/${encodeURIComponent(token)}/mia`} businessName={data.site.brand?.name || name}
          settings={{ demoOnly: true }} launcher={!(data.site.design?.cinematic || data.site.design?.pagePlan) || !heroTalkVisible} open={talkOpen} setOpen={setTalkOpen} />
      ) : <div className="demo-float" style={data.site?.design?.cinematic ? {
        position: 'static', transform: 'none', margin: '1rem auto', width: 'max-content',
      } : undefined} role="region" aria-label="Preview controls">
        <div className="demo-float-meta">
          <span className="demo-float-dot" aria-hidden="true" />
          <span className="demo-float-label">Shared preview</span>
          <span className="demo-float-title">{name}</span>
        </div>
        <Link to="/signup" className="demo-float-use">
          Build your own
        </Link>
      </div>}
    </div>
  );
}
