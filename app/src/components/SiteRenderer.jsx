import { brandBoardCss } from '../../shared/brandBoard.js';
import { visitorNextStep } from '../../shared/visitorNextStep.js';
import {specialCss} from '../../shared/specialDesign.js';
import AuthoredSite from './AuthoredSite.jsx';
import { authoredTemplateFor } from '../../shared/authored/index.js';
import { SiteRiseCalendar } from '../../shared/riseCalendarView.js';
import React, { useEffect } from 'react';
import { PlannedWebsite } from '../../shared/plannedWebsite.js';
import { CinematicPage, WebsiteScene, SCENE_CSS } from '../../shared/cinematicPage.js';
import { heroPhoto, heroScene } from '../../shared/heroMedia.js';
import { DesignedPage } from '../../shared/designedPage.js';
import { showcaseQuestion } from '../../shared/projectShowcase.js';
import { SitePresentation } from '../../shared/sitePresentation.js';
import { scratchComposition } from '../../shared/getDesignBuildPlan.js';
import { MOTION_CSS, MOTION_RUNTIME } from '../../shared/siteMotion.js';
import splitChars from './splitChars.jsx';

// Renders a generated site (project.site) using the template theme.
// The shape comes from shared/generate.js — sections are a list of typed blocks.

function useTheme(site) {
  const t = site?.theme || {};
  return {
    bg: t.bg || '#ffffff',
    surface: t.surface || '#f5f5f5',
    ink: t.ink || '#202020',
    muted: t.muted || '#666666',
    accent: t.accent || '#156d95',
    accentInk: t.accentInk || '#ffffff',
    accent2: t.accent2 || t.accent || '#167e6c',
    line: t.line || '#e5e5e5',
    radius: t.radius === '0px' ? 0 : t.radius || 14,
    cardRadius: t.cardRadius === '0px' ? 0 : t.cardRadius || 18,
    border: t.border || `1px solid ${t.line || '#e5e5e5'}`,
    shadow: t.shadow || 'none',
    display: t.display || "'Geist', system-ui, sans-serif",
    body: t.body || "'Geist', system-ui, sans-serif",
    mono: t.mono || 'ui-monospace, monospace',
    displayWeight: t.displayWeight || 600,
    tracking: t.tracking || '-0.02em',
    caps: t.caps ? 'uppercase' : 'none',
    mode: t.mode || 'light',
  };
}

const Photo = ({ label, theme, height = 320, radius, src = null, fill = false, alt = '' }) => {
  const box = {
    height: fill ? '100%' : height,
    borderRadius: radius,
    overflow: src ? 'hidden' : 'visible',
    background: src ? theme.surface : `linear-gradient(135deg, ${theme.accent} 0%, ${theme.accent2} 100%)`,
  };
  if (src) {
    return (
      <div className="r-parallax" data-parallax="0.26" style={box}>
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center', display: 'block' }}
        />
      </div>
    );
  }
  return (
    <div
      className="r-parallax"
      data-parallax="0.26"
      style={{
        ...box,
        display: 'flex',
        alignItems: 'flex-end',
        padding: 16,
        color: theme.accentInk,
        fontFamily: theme.mono,
        fontSize: 12,
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        opacity: 0.92,
      }}
    >
      {label}
    </div>
  );
};

function Nav({ s, theme }) {
  const links = s.links || [];
  const variant = s.variant || 'default';
  const overlay = variant === 'overlay' || variant === 'transparent';
  return (
    <nav
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
        padding: '20px 32px',
        borderBottom: overlay ? 'none' : `1px solid ${theme.line}`,
        background: overlay ? 'transparent' : theme.bg,
        color: overlay ? theme.bg : theme.ink,
        position: overlay ? 'absolute' : 'sticky',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 10,
      }}
    >
      <span style={{ fontFamily: theme.display, fontWeight: theme.displayWeight, letterSpacing: theme.tracking, color: overlay ? theme.bg : theme.ink }}>
        {theme.mark || ''}
        {s.mark || ''}
      </span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
        {links.map((l) => (
          <a
            key={l.label}
            href={l.href}
            style={{ color: overlay ? theme.bg : theme.muted, opacity: overlay ? 0.85 : 1, fontSize: 14, textDecoration: 'none' }}
          >
            {l.label}
          </a>
        ))}
        <span
          style={{
            background: theme.accent,
            color: theme.accentInk,
            borderRadius: 999,
            padding: '8px 16px',
            fontSize: 14,
            fontWeight: 500,
          }}
        >
          {s.cta}
        </span>
      </div>
    </nav>
  );
}

