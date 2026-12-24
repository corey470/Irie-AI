import React, { useEffect } from 'react';
import DentalDemo from './DentalDemo.jsx';
import TransportationDemo from './TransportationDemo.jsx';
import NotFound from '../NotFound.jsx';
import { DENTAL_DEMO, TALKING_WEBSITE_DEMOS, TRANSPORTATION_DEMO } from '../../../shared/showcase.js';

export default function DemoSite({ id }) {
  const demo = TALKING_WEBSITE_DEMOS.find(entry => entry.id === id);
  useEffect(() => {
    if (!demo) return;
    const previous = document.title;
    document.title = `${demo.business.name} · IRiE AI demo`;
    return () => { document.title = previous; };
  }, [demo]);
  if (!demo) return <NotFound />;
  if (demo === DENTAL_DEMO) return <DentalDemo entry={demo} />;
  if (demo === TRANSPORTATION_DEMO) return <TransportationDemo entry={demo} />;
  return <main><iframe className="public-showcase-frame" src={demo.document} title={demo.business.name + ' demo'}
    sandbox="allow-scripts allow-forms" referrerPolicy="no-referrer" /></main>;
}
