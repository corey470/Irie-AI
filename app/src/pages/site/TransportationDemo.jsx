import {rideIntro,rideReply} from '../../lib/rideReplies.js';
import React, { useRef, useState } from 'react';
import { DesignedPage } from '../../../shared/designedPage.js';
import { rideFleet, ridePhotos, rideQuestions } from '../../../shared/rideJourneyData.js';
import { rideSampleTopic } from '../../../shared/rideJourney.js';
import { showcaseQuestion } from '../../../shared/projectShowcase.js';
import { visitorConfirmationText } from '../../../shared/visitorRequests.js';
import { useWebsiteMia } from '../../components/useMiaGreeting.jsx';
import { Conversation } from '../../components/AgentStudio.jsx';
import { Link } from '../../lib/router.jsx';
import '../../styles/transportation-demo.css';

const services = [
  {name:'Airport transfers',detail:'Start in New Smyrna Beach and compare rides to Daytona Beach, Orlando Sanford and Orlando International.'},
  {name:'Port Canaveral cruise rides',detail:'Include your terminal, boarding window and the amount of luggage you’ll bring.'},
  {name:'Hourly service',detail:'Choose how long you’d like a driver and plan your stops around your schedule.'},
];

export default function TransportationDemo({entry}) {
  const {name,city} = entry.business;
  const [panel,setPanel] = useState('');
  const [trip,setTrip] = useState('');
  const page = useRef(null);
  const [party,setParty] = useState({});
  const [estimate,setEstimate] = useState('');
  function updateSummary() {
    setEstimate([page.current?.querySelector('[data-trip-notes]')?.textContent,
      page.current?.querySelector('[data-estimate-total]')?.textContent].filter(Boolean).join(' · '));
  }

  const site = {
    animation:2,
    design:{
      edition:'studio',type:'serif',palette:'coast',layout:'split',
      headline:'Your ride, planned around you.',
      intro:'Private airport transfers, cruise rides, and hourly service from New Smyrna Beach.',
      serviceDetails:services,
      business:{name,city,phone:'',services:services.map(service=>service.name)},
      rideJourneyPhotos:ridePhotos,
    },
    sections:[
      {type:'services',heading:'Find the right ride'},
      {type:'visit',heading:'Try the ride request'},
    ],
  };
  const profile = {
    intro:rideIntro,scriptedResponse:rideReply,applyTripChoice,
    name:'Mia',role:'receptionist',appointments:'off',business:name,location:city,
    services:services.map(service=>service.name).join('\n'),details:services,
    topics:[
      ...rideFleet.map(vehicle=>({name:vehicle.label,text:vehicle.description})),
      ...rideQuestions.map(item=>({name:item.name,text:item.detail})),
      {name:'booking',text:'Pick a route and vehicle in the estimator, then choose “Try a sample ride request” to review the trip.'},
    ],
  };

  const mia=useWebsiteMia('Mia',profile);

  function applyTripChoice({field,value}) {
    if (field==='riders' || field==='bags') {
      setParty(prior=>field==='riders' ? {riders:value} : {...prior,bags:value});
      return;
    }
    if(field==='hours') applyTripChoice({field:'route',value:'hourly'});
    const select=page.current?.querySelector('[data-estimate-'+field+']');
    if (!select || !Array.from(select.options).some(item=>item.value===value)) return;
    select.value=value;
    select.dispatchEvent(new Event('change',{bubbles:true}));
    updateSummary();
  }

  function openSample() {
    mia.close();
    setTrip([page.current?.querySelector('[data-trip-notes]')?.textContent || 'Orlando International · One way',
      page.current?.querySelector('[data-estimate-total]')?.textContent,party.riders,party.bags].filter(Boolean).join(' · '));
    setPanel('review');
  }

  function onQuestion(event) {
    const button=event.target.closest('button[data-mia-topic]');
    if (!button) return;
    if (button.dataset.miaTopic===rideSampleTopic) return openSample();
    setPanel('');
    const question=showcaseQuestion(button);
    const response=rideReply(question);
    if (response?.update) applyTripChoice(response.update);
    updateSummary();
    mia.open(question);
  }

  function closePanel() {
    mia.close();
    setPanel('');
  }

  const expanded = Boolean(mia.request || panel);
  const receipt = visitorConfirmationText({
    to:'rider@example.invalid',name:'Sample rider',text:trip,type:'estimate',business:name,
  });

  return <div className="transport-demo">
    <header className="transport-demo-bar"><Link to="/#demo-gallery">← All IRiE AI demos</Link>
      <span>Interactive demo · Sample rides and confirmations</span></header>
    <div ref={page} onChange={updateSummary} onClick={onQuestion}><DesignedPage site={site} mia="Mia" rideDemo /></div>
    <aside className="draft-agent" aria-label="Mia ride demo" onKeyDown={event=>{if(event.key==='Escape')closePanel();}}>
      {mia.request && <div className="transport-demo-panel">
        <Conversation key={mia.request.id} shared profile={profile} initialQuestion={mia.request.question} greeting={mia.greeting}/>
        <p className="ride-demo-details" role="status">{[estimate,party.riders,party.bags].filter(Boolean).join(' · ')}</p>
        <button className="transport-demo-action" type="button" onClick={openSample}>{rideSampleTopic}</button>
      </div>}
      {panel==='review' && <section className="agent-conversation transport-demo-panel" aria-label="Review sample ride">
        <h2>Review your sample ride</h2>
        <p>{trip}</p>
        <p>See what a visitor receives after confirming this sample request.</p>
        <button className="transport-demo-action" type="button" onClick={()=>setPanel('receipt')}>Confirm sample request</button>
      </section>}
      {panel==='receipt' && <section className="agent-conversation transport-demo-panel" aria-label="Sample confirmation">
        <h2>Sample confirmation email</h2>
        <p className="transport-demo-receipt" role="status">{receipt}</p>
        <button className="transport-demo-action" type="button" onClick={()=>setPanel('')}>Back to the demo</button>
      </section>}
      <button type="button" className="agent-trigger" aria-expanded={expanded}
        onClick={()=>{if(expanded)closePanel();else {updateSummary();mia.open();}}}>
        <span className="agent-orb" />{expanded?'Close':'Try Mia'}
      </button>
    </aside>
  </div>;
}
