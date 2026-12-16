import { freeBeta } from '../lib/beta.js';
import React from 'react';
import WebsiteLayouts from '../components/WebsiteLayouts.jsx';
import { Link } from '../lib/router.jsx';

export default function Templates() {
  return (
    <div className="irie-public-layouts">
      <header className="irie-layout-heading">
        <h1>Website layouts</h1>
        <p>Try each template at desktop and phone widths. {freeBeta ? 'Pick a layout to start a private draft.' : 'Pick one to start a website or a talking website in Irie AI.'}</p>
      </header>
      <WebsiteLayouts />
      <section className="irie-layout-example">
        <h2>See a talking website in use</h2>
        <p>Try a sample appointment with Mia on the Tony’s Dental demo.</p>
        <Link to="/demo/tonys-dental" className="studio-secondary">Open clinic demo ↗</Link>
      </section>
    </div>
  );
}
