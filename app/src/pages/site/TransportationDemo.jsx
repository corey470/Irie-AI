import React, { useRef, useState } from 'react';
import { DesignedPage } from '../../../shared/designedPage.js';
import { rideFleet, ridePhotos, rideQuestions } from '../../../shared/rideJourneyData.js';
import { rideSampleTopic } from '../../../shared/rideJourney.js';
import { showcaseQuestion } from '../../../shared/projectShowcase.js';
import { visitorConfirmationText } from '../../../shared/visitorRequests.js';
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
  const [question,setQuestion] = useState({ text:'', id:0 });
  const [trip,setTrip] = useState('');
  const page = useRef(null);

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
    name:'Mia',role:'receptionist',appointments:'off',business:name,location:city,
    services:services.map(service=>service.name).join('\n'),details:services,
    topics:[
      ...rideFleet.map(vehicle=>({name:vehicle.label,text:vehicle.description})),
      ...rideQuestions.map(item=>({name:item.name,text:item.detail})),
      {name:'booking',text:'Pick a route and vehicle in the estimator, then choose “Try a sample ride request” to review the trip.'},
    ],
  };

  function openSample() {
    setTrip(page.current?.querySelector('[data-trip-notes]')?.textContent || 'Orlando International · One way');
    setPanel('review');
  }

  function onQuestion(event) {
    const button=event.target.closest('button[data-mia-topic]');
    if (!button) return;
    if (button.dataset.miaTopic===rideSampleTopic) return openSample();
    setQuestion(previous=>({text:showcaseQuestion(button),id:previous.id+1}));
    setPanel('mia');
  }

  const receipt = visitorConfirmationText({
    to:'rider@example.invalid',name:'Sample rider',text:trip,type:'estimate',business:name,
  });

  return <div className="transport-demo">
    <header className="transport-demo-bar"><Link to="/#demo-gallery">← All IRiE AI demos</Link>
      <span>Interactive demo · Sample rides and confirmations</span></header>
    <div ref={page} onClick={onQuestion}><DesignedPage site={site} mia="Mia" rideDemo /></div>
    <aside className="draft-agent" aria-label="Mia ride demo" onKeyDown={event=>{if(event.key==='Escape')setPanel('');}}>
      {panel==='mia' && <div className="transport-demo-panel">
        <Conversation key={question.id} shared profile={profile} initialQuestion={question.text}/>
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
      <button type="button" className="agent-trigger" aria-expanded={Boolean(panel)}
        onClick={()=>{setPanel(panel?'':'mia');setQuestion(previous=>({text:'',id:previous.id+1}));}}>
        <span className="agent-orb" />{panel?'Close':'Try Mia'}
      </button>
    </aside>
  </div>;
}
