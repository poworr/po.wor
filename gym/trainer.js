// The trainer: suggests a Push, Pull or Legs day from what you logged in the last 4 weeks (Free days count:
// each exercise knows its day). It waits until 4 full weeks have been logged, keeps the exercises you did,
// adds ones you do often, adds one for each muscle under 10 hard sets a week (do more) and takes one out of a
// muscle over 20 (do less): 10–20 a week is the research range (Schoenfeld 2017 dose-response). New
// exercises come from the research picks first. Nothing changes until you tap Apply.
(function () {
const Logic = typeof module !== 'undefined' ? require('./logic.js') : globalThis.Logic;
const WINDOW = 28, MIN_WORKOUTS = 4, LOW = 10, HIGH = 20, MINUTES = 60; // hard sets a week: under LOW do more, over HIGH do less
// the exercises studies favour, best first: stretched-position work (overhead triceps, Maeo 2023; seated leg curl,
// Maeo 2021; incline curl), upper chest from a low incline, cable or dumbbell lateral raises (Larsen 2025: equal)
const RESEARCH = [
  'Iso-lateral incline press', 'Dumbbell incline press', 'Chest press', 'Cable fly', 'Shoulder press', 'Cable lateral raise', 'Dumbbell lateral raise',
  'Overhead cable triceps extension', 'Dumbbell overhead triceps extension',
  'Lat pulldown', 'Iso-lateral row', 'Chest-supported dumbbell row', 'Seated row', 'Rear delt fly (machine)', 'Cable face pull',
  'Incline dumbbell curl', 'Seated arm curl (EZ bar)', 'Bayesian cable curl', 'Dumbbell hammer curl',
  'Hack squat', 'Pendulum squat', 'Linear leg press', 'Romanian deadlift', 'Cable Romanian deadlift', 'Seated leg curl', 'Leg extension',
  'Hip thrust (Booty Builder)', 'Standing calf raise', 'Cable crunch', 'Ab crunch (MTS)',
];
const rank = n => { const i = RESEARCH.indexOf(n); return i < 0 ? 999 : i; };
const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const back = (d, k) => { const [y, m, x] = d.split('-').map(Number); return Logic.localDay(new Date(y, m - 1, x - k)); };

// sets: everything logged; current: the day's exercise names now; no: names you took out (never suggested again)
function suggest(type, sets, catalog, today, { current = [], no = [], keep = [] } = {}) { // keep: ones you chose to keep
  const byName = new Map(catalog.map(e => [e.n, e])), from = back(today, WINDOW - 1);
  const recent = sets.filter(s => s.date >= from && s.date <= today && byName.has(s.ex));
  const workouts = new Set(recent.map(s => s.date)).size;
  const first = sets.filter(s => byName.has(s.ex) && s.date <= today).reduce((m, s) => (s.date < m ? s.date : m), today);
  const daysLeft = Math.max(0, days(today, first) + WINDOW - 1); // 4 full weeks from the first set you logged
  if (workouts < MIN_WORKOUTS || daysLeft) return { learning: true, workouts, need: MIN_WORKOUTS, daysLeft };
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
      .sort((a, b) => rank(a.n) - rank(b.n) || (often.has(a.n) - often.has(b.n)) || (current.includes(b.n) - current.includes(a.n)) || (a.n < b.n ? -1 : 1));
    for (const e of pool) if (put(e, w ? `only ${w} sets a week lately (aim 10–20)` : 'not trained lately', 'gap')) { out[out.length - 1].g = g; break; }
  }
  // 4. the rest of the day while it fits, the least trained muscles first
  const low = n => { const e = nameOf(n), g = Object.keys(groups).find(k => groups[k].includes(Logic.primary(e))); return g ? week[g] || 0 : 99; };
  for (const n of current.filter(nameOf).sort((a, b) => low(a) - low(b))) put(nameOf(n), 'already in your day', 'rest');
  // 5. do less: a muscle over 20 sets a week loses one exercise (not one you chose to keep), the least done first
  const cut = new Map();
  for (const g of Object.keys(groups).filter(k => (week[k] || 0) > HIGH)) {
    const mine = out.filter(i => covers(nameOf(i.n), g) && !keep.includes(i.n));
    if (mine.length < 2) continue; // always keep one for it
    const x = mine.sort((a, b) => (often.get(a.n) || 0) - (often.get(b.n) || 0) || rank(b.n) - rank(a.n))[0];
    out.splice(out.indexOf(x), 1); cut.set(x.n, `too much: ${g} ${week[g]} sets a week (aim 10–20)`);
  }
  const dropped = current.filter(n => nameOf(n) && !has(n)).map(n => ({ n, why: cut.get(n) || (no.includes(n) ? 'you took it out' : often.has(n) ? 'no room in 60 min' : 'not done in 4 weeks, no room') }));
  const added = out.filter(i => !current.includes(i.n));
  const more = Object.keys(groups).filter(g => (week[g] || 0) < LOW).map(g => ({ g, week: week[g] || 0 }));
  const less = Object.keys(groups).filter(g => (week[g] || 0) > HIGH).map(g => ({ g, week: week[g] }));
  return { workouts, week, more, less, items: out, added, dropped, same: !added.length && !dropped.length };
  function times(n) { const k = [...new Map(recent.filter(s => s.ex === n).map(s => [s.date, 1])).keys()].length; return k === 1 ? 'once' : `${k} times`; }
}

const api = { suggest, WINDOW, MIN_WORKOUTS, LOW, HIGH, RESEARCH };
globalThis.Trainer = api;
if (typeof module !== 'undefined') module.exports = api;
})();
