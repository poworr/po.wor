// Review of one exercise from the logs, and when to add weight.
// Rules (docs/design.md, Phase 5): rep band from my own sets, 2-for-2 at the top of the
// band, +5% upper body / +7.5% legs rounded to the gym's steps.
(function () {
const Logic = typeof module !== 'undefined' ? require('./logic.js') : globalThis.Logic;
const BANDS = [[4, 6], [6, 10], [8, 12], [10, 15], [15, 20], [20, 30]];
const RANGE = { '6–10': [6, 10], '10–15': [10, 15] };

function bandFor(reps, planRange) {
  const plan = RANGE[planRange] || [6, 10];
  const mid = [...reps].sort((x, y) => x - y)[Math.floor((reps.length - 1) / 2)];
  if (mid >= plan[0] && mid <= plan[1] + 1) return plan; // on target, or just beating it
  let best = null, n = -1;
  for (const b of BANDS) {
    const c = reps.filter(r => r >= b[0] && r <= b[1]).length;
    if (c > n || (c === n && b[0] === plan[0] && b[1] === plan[1])) { best = b; n = c; }
  }
  return n > 0 ? best : plan;
}

function nextWeight(kg, entry) {
  const step = entry.eq === 'db' ? 2 : 2.5;
  const want = kg * (entry.day === 'legs' ? 1.075 : 1.05);
  return Math.max(Math.round(want / step) * step, Math.round(kg / step) * step + step);
}

function sessions(sets, ex, before) {
  const by = new Map();
  for (const s of sets) if (s.ex === ex && s.date < before) (by.get(s.date) || by.set(s.date, []).get(s.date)).push(s);
  return [...by.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([date, xs]) => ({ date, sets: xs.sort((a, b) => a.t - b.t) }));
}

const most = (xs, test) => xs.length > 0 && xs.filter(test).length > xs.length / 2;
const work = ss => Math.max(...ss.sets.map(s => s.kg || 0));
const kgTxt = v => String(Math.round(v * 10) / 10);

const toDate = d => { const [y, m, x] = d.split('-').map(Number); return new Date(y, m - 1, x); };
const addDays = (d, n) => { const t = toDate(d); t.setDate(t.getDate() + n); return Logic.localDay(t); };
const weekStart = d => addDays(d, -((toDate(d).getDay() + 6) % 7));
const BETTER = {
  kg: (a, b) => a.kg > b.kg || (a.kg === b.kg && a.reps > b.reps),
  assist: (a, b) => a.assist < b.assist || (a.assist === b.assist && a.reps > b.reps),
  reps: (a, b) => a.reps > b.reps,
};
// no set in the last 3 weeks beats the best set from before them
function stuck(past, entry, day, catalog) {
  const from = addDays(day, -21), better = BETTER[entry.k];
  if (!better || !past.length || past[0].date > from) return null;
  const old = past.filter(s => s.date < from).flatMap(s => s.sets), now = past.filter(s => s.date >= from).flatMap(s => s.sets);
  if (!old.length || !now.length) return null;
  const best = old.reduce((b, s) => (better(s, b) ? s : b));
  if (now.some(s => better(s, best))) return null;
  const sim = (catalog || []).find(e => e.day === entry.day && e.eq !== entry.eq && e.k === entry.k && Logic.primary(e) === Logic.primary(entry));
  return { kind: 'stuck', text: `No progress in 3 weeks — try ${sim ? sim.n : 'a similar exercise'} or drop 10% and build back up.` };
}

function weeklyHard(sets, catalog, day) {
  const start = weekStart(day), end = addDays(start, 6), byName = new Map(catalog.map(e => [e.n, e]));
  const groups = { ...Logic.GROUPS.push, ...Logic.GROUPS.pull, ...Logic.GROUPS.legs, abs: Logic.GROUPS.abs };
  const out = {};
  for (const s of sets) {
    const e = byName.get(s.ex);
    if (!e || e.k === 'cardio' || s.e === 'easy' || s.date < start || s.date > end) continue;
    for (const [g, slugs] of Object.entries(groups)) if (slugs.some(m => (e.f[m] || 0) >= 0.5)) out[g] = (out[g] || 0) + 1;
  }
  return out;
}

// today's heaviest against the heaviest of the last session before today, and against every earlier one
function beat(sets, ex, day) {
  const mine = sets.filter(s => s.ex === ex && s.date <= day), heavy = xs => (xs.length ? Math.max(...xs.map(s => s.kg || 0)) : null);
  const before = mine.filter(s => s.date < day), lastDate = before.reduce((m, s) => (s.date > m ? s.date : m), '');
  const last = heavy(before.filter(s => s.date === lastDate)), today = heavy(mine.filter(s => s.date === day)), best = heavy(before);
  const up = today !== null && last !== null && today > last;
  return { last, today, best, up, diff: today !== null && last !== null ? Math.round((today - last) * 10) / 10 : 0, newBest: up && today > best };
}

// assisted dip / chin-up: the session's load is its hardest (lowest assist); every set at it reaching the top
// two sessions running → one step harder: 2.5 kg less help, then bodyweight, then 2.5 kg on a belt
// (the coaching rule; no study sets the step: Marines pull-up guide, NASM, Hevy)
const loadTxt = a => (a > 0 ? `assist ${kgTxt(a)} kg` : a < 0 ? `+${kgTxt(-a)} kg on a belt` : 'bodyweight');
function assistNext(out, [a, b], entry, hi, lo) {
  const hard = ss => Math.min(...ss.sets.map(s => s.assist)), la = hard(a), lb = hard(b);
  const topAll = (ss, l) => ss.sets.filter(s => s.assist === l).every(s => s.reps >= hi);
  if (la === lb && topAll(a, la) && topAll(b, lb)) {
    out.next = Logic.loadStep(lb, 1);
    out.lines.push({ kind: 'push', text: `Suggestion: go to ${loadTxt(out.next)} next time — every set hit ${hi}, two sessions running.` });
  } else if (lb < la) out.lines.push({ kind: 'built', text: `Harder now — build the reps back up to ${hi}.` });
  else out.lines.push({ kind: 'keep', text: `Keep ${loadTxt(lb)} — add a rep when you can (aim ${lo}–${hi}).` });
  return out;
}

function review(sets, entry, day, catalog) {
  if (!entry || entry.k === 'cardio') return { stage: 'none', count: 0, lines: [] };
  const past = sessions(sets, entry.n, day);
  if (past.length < 2) return { stage: 'logging', count: past.length, lines: [{ kind: 'logging', text: 'Logging — review after 2 sessions.' }] };
  const last2 = past.slice(-2), recent = last2.flatMap(s => s.sets);
  const band = bandFor(past.slice(-3).flatMap(s => s.sets.map(x => x.reps)), entry.role === 'compound' ? '6–10' : '10–15');
  const [lo, hi] = band, lines = [];
  if (most(recent, s => s.reps < 6)) lines.push({ kind: 'reps', text: "That's strength work — for size, go a bit lighter and aim for 6–15." });
  else if (most(recent, s => s.reps > 30)) lines.push({ kind: 'reps', text: 'Very light — add weight.' });
  const rated = recent.filter(s => s.e);
  if (most(rated, s => s.e === 'easy')) lines.push({ kind: 'effort', text: 'Sets feel easy — add weight sooner.' });
  else if (most(rated, s => s.e === 'max')) lines.push({ kind: 'effort', text: 'Fine for muscle — for steady progress stop 1–2 reps short.' });
  const out = { stage: 'review', count: past.length, band, lines };
  const st = stuck(past, entry, day, catalog);
  if (st) lines.push(st);
  if (entry.k === 'assist') return assistNext(out, last2, entry, hi, lo);
  if (entry.k !== 'kg') return out;
  const [a, b] = last2, wa = work(a), wb = work(b);
  const topAll = ss => ss.sets.filter(s => s.kg === work(ss)).every(s => s.reps >= hi);
  if (wa === wb && topAll(a) && topAll(b)) {
    out.next = nextWeight(wb, entry);
    lines.push({ kind: 'push', text: `Suggestion: go to ${kgTxt(out.next)} kg next time — every set hit ${hi}, two sessions running.` });
  } else if (wb > wa) lines.push({ kind: 'built', text: `New weight — build the reps back up to ${hi}.` });
  else lines.push({ kind: 'keep', text: `Keep ${kgTxt(wb)} kg — add a rep when you can (aim ${lo}–${hi}).` });
  return out;
}

// the weight to use today, from what you logged. Sure (2+ sessions, reps inside the range, or the review
// says go up): that weight. Unsure (one session, or reps well outside the range): a range from your best
// set, by Epley's estimate (max = kg × (1 + reps/30)), for the bottom and top of the range; kg is the middle.
// Nothing before the first session.
function target(sets, entry, day, catalog) {
  if (entry && entry.k === 'assist') { // the load: last session's hardest, or one step harder when the review says so
    const past = sessions(sets, entry.n, day); if (!past.length) return { kg: null, why: 'first' };
    const l = past[past.length - 1], load = Math.min(...l.sets.map(s => s.assist)), r = review(sets, entry, day, catalog);
    const last = { load, reps: l.sets.filter(s => s.assist === load).reduce((m, s) => Math.max(m, s.reps || 0), 0) };
    return r.next !== undefined ? { load: r.next, why: 'up', last } : { load, why: 'keep', last };
  }
  if (!entry || entry.k !== 'kg') return { kg: null, why: 'first' };
  const past = sessions(sets, entry.n, day);
  if (!past.length) return { kg: null, why: 'first' };
  const l = past[past.length - 1], kg = work(l), top = l.sets.filter(s => s.kg === kg).reduce((m, s) => Math.max(m, s.reps || 0), 0);
  const last = { kg, reps: top }, [lo, hi] = RANGE[Logic.item(entry).reps];
  if (past.length < 2 || top < lo || top > hi + 1) {
    const max = kg * (1 + top / 30), at = r => kgAt(max / (1 + r / 30), 1, entry);
    return { kg: at(Math.round((lo + hi) / 2)), why: 'range', range: [at(hi), at(lo)], last };
  }
  const r = review(sets, entry, day, catalog);
  return r.next ? { kg: r.next, why: 'up', last } : { kg, why: 'keep', last };
}
// a share of the working weight (warm-ups, the drop), rounded to the gym's step
function kgAt(kg, share, entry) { const step = entry.eq === 'db' ? 2 : 2.5; return Math.max(step, Math.round(kg * share / step) * step); }

// three weights for today: where to start, the heaviest to aim for (the fewest reps of the range), and a challenge
// (two reps fewer). From the best set of the last session (Epley); before the first one, from today's sets
function ladder(sets, entry, day, catalog) {
  if (!entry || (entry.k !== 'kg' && entry.k !== 'assist')) return null;
  const at = sessions(sets, entry.n, day).length ? day : addDays(day, 1), past = sessions(sets, entry.n, at); if (!past.length) return null;
  const T = target(sets, entry, at, catalog), [lo, hi] = RANGE[Logic.item(entry).reps], first = T.why === 'up' ? lo : hi;
  if (entry.k === 'assist') return [{ load: T.load, reps: first }, { load: Logic.loadStep(T.load, 1), reps: lo }, { load: Logic.loadStep(T.load, 2), reps: lo - 2 }];
  const max = Math.max(...past[past.length - 1].sets.map(s => (s.kg || 0) * (1 + Math.min(s.reps || 0, 12) / 30))), kg = r => kgAt(max / (1 + r / 30), 1, entry); // over 12 reps the estimate runs too high
  const heavy = Math.max(T.kg, kg(lo));
  return [{ load: T.kg, reps: first }, { load: heavy, reps: lo }, { load: Math.max(heavy + (entry.eq === 'db' ? 2 : 2.5), kg(lo - 2)), reps: lo - 2 }];
}

// the Progress chart: per day, the heaviest kg and the most reps done at it, oldest first
function chart(sets, ex) {
  const by = new Map();
  for (const s of sets) {
    if (s.ex !== ex || !(s.kg > 0)) continue;
    const b = by.get(s.date);
    if (!b || s.kg > b.kg || (s.kg === b.kg && s.reps > b.reps)) by.set(s.date, { date: s.date, kg: s.kg, reps: s.reps });
  }
  return [...by.values()].sort((a, b) => (a.date < b.date ? -1 : 1));
}
// the exercises the chart can show: kg ones with a logged kg, most recently done first
function charted(sets, catalog) {
  const kg = new Set(catalog.filter(e => e.k === 'kg').map(e => e.n)), last = new Map();
  for (const s of sets) if (kg.has(s.ex) && s.kg > 0 && !(s.date <= last.get(s.ex))) last.set(s.ex, s.date);
  return [...last.keys()].sort((a, b) => (last.get(a) < last.get(b) ? 1 : -1));
}

const api = { ladder, chart, charted, loadTxt, BANDS, beat, bandFor, nextWeight, sessions, review, weekStart, weeklyHard, target, kgAt };
globalThis.Progress = api;
if (typeof module !== 'undefined') module.exports = api;
})();