function Hero({ s, theme, brand }) {
  const photo = s.variant === 'poster' || s.variant === 'cinematic';
  const eyebrow = (
    <p style={{ fontFamily: theme.mono, fontSize: 12, letterSpacing: '0.12em', textTransform: 'uppercase', color: theme.accent, margin: 0 }}>
      {s.eyebrow}
    </p>
  );
  // The headline is split into characters so it can arrive one at a time.
  const title = (
    <h1
      className="r-hero-title"
      style={{
        fontFamily: theme.display,
        fontWeight: theme.displayWeight,
        letterSpacing: theme.tracking,
        fontSize: 'clamp(2rem, 5vw, 3.25rem)',
        lineHeight: 1.05,
        textTransform: theme.caps,
        margin: '12px 0 0',
        color: theme.ink,
      }}
    >
      {splitChars(s.title)}
    </h1>
  );
  const sub = (
    <p style={{ maxWidth: '34rem', margin: '18px 0 0', color: theme.muted, fontSize: 16, lineHeight: 1.6 }}>
      {s.sub}
    </p>
  );
  const chips = (s.chips || []).length ? (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 20 }}>
      {s.chips.map((c) => (
        <span
          key={c}
          style={{
            border: `1px solid ${theme.line}`,
            borderRadius: 999,
            padding: '6px 12px',
            fontSize: 13,
            color: theme.muted,
          }}
        >
          {c}
        </span>
      ))}
    </div>
  ) : null;
  const actions = (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 28 }}>
      <span
        style={{
          background: theme.accent,
          color: theme.accentInk,
          borderRadius: theme.radius,
          padding: '12px 20px',
          fontSize: 15,
          fontWeight: 500,
        }}
      >
        {s.primary}
      </span>
      <span
        style={{
          border: theme.border,
          borderRadius: theme.radius,
          padding: '12px 20px',
          fontSize: 15,
          color: theme.ink,
        }}
      >
        {s.secondary}
      </span>
    </div>
  );

  const text = (
    <div>
      {eyebrow}
      {title}
      {sub}
      {chips}
      {actions}
    </div>
  );

  // The variant decides the composition. This is what stops every generated
  // site looking like the same page.
  const variant = s.variant || 'split';

  if (variant === 'cinematic' || variant === 'poster') {
    return (
      <section
        className="r-hero"
        style={{
          position: 'relative',
          padding: '96px 32px',
          background: theme.ink,
          color: theme.bg,
          overflow: 'hidden',
        }}
      >
        <div className="r-parallax" data-parallax="0.2" style={{ position: 'absolute', inset: '-10% 0', opacity: 0.28 }}>
          <Photo label={brand?.name} theme={{ ...theme, bg: theme.ink, ink: theme.bg }} height={520} radius={0} src={s.photo} fill />
        </div>
        <div style={{ position: 'relative', maxWidth: '760px', margin: '0 auto', textAlign: 'center' }}>
          <div style={{ color: theme.accent }}>{eyebrow}</div>
          <div style={{ color: theme.bg }}>{title}</div>
          <p style={{ maxWidth: '38rem', margin: '18px auto 0', color: theme.bg, opacity: 0.82, fontSize: 16, lineHeight: 1.6 }}>
            {s.sub}
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 12, marginTop: 28 }}>{actions}</div>
        </div>
      </section>
    );
  }

  if (variant === 'centered' || variant === 'booking') {
    return (
      <section
        className="r-hero"
        style={{
          display: 'grid',
          placeItems: 'center',
          textAlign: 'center',
          padding: '88px 32px',
          background: theme.bg,
        }}
      >
        <div style={{ maxWidth: '760px' }}>
          {eyebrow}
          {title}
          <p style={{ maxWidth: '38rem', margin: '18px auto 0', color: theme.muted, fontSize: 16, lineHeight: 1.6 }}>
            {s.sub}
          </p>
          {variant === 'booking' ? (
            <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 10, marginTop: 24 }}>
              {(s.chips || []).map((c) => (
                <span
                  key={c}
                  style={{
                    background: theme.surface,
                    borderRadius: theme.radius,
                    padding: '10px 16px',
                    fontSize: 14,
                    color: theme.ink,
                  }}
                >
                  {c}
                </span>
              ))}
            </div>
          ) : null}
          <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 12, marginTop: 28 }}>{actions}</div>
        </div>
      </section>
    );
  }

  if (variant === 'fullscreen') {
    return (
      <section
        className="r-hero"
        style={{
          minHeight: '86vh',
          display: 'grid',
          placeItems: 'center',
          textAlign: 'center',
          padding: '96px 32px',
          background: theme.bg,
        }}
      >
        <div style={{ maxWidth: '840px' }}>
          {eyebrow}
          {title}
          <p style={{ maxWidth: '38rem', margin: '20px auto 0', color: theme.muted, fontSize: 17, lineHeight: 1.6 }}>
            {s.sub}
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 12, marginTop: 32 }}>
            {actions}
          </div>
        </div>
      </section>
    );
  }

  if (variant === 'immersive') {
    return (
      <section
        className="r-hero"
        style={{ position: 'relative', minHeight: '78vh', display: 'grid', alignItems: 'end', padding: '72px 32px', overflow: 'hidden' }}
      >
        <div className="r-parallax" data-parallax="0.26" style={{ position: 'absolute', inset: '-14% 0', opacity: 0.4 }}>
          <Photo label={brand?.name} theme={{ ...theme, bg: theme.ink, ink: theme.bg }} height={560} radius={0} src={s.photo} fill />
        </div>
        <div style={{ position: 'relative', maxWidth: '720px' }}>
          <div style={{ color: theme.accent }}>{eyebrow}</div>
          <div style={{ color: theme.bg }}>{title}</div>
          <p style={{ margin: '16px 0 0', color: theme.bg, opacity: 0.85, fontSize: 16, lineHeight: 1.6 }}>{s.sub}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 28 }}>{actions}</div>
        </div>
      </section>
    );
  }

  if (variant === 'wide-photo') {
    return (
      <section className="r-hero" style={{ background: theme.bg }}>
        <div style={{ maxWidth: '1080px', margin: '0 auto', padding: '72px 32px 0', textAlign: 'center' }}>
          {eyebrow}
          {title}
          <p style={{ maxWidth: '36rem', margin: '18px auto 0', color: theme.muted, fontSize: 16, lineHeight: 1.6 }}>
            {s.sub}
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 12, marginTop: 28 }}>{actions}</div>
        </div>
        <div style={{ margin: '48px 0 0' }}>
          <Photo label={brand?.name} theme={theme} height={380} radius={0} src={s.photo} />
        </div>
      </section>
    );
  }

  if (variant === 'portrait') {
    return (
      <section
        className="r-hero"
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0,0.85fr) minmax(0,1.15fr)',
          gap: 48,
          alignItems: 'center',
          padding: '72px 32px',
          background: theme.bg,
        }}
      >
        <Photo label={brand?.name} theme={theme} height={520} radius={theme.cardRadius} src={s.photo} />
        <div>
          {eyebrow}
          {title}
          <p style={{ maxWidth: '32rem', margin: '18px 0 0', color: theme.muted, fontSize: 16, lineHeight: 1.6 }}>
            {s.sub}
          </p>
          {chips}
          {actions}
        </div>
      </section>
    );
  }

  if (variant === 'bold') {
    return (
      <section className="r-hero" style={{ background: theme.accent, color: theme.accentInk, padding: '88px 32px' }}>
        <div style={{ maxWidth: '900px', margin: '0 auto' }}>
          <p
            style={{
              fontFamily: theme.mono,
              fontSize: 12,
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: theme.accentInk,
              opacity: 0.8,
              margin: 0,
            }}
          >
            {s.eyebrow}
          </p>
          <p
            style={{
              fontFamily: theme.display,
              fontWeight: theme.displayWeight,
              letterSpacing: theme.tracking,
              fontSize: 'clamp(2.5rem, 8vw, 5.5rem)',
              lineHeight: 0.96,
              textTransform: theme.caps,
              margin: '18px 0 0',
              color: theme.accentInk,
            }}
          >
            {s.title}
          </p>
          <p style={{ maxWidth: '34rem', margin: '20px 0 0', color: theme.accentInk, opacity: 0.86, fontSize: 16, lineHeight: 1.6 }}>
            {s.sub}
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 28 }}>{actions}</div>
        </div>
      </section>
    );
  }

  if (variant === 'oversized') {
    return (
      <section className="r-hero" style={{ background: theme.bg, padding: '64px 32px 80px' }}>
        <p
          style={{
            fontFamily: theme.display,
            fontWeight: theme.displayWeight,
            letterSpacing: theme.tracking,
            fontSize: 'clamp(3rem, 13vw, 10rem)',
            lineHeight: 0.88,
            textTransform: theme.caps,
            margin: 0,
            color: theme.ink,
          }}
        >
          {s.title}
        </p>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 24,
            marginTop: 32,
            borderTop: theme.border,
            paddingTop: 24,
          }}
        >
          <p style={{ maxWidth: '30rem', margin: 0, color: theme.muted, fontSize: 16, lineHeight: 1.6 }}>{s.sub}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>{actions}</div>
        </div>
      </section>
    );
  }

  if (variant === 'dreamy') {
    return (
      <section
        className="r-hero"
        style={{
          position: 'relative',
          padding: '104px 32px',
          textAlign: 'center',
          background: `linear-gradient(160deg, ${theme.surface} 0%, ${theme.bg} 58%, ${theme.accent}2e 100%)`,
          overflow: 'hidden',
        }}
      >
        <div
          className="r-parallax"
          data-parallax="0.14"
          style={{
            position: 'absolute',
            width: '520px',
            height: '520px',
            right: '-120px',
            top: '-160px',
            borderRadius: '50%',
            background: `radial-gradient(circle, ${theme.accent}33 0%, transparent 68%)`,
            filter: 'blur(6px)',
          }}
        />
        <div style={{ position: 'relative', maxWidth: '760px', margin: '0 auto' }}>
          {eyebrow}
          {title}
          <p style={{ maxWidth: '36rem', margin: '18px auto 0', color: theme.muted, fontSize: 16, lineHeight: 1.7 }}>
            {s.sub}
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 12, marginTop: 28 }}>{actions}</div>
        </div>
      </section>
    );
  }

  if (variant === 'wordmark') {
    return (
      <section
        className="r-hero"
        style={{ padding: '96px 32px 72px', textAlign: 'center', background: theme.bg }}
      >
        <p
          style={{
            fontFamily: theme.display,
            fontWeight: theme.displayWeight,
            letterSpacing: theme.tracking,
            fontSize: 'clamp(2.75rem, 11vw, 8rem)',
            lineHeight: 0.94,
            textTransform: theme.caps,
            margin: 0,
            color: theme.ink,
          }}
        >
          {s.title}
        </p>
        <p style={{ maxWidth: '34rem', margin: '24px auto 0', color: theme.muted, fontSize: 16, lineHeight: 1.6 }}>
          {s.sub}
        </p>
      </section>
    );
  }

  if (variant === 'minimal') {
    return (
      <section className="r-hero" style={{ padding: '84px 32px', background: theme.bg }}>
        <div style={{ maxWidth: '680px' }}>
          {eyebrow}
          {title}
          <p style={{ margin: '18px 0 0', color: theme.muted, fontSize: 16, lineHeight: 1.6 }}>{s.sub}</p>
        </div>
      </section>
    );
  }

  if (variant === 'personal') {
    return (
      <section
        className="r-hero"
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0,0.8fr) minmax(0,1.2fr)',
          gap: 48,
          alignItems: 'center',
          padding: '72px 32px',
          background: theme.bg,
        }}
      >
        <div className="r-pin-media">
          <Photo label={brand?.name} theme={theme} height={440} radius={theme.cardRadius} src={s.photo} />
        </div>
        <div>
          {eyebrow}
          <h2
            style={{
              fontFamily: theme.display,
              fontWeight: theme.displayWeight,
              letterSpacing: theme.tracking,
              fontSize: 'clamp(1.75rem, 4vw, 2.75rem)',
              lineHeight: 1.12,
              textTransform: theme.caps,
              margin: '12px 0 0',
              color: theme.ink,
            }}
          >
            {s.sub}
          </h2>
          <p style={{ margin: '18px 0 0', color: theme.muted, fontSize: 16, lineHeight: 1.6 }}>
            {s.title}. Everything here is done by the people you will meet.
          </p>
          {chips}
          {actions}
        </div>
      </section>
    );
  }

  return (
    <section
      className="r-hero"
      style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)',
        gap: 40,
        alignItems: 'center',
        padding: '64px 32px',
        background: theme.bg,
      }}
    >
      {text}
      <Photo label={brand?.name} theme={theme} height={360} radius={theme.cardRadius} src={s.photo} />
    </section>
  );
}

