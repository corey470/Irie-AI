// The motion system for generated sites.
//
// The vocabulary comes from the scroll-film vocabulary — char-split hero
// reveals, clip-path reveals, parallax, pinned split panels, counters,
// marquees and velocity skew — rebuilt natively so a generated site carries
// no library weight, works in the static export, and needs no CDN.
//
// Two rules shape everything here:
//
//   1. Distinct character per template. The motion profile is part of the
//      template, so two templates never move the same way. This is the
//      difference between a designed site and AI slop.
//   2. Reduced motion is a first-class state, not an afterthought. With
//      `prefers-reduced-motion`, the site renders as a static poster edition
//      and every effect is off.

export const MOTION_PROFILES = [
  {
    id: 'cinematic',
    label: 'Cinematic',
    blurb: 'Slow clip-path reveals, deep parallax, pinned media panels.',
  },
  {
    id: 'crisp',
    label: 'Crisp',
    blurb: 'Quick, confident fades. Clean and fast.',
  },
  {
    id: 'calm',
    label: 'Calm',
    blurb: 'Long, soft fades and generous space. Nothing jumps.',
  },
  {
    id: 'bold',
    label: 'Bold',
    blurb: 'Hard-edged reveals, skewed marquees, strong movement.',
  },
  {
    id: 'editorial',
    label: 'Editorial',
    blurb: 'Type-led reveals with columns that move at different speeds.',
  },
];

export const DEFAULT_MOTION = 'cinematic';

export const MOTION_CSS = `
/* ---- motion runtime -------------------------------------------------- */
/* The observed element is the wrapper; the effect is on its child. A
   clip-path on the observed element would empty its intersection rect and
   the section could never reveal itself. */
.r-js .r-sec > *{opacity:0;transform:translateY(18px);transition:opacity .7s cubic-bezier(.22,.61,.36,1),transform .7s cubic-bezier(.22,.61,.36,1)}
.r-js .r-sec.is-in > *{opacity:1;transform:none}
.r-js .r-sec.r-reveal > *{clip-path:inset(0 0 100% 0);transition:clip-path .9s cubic-bezier(.22,.61,.36,1),opacity .7s cubic-bezier(.22,.61,.36,1),transform .7s cubic-bezier(.22,.61,.36,1)}
.r-js .r-sec.r-reveal.is-in > *{clip-path:inset(0 0 0 0)}
.r-js .r-hero-title{overflow:hidden}
.r-js .r-char{display:inline-block;transform:translateY(110%) rotate(3deg);opacity:0;transition:transform .8s cubic-bezier(.16,1,.3,1),opacity .5s ease-out;transition-delay:calc(var(--r-i,0) * 26ms)}
.r-js .r-sec.is-in .r-char{transform:none;opacity:1;transition-delay:calc(var(--r-i,0) * 26ms + 90ms)}
.r-parallax{transform:translate3d(0,var(--r-shift,0px),0);will-change:transform}
.r-js .r-pin-media{position:sticky;top:12vh}
.r-js .r-run{overflow:hidden}
.r-js .r-run-track{display:flex;width:max-content;transform:translate3d(var(--r-run,0px),0,0);will-change:transform}
.r-marquee-track{transform:translate3d(0,0,0) skewX(var(--r-skew,0deg));transition:transform .18s ease-out}
.r-count{font-variant-numeric:tabular-nums}

/* ---- profile: cinematic ---------------------------------------------- */
[data-motion="cinematic"] .r-sec.r-reveal > *{clip-path:inset(0 0 100% 0);transition-duration:1s}
[data-motion="cinematic"] .r-parallax{--r-depth:.34}
[data-motion="cinematic"] .r-sec{transition-duration:.9s}

/* ---- profile: crisp --------------------------------------------------- */
[data-motion="crisp"] .r-sec > *{transform:translateY(10px);transition-duration:.38s;transition-timing-function:cubic-bezier(.4,0,.2,1)}
[data-motion="crisp"] .r-char{transition-duration:.42s;transition-delay:calc(var(--r-i,0) * 12ms)}
[data-motion="crisp"] .r-parallax{--r-depth:.12}

/* ---- profile: calm ---------------------------------------------------- */
[data-motion="calm"] .r-sec > *{transform:translateY(26px);transition-duration:1.2s;transition-timing-function:cubic-bezier(.22,.61,.36,1)}
[data-motion="calm"] .r-char{transition-duration:1s;transition-delay:calc(var(--r-i,0) * 40ms)}
[data-motion="calm"] .r-parallax{--r-depth:.16}

/* ---- profile: bold ---------------------------------------------------- */
[data-motion="bold"] .r-sec.r-reveal > *{clip-path:inset(0 100% 0 0);transition-duration:.62s;transition-timing-function:cubic-bezier(.85,0,.15,1)}
[data-motion="bold"] .r-char{transform:translateY(110%) rotate(-6deg);transition-duration:.55s;transition-delay:calc(var(--r-i,0) * 16ms)}
[data-motion="bold"] .r-parallax{--r-depth:.46}
[data-motion="bold"] .r-marquee-track{animation-duration:22s}

/* ---- profile: editorial ----------------------------------------------- */
[data-motion="editorial"] .r-sec.r-reveal > *{clip-path:inset(0 0 0 100%);transition-duration:.95s}
[data-motion="editorial"] .r-char{transform:translateY(105%);transition-duration:.95s;transition-delay:calc(var(--r-i,0) * 32ms)}
[data-motion="editorial"] .r-parallax{--r-depth:.24}

/* ---- reduced motion: a static poster edition -------------------------- */
@media (prefers-reduced-motion:reduce){
  .r-js .r-sec > *,.r-js .r-sec.r-reveal > *{opacity:1!important;transform:none!important;clip-path:none!important;transition:none!important}
  .r-js .r-char{transform:none!important;opacity:1!important;transition:none!important}
  .r-parallax,.r-run-track,.r-marquee-track{transform:none!important;will-change:auto!important}
  .r-js .r-run{overflow:visible}
  .r-js .r-pin-media{position:static}
  .r-marquee-track{animation:none!important}
}
`;

