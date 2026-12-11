const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const day = '(?:sun(?:day)?|mon(?:day)?|tue(?:s(?:day)?)?|wed(?:nesday)?|thu(?:rs?(?:day)?)?|fri(?:day)?|sat(?:urday)?)';
const dayList = day + '(?:\\s*(?:-|through|to|,|and|&)\\s*' + day + ')*';
const dayGroup = '(?:weekdays|weekends|(?:every day|daily)|' + dayList + ')';
const clock = '(?:noon|midnight|\\d{1,2}(?::\\d{2})?\\s*(?:am|pm)?)';
const range = clock + '\\s*(?:-|to)\\s*' + clock;
const line = new RegExp(
  '(?:closed\\s+(' + dayGroup + ')|(' + dayGroup + ')\\b\\s*[:,]?\\s*(closed|' + range
  + '(?:\\s*(?:,|and|&)\\s*' + range + ')*))(?=$|[\\s,.;])', 'gy',
);

const dayIndex = (value) => days.findIndex((name) => name.startsWith(value.slice(0, 3)));

function matchingDays(group) {
  if (group === 'weekdays') return [1, 2, 3, 4, 5];
  if (group === 'weekends') return [0, 6];
  if (group === 'daily' || group === 'every day') return [0, 1, 2, 3, 4, 5, 6];
  const parts = group.split(/\s*(,|and|&|-|through|to)\s*/);
  const result = [];
  for (let i = 0; i < parts.length; i += 2) {
    const current = dayIndex(parts[i]);
    const previous = parts[i - 1];
    if (previous === '-' || previous === 'through' || previous === 'to') {
      for (let index = dayIndex(parts[i - 2]); index !== current; index = (index + 1) % 7) result.push(index);
    }
    result.push(current);
  }
  return [...new Set(result)];
}

function parseClock(text, endOfRange) {
  if (text.trim() === 'noon') return { hour: 12, minute: 0, period: 'pm' };
  if (text.trim() === 'midnight') return { hour: endOfRange ? 24 : 0, minute: 0, military: true };
  const match = text.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/);
  if (!match) return null;
  const [, digits, minutes, period] = match;
  const hour = Number(digits);
  const minute = Number(minutes || 0);
  if (minute >= 60 || hour > 24 || (hour === 24 && minute !== 0) || (period && (hour < 1 || hour > 12))) return null;
  return { hour, minute, period, military: hour === 0 || hour > 12 || (digits.startsWith('0') && Boolean(minutes)) };
}

function minuteOptions({ hour, minute, period, military }, use24Hour) {
  if (period) return [(hour % 12) * 60 + minute + (period === 'pm' ? 720 : 0)];
  if (military || use24Hour) return [hour * 60 + minute];
  const morning = (hour % 12) * 60 + minute;
  return [morning, morning + 720];
}

function parseRange(text) {
  const [open, close] = text.split(/\s*(?:-|to)\s*/).map((part, index) => parseClock(part, index === 1));
  if (!open || !close) return null;
  const use24Hour = !open.period && !close.period && (open.military || close.military);
  const starts = minuteOptions(open, use24Hour);
  const ends = minuteOptions(close, use24Hour);
  const choices = starts.flatMap((start) => ends.map((end) => [start, end]))
    .filter(([start, end]) => end > start && (open.period || close.period || use24Hour || end - start <= 720))
    .sort(([a, b], [c, d]) => (b - a) - (d - c));
  if (!choices.length) return null;
  const [[start, end], second] = choices;
  if (second && end - start === second[1] - second[0]) return null;
  return [start, end];
}

// Unrecognized qualifiers or conflicting hours leave availability unset.
export function parseBusinessHours(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  const text = value.toLowerCase()
    .replace(/\b([ap])\s*\.\s*m\.?/g, '$1m')
    .replace(/[–—−]/g, '-')
    .replace(/\b(?:eastern|central|mountain|pacific|atlantic|alaska|hawaii)(?: standard| daylight)? time\b|\b(?:e[ds]?t|c[ds]?t|m[ds]?t|p[ds]?t|utc|gmt)\b/g, '')
    .replace(/^\s*(?:business hours:|open\s+)/, '')
    .trim();
  if (!text) return null;
  const windows = Array.from({ length: 7 }, () => null);
  let position = 0;
  while (position < text.length) {
    line.lastIndex = position;
    const match = line.exec(text);
    if (!match) return null;
    const [, closedDays, openDays, times] = match;
    const activeDays = matchingDays(closedDays || openDays);
    const intervals = closedDays || times === 'closed' ? [] : times.split(/\s*(?:,|and|&)\s*/).map(parseRange);
    if (intervals.some((interval) => !interval)) return null;
    intervals.sort(([a], [b]) => a - b);
    if (intervals.some(([start], index) => index > 0 && start < intervals[index - 1][1])) return null;
    for (const index of activeDays) {
      if (windows[index] !== null) return null;
      windows[index] = intervals;
    }
    position = line.lastIndex + (text.slice(line.lastIndex).match(/^[\s,.;]*(?:and\s+)?/)[0].length);
  }
  return windows.map((intervals) => intervals || []);
}
