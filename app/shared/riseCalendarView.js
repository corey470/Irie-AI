import { createElement as h, useEffect, useMemo, useRef } from 'react';
import { activateRiseCalendar, riseCalendarContent, riseCalendarMarkup } from './riseCalendar.js';

export function RiseCalendar({ booking, phone, hours, preview }) {
  const container = useRef(null);
  const markup = useMemo(() => ({ __html: riseCalendarMarkup({ booking, phone, hours, preview }) }), [booking, phone, hours, preview]);
  useEffect(() => activateRiseCalendar(container.current), [markup]);
  return h('div', { ref: container, dangerouslySetInnerHTML: markup });
}

export function SiteRiseCalendar({ site }) {
  const content = riseCalendarContent(site);
  return content && h(RiseCalendar, content);
}
