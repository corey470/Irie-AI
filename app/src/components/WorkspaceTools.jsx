import React, { useEffect, useRef, useState } from 'react';

const paths = {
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
  return <div ref={root} className="ws-new" onKeyDown={e => {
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
