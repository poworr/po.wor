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


// ---------- days you were active or rested: ticks you make, plus any day you logged a set ----------
// marks = { 'YYYY-MM-DD': { s: 'x' (active) | 'r' (rest) | '' (cleared), t: when it was set } }
// the first day you have anything for: before it, days are blank rather than missed
function startDay(sets, marks) {
  const ds = [...sets.map(s => s.date), ...Object.keys(marks).filter(d => marks[d].s)].sort();
  return ds[0] || null;
}
// 'active' | 'rest' | 'missed' (a past day with nothing) | '' (today with nothing, the future, before you started)
function dayStatus(d, setDays, marks, today, start) {
  const m = marks[d] && marks[d].s;
  if (setDays.has(d) || m === 'x') return 'active';
  if (m === 'r') return 'rest';
  return start && d >= start && d < today ? 'missed' : '';
}
function countStatus(dates, ...args) {
  const out = { active: 0, rest: 0, missed: 0 };
  for (const d of dates) { const k = dayStatus(d, ...args); if (k) out[k]++; }
  return out;
}
// hard sets per muscle group between two days (easy sets and cardio left out), as the weekly count does
const GROUPS = () => ({ ...Logic.GROUPS.push, ...Logic.GROUPS.pull, ...Logic.GROUPS.legs, abs: Logic.GROUPS.abs });
function groupSets(sets, catalog, from, to) {
  const byName = new Map(catalog.map(e => [e.n, e])), out = {};
  for (const s of sets) {
    const e = byName.get(s.ex);
    if (!e || e.k === 'cardio' || s.e === 'easy' || s.date < from || s.date > to) continue;
    for (const [g, slugs] of Object.entries(GROUPS())) if (slugs.some(m => (e.f[m] || 0) >= 0.5)) out[g] = (out[g] || 0) + 1;
  }
  return out;
}
// each group against the one before: [{ g, now, before, diff }], biggest change first
function compareGroups(now, before) {
  return Object.keys(GROUPS()).filter(g => now[g] || before[g])
    .map(g => ({ g, now: now[g] || 0, before: before[g] || 0, diff: (now[g] || 0) - (before[g] || 0) }))
    .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));
}
// groups under the weekly aim (10 hard sets a week), least first; only once something was logged
function underAim(per, weeks, aim = 10) {
  if (!Object.keys(per).length) return [];
  return Object.keys(GROUPS()).map(g => ({ g, week: Math.round((per[g] || 0) / weeks * 10) / 10 }))
    .filter(x => x.week < aim).sort((a, b) => a.week - b.week);
}
// how long you've been going: since the first day, how many weeks, and weeks in a row with an active day
function since(start, today, isActive) {
  if (!start) return null;
  const days = Math.round((toDate(today) - toDate(start)) / 864e5) + 1;
  let run = 0, best = 0, w = weekDays(start)[0];
  while (w <= today) {
    const wk = Array.from({ length: 7 }, (_, i) => addDays(w, i));
    if (wk.some(isActive)) { run++; best = Math.max(best, run); } else if (wk[6] < today) run = 0;
    w = addDays(w, 7);
  }
  return { start, days, weeks: Math.floor(days / 7), run, best };
}

// days in a row marked active or rest: only a past day left blank breaks it (today can still be filled)
function streak(start, today, st) {
  let run = 0, best = 0;
  if (start) for (let d = start; d <= today; d = addDays(d, 1)) {
    const k = st(d);
    if (k === 'active' || k === 'rest') run++; else if (d < today) run = 0;
    best = Math.max(best, run);
  }
  return { run, best };
}
// the goal of a week: at least `goal` active days. short: the week is over and fell under it
function weekGoal(days, st, today, goal = 3) {
  const n = days.filter(d => st(d) === 'active').length, over = days[6] < today;
  return { n, goal, over, short: over && n < goal };
}

// Finish today: the day is done (f: 1), and so an exercise day; again: not finished, still an exercise day
const finish = (marks, d, now) => ({ ...marks, [d]: { s: 'x', f: isFinished(marks, d) ? 0 : 1, t: now } });
const isFinished = (marks, d) => !!(marks[d] && marks[d].f);
// sessions: more than one workout on a day. Session 1's plan is the day's (as always), session k's is
// under 'YYYY-MM-DD~k'; a set of session k carries ses: k (no ses = session 1).
const planKey = (d, k) => (k > 1 ? `${d}~${k}` : d);
const sessionCount = (planFor, d) => { let n = 1; while (planFor(planKey(d, n + 1))) n++; return n; };
const inSession = (s, k) => (s.ses || 1) === k;
const api = { planKey, sessionCount, inSession, finish, isFinished, weekDays, monthGrid, totals, yearMonths, yearTotals, dayLines, typeMark, addDays,
  startDay, dayStatus, countStatus, groupSets, compareGroups, underAim, since, streak, weekGoal };
globalThis.Hist = api; // not "History": that name is the browser's own
if (typeof module !== 'undefined') module.exports = api;
})();
