import React from 'react';

const countFormat = new Intl.NumberFormat();
const rangeFormat = new Intl.DateTimeFormat(undefined, {
  timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric',
});
const shortDayFormat = new Intl.DateTimeFormat(undefined, { timeZone: 'UTC', month: 'short', day: 'numeric' });
const shortMonthFormat = new Intl.DateTimeFormat(undefined, { timeZone: 'UTC', month: 'short', year: 'numeric' });

const utcDay = (date) => new Date(date + 'T00:00:00Z');

export default function MiaCallTrend({ trend }) {
  const { daysPerPeriod, periods, undatedCalls } = trend;
  const first = periods[0];
  const last = periods.at(-1);
  const max = Math.max(1, ...periods.map(({ calls }) => calls));
  const scale = max === 1 ? max : Math.ceil(max / 2) * 2;
  const ticks = scale === 1 ? [1, 0] : [scale, scale / 2, 0];
  const dateFormat = first?.start.slice(0, 4) === last?.end.slice(0, 4) ? shortDayFormat : shortMonthFormat;
  const labelColumns = new Set([0, Math.floor((periods.length - 1) / 2), periods.length - 1]);
  const columns = { gridTemplateColumns: `repeat(${periods.length}, minmax(0, 1fr))` };

  return <section className="mia-call-trend" aria-label="Calls and bookings over time">
    <header className="mia-trend-header">
      <h2>Calls and bookings over time</h2>
      {first ? <p>{rangeFormat.formatRange(utcDay(first.start), utcDay(last.end))}
        {' · '}{daysPerPeriod === 1 ? 'Daily' : `${daysPerPeriod}-day periods`}</p> : null}
    </header>
    {first ? <>
      <ul className="mia-trend-legend" aria-label="Chart legend">
        <li><span className="mia-trend-call-bar" aria-hidden="true" />Calls</li>
        <li><span className="mia-trend-booked-bar" aria-hidden="true" />Tracked test bookings</li>
      </ul>
      <div className="mia-trend-chart" aria-hidden="true">
        <div className="mia-trend-ticks">{ticks.map((tick) => <span key={tick}>{countFormat.format(tick)}</span>)}</div>
        <div className={scale > 1 ? 'mia-trend-plot mia-trend-plot-midline' : 'mia-trend-plot'} style={columns}>
          {periods.map(({ start, end, calls, booked }) => <div className="mia-trend-period" key={start}
            title={`${rangeFormat.formatRange(utcDay(start), utcDay(end))} · ${countFormat.format(calls)} calls · ${booked === null ? 'Bookings untracked' : countFormat.format(booked) + ' booked'}`}>
            <span className="mia-trend-call-bar" style={{ height: `${calls / scale * 100}%` }} />
            <span className="mia-trend-booked-bar" style={{ height: `${(booked ?? 0) / scale * 100}%` }} />
          </div>)}
        </div>
        <div className={periods.length >= 6 ? 'mia-trend-dates mia-trend-dates-dense' : 'mia-trend-dates'} style={columns}>
          {periods.map(({ start }, index) => <span key={start}>{labelColumns.has(index) ? dateFormat.format(utcDay(start)) : ''}</span>)}
        </div>
      </div>
      <details className="mia-trend-details">
        <summary>View counts by date</summary>
        <table aria-label="Calls and bookings by date">
          <thead><tr><th scope="col">Period</th><th scope="col">Calls</th><th scope="col">Test bookings</th></tr></thead>
          <tbody>{periods.map(({ start, end, calls, booked }) => <tr key={start}>
            <th scope="row">{rangeFormat.formatRange(utcDay(start), utcDay(end))}</th>
            <td>{countFormat.format(calls)}</td><td>{booked === null ? 'Untracked' : countFormat.format(booked)}</td>
          </tr>)}</tbody>
        </table>
      </details>
    </> : <p>No dated calls in this range.</p>}
    {undatedCalls > 0 ? <p className="mia-trend-undated">
      Total calls also includes {countFormat.format(undatedCalls)} {undatedCalls === 1 ? 'call' : 'calls'} with an unavailable start date.
    </p> : null}
  </section>;
}
