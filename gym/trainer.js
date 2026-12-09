// The trainer: suggests a Push, Pull or Legs day from what you logged in the last 4 weeks. It keeps the
// exercises you did, adds ones you do often, and adds one for each muscle you trained too little.
// Nothing changes until you tap Apply.
(function () {
const Logic = typeof module !== 'undefined' ? require('./logic.js') : globalThis.Logic;
const WINDOW = 28, MIN_WORKOUTS = 4, LOW = 5, MINUTES = 60; // LOW: hard sets a week under which a muscle is "missing"
const back = (d, k) => { const [y, m, x] = d.split('-').map(Number); return Logic.localDay(new Date(y, m - 1, x - k)); };

// sets: everything logged; current: the day's exercise names now; no: names you took out (never suggested again)
function suggest(type, sets, catalog, today, { current = [], no = [], keep = [] } = {}) { // keep: ones you chose to keep
  const byName = new Map(catalog.map(e => [e.n, e])), from = back(today, WINDOW - 1);
  const recent = sets.filter(s => s.date >= from && s.date <= today && byName.has(s.ex));
  const workouts = new Set(recent.map(s => s.date)).size;
  if (workouts < MIN_WORKOUTS) return { learning: true, workouts, need: MIN_WORKOUTS };
  const groups = { ...Logic.GROUPS[type], abs: Logic.GROUPS.abs };
  const mine = e => e.day === type || (e.day === 'core');
  // how often you did each exercise: sessions (days), the last week counting double
  const often = new Map();
  for (const s of new Map(recent.map(s => [s.ex + s.date, s])).values()) often.set(s.ex, (often.get(s.ex) || 0) + (s.date >= back(today, 6) ? 2 : 1));
  // hard sets a week per muscle group
  const week = {};
  for (const s of recent) {
    const e = byName.get(s.ex); if (e.k === 'cardio' || s.e === 'easy') continue;
    for (const [g, slugs] of Object.entries(groups)) if (slugs.some(m => (e.f[m] || 0) >= 0.5)) week[g] = (week[g] || 0) + 1;
  }
  for (const g of Object.keys(week)) week[g] = Math.round(week[g] / (WINDOW / 7) * 10) / 10;
  const out = [], has = n => out.some(i => i.n === n);
  const fits = e => Logic.planMinutes([...out, Logic.item(e)], catalog) <= MINUTES;
  const put = (e, why, tag) => { if (!has(e.n) && !no.includes(e.n) && fits(e)) { out.push({ ...Logic.item(e), why, tag }); return true; } return false; };
  const nameOf = n => byName.get(n);
  for (const n of keep) if (nameOf(n) && !no.includes(n)) put(nameOf(n), 'you kept it', 'keep');
  // 1. what's in the day now and you did lately
  for (const n of current) if (often.has(n) && nameOf(n)) put(nameOf(n), `you did it ${times(n)}`, 'keep');
  // 2. favorites for this day you don't have in it yet: done in 2+ sessions
  const favs = [...often].filter(([n, k]) => k >= 2 && mine(nameOf(n)) && nameOf(n).day === type && !current.includes(n)).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  for (const [n] of favs) put(nameOf(n), `you did it ${times(n)}`, 'fav');
  // 3. one exercise for each muscle under LOW sets a week, the least trained first
  const gaps = Object.keys(groups).map(g => ({ g, week: week[g] || 0 })).filter(x => x.week < LOW).sort((a, b) => a.week - b.week || (a.g < b.g ? -1 : 1));
  const covers = (e, g) => groups[g].includes(Logic.primary(e));
  for (const { g, week: w } of gaps) {
    if (out.some(i => covers(nameOf(i.n), g))) continue;
    const pool = catalog.filter(e => e.day === (g === 'abs' ? 'core' : type) && covers(e, g) && !no.includes(e.n) && !has(e.n))
      .sort((a, b) => (often.has(a.n) - often.has(b.n)) || (current.includes(b.n) - current.includes(a.n)) || (a.n < b.n ? -1 : 1));
    for (const e of pool) if (put(e, w ? `only ${w} sets a week lately` : 'not trained lately', 'gap')) { out[out.length - 1].g = g; break; }
  }
  // 4. the rest of the day while it fits, the least trained muscles first
  const low = n => { const e = nameOf(n), g = Object.keys(groups).find(k => groups[k].includes(Logic.primary(e))); return g ? week[g] || 0 : 99; };
  for (const n of current.filter(nameOf).sort((a, b) => low(a) - low(b))) put(nameOf(n), 'already in your day', 'rest');
  const dropped = current.filter(n => nameOf(n) && !has(n)).map(n => ({ n, why: no.includes(n) ? 'you took it out' : often.has(n) ? 'no room in 60 min' : 'not done in 4 weeks, no room' }));
  const added = out.filter(i => !current.includes(i.n));
  return { workouts, week, items: out, added, dropped, same: !added.length && !dropped.length };
  function times(n) { const k = [...new Map(recent.filter(s => s.ex === n).map(s => [s.date, 1])).keys()].length; return k === 1 ? 'once' : `${k} times`; }
}

const api = { suggest, WINDOW, MIN_WORKOUTS, LOW };
globalThis.Trainer = api;
if (typeof module !== 'undefined') module.exports = api;
})();
