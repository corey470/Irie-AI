import {previewProfile} from '../../../shared/rehearsal.js';
import {customerWorkspace,freeBeta} from '../../lib/beta.js';
import {DraftAgent} from '../../components/AgentStudio.jsx';
import React, { useEffect, useState } from 'react';
import {useWebsiteMia} from '../../components/useMiaGreeting.jsx';
import SiteRenderer from '../../components/SiteRenderer.jsx';
import MiaCallPanel from './MiaCallPanel.jsx';
import PrivateDraftDemo from '../../components/PrivateDraftDemo.jsx';
import { Link } from '../../lib/router.jsx';
import { useSession } from '../../lib/session.jsx';
import { api } from '../../lib/api.js';
import { TalkWidget } from './PublishedSite.jsx';

export default function OwnerSitePreview({ id }) {
  const { user, ready } = useSession();
  const [miaSettings, setMiaSettings] = useState(null);
  const [miaError, setMiaError] = useState('');
  const [draft, setDraft] = useState(null);
  const [talkOpen, setTalkOpen] = useState(false);
  const voiceProfile = draft?.rehearsal && previewProfile(draft?.rehearsal,draft?.site);
  const session = useWebsiteMia(voiceProfile?.name,voiceProfile,draft?.studioPilot);
  const [error, setError] = useState('');
  const site = draft?.site;
  const privateDemo = new URLSearchParams(window.location.search).get('view') === 'private-demo';
  const projectPath = `/api/projects/${encodeURIComponent(id)}`;
  const miaPath = `${projectPath}/mia`;
  // Refresh a freshly built draft without reloading the page or interrupting a conversation.
  useEffect(()=>{
    if(draft?.miaAudioState!=='waiting' || privateDemo || !user) return;
    let active=true;
    const timer=setTimeout(()=>api(projectPath+'/draft'+window.location.search)
      .then(next=>{if(active)setDraft(current=>current===draft ? {...current,
        rehearsal:next.rehearsal,miaAudioState:next.miaAudioState} : current);})
      .catch(()=>{}),4100);
    return ()=>{active=false;clearTimeout(timer);};
  },[draft,privateDemo,user,projectPath]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    const proposal = new URLSearchParams(window.location.search).get('proposal');
    api(`${projectPath}/draft` + (proposal ? '?proposal=' + encodeURIComponent(proposal) : ''))
      .then((value) => { if (active) setDraft(value); })
      .catch((error) => { if (active) setError(error.message); });
    return () => { active = false; };
  }, [user, projectPath]);

  useEffect(() => {
    if (freeBeta || !user || privateDemo || !draft?.miaPreview) return;
    let active = true;
    api(miaPath)
      .then((value) => { if (active) setMiaSettings(value); })
      .catch((failure) => { if (active) setMiaError(failure.message); });
    return () => { active = false; };
  }, [user, privateDemo, draft?.miaPreview, miaPath]);

  useEffect(() => {
    if (!site) return;
    const previous = document.title;
    document.title = `${site.meta?.title || site.brand?.name || 'Website'} · Draft preview`;
    return () => { document.title = previous; };
  }, [site]);

  if (ready && !user) return (
    <main className="mia-access">
      <h1>Website preview</h1>
      <p>Sign in to Irie AI to open your draft.</p>
      <Link className="mia-primary" to={`/login?draft=${encodeURIComponent(id)}${privateDemo ? '&view=private-demo' : ''}`}>Sign in to preview</Link>
    </main>
  );

  if (draft && user && privateDemo) return (
    <main style={{ height: '100dvh' }}>
      {draft.privateDemo ? <PrivateDraftDemo id={id} name={draft.name} voice={draft.privateDemoVoice} />
        : <p role="status">This private demo is unavailable.</p>}
    </main>
  );

  if (site && user) return <>
    <SiteRenderer site={site} brand={site.brand} showTalk={false} onTalk={miaSettings ? () => setTalkOpen(true) : undefined}
      mia={draft.rehearsal?.name}
      onAsk={customerWorkspace && draft.rehearsal && !miaSettings
        ? session.open : undefined} />
    {miaSettings ? (
      <MiaCallPanel key={id} endpoint={miaPath} businessName={site.brand?.name || 'Your business'}
        settings={miaSettings} open={talkOpen} setOpen={setTalkOpen} />
    ) : null}
    {miaError ? <p className="mia-dock" role="alert">{miaError}</p> : null}
    {customerWorkspace && draft.rehearsal && !miaSettings && <DraftAgent studioPilot={draft.studioPilot} questionPath={!privateDemo ? projectPath+'/questions' : undefined} profile={voiceProfile} id={id} session={session}/>}
    {!freeBeta && !draft.miaPreview && !draft.rehearsal && draft.agent ? <TalkWidget agent={draft.agent} brand={site.brand} projectId={id} open={talkOpen} setOpen={setTalkOpen} /> : null}
  </>;
  return (
    <main className="grid min-h-screen place-items-center bg-background px-6 text-sm text-muted-foreground" role="status">
      {error || 'Loading website preview…'}
    </main>
  );
}
