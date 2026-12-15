export function usageMonth(at) {
  const date = new Date(at);
  return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0');
}

export function monthActivity(charges, month) {
  const [year, number] = month.split('-').map(Number);
  const days = Array.from({ length:new Date(year, number, 0).getDate() }, (_, i) => ({
    date:new Date(year, number - 1, i + 1), total:0, parts:new Map(),
  }));
  const totals = new Map();
  let total = 0;
  for (const charge of charges) {
    if (usageMonth(charge.at) !== month || !(charge.amount > 0)) continue;
    const day = days[new Date(charge.at).getDate() - 1];
    const { category, amount } = charge;
    total += amount;
    day.total += amount;
    day.parts.set(category, (day.parts.get(category) || 0) + amount);
    totals.set(category, (totals.get(category) || 0) + amount);
  }
  const active = days.filter(day => day.total > 0);
  const busiest = active.reduce((peak, day) => !peak || peak.total < day.total ? day : peak, null);
  return { total, days, active:active.length, busiest, categories:[...totals].sort((a,b) => b[1] - a[1]) };
}
