import React from 'react';

const countFormat = new Intl.NumberFormat();
const rangeFormat = new Intl.DateTimeFormat(undefined, {
  timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric',
});
const shortDayFormat = new Intl.DateTimeFormat(undefined, { timeZone: 'UTC', month: 'short', day: 'numeric' });
const shortMonthFormat = new Intl.DateTimeFormat(undefined, { timeZone: 'UTC', month: 'short', year: 'numeric' });

const utcDay = (date) => new Date(date + 'T00:00:00Z');

export function formatTrendPeriod(start, end) {
  return rangeFormat.formatRange(utcDay(start), utcDay(end));
}

function TrendCount({ period, series, selection, onSelect, scale }) {
  const value = period[series];
  const isBar = scale !== undefined;
  if (!value) {
    if (isBar) return <span className="mia-trend-mark" aria-hidden="true" />;
    return value === null ? 'Untracked' : '0';
  }
  const noun = series === 'calls' ? 'call' : 'test booking';
  const label = `View ${countFormat.format(value)} ${noun}${value === 1 ? '' : 's'} for ${formatTrendPeriod(period.start, period.end)}`;
  const pressed = selection?.start === period.start && selection.end === period.end && selection.series === series;
  return <button type="button" className={isBar ? 'mia-trend-mark' : 'mia-trend-count'}
    aria-label={label} aria-controls="mia-call-history-results" aria-pressed={pressed} title={isBar ? label : undefined}
    onClick={(event) => onSelect(period, series, event.currentTarget)}>
    {isBar ? <span aria-hidden="true" className={series === 'calls' ? 'mia-trend-call-bar' : 'mia-trend-booked-bar'}
      style={{ height: `${value / scale * 100}%` }} /> : countFormat.format(value)}
  </button>;
}

function TrendPanel({ label, trend, scale, selection, onSelect }) {
  const { daysPerPeriod, periods = [], undatedCalls } = trend || {};
  const first = periods[0];
  const last = periods.at(-1);
  const ticks = scale === 1 ? [1, 0] : [scale, scale / 2, 0];
  const dateFormat = first?.start.slice(0, 4) === last?.end.slice(0, 4) ? shortDayFormat : shortMonthFormat;
  const labelColumns = new Set([0, Math.floor((periods.length - 1) / 2), periods.length - 1]);
  const columns = { gridTemplateColumns: `repeat(${periods.length}, minmax(0, 1fr))` };

  return <section className="mia-trend-panel" aria-label={label}>
    {label ? <h3>{label}</h3> : null}
    {first ? <p className="mia-trend-period-dates">
      {formatTrendPeriod(first.start, last.end)}{' · '}{daysPerPeriod === 1 ? 'Daily' : `${daysPerPeriod}-day periods`}
    </p> : null}
    {first ? <>
      <div className="mia-trend-chart">
        <div className="mia-trend-ticks" aria-hidden="true">{ticks.map((tick) => <span key={tick}>{countFormat.format(tick)}</span>)}</div>
        <div className={scale > 1 ? 'mia-trend-plot mia-trend-plot-midline' : 'mia-trend-plot'} style={columns}>
          {periods.map((period) => <div className="mia-trend-period" key={period.start}>
            <TrendCount period={period} series="calls" scale={scale} selection={selection} onSelect={onSelect} />
            <TrendCount period={period} series="booked" scale={scale} selection={selection} onSelect={onSelect} />
          </div>)}
        </div>
        <div className={periods.length >= 6 ? 'mia-trend-dates mia-trend-dates-dense' : 'mia-trend-dates'} style={columns} aria-hidden="true">
          {periods.map(({ start }, index) => <span key={start}>{labelColumns.has(index) ? dateFormat.format(utcDay(start)) : ''}</span>)}
        </div>
      </div>
      <details className="mia-trend-details">
        <summary>View counts by date</summary>
        <table aria-label={label ? `${label} calls and bookings by date` : 'Calls and bookings by date'}>
          <thead><tr><th scope="col">Period</th><th scope="col">Calls</th><th scope="col">Test bookings</th></tr></thead>
          <tbody>{periods.map((period) => <tr key={period.start}>
            <th scope="row">{formatTrendPeriod(period.start, period.end)}</th>
            <td><TrendCount period={period} series="calls" selection={selection} onSelect={onSelect} /></td>
            <td><TrendCount period={period} series="booked" selection={selection} onSelect={onSelect} /></td>
          </tr>)}</tbody>
        </table>
      </details>
    </> : <p>{trend ? 'No dated calls in this range.' : 'Call totals unavailable for this period.'}</p>}
    {undatedCalls > 0 ? <p className="mia-trend-undated">
      Total calls also includes {countFormat.format(undatedCalls)} {undatedCalls === 1 ? 'call' : 'calls'} with an unavailable start date.
    </p> : null}
  </section>;
}

export default function MiaCallTrend({ trend, previous, selection, onSelect }) {
  const periods = [...(trend?.periods || []), ...(previous?.trend?.periods || [])];
  const max = Math.max(1, ...periods.map(({ calls }) => calls));
  const scale = max === 1 ? max : Math.ceil(max / 2) * 2;
  const hasBars = periods.some(({ calls }) => calls > 0);
  const panelProps = { scale, selection, onSelect };

  return <section className="mia-call-trend" aria-label="Calls and bookings over time">
    <header className="mia-trend-header">
      <h2>Calls and bookings over time</h2>
      {hasBars ? <p>Select a bar or count to see those calls.</p> : null}
    </header>
    {periods.length > 0 ? <ul className="mia-trend-legend" aria-label="Chart legend">
      <li><span className="mia-trend-call-bar" aria-hidden="true" />Calls</li>
      <li><span className="mia-trend-booked-bar" aria-hidden="true" />Tracked test bookings</li>
    </ul> : null}
    <div className="mia-trend-panels">
      <TrendPanel label={previous ? 'Selected period' : undefined} trend={trend} {...panelProps} />
      {previous ? <TrendPanel label="Previous period" trend={previous.trend} {...panelProps} /> : null}
    </div>
  </section>;
}
