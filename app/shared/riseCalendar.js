// Visual reference: https://getdesign.md/design-md/risecalendar
const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

function bookingUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password && !url.port) return url.href;
  } catch { /* The site may not have a booking link yet. */ }
  return '';
}

export function withRiseCalendar(site, studio) {
  if (!site || (!studio?.riseCalendar && !site.riseCalendar)) return site;
  const { riseCalendar, ...page } = site;
  if (!studio?.riseCalendar) return page;
  const url = bookingUrl(studio.booking || site.booking);
  return riseCalendar?.booking === url ? site : { ...page, riseCalendar: { booking: url } };
}

const CSS = `
.rise-calendar{
  box-sizing:border-box;display:grid;grid-template-columns:minmax(0,.85fr) minmax(0,1.15fr);
  align-items:center;gap:clamp(1.25rem,5vw,4rem);width:min(calc(100% - 2rem),72rem);
  margin:clamp(1.25rem,5vw,4rem) auto;padding:clamp(1rem,4vw,3rem);
  color:#241d37;background:linear-gradient(135deg,#fff 10%,#f2ecff 78%,#e9defd);
  border:1px solid #e5dcf4;border-radius:1.25rem;font:400 1rem/1.55 system-ui,sans-serif
}
.rise-calendar *, .rise-calendar *::before, .rise-calendar *::after{box-sizing:border-box}
.rise-calendar h2{margin:0;font:720 clamp(1.55rem,4vw,3rem)/1.08 system-ui,sans-serif;letter-spacing:-.045em;color:inherit}
.rise-calendar p{margin:.75rem 0 0;color:#574b68;font:inherit}
.rise-calendar .rise-calendar-book{display:inline-flex;align-items:center;min-height:2.75rem;margin-top:1.1rem;
  padding:.55rem 1rem;background:#6047c8;color:white;border-radius:.6rem;text-decoration:none;font-weight:680}
.rise-calendar-board{min-width:0;padding:clamp(.65rem,3vw,1.3rem);background:#211e2e;color:#fff;
  border-radius:.85rem;box-shadow:0 10px 28px #30215728;font-variant-numeric:tabular-nums}
.rise-calendar-board[hidden]{display:none}
.rise-calendar-nav{display:flex;align-items:center;justify-content:space-between;gap:.2rem;margin-bottom:.55rem}
.rise-calendar-nav p{margin:0;color:inherit;font-size:.95rem;font-weight:690;text-align:center}
.rise-calendar-nav button{display:grid;place-items:center;min-width:2.75rem;min-height:2.75rem;border:1px solid #514762;
  border-radius:.5rem;background:transparent;color:inherit;font:inherit;cursor:pointer}
.rise-calendar-nav button:hover{background:#413559}
.rise-calendar :is(button,a):focus-visible{outline:2px solid #875bf1;outline-offset:3px}
.rise-calendar table{width:100%;table-layout:fixed;border-collapse:separate;border-spacing:3px;text-align:center;color:inherit}
.rise-calendar :is(th,td){padding:.25rem 0;line-height:1.5;font-size:.875rem}
.rise-calendar th{color:#c8c2d6;font-weight:620}
.rise-calendar td{height:2rem;color:#fff}
.rise-calendar td[aria-current="date"]{background:#c8afff;color:#211e2e;border-radius:.45rem;font-weight:760}
@media(max-width:42rem){.rise-calendar{grid-template-columns:minmax(0,1fr)}}
`;

export function riseCalendarMarkup({ booking, phone, hours, preview = false } = {}) {
  const href = bookingUrl(booking);
  const number = String(phone || '').replace(/[^+\d]/g, '');
  const telephone = /^\+?\d{5,}$/.test(number) ? `tel:${number}` : '';
  const action = href ? `<a class="rise-calendar-book" href="${escape(href)}" target="_blank" rel="noopener noreferrer">See available times ↗</a>`
    : telephone ? `<a class="rise-calendar-book" href="${telephone}">Call to book</a>` : '';
  const note = href ? 'Check the booking page for available times.' : telephone ? 'Call to ask about appointment times.'
    : preview ? 'Connect the site’s booking page to show the scheduling link.' : '';
  return `<style>${CSS}</style><section class="rise-calendar" aria-label="Appointment calendar" data-rise-calendar>
    <div><h2>Plan a visit</h2>${hours ? `<p>${escape(hours)}</p>` : ''}${note ? `<p>${note}</p>` : ''}${action}</div>
    <div class="rise-calendar-board" hidden>
      <div class="rise-calendar-nav">
        <button type="button" data-rise-nav="-1" aria-label="Previous month">‹</button>
        <p data-rise-month aria-live="polite"></p>
        <button type="button" data-rise-nav="1" aria-label="Next month">›</button>
      </div>
      <table aria-label="Days of the month">
        <thead><tr>${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(day => `<th scope="col">${day}</th>`).join('')}</tr></thead>
        <tbody></tbody>
      </table>
    </div>
  </section>`;
}

export function activateRiseCalendar(root) {
  const today = new Date();
  const month = new Date(today.getFullYear(), today.getMonth(), 1);
  const formatter = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' });
  const title = root.querySelector('[data-rise-month]');
  const body = root.querySelector('tbody');
  function render() {
    title.textContent = formatter.format(month);
    const start = month.getDay();
    const length = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    const current = today.getFullYear() === month.getFullYear() && today.getMonth() === month.getMonth();
    body.replaceChildren();
    for (let week = 0; week < Math.ceil((start + length) / 7); week++) {
      const row = body.insertRow();
      for (let column = 0; column < 7; column++) {
        const cell = row.insertCell();
        const day = week * 7 + column - start + 1;
        if (day < 1 || day > length) continue;
        cell.textContent = day;
        if (current && day === today.getDate()) cell.setAttribute('aria-current', 'date');
      }
    }
  }
  function changeMonth(event) {
    const step = Number(event.target.closest('[data-rise-nav]')?.dataset.riseNav);
    if (step !== 1 && step !== -1) return;
    month.setMonth(month.getMonth() + step);
    render();
  }
  render();
  const board = root.querySelector('.rise-calendar-board');
  board.hidden = false;
  board.addEventListener('click', changeMonth);
  return () => board.removeEventListener('click', changeMonth);
}

export function riseCalendarContent(site) {
  const business = site?.design?.business || site?.brand;
  return site?.riseCalendar ? {
    booking: site.riseCalendar.booking, phone: business?.phone, hours: business?.hours, preview: site.example,
  } : null;
}

export function insertRiseCalendar(html, site) {
  const content = riseCalendarContent(site);
  if (!content) return html;
  const markup = riseCalendarMarkup(content)
    + `<script>document.querySelectorAll('[data-rise-calendar]').forEach(${activateRiseCalendar.toString()});</script>`;
  const footer = html.lastIndexOf('<footer');
  if (footer >= 0) return html.slice(0, footer) + markup + html.slice(footer);
  return html.replace('</body>', () => markup + '</body>');
}