function Section({ theme, children, tone, style }) {
  return (
    <section
      style={{
        padding: '56px 32px',
        background: tone === 'dark' ? theme.ink : tone === 'accent' ? theme.surface : theme.bg,
        color: tone === 'dark' ? theme.bg : theme.ink,
        ...(style || {}),
      }}
    >
      <div style={{ maxWidth: '1080px', margin: '0 auto' }}>{children}</div>
    </section>
  );
}

function Eyebrow({ theme, children, dark }) {
  return (
    <p
      style={{
        fontFamily: theme.mono,
        fontSize: 12,
        letterSpacing: '0.12em',
        textTransform: 'uppercase',
        color: dark ? theme.accent2 : theme.accent,
        margin: 0,
      }}
    >
      {children}
    </p>
  );
}

function Heading({ theme, children, dark }) {
  return (
    <h2
      style={{
        fontFamily: theme.display,
        fontWeight: theme.displayWeight,
        letterSpacing: theme.tracking,
        fontSize: 'clamp(1.5rem, 3.2vw, 2.25rem)',
        lineHeight: 1.1,
        textTransform: theme.caps,
        margin: '10px 0 0',
        color: dark ? theme.bg : theme.ink,
      }}
    >
      {children}
    </h2>
  );
}

function Trust({ s, theme }) {
  return (
    <Section theme={theme} tone="surface">
      <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
        {(s.items || []).map((item) => (
          <div key={item} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <span style={{ color: theme.accent, fontSize: 16, lineHeight: 1.4 }}>✓</span>
            <span style={{ color: theme.muted, fontSize: 15 }}>{item}</span>
          </div>
        ))}
      </div>
    </Section>
  );
}

