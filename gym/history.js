// History pages: calendar maths and day summaries (week, month, year overview).
(function () {
const Logic = typeof module !== 'undefined' ? require('./logic.js') : globalThis.Logic;
const toDate = d => { const [y, m, x] = d.split('-').map(Number); return new Date(y, m - 1, x); };
const addDays = (d, k) => { const t = toDate(d); t.setDate(t.getDate() + k); return Logic.localDay(t); };

function weekDays(day) {
  const mon = addDays(day, -((toDate(day).getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => addDays(mon, i));
}
function monthGrid(year, month) {
  const first = Logic.localDay(new Date(year, month - 1, 1)), rows = [];
  let d = weekDays(first)[0];
  while (true) {
    const row = Array.from({ length: 7 }, (_, i) => { const x = addDays(d, i); return toDate(x).getMonth() === month - 1 ? x : null; });
    if (!row.some(Boolean) && rows.length) break;
    rows.push(row); d = addDays(d, 7);
  }
  return rows;
}
function totals(sets, dates) {
  const set = new Set(dates), xs = sets.filter(s => set.has(s.date));
  return { days: new Set(xs.map(s => s.date)).size, sets: xs.length };
}
const inYear = (sets, year) => sets.filter(s => s.date.startsWith(year + '-'));
function yearMonths(sets, year) {
  const xs = inYear(sets, year);
  return Array.from({ length: 12 }, (_, i) => {
    const pre = `${year}-${String(i + 1).padStart(2, '0')}-`;
    return { month: i + 1, days: new Set(xs.filter(s => s.date.startsWith(pre)).map(s => s.date)).size };
  });
}
const MARK = { push: 'P', pull: 'G', legs: 'L', free: 'F' };
const typeMark = plan => (plan && MARK[plan.type]) || '';
function yearTotals(sets, year, planFor) {
  const xs = inYear(sets, year), days = [...new Set(xs.map(s => s.date))];
  const out = { days: days.length, sets: xs.length, P: 0, G: 0, L: 0, F: 0 };
  for (const d of days) { const m = typeMark(planFor(d)); if (m) out[m]++; }
  return out;
}
function dayLines(sets, day, kindOf) {
  const by = new Map();
  for (const s of sets.filter(x => x.date === day).sort((a, b) => a.t - b.t)) (by.get(s.ex) || by.set(s.ex, []).get(s.ex)).push(s);
  return [...by].map(([n, xs]) => {
    const k = kindOf(n);
    const same = k === 'kg' && xs.every(x => x.kg === xs[0].kg);
    return { n, text: same ? `${Logic.formatSet(xs[0], k).split(' × ')[0]} × ${xs.map(x => x.reps).join(', ')}` : xs.map(x => Logic.formatSet(x, k)).join(', ') };
  });
}

const api = { weekDays, monthGrid, totals, yearMonths, yearTotals, dayLines, typeMark };
globalThis.Hist = api; // not "History": that name is the browser's own
if (typeof module !== 'undefined') module.exports = api;
})();
