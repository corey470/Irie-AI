import React from 'react';
import '../styles/website-setup-guide.css';

export default function WebsiteSetupGuide({
  talking = true, siteReady = false, miaReady = false, linkReady = false,
  current, title, description, action, onAction, disabled,
}) {
  const steps = [
    { id: 'website', label: 'Build your site', done: siteReady },
    ...(talking ? [{ id: 'mia', label: 'Set up Mia', done: miaReady }] : []),
    { id: 'share', label: 'Share a preview', done: linkReady },
  ];
  const next = current || steps.find(step => !step.done)?.id;
  return (
    <div className="website-setup-guide" role="region" aria-label="Website setup">
      <ol className="website-setup-steps">
        {steps.map(({ id, label, done }, index) => (
          <li key={id} aria-current={next === id ? 'step' : undefined} data-done={done}>
            <span className="website-setup-marker" aria-hidden="true">{done ? '✓' : index + 1}</span>
            {label}
            {done && <span className="sr-only"> complete</span>}
          </li>
        ))}
      </ol>
      {title && <div className="website-setup-next">
        <div><strong>{title}</strong><p>{description}</p></div>
        {onAction && <button type="button" className="studio-primary" onClick={onAction} disabled={disabled}>{action}</button>}
      </div>}
    </div>
  );
}
