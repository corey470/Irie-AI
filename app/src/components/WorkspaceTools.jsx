import { freeBeta } from '../lib/beta.js';
import React, { useEffect, useRef, useState } from 'react';

const paths = {
  Content:'M5 3h10l4 4v14H5z M14 3v5h5 M9 12h6 M9 16h5',
  Look:'M12 3a9 9 0 1 0 0 18c4 0-1-6 4-6h2c6 0 3-12-6-12Z M7 12h.5 M10 8h.5 M15 8h.5 M18 11h.5',
  Business:'M3 21h18M5 21V6l9-3v18 M14 10h5v11M9 8v1m0 3v1m0 3v1',
  Agent:'M12 3v4 M4 7h16v13H4z M8 12v1m8-1v1M2 11v5m20-5v5M10 17h4',
  Site:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M3 12h18M12 3c5 4 5 14 0 18-5-4-5-14 0-18',
  eye:'M2 12Q12-3 22 12Q12 27 2 12Z M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  hidden:'M3 3l18 18 M6 6Q3 9 2 12q7 10 15 5 M10 5q6-2 12 7l-2 3 M9 9a4 4 0 0 0 6 6',
  down:'M6 9l6 6 6-6',
  menu:'M4 6h16M4 12h16M4 18h16',
  footer:'M3 4h18v16H3zM3 15h18',
  copy:'M4 6h16M4 10h12M4 14h16M4 18h8',
  photo:'M3 4h18v16H3z M3 17l5-5 4 4 4-6 5 7M8 8h1',

  home: 'M3 10 12 3l9 7v10h-6v-6H9v6H3z',
  usage: 'M10 3a9 9 0 1 0 11 11H10z M14 2v8h8a9 9 0 0 0-8-8z',
  keys: 'M14 14a6 6 0 1 0-4-4l-7 7v4h4v-3h3v-2z M16 8h.1',
  folder: 'M2 6h8l2 2h9v11H2z M2 19l3-8h17l-2 8',
  panel: 'M2 4h20v16H2z M8 4v16 M5 5v14',
  search: 'M16 16l5 5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
  plus: 'M12 4v16M4 12h16',
  prev: 'm15 5-7 7 7 7',
  next: 'm9 5 7 7-7 7',
  close: 'M5 5l14 14M19 5 5 19',
  desktop: 'M2 4h20v13H2z M12 17v3m-4 0h8',
  phone: 'M6 2h12v20H6z M11 19h2',
  refresh: 'M20 5v6h-6M20 11A8 8 0 1 0 19 16',
  share: 'M12 14V2m-4 4 4-4 4 4M7 10H4v11h16V10h-3',
  settings: 'M3 7h6m4 0h8M3 17h10m4 0h4M9 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
};

export function Icon({ name, size = 16 }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}

export function ProjectMark({ project, color }) {
  const index = color ?? Array.from(project.id).reduce((sum, c) => sum + c.charCodeAt(0), 0) % 6;
  return <span aria-hidden="true" className={'ws-mark tone-' + index + (project?.kind === 'agent' ? ' ws-orb' : '')} />;
}

export function NewMenu({ onCreate, compact = false, busy }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  useEffect(() => {
    if (!open) return;
    function outside(e) { if (!root.current.contains(e.target)) setOpen(false); }
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  if (freeBeta) return <a className={compact ? 'ws-icon' : 'ws-primary'} aria-label="New project" href="/projects/new?quick=1"><Icon name="plus" />{!compact && 'New project'}</a>;
  return <div ref={root} className="ws-new"  onKeyDown={e => {
    if (e.key === 'Escape') { setOpen(false); root.current.querySelector('button').focus(); }
  }} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
    <button type="button" className={compact ? 'ws-icon' : 'ws-primary'} disabled={busy} aria-label="New project" aria-expanded={open} onClick={() => setOpen(!open)}>
      <Icon name="plus" />{!compact && 'New project'}
    </button>
    {open && <div className="ws-dropdown">
      {['agent','website'].map((kind, i) => <button type="button" key={kind} onClick={() => { setOpen(false); onCreate(kind); }}>
        <ProjectMark project={{kind}} color={i} />{i ? 'Website' : 'Agent'}
      </button>)}
    </div>}
  </div>;
}

export function Dialog({ children, label, close, className = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return <dialog ref={ref} className={'ws-dialog ' + className} aria-label={label}
    onCancel={close} onClick={e => { if (e.target === ref.current) close(); }}>
    <div>{children}</div>
  </dialog>;
}
