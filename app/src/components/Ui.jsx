import React, { useEffect, useState } from 'react';
import { Link } from '../lib/router.jsx';
import '../styles/brand.css';

export function Button({ variant = 'primary', size = 'md', className = '', as = 'button', children, ...rest }) {
  const base =
    'inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-lg font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50 disabled:pointer-events-none [&_svg]:shrink-0';
  const sizes = {
    sm: 'h-9 gap-1.5 px-3 text-sm',
    md: 'h-10 gap-2 px-4 text-sm',
    lg: 'h-11 gap-2 px-5 text-sm',
    icon: 'size-9',
  };
  const variants = {
    primary: 'bg-primary text-primary-foreground hover:bg-primary/90',
    secondary: 'border border-border bg-card text-foreground hover:bg-secondary',
    ghost: 'text-muted-foreground hover:bg-secondary hover:text-foreground',
    brand: 'bg-brand text-[#062a31] hover:opacity-90',
    destructive: 'bg-destructive text-destructive-foreground hover:opacity-90',
    quiet: 'bg-secondary text-foreground hover:bg-muted',
  };
  const cls = `${base} ${sizes[size] || sizes.md} ${variants[variant] || variants.primary} ${className}`;
  if (as === 'a') return <a className={cls} {...rest}>{children}</a>;
  return (
    <button className={cls} {...rest}>
      {children}
    </button>
  );
}

export function Arrow({ className = 'size-3.5' }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className={className}>
      <path d="M204,64V168a12,12,0,0,1-24,0V93L72.49,200.49a12,12,0,0,1-17-17L163,76H88a12,12,0,0,1,0-24H192A12,12,0,0,1,204,64Z" />
    </svg>
  );
}

export function Field({ label, hint, children, required }) {
  return (
    <label className="flex w-full flex-col gap-1.5">
      {label ? (
        <span className="text-compact font-medium text-foreground">
          {label}
          {required ? <span className="ml-1 text-muted-foreground">· Required</span> : null}
        </span>
      ) : null}
      {children}
      {hint ? <span className="text-micro text-muted-foreground">{hint}</span> : null}
    </label>
  );
}

export const inputClass =
  'h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none transition-colors placeholder:text-faint focus:border-border-strong focus-visible:ring-2 focus-visible:ring-ring/25';

export function Input({ className = '', ...rest }) {
  return <input className={`${inputClass} ${className}`} {...rest} />;
}

export function Textarea({ className = '', rows = 4, ...rest }) {
  return (
    <textarea
      rows={rows}
      className={`w-full resize-none rounded-lg border border-input bg-card px-3 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-faint focus:border-border-strong focus-visible:ring-2 focus-visible:ring-ring/25 ${className}`}
      {...rest}
    />
  );
}

export function Spinner({ className = 'size-4' }) {
  return (
    <svg className={`${className} animate-spin`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.2" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Badge({ children, tone = 'neutral', className = '' }) {
  const tones = {
    neutral: 'bg-secondary text-muted-foreground',
    good: 'bg-[color-mix(in_oklab,var(--good)_14%,transparent)] text-[var(--good)]',
    brand: 'bg-[color-mix(in_oklab,var(--brand)_18%,transparent)] text-[#0a6b7c]',
    warn: 'bg-[#f59e0b1f] text-[#a15c00]',
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-micro font-medium ${tones[tone]} ${className}`}>
      {children}
    </span>
  );
}

export function Toast({ toast, onDone }) {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onDone, 4200);
    return () => clearTimeout(t);
  }, [toast, onDone]);
  if (!toast) return null;
  return (
    <div className="fixed bottom-6 left-1/2 z-[100] -translate-x-1/2">
      <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-2.5 text-sm shadow-floating">
        {toast.tone === 'error' ? <span className="text-destructive">●</span> : <span className="text-[var(--good)]">●</span>}
        <span>{toast.message}</span>
        {toast.action ? (
          <Link to={toast.action.to} className="font-medium text-foreground underline underline-offset-2">
            {toast.action.label}
          </Link>
        ) : null}
      </div>
    </div>
  );
}

export function useToast() {
  const [toast, setToast] = useState(null);
  return [toast, setToast, () => setToast(null)];
}

export function Modal({ open, onClose, children, className = '' }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-[var(--scrim)]" onClick={onClose} />
      <div className={`relative w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-floating ${className}`}>
        {children}
      </div>
    </div>
  );
}

export function Logo({ className = 'size-7', withWord = true }) {
  return (
    <span className="irie-brand-lockup">
      <img src="/irie-brand-mark.webp" alt="" width="28" height="28" className={className} />
      {withWord && <span className="irie-brand-name">IRiE <span className="irie-brand-ai">AI</span></span>}
    </span>
  );
}