/**
 * The runtime, as a string so the static export can inline it.
 *
 * It is written to cost almost nothing: one passive scroll listener, one
 * requestAnimationFrame, and no layout reads inside the frame — element
 * positions are measured once and on resize, and the per-frame maths uses
 * `scrollY` only.
 */
export const MOTION_RUNTIME = `
(function () {
  if (window.__irieMotion) return;
  window.__irieMotion = true;

  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('r-js');
  if (reduce) { root.setAttribute('data-motion-off', '1'); return; }

  /* --- reveals and counters ------------------------------------------ */
  function countUp(node) {
    var target = parseFloat(node.getAttribute('data-count'));
    if (!isFinite(target)) return;
    var suffix = node.getAttribute('data-suffix') || '';
    var decimals = (String(node.getAttribute('data-count')).split('.')[1] || '').length;
    var duration = 1100;
    var start = null;
    function tick(now) {
      if (start === null) start = now;
      var p = Math.min(1, (now - start) / duration);
      var eased = 1 - Math.pow(1 - p, 3);
      node.textContent = (target * eased).toFixed(decimals) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      window.__irieEntries = (window.__irieEntries || 0) + entries.length;
      for (var i = 0; i < entries.length; i++) {
        var entry = entries[i];
        if (!entry.isIntersecting) continue;
        window.__irieHits = (window.__irieHits || 0) + 1;
        entry.target.classList.add('is-in');
        var counters = entry.target.querySelectorAll('[data-count]');
        for (var c = 0; c < counters.length; c++) countUp(counters[c]);
        io.unobserve(entry.target);
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    var sections = document.querySelectorAll('.r-sec');
    window.__irieObserved = sections.length;
    for (var s = 0; s < sections.length; s++) io.observe(sections[s]);
  } else {
    var all = document.querySelectorAll('.r-sec');
    for (var a = 0; a < all.length; a++) {
      all[a].classList.add('is-in');
      var cc = all[a].querySelectorAll('[data-count]');
      for (var d = 0; d < cc.length; d++) countUp(cc[d]);
    }
  }

  /* --- scroll-driven movement ---------------------------------------- */
  var tracked = [];
  var runs = [];
  var skewers = [];

  function collect() {
    tracked = [];
    var parallax = document.querySelectorAll('[data-parallax]');
    for (var i = 0; i < parallax.length; i++) {
      tracked.push({
        el: parallax[i],
        depth: parseFloat(parallax[i].getAttribute('data-parallax')) || 0.3,
        top: 0,
        height: 0,
      });
    }
    runs = [];
    var runEls = document.querySelectorAll('[data-run]');
    for (var r = 0; r < runEls.length; r++) {
      var track = runEls[r].querySelector('.r-run-track');
      if (!track) continue;
      runs.push({ el: runEls[r], track: track, top: 0, height: 0, distance: 0 });
    }
    skewers = document.querySelectorAll('[data-skew]');
  }

  function measure() {
    for (var i = 0; i < tracked.length; i++) {
      var r = tracked[i].el.getBoundingClientRect();
      tracked[i].top = r.top + window.scrollY;
      tracked[i].height = r.height;
    }
    for (var j = 0; j < runs.length; j++) {
      var rr = runs[j].el.getBoundingClientRect();
      runs[j].top = rr.top + window.scrollY;
      runs[j].height = rr.height;
      runs[j].distance = Math.max(0, runs[j].track.scrollWidth - window.innerWidth);
    }
  }

  var vh = window.innerHeight;
  var sy = window.scrollY;
  var queued = false;

  function update() {
    queued = false;
    var i;
    for (i = 0; i < tracked.length; i++) {
      var t = tracked[i];
      var centre = t.top + t.height / 2;
      var delta = (centre - (sy + vh / 2)) / vh;
      t.el.style.setProperty('--r-shift', (delta * t.depth * 100).toFixed(2) + 'px');
    }
    for (i = 0; i < runs.length; i++) {
      var run = runs[i];
      if (!run.height) continue;
      var p = (sy + vh - run.top) / (run.height + vh);
      p = p < 0 ? 0 : p > 1 ? 1 : p;
      run.track.style.setProperty('--r-run', (-p * run.distance).toFixed(2) + 'px');
    }
  }

  function request() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  }

  function onScroll() {
    sy = window.scrollY;
    request();
  }

  function onResize() {
    vh = window.innerHeight;
    collect();
    measure();
    update();
  }

  collect();
  measure();
  update();

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize);
  window.addEventListener('load', onResize);

  /* --- velocity skew for marquees ------------------------------------- */
  var last = 0;
  window.addEventListener('scroll', function () {
    var now = performance.now();
    var velocity = now - last;
    last = now;
    if (velocity > 120) return;
    var skew = Math.max(-7, Math.min(7, velocity * 0.035));
    for (var i = 0; i < skewers.length; i++) {
      skewers[i].style.setProperty('--r-skew', skew.toFixed(2) + 'deg');
    }
  }, { passive: true });

  window.__irieMotionReady = true;
})();
`;

/**
 * Split a line of text into characters, as HTML.
 *
 * Words stay whole so the text still reads and still copies; only the
 * characters inside them are wrapped. Used by the static export.
 */
export function splitCharsHtml(text = '') {
  const escape = (s) =>
    String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return String(text)
    .split(/(\s+)/)
    .map((word, wi) => {
      if (!word.trim()) return ' ';
      return Array.from(word)
        .map((ch, ci) => `<span class="r-char" style="--r-i:${wi * 2 + ci}">${escape(ch)}</span>`)
        .join('');
    })
    .join('');
}
