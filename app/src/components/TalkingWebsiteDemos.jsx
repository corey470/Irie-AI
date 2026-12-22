import React from 'react';
import { TALKING_WEBSITE_DEMOS } from '../../shared/showcase.js';
import { Link } from '../lib/router.jsx';
import '../styles/talking-website-demos.css';

export default function TalkingWebsiteDemos({ title = 'Talking website demos', description }) {
  return (
    <section id="demo-gallery" className="talking-demos" aria-labelledby="talking-demos-title">
      <h2 id="talking-demos-title">{title}</h2>
      {description && <p className="talking-demo-description">{description}</p>}
      <div className="talking-demo-grid">
        {TALKING_WEBSITE_DEMOS.map(({ id, href, poster, business, example }) => (
          <Link key={id} to={href} className="talking-demo-card">
            <img src={poster} alt="" width="1000" height="620" loading="lazy" decoding="async" />
            <div className="talking-demo-caption">
              <div><h3>{business.name}</h3><p>{example}</p></div>
              <span aria-hidden="true">↗</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
