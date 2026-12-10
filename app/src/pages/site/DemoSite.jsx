import React, { useEffect } from 'react';
import DentalDemo from './DentalDemo.jsx';
import NotFound from '../NotFound.jsx';
import { DENTAL_DEMO } from '../../../shared/showcase.js';

export default function DemoSite({ id }) {
  useEffect(() => {
    if (id !== DENTAL_DEMO.id) return;
    const previous = document.title;
    document.title = 'Tony’s Dental · Irie AI demo';
    return () => { document.title = previous; };
  }, [id]);
  return id === DENTAL_DEMO.id ? <DentalDemo entry={DENTAL_DEMO} /> : <NotFound />;
}
