import React from 'react';

export function ViewSwitch({phone,change}) {
  return <div className="first-views" role="group" aria-label="Sample viewport">
    {[false,true].map(small=><button key={String(small)} type="button" aria-pressed={phone===small}
      title={small?'Mobile':'Desktop'} aria-label={small?'Mobile sample':'Desktop sample'} onClick={()=>change(small)}>
      <svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7" fill="none" aria-hidden="true">
        {small ? <><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M10 19h4"/></> :
          <><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4M7 21h10"/></>}
      </svg>
    </button>)}
  </div>;
}

// A local typography and palette study. It never populates the business form.
export default function StyleCanvas({business,services,city,guide,description,image,example}) {
  const style=guide ? {
    '--sample-paper':guide.paper,'--sample-ink':guide.ink,'--sample-accent':guide.accent,
    '--sample-action':guide.accentInk,'--sample-radius':guide.radius+'px',
    '--sample-type':'"'+guide.family+'",'+(guide.face==='serif'?'Georgia,serif':'Arial,sans-serif'),
    '--sample-weight':guide.weight,'--sample-track':guide.tracking+'em',
  } : {};
  const brand=business.trim() || (example ? 'Studio Loma' : 'Your business');
  return <div className="first-sample" role="img" aria-label={'Illustrative style sample for '+brand} style={style} data-layout={guide?.layout || 'auto'}>
    <div className="sample-mast"><strong>{brand}</strong>
      <span>{example ? 'Collection' : 'Services'}</span><span>About</span><span>Contact ↗</span>
    </div>
    <div className="sample-hero">
      {image && <img src={image} alt={example ? 'Handmade stoneware in a sunlit studio' : ''}/>}
      <div className="sample-copy">
        {(city.trim() || example) && <span>{city.trim() || 'Ojai, California'}</span>}
        <b>{example ? <>Earth, shaped<br/><em>by hand.</em></> : services[0] || description || business.trim() || 'Your services'}</b>
        <p>{example ? 'Small-batch ceramics for everyday rituals.' : services.length ? description || services.slice(1,4).join(' · ') : ''}</p>
        <span className="sample-link">{example ? 'Shop the collection' : 'Explore services'} <span>↗</span></span>
      </div>
    </div>
  </div>;
}
