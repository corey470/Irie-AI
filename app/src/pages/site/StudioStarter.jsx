import React from 'react';
import SiteRenderer from '../../components/SiteRenderer.jsx';

const layouts = {
  cover: { layout: 'cover', palette: 'midnight', type: 'serif', servicesLayout: 'tiles' },
  feature: { layout: 'split', palette: 'clay', type: 'serif', servicesLayout: 'rows' },
  type: { layout: 'type', palette: 'coast', type: 'sans', servicesLayout: 'feature' },
};

export default function StudioStarter({ id }) {
  const choice = layouts[id] || layouts.cover;
  return <SiteRenderer site={{
    animation: 1,
    design: {
      ...choice, edition: 'studio',
      headline: 'Make room for better dental care.',
      intro: 'Cleanings, consultations and restorative care in a light-filled Austin practice.',
      business: {
        name: 'Tony’s Dental', city: 'Austin', phone: '', address: '', hours: '',
        services: ['Routine cleaning', 'Cosmetic consultation', 'Restorative dentistry'],
        photo: '/showcase/tonys-treatment-room.webp',
      },
    },
    sections: [{ type: 'services', heading: 'Plan your next visit' }],
  }} />;
}
