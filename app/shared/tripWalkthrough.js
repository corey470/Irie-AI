import { createElement as h, useId } from 'react';

export const TRIP_WALKTHROUGH_CSS = `
.trip-section{background:var(--cine-night);color:var(--cine-paper)}
.trip-section>.story-copy{margin-bottom:clamp(1.55rem,3.4vw,3rem)}
.trip-section h2{max-width:17ch}
.trip-chooser{border:0;min-inline-size:0;padding:0;margin:0}
.trip-options{display:flex;flex-wrap:wrap;gap:.55rem;margin-bottom:1rem}
.trip-choice{position:relative;display:inline-flex;align-items:center;min-height:44px;cursor:pointer;padding:.55rem .95rem;border:1px solid #a4b9b5;color:var(--cine-paper);border-radius:.25rem;font-weight:580;font-size:.95rem}
.trip-choice input{width:1px;height:1px;position:absolute;opacity:0}
.trip-choice:has(input:focus-visible){outline:2px solid var(--cine-accent);outline-offset:3px}
.trip-choice:has(input:checked){background:var(--cine-accent);color:var(--cine-night);border-color:var(--cine-accent)}
.trip-frame{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);border:1px solid color-mix(in srgb,var(--cine-paper) 25%,transparent)}
.trip-map{min-width:0;display:grid;align-content:center;gap:1.35rem;padding:clamp(1.2rem,3.9vw,4rem);background:radial-gradient(ellipse at 14% 20%,color-mix(in srgb,var(--cine-line) 84%,var(--cine-accent)),var(--cine-night) 88%);overflow:hidden}
.trip-caption{color:var(--cine-accent);font-family:ui-monospace,monospace;text-transform:uppercase;letter-spacing:.115em;font-size:.75rem;font-weight:600}
.trip-endpoints{display:grid;grid-template-columns:minmax(0,1fr) 28% minmax(0,1fr);align-items:center;gap:.55rem;font-size:clamp(1.55rem,4.4vw,4.8rem);line-height:.92;letter-spacing:-.06em;font-weight:690}
.trip-endpoints span:last-child{text-align:right}
.trip-endpoints span{overflow-wrap:anywhere}
.trip-line{position:relative;min-width:0;height:2px;background:var(--cine-accent);overflow:hidden}
.trip-line::after{content:"";height:2px;width:24%;background:var(--cine-paper);position:absolute;left:0;animation:trip-trace .75s cubic-bezier(.2,.64,.35,1) both}
.trip-map .trip-route-note{font-size:.95rem;color:var(--cine-paper);max-width:none}
.trip-steps{padding:0 clamp(1rem,2.8vw,2.6rem);margin:0;list-style:none;background:var(--cine-paper);color:var(--cine-night)}
.trip-steps li{padding-block:1.12rem;display:grid;gap:.42rem;border-bottom:1px solid color-mix(in srgb,var(--cine-night) 25%,transparent)}
.trip-steps li:last-child{border-bottom:0}
.trip-section .trip-steps h3{font-size:1.1rem;letter-spacing:-.02em}
.trip-section .trip-steps p{font-size:.97rem}
.trip-chooser .trip-frame{display:none}
.trip-chooser:has(.trip-choice:nth-child(1) input:checked) .trip-frame:nth-child(1),
.trip-chooser:has(.trip-choice:nth-child(2) input:checked) .trip-frame:nth-child(2),
.trip-chooser:has(.trip-choice:nth-child(3) input:checked) .trip-frame:nth-child(3){display:grid}
@keyframes trip-trace{from{transform:translateX(-110%)}to{transform:translateX(435%)}}
@media(max-width:48rem){
 .trip-frame{grid-template-columns:1fr}
 .trip-map{min-height:10rem}
}
@media(prefers-reduced-motion:reduce){.trip-line::after{animation:none}}
`;

function TripExample({ example }) {
  const steps = example.steps.map(step => h('li', { key: step.heading },
    h('h3', null, step.heading), h('p', null, step.body)));
  return h('div', { className: 'trip-frame' },
    h('div', { className: 'trip-map' },
      h('p', { className: 'trip-caption' }, 'Example trip'),
      h('div', { className: 'trip-endpoints', 'aria-hidden': true },
        h('span', null, example.from), h('i', { className: 'trip-line' }), h('span', null, example.to)),
      h('p', { className: 'trip-route-note' }, example.route)),
    h('ol', { className: 'trip-steps' }, steps));
}

export function TripWalkthrough({ walkthrough }) {
  const group = useId();
  const options = walkthrough.examples.map((example, index) => h('label', { className: 'trip-choice', key: example.label },
    h('input', { type: 'radio', name: group, value: example.label, defaultChecked: index === 0 }),
    example.label));
  return h('section', { className: 'story-section trip-section', 'aria-labelledby': group + 'title' },
    h('div', { className: 'story-copy' }, h('h2', { id: group + 'title' }, walkthrough.heading), h('p', null, walkthrough.body)),
    h('fieldset', { className: 'trip-chooser' },
      h('legend', { style: { fontWeight: 650, marginBottom: '0.75rem' } }, 'Choose a trip'),
      h('div', { className: 'trip-options' }, options),
      h('div', null, walkthrough.examples.map(example => h(TripExample, { key: example.label, example })))));
}