function Marquee({ s, theme }) {
  const items = s.items || [];
  return (
    <div
      style={{
        overflow: 'hidden',
        borderTop: `1px solid ${theme.line}`,
        borderBottom: `1px solid ${theme.line}`,
        background: theme.accent,
        color: theme.accentInk,
        padding: '14px 0',
      }}
    >
      <div
        className="r-marquee-track"
        data-skew
        style={{ display: 'flex', gap: 36, whiteSpace: 'nowrap', fontFamily: theme.mono, fontSize: 13, letterSpacing: '0.1em', textTransform: 'uppercase' }}
      >
        {items.map((i) => (
          <span key={i}>{i}</span>
        ))}
      </div>
    </div>
  );
}

function Services({ s, theme }) {
  const items = s.items || [];
  const variant = s.variant || 'cards';

  // A price list, for businesses where the price is the point.
  if (variant === 'price' || variant === 'list') {
    return (
      <Section theme={theme}>
        <Eyebrow theme={theme}>{s.eyebrow}</Eyebrow>
        <Heading theme={theme}>{s.title}</Heading>
        <div style={{ marginTop: 28, borderTop: theme.border }}>
          {items.map((it) => (
            <div
              key={it.name}
              style={{
                display: 'flex',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                gap: 24,
                padding: '18px 0',
                borderBottom: theme.border,
              }}
            >
              <span>
                <span style={{ display: 'block', fontFamily: theme.display, fontWeight: theme.displayWeight, fontSize: 18, letterSpacing: theme.tracking }}>
                  {it.name}
                </span>
                {variant === 'price' && it.desc ? (
                  <span style={{ display: 'block', color: theme.muted, fontSize: 14, marginTop: 4 }}>{it.desc}</span>
                ) : null}
              </span>
              {it.price || it.duration ? (
                <span style={{ fontFamily: theme.mono, fontSize: 14, color: theme.ink, whiteSpace: 'nowrap' }}>
                  {[it.price, it.duration].filter(Boolean).join(' · ')}
                </span>
              ) : null}
            </div>
          ))}
        </div>
      </Section>
    );
  }

  // A numbered run, for process-heavy businesses.
  if (variant === 'numbered') {
    return (
      <Section theme={theme}>
        <Eyebrow theme={theme}>{s.eyebrow}</Eyebrow>
        <Heading theme={theme}>{s.title}</Heading>
        <div style={{ marginTop: 28, display: 'grid', gap: 0 }}>
          {items.map((it) => (
            <div
              key={it.name}
              style={{
                display: 'grid',
                gridTemplateColumns: '72px minmax(0,1fr)',
                gap: 20,
                padding: '26px 0',
                borderTop: theme.border,
                alignItems: 'start',
              }}
            >
              <span
                style={{
                  fontFamily: theme.display,
                  fontWeight: theme.displayWeight,
                  fontSize: 34,
                  lineHeight: 1,
                  color: theme.accent,
                }}
              >
                {it.index || '·'}
              </span>
              <span>
                <span style={{ display: 'block', fontFamily: theme.display, fontWeight: theme.displayWeight, fontSize: 19, letterSpacing: theme.tracking }}>
                  {it.name}
                </span>
                <span style={{ display: 'block', color: theme.muted, fontSize: 14, lineHeight: 1.6, marginTop: 6 }}>
                  {it.desc}
                </span>
              </span>
            </div>
          ))}
        </div>
      </Section>
    );
  }

  // Tiles: a grid with no card chrome, just blocks.
  if (variant === 'tiles') {
    return (
      <Section theme={theme}>
        <Eyebrow theme={theme}>{s.eyebrow}</Eyebrow>
        <Heading theme={theme}>{s.title}</Heading>
        <div
          style={{
            display: 'grid',
            gap: 1,
            marginTop: 32,
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            background: theme.line,
            border: theme.border,
          }}
        >
          {items.map((it) => (
            <div key={it.name} style={{ background: theme.bg, padding: 26 }}>
              <p style={{ fontFamily: theme.mono, fontSize: 12, color: theme.accent, margin: 0 }}>{it.index}</p>
              <h3 style={{ fontFamily: theme.display, fontWeight: theme.displayWeight, margin: '10px 0 0', fontSize: 19, letterSpacing: theme.tracking }}>
                {it.name}
              </h3>
              <p style={{ color: theme.muted, fontSize: 14, lineHeight: 1.6, margin: '8px 0 0' }}>{it.desc}</p>
            </div>
          ))}
        </div>
      </Section>
    );
  }

  // Soft: generous, rounded, quiet.
  if (variant === 'soft') {
    return (
      <Section theme={theme} tone="surface">
        <Eyebrow theme={theme}>{s.eyebrow}</Eyebrow>
        <Heading theme={theme}>{s.title}</Heading>
        <div
          style={{
            display: 'grid',
            gap: 20,
            marginTop: 32,
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          }}
        >
          {items.map((it) => (
            <div key={it.name} style={{ background: theme.bg, borderRadius: theme.cardRadius, padding: 30 }}>
              <h3 style={{ fontFamily: theme.display, fontWeight: theme.displayWeight, margin: 0, fontSize: 19, letterSpacing: theme.tracking }}>
                {it.name}
              </h3>
              <p style={{ color: theme.muted, fontSize: 14, lineHeight: 1.7, margin: '10px 0 0' }}>{it.desc}</p>
              {it.price || it.duration ? (
                <p style={{ fontFamily: theme.mono, fontSize: 13, color: theme.accent, margin: '16px 0 0' }}>
                  {[it.price, it.duration].filter(Boolean).join(' · ')}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      </Section>
    );
  }

  // Feature: one service leads, the rest sit beneath it.
  if (variant === 'feature') {
    const [lead, ...rest] = items;
    return (
      <Section theme={theme}>
        <Eyebrow theme={theme}>{s.eyebrow}</Eyebrow>
        <Heading theme={theme}>{s.title}</Heading>
        {lead ? (
          <div
            style={{
              marginTop: 30,
              display: 'grid',
              gap: 28,
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              alignItems: 'center',
            }}
          >
            <div>
              <h3 style={{ fontFamily: theme.display, fontWeight: theme.displayWeight, fontSize: 'clamp(1.5rem, 3vw, 2.25rem)', letterSpacing: theme.tracking, margin: 0 }}>
                {lead.name}
              </h3>
              <p style={{ color: theme.muted, fontSize: 15, lineHeight: 1.7, margin: '12px 0 0' }}>{lead.desc}</p>
              {lead.price || lead.duration ? (
                <p style={{ fontFamily: theme.mono, fontSize: 13, color: theme.accent, margin: '16px 0 0' }}>
                  {[lead.price, lead.duration].filter(Boolean).join(' · ')}
                </p>
              ) : null}
            </div>
            <Photo label={lead.name} theme={theme} height={280} radius={theme.cardRadius} />
          </div>
        ) : null}
        {rest.length ? (
          <div style={{ marginTop: 32, display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
            {rest.map((it) => (
              <div key={it.name} style={{ borderTop: theme.border, paddingTop: 14 }}>
                <p style={{ fontFamily: theme.display, fontWeight: theme.displayWeight, fontSize: 16, letterSpacing: theme.tracking, margin: 0 }}>
                  {it.name}
                </p>
                <p style={{ color: theme.muted, fontSize: 14, lineHeight: 1.6, margin: '6px 0 0' }}>{it.desc}</p>
              </div>
            ))}
          </div>
        ) : null}
      </Section>
    );
  }

  // Cards: the default.
  return (
    <Section theme={theme}>
      <Eyebrow theme={theme}>{s.eyebrow}</Eyebrow>
      <Heading theme={theme}>{s.title}</Heading>
      <div
        style={{
          display: 'grid',
          gap: 16,
          marginTop: 32,
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        }}
      >
        {items.map((it) => (
          <article
            key={it.name}
            style={{
              border: theme.border,
              borderRadius: theme.cardRadius,
              padding: 20,
              background: theme.surface,
              boxShadow: theme.shadow,
            }}
          >
            {it.index ? (
              <p style={{ fontFamily: theme.mono, fontSize: 12, color: theme.accent, margin: 0 }}>{it.index}</p>
            ) : null}
            <h3 style={{ fontFamily: theme.display, fontWeight: theme.displayWeight, margin: '8px 0 0', fontSize: 18, letterSpacing: theme.tracking }}>
              {it.name}
            </h3>
            <p style={{ color: theme.muted, fontSize: 14, lineHeight: 1.6, margin: '8px 0 0' }}>{it.desc}</p>
            {it.price || it.duration ? (
              <p style={{ fontFamily: theme.mono, fontSize: 13, color: theme.ink, margin: '14px 0 0' }}>
                {[it.price, it.duration].filter(Boolean).join(' · ')}
              </p>
            ) : null}
          </article>
        ))}
      </div>
    </Section>
  );
}

// The motion runtime counts up any [data-count] node. Only a value that
// starts with a number can be counted; everything else ("Same day") stays
// as written. The suffix is whatever follows the number.
const COUNT_VALUE = /^([-+]?\d[\d,]*(?:\.\d+)?)([\s\S]*)$/;

function counterFor(value) {
  const m = String(value ?? '').match(COUNT_VALUE);
  if (!m) return null;
  return { count: m[1].replace(/,/g, ''), suffix: m[2] };
}

function Stats({ s, theme }) {
  const variant = s.variant || 'band';
  const items = (s.items || []).map((it) => ({ ...it, counter: counterFor(it.value) }));

  // Impact: the numbers sit on a dark band and fill the width.
  if (variant === 'impact') {
    return (
      <Section theme={theme} tone="dark">
        <div style={{ display: 'grid', gap: 32, gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
          {items.map((it) => (
            <div key={it.label}>
              <p
                className="r-count"
                data-count={it.counter ? it.counter.count : undefined}
                data-suffix={it.counter ? it.counter.suffix : undefined}
                style={{ fontFamily: theme.display, fontWeight: theme.displayWeight, fontSize: 'clamp(2.25rem, 5vw, 3.75rem)', letterSpacing: theme.tracking, margin: 0, color: theme.accent }}
              >
                {it.value}
              </p>
              <p style={{ color: theme.bg, opacity: 0.8, fontSize: 14, margin: '8px 0 0' }}>{it.label}</p>
            </div>
          ))}
        </div>
      </Section>
    );
  }

  return (
    <Section theme={theme} tone="surface">
      <div style={{ display: 'grid', gap: 24, gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
        {items.map((it) => (
          <div key={it.label}>
            <p
              className="r-count"
              data-count={it.counter ? it.counter.count : undefined}
              data-suffix={it.counter ? it.counter.suffix : undefined}
              style={{ fontFamily: theme.display, fontWeight: theme.displayWeight, fontSize: 'clamp(1.75rem, 3.5vw, 2.75rem)', letterSpacing: theme.tracking, margin: 0, color: theme.ink }}
            >
              {it.value}
            </p>
            <p style={{ color: theme.muted, fontSize: 14, margin: '6px 0 0' }}>{it.label}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}

function About({ s, theme }) {
  const variant = s.variant || 'panel';

  // Split: the story and a panel of points side by side, with the panel
  // tinted so the two halves read as different things.
  if (variant === 'split') {
    return (
      <Section theme={theme}>
        <div style={{ display: 'grid', gap: 0, gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', border: theme.border, borderRadius: theme.cardRadius, overflow: 'hidden' }}>
          <div style={{ padding: '40px 36px', background: theme.bg }}>
            <Eyebrow theme={theme}>{s.eyebrow}</Eyebrow>
            <Heading theme={theme}>{s.title}</Heading>
            {s.line ? (
              <p style={{ fontFamily: theme.display, fontSize: 18, color: theme.accent, marginTop: 16, lineHeight: 1.5 }}>{s.line}</p>
            ) : null}
            <div style={{ marginTop: 20 }}>
              {(s.paragraphs || []).map((p) => (
                <p key={p.slice(0, 24)} style={{ color: theme.muted, fontSize: 15, lineHeight: 1.7, margin: '0 0 14px' }}>
                  {p}
                </p>
              ))}
            </div>
          </div>
          <div style={{ padding: '40px 36px', background: theme.surface }}>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 14 }}>
              {(s.points || []).map((pt) => (
                <li key={pt} style={{ display: 'flex', gap: 10, color: theme.ink, fontSize: 15, lineHeight: 1.5 }}>
                  <span style={{ color: theme.accent }}>✓</span>
                  {pt}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>
    );
  }

  return (
    <Section theme={theme}>
      <div style={{ display: 'grid', gap: 32, gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
        <div>
          <Eyebrow theme={theme}>{s.eyebrow}</Eyebrow>
          <Heading theme={theme}>{s.title}</Heading>
          {s.line ? (
            <p style={{ fontFamily: theme.display, fontSize: 18, color: theme.accent, marginTop: 16, lineHeight: 1.5 }}>
              {s.line}
            </p>
          ) : null}
        </div>
        <div>
          {(s.paragraphs || []).map((p) => (
            <p key={p.slice(0, 24)} style={{ color: theme.muted, fontSize: 15, lineHeight: 1.7, margin: '0 0 14px' }}>
              {p}
            </p>
          ))}
          <ul style={{ listStyle: 'none', padding: 0, margin: '20px 0 0', display: 'grid', gap: 10 }}>
            {(s.points || []).map((pt) => (
              <li key={pt} style={{ display: 'flex', gap: 10, color: theme.ink, fontSize: 14 }}>
                <span style={{ color: theme.accent }}>✓</span>
                {pt}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  );
}

function Process({ s, theme }) {
  return (
    <Section theme={theme} tone="surface">
      <Eyebrow theme={theme}>{s.eyebrow}</Eyebrow>
      <Heading theme={theme}>{s.title}</Heading>
      <div style={{ display: 'grid', gap: 20, marginTop: 32, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
        {(s.steps || []).map((st, i) => (
          <div key={st.title}>
            <p style={{ fontFamily: theme.mono, fontSize: 12, color: theme.accent, margin: 0 }}>
              {String(i + 1).padStart(2, '0')}
            </p>
            <h3 style={{ fontFamily: theme.display, fontWeight: theme.displayWeight, margin: '8px 0 0', fontSize: 17, letterSpacing: theme.tracking }}>
              {st.title}
            </h3>
            <p style={{ color: theme.muted, fontSize: 14, lineHeight: 1.6, margin: '6px 0 0' }}>{st.desc}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}

function Gallery({ s, theme }) {
  const count = s.count || 6;
  const quiet = (s.variant || 'grid') === 'quiet';

  // Quiet: one wide picture, then a thin strip. Less noise.
  if (quiet) {
    return (
      <Section theme={theme}>
        <Eyebrow theme={theme}>{s.eyebrow}</Eyebrow>
        {s.title ? <Heading theme={theme}>{s.title}</Heading> : null}
        <div style={{ marginTop: 28 }}>
          <Photo label={`${s.eyebrow} 1`} theme={theme} height={380} radius={theme.cardRadius} src={s.images?.[0] || null} />
        </div>
        <div style={{ display: 'grid', gap: 10, marginTop: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
          {Array.from({ length: Math.min(count - 1, 4) }).map((_, i) => (
            <Photo key={i} label={`${s.eyebrow} ${i + 2}`} theme={theme} height={140} radius={theme.radius} src={s.images?.[(i + 1) % Math.max(1, s.images?.length || 1)] || null} />
          ))}
        </div>
      </Section>
    );
  }

  return (
    <Section theme={theme}>
      <Eyebrow theme={theme}>{s.eyebrow}</Eyebrow>
      {s.title ? <Heading theme={theme}>{s.title}</Heading> : null}
      <div style={{ display: 'grid', gap: 12, marginTop: 28, gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
        {Array.from({ length: count }).map((_, i) => (
          <Photo key={i} label={`${s.eyebrow} ${i + 1}`} theme={theme} height={200} radius={theme.radius} src={s.images?.length ? s.images[i % s.images.length] : null} />
        ))}
      </div>
    </Section>
  );
}

function Testimonials({ s, theme }) {
  return (
    <Section theme={theme} tone="surface">
      <Eyebrow theme={theme}>{s.eyebrow}</Eyebrow>
      <Heading theme={theme}>{s.title}</Heading>
      <div style={{ display: 'grid', gap: 16, marginTop: 32, gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
        {(s.items || []).map((t) => (
          <figure
            key={t.name}
            style={{
              margin: 0,
              border: theme.border,
              borderRadius: theme.cardRadius,
              padding: 22,
              background: theme.bg,
              boxShadow: theme.shadow,
            }}
          >
            <blockquote style={{ margin: 0, fontFamily: theme.display, fontSize: 17, lineHeight: 1.5, letterSpacing: theme.tracking }}>
              “{t.quote}”
            </blockquote>
            <figcaption style={{ marginTop: 14, fontSize: 13, color: theme.muted }}>
              <strong style={{ color: theme.ink, fontWeight: 600 }}>{t.name}</strong> · {t.detail}
            </figcaption>
          </figure>
        ))}
      </div>
    </Section>
  );
}

function Team({ s, theme }) {
  return (
    <Section theme={theme}>
      <Eyebrow theme={theme}>{s.eyebrow}</Eyebrow>
      <Heading theme={theme}>{s.title}</Heading>
      <div style={{ display: 'grid', gap: 20, marginTop: 32, gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
        {(s.members || []).map((m) => (
          <div key={m.name}>
            <Photo label={m.name} theme={theme} height={220} radius={theme.radius} src={s.images?.length ? s.images[(s.members || []).indexOf(m) % s.images.length] : null} />
            <h3 style={{ fontFamily: theme.display, fontWeight: theme.displayWeight, margin: '14px 0 0', fontSize: 17 }}>{m.name}</h3>
            <p style={{ color: theme.muted, fontSize: 14, margin: '4px 0 0' }}>{m.role}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}

function Events({ s, theme }) {
  return (
    <Section theme={theme} tone="surface">
      <Eyebrow theme={theme}>{s.eyebrow}</Eyebrow>
      <Heading theme={theme}>{s.title}</Heading>
      <div style={{ display: 'grid', gap: 12, marginTop: 28 }}>
        {(s.items || []).map((it) => (
          <div
            key={it.title}
            style={{
              display: 'flex',
              gap: 18,
              alignItems: 'center',
              border: theme.border,
              borderRadius: theme.radius,
              padding: 16,
              background: theme.bg,
            }}
          >
            <span style={{ fontFamily: theme.mono, fontSize: 13, color: theme.accent }}>{it.date}</span>
            <span style={{ fontFamily: theme.display, fontWeight: theme.displayWeight, fontSize: 16 }}>{it.title}</span>
            <span style={{ marginLeft: 'auto', color: theme.muted, fontSize: 14 }}>{it.place}</span>
          </div>
        ))}
      </div>
    </Section>
  );
}

function Visit({ s, theme }) {
  return (
    <Section theme={theme}>
      <div style={{ display: 'grid', gap: 32, gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
        <div>
          <Eyebrow theme={theme}>{s.eyebrow}</Eyebrow>
          <Heading theme={theme}>{s.title}</Heading>
          <p style={{ color: theme.muted, fontSize: 15, marginTop: 16, lineHeight: 1.7 }}>{s.address}</p>
          <p style={{ color: theme.ink, fontSize: 15, marginTop: 8 }}>
            {s.phone} · {s.email}
          </p>
        </div>
        <div style={{ border: theme.border, borderRadius: theme.cardRadius, padding: 20, background: theme.surface }}>
          {(s.hours || []).map((h) => (
            <div key={h.d} style={{ display: 'flex', justifyContent: 'space-between', gap: 16, padding: '8px 0', borderBottom: `1px solid ${theme.line}`, fontSize: 14 }}>
              <span style={{ color: theme.ink }}>{h.d}</span>
              <span style={{ color: theme.muted }}>{h.h}</span>
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
}

function Schedule({ s, theme }) {
  return (
    <Section theme={theme} tone="surface">
      <Eyebrow theme={theme}>{s.eyebrow}</Eyebrow>
      <Heading theme={theme}>{s.title}</Heading>
      <div style={{ display: 'grid', gap: 12, marginTop: 28 }}>
        {(s.items || []).map((it) => (
          <div key={it.d} style={{ display: 'flex', gap: 18, alignItems: 'baseline', borderBottom: `1px solid ${theme.line}`, paddingBottom: 10 }}>
            <span style={{ fontFamily: theme.display, fontWeight: theme.displayWeight, minWidth: 120 }}>{it.d}</span>
            <span style={{ fontFamily: theme.mono, fontSize: 14, color: theme.muted }}>{it.h}</span>
            <span style={{ marginLeft: 'auto', color: theme.muted, fontSize: 13 }}>{it.note}</span>
          </div>
        ))}
      </div>
    </Section>
  );
}

function Principles({ s, theme }) {
  const navy = (s.variant || 'dark') === 'navy';
  return (
    <Section theme={theme} tone="dark" style={navy ? { background: '#111827' } : undefined}>
      <Eyebrow theme={theme} dark>{s.eyebrow}</Eyebrow>
      <Heading theme={theme} dark>{s.title}</Heading>
      <div style={{ display: 'grid', gap: 16, marginTop: 28, gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
        {(s.items || []).map((it) => (
          <p key={it} style={{ fontFamily: theme.display, fontSize: 18, letterSpacing: theme.tracking, margin: 0, color: theme.bg }}>
            {it}
          </p>
        ))}
      </div>
    </Section>
  );
}

function Signature({ s, theme }) {
  return (
    <Section theme={theme}>
      <Eyebrow theme={theme}>{s.eyebrow}</Eyebrow>
      <Heading theme={theme}>{s.title}</Heading>
      <div style={{ display: 'grid', gap: 16, marginTop: 28, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
        {(s.items || []).map((it) => (
          <div key={it.name} style={{ border: theme.border, borderRadius: theme.cardRadius, padding: 20, background: theme.surface }}>
            <h3 style={{ fontFamily: theme.display, fontWeight: theme.displayWeight, margin: 0, fontSize: 17 }}>{it.name}</h3>
            <p style={{ color: theme.muted, fontSize: 14, margin: '6px 0 0' }}>{it.desc}</p>
            <p style={{ fontFamily: theme.mono, fontSize: 13, margin: '12px 0 0', color: theme.ink }}>{it.price}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}

function Faq({ s, theme }) {
  return (
    <Section theme={theme} tone="surface">
      <Eyebrow theme={theme}>{s.eyebrow}</Eyebrow>
      <Heading theme={theme}>{s.title}</Heading>
      <div style={{ marginTop: 24, borderTop: `1px solid ${theme.line}` }}>
        {(s.items || []).map((f) => (
          <div key={f.q} style={{ padding: '18px 0', borderBottom: `1px solid ${theme.line}` }}>
            <p style={{ fontFamily: theme.display, fontWeight: theme.displayWeight, margin: 0, fontSize: 17, letterSpacing: theme.tracking }}>
              {f.q}
            </p>
            <p style={{ color: theme.muted, fontSize: 15, lineHeight: 1.7, margin: '8px 0 0' }}>{f.a}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}

function Cta({ s, theme }) {
  const navy = (s.variant || 'default') === 'navy';
  return (
    <section style={{ padding: '64px 32px', background: navy ? '#111827' : theme.accent, color: theme.accentInk }}>
      <div style={{ maxWidth: 1080, margin: '0 auto', display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h2 style={{ fontFamily: theme.display, fontWeight: theme.displayWeight, letterSpacing: theme.tracking, fontSize: 'clamp(1.5rem, 3vw, 2.25rem)', margin: 0, textTransform: theme.caps }}>
            {s.title}
          </h2>
          <p style={{ margin: '10px 0 0', opacity: 0.9, fontSize: 16, maxWidth: '32rem' }}>{s.sub}</p>
        </div>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <span style={{ background: theme.accentInk, color: theme.accent, borderRadius: theme.radius, padding: '12px 20px', fontWeight: 500, fontSize: 15 }}>
            {s.primary}
          </span>
          <span style={{ border: `1px solid ${theme.accentInk}`, borderRadius: theme.radius, padding: '12px 20px', fontSize: 15 }}>
            {s.secondary}
          </span>
        </div>
      </div>
    </section>
  );
}

// Text-led heroes get one full-bleed photograph underneath, so a template
// without a picture hero still reads as a finished page rather than a
// colour block.
function HeroBand({ photo, theme }) {
  return (
    <div style={{ padding: '0 32px 8px', background: theme.bg }}>
      <div
        className="r-parallax"
        data-parallax="0.18"
        style={{
          maxWidth: 1080,
          margin: '0 auto',
          aspectRatio: '21 / 9',
          maxHeight: 520,
          overflow: 'hidden',
          borderRadius: theme.cardRadius,
          background: theme.surface,
        }}
      >
        <img
          src={photo}
          alt=""
          loading="lazy"
          decoding="async"
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      </div>
    </div>
  );
}

function Footer({ s, theme }) {
  return (
    <footer style={{ padding: '40px 32px', borderTop: `1px solid ${theme.line}`, background: theme.bg }}>
      <div style={{ maxWidth: 1080, margin: '0 auto', display: 'flex', flexWrap: 'wrap', gap: 24, justifyContent: 'space-between' }}>
        <div>
          <p style={{ fontFamily: theme.display, fontWeight: theme.displayWeight, fontSize: 18, margin: 0, letterSpacing: theme.tracking }}>
            {s.name}
          </p>
          <p style={{ color: theme.muted, fontSize: 14, margin: '8px 0 0', maxWidth: '30rem', lineHeight: 1.6 }}>{s.blurb}</p>
        </div>
        <div style={{ textAlign: 'right', fontSize: 14, color: theme.muted }}>
          <p style={{ margin: 0 }}>{s.phone}</p>
          <p style={{ margin: '4px 0 0' }}>{s.email}</p>
          <p style={{ margin: '4px 0 0' }}>{s.city}</p>
        </div>
      </div>
    </footer>
  );
}

export default function SiteRenderer(props) {
  const { site, mia, onAsk, acceptsRequests } = props;
  const scene = heroScene(site?.media?.scene);
  useEffect(() => {
    if (!scene) return;
    import('@google/model-viewer').catch((error) => console.error('Could not load the 3D viewer.', error));
  }, [scene]);

  const styles=site?.design?.special && <style>{specialCss(site.design.special)}</style>;
  const talk = props.onTalk || (onAsk && (() => onAsk('')));
  if (site?.design?.pagePlan || site?.design?.cinematic) {
    const Page = site.design.pagePlan ? PlannedWebsite : CinematicPage;
    const branding = brandBoardCss(site.design.brandBoard);
    return <><Page site={site} onTalk={talk} />{styles}{branding && <style>{branding}</style>}</>;
  }
  const authored = authoredTemplateFor(site?.design);
  const composition = scratchComposition(site);
  const contextual = onAsk && !site?.example && (visitorNextStep(site) || site?.sections?.some(s => !s.hidden &&
    (s.type === 'showcase' && s.items?.length || composition && s.type === 'services')));
  const page = authored ? <AuthoredSite site={site} template={authored} mia={contextual ? mia : undefined} onAsk={contextual ? onAsk : undefined} />
    : site?.design ? <DesignedPage site={site} mia={contextual ? mia : undefined} acceptsRequests={contextual && acceptsRequests} /> : <TemplateSite {...props} />;
  const content = contextual && !authored ? <div style={{display:'contents'}} onClick={event => {
    const button = event.target.closest('button[data-mia-topic],button[data-mia-shortlist]');
    const question = showcaseQuestion(button);
    if (!question) return;
    button.closest('[popover]:popover-open')?.hidePopover();
    onAsk(question);
  }}>{page}</div> : page;
  if (!scene) return content;
  return <>{content}{styles}<style>{SCENE_CSS}</style><WebsiteScene scene={scene} poster={heroPhoto(site.media.image)} /></>;
}

function TemplateSite({ site, brand }) {
  const theme = useTheme(site);
  const rootRef = React.useRef(null);

  // The motion runtime measures once and on resize; the per-frame work is
  // arithmetic on scrollY, so scrolling stays cheap.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const script = document.createElement('script');
    script.textContent = MOTION_RUNTIME;
    el.appendChild(script);
    return () => {
      script.remove();
      window.__irieMotion = false;
    };
  }, []);

  if (!site) return null;
  const motion = site.motion || 'cinematic';
  const sections = site.sections || [];

  // Anchor targets for the in-site nav (#services, #about, #visit, #faq).
  // The first section of a type owns the id; repeats get a suffix so the
  // document never carries duplicates.
  const sectionIds = {};
  const idFor = (type) => {
    const base = {
      services: 'services',
      pillars: 'services',
      specs: 'services',
      menu: 'services',
      about: 'about',
      story: 'about',
      bio: 'about',
      visit: 'visit',
      contact: 'visit',
      faq: 'faq',
      gallery: 'gallery',
      work: 'work',
      team: 'team',
      events: 'events',
      schedule: 'schedule',
      testimonials: 'testimonials',
    }[type];
    if (!base) return undefined;
    sectionIds[base] = (sectionIds[base] || 0) + 1;
    return sectionIds[base] === 1 ? base : `${base}-${sectionIds[base]}`;
  };

  const body = sections.map((s, i) => {
    const inner = (() => {
        switch (s.type) {
          case 'nav':
            return <Nav key={i} s={s} theme={theme} />;
          case 'hero':
            return <Hero key={i} s={s} theme={theme} brand={brand} />;
          case 'trust':
            return <Trust key={i} s={s} theme={theme} />;
          case 'marquee':
            return <Marquee key={i} s={s} theme={theme} />;
          case 'services':
          case 'pillars':
          case 'specs':
            return <Services key={i} s={s} theme={theme} />;
          case 'stats':
          case 'results':
            return <Stats key={i} s={s} theme={theme} />;
          case 'about':
          case 'story':
          case 'bio':
            return <About key={i} s={s} theme={theme} />;
          case 'process':
            return <Process key={i} s={s} theme={theme} />;
          case 'gallery':
          case 'rail':
            return <Gallery key={i} s={s} theme={theme} />;
          case 'testimonials':
            return <Testimonials key={i} s={s} theme={theme} />;
          case 'team':
            return <Team key={i} s={s} theme={theme} />;
          case 'events':
            return <Events key={i} s={s} theme={theme} />;
          case 'visit':
          case 'contact':
            return <Visit key={i} s={s} theme={theme} />;
          case 'schedule':
            return <Schedule key={i} s={s} theme={theme} />;
          case 'principles':
            return <Principles key={i} s={s} theme={theme} />;
          case 'signature':
            return <Signature key={i} s={s} theme={theme} />;
          case 'faq':
            return <Faq key={i} s={s} theme={theme} />;
          case 'cta':
            return <Cta key={i} s={s} theme={theme} />;
          case 'footer':
            return <><SitePresentation site={site} colors={[theme.bg, theme.ink, theme.accent]} /><SiteRiseCalendar site={site} /><Footer s={s} theme={theme} /></>;
          default:
            return null;
        }
    })();
    const textOnlyHero =
      s.type === 'hero' &&
      s.photo &&
      !['cinematic', 'poster', 'immersive', 'wide-photo', 'portrait', 'personal', 'split'].includes(
        s.variant || 'split'
      );
    return (
      <div key={i} id={idFor(s.type)} className="r-sec r-reveal">
        {inner}
        {textOnlyHero ? <HeroBand photo={s.photo} theme={theme} /> : null}
      </div>
    );
  });

  return (
    <div
      ref={rootRef}
      style={{ background: theme.bg, color: theme.ink, fontFamily: theme.body, minHeight: '100%' }}
      data-animation={site.animation || 2}
      data-motion={motion}
    >
      <style>{MOTION_CSS}</style>
      {body}
      {!sections.some((section) => section.type === 'footer') ? <><SitePresentation site={site} colors={[theme.bg, theme.ink, theme.accent]} /><SiteRiseCalendar site={site} /></> : null}
    </div>
  );
}

export { useTheme };
