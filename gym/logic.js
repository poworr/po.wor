// Pure workout logic: days, set summaries, formatting, Push/Pull/Legs generator.
(function () {
const pad = n => String(n).padStart(2, '0');
const localDay = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

let counter = 0;
const newId = () => Date.now().toString(36) + (counter++ % 1296).toString(36).padStart(2, '0') +
  Math.random().toString(36).slice(2, 6);

const FIELDS = {
  kg: [['kg', 'kg', 2.5], ['reps', 'reps', 1]],
  assist: [['assist', 'assist kg', 2.5], ['reps', 'reps', 1]],
  reps: [['reps', 'reps', 1]],
  cardio: [['min', 'min', 1], ['km', 'km', 0.1], ['lvl', 'level', 1]],
};
const fieldsFor = kind => FIELDS[kind].map(([key, label, step]) => ({ key, label, step }));

const step = (value, size, dir) => Math.max(0, Math.round((value + size * dir) * 10) / 10);

const num = v => String(Math.round(v * 10) / 10);
// a number typed into a stepper (tap the number): a comma works as a point; reps, minutes and level are whole.
// assist: the number is the kilos, on the side it is already on (help or belt). null: keep what was there.
const WHOLE = ['reps', 'min', 'lvl'];
function typed(text, key, was) {
  const v = Number(String(text).trim().replace(',', '.'));
  if (!String(text).trim() || !Number.isFinite(v) || v < 0 || v > 999) return null;
  const n = WHOLE.includes(key) ? Math.round(v) : Math.round(v * 10) / 10;
  return key === 'assist' && was < 0 ? -n : n;
}
// assisted dip / chin-up log one load in the 'assist' field: the machine's help above 0, bodyweight at 0,
// kilos on a belt below 0 (old assist sets keep their meaning). + is harder: less help, then more on the belt.
const LOAD_STEP = 2.5;
const loadStep = (a, dir) => Math.round((a - LOAD_STEP * dir) * 10) / 10;
const loadLabel = a => (a > 0 ? 'assist kg' : a < 0 ? 'belt kg' : 'bodyweight');
const loadShow = a => (a === 0 ? 'BW' : num(Math.abs(a)));
function formatSet(s, kind) {
  if (kind === 'cardio') return `${num(s.min)} min · ${(+s.km).toFixed(1)} km · L${num(s.lvl)}`;
  if (kind === 'assist') return s.assist > 0 ? `assist ${num(s.assist)} kg × ${s.reps}` : s.assist < 0 ? `+${num(-s.assist)} kg × ${s.reps}` : `bodyweight × ${s.reps}`;
  if (kind === 'reps') return `${s.reps} reps`;
  return `${num(s.kg)} kg × ${s.reps}`;
}

// how much better a is than b (positive = a is better)
const BETTER = {
  kg: (a, b) => (a.kg - b.kg) || (a.reps - b.reps),
  assist: (a, b) => (b.assist - a.assist) || (a.reps - b.reps),
  reps: (a, b) => a.reps - b.reps,
  cardio: (a, b) => (a.km - b.km) || (a.min - b.min),
};

function summarize(sets, ex, kind, today) {
  const mine = sets.filter(s => s.ex === ex).sort((a, b) => a.t - b.t);
  const before = mine.filter(s => s.date < today);
  const lastDate = before.length ? before.reduce((m, s) => (s.date > m ? s.date : m), before[0].date) : null;
  const better = BETTER[kind];
  return {
    today: mine.filter(s => s.date === today),
    last: lastDate ? { date: lastDate, sets: before.filter(s => s.date === lastDate) } : null,
    best: mine.reduce((b, s) => (!b || better(s, b) > 0 ? s : b), null),
  };
}

const primary = e => Object.entries(e.f).sort((a, b) => b[1] - a[1])[0][0];

// Muscle groups the owner can tick, by the exercise's main muscle (body-map slug).
const GROUPS = {
  push: { chest: ['chest'], shoulders: ['deltoids'], triceps: ['triceps'] },
  pull: { back: ['upper-back', 'lower-back', 'trapezius'], reardelts: ['deltoids'], biceps: ['biceps'], forearms: ['forearm'] },
  legs: { quads: ['quadriceps', 'adductors'], hamstrings: ['hamstring'], glutes: ['gluteal'], calves: ['calves'] },
  abs: ['abs', 'obliques'],
};
const BIG = ['chest', 'shoulders', 'back', 'quads', 'hamstrings', 'glutes']; // may take heavy (compound) lifts
const WARMUP = 5;
const comp = e => e.role === 'compound';
const cost = e => (comp(e) ? 4 * 3 : 3 * 2); // sets × minutes per set, rest included
const item = e => ({ n: e.n, sets: comp(e) ? 4 : 3, reps: comp(e) ? '6–10' : '10–15' });

function planMinutes(items, catalog) {
  return WARMUP + items.reduce((t, it) => {
    const e = catalog.find(x => x.n === it.n);
    return t + it.sets * (e && comp(e) ? 3 : 2);
  }, 0);
}

// Round after round, each ticked group adds one exercise while it fits the minutes.
function generateDay(type, catalog, rand = Math.random, { muscles = Object.keys(GROUPS[type]), minutes = 60 } = {}) {
  const used = new Set();
  const pick = (pool, test) => {
    const xs = pool.filter(e => !used.has(e.n) && test(e));
    return xs.length ? xs[Math.floor(rand() * xs.length)] : null;
  };
  const groups = [...Object.keys(GROUPS[type]), 'abs'].filter(g => muscles.includes(g)).map(g => {
    const slugs = g === 'abs' ? GROUPS.abs : GROUPS[type][g];
    const pool = catalog.filter(e => e.day === (g === 'abs' ? 'core' : type) && slugs.includes(primary(e)));
    return { g, pool, big: BIG.includes(g), n: 0, done: false };
  });
  const out = [];
  let left = minutes - WARMUP;
  for (let added = true; added;) {
    added = false;
    for (const G of groups) {
      if (G.done) continue;
      if (G.n >= (G.big ? 4 : 3)) { G.done = true; continue; }
      const heavy = G.big && G.n % 4 < 2; // big groups: heavy, heavy, light, light
      let want = heavy ? comp : e => !comp(e);
      if (heavy && type === 'pull' && G.g === 'back') { const re = G.n === 0 ? /pulldown|pull-up|chin/i : /row|deadlift/i; want = e => comp(e) && re.test(e.n); }
      if (G.g === 'quads' && G.n === 0) want = e => comp(e) && primary(e) === 'quadriceps';
      let e = pick(G.pool, want) || pick(G.pool, heavy ? comp : e => !comp(e)) || pick(G.pool, () => true);
      if (e && cost(e) > left) e = pick(G.pool, x => !comp(x) && cost(x) <= left);
      if (!e) { G.done = true; continue; }
      used.add(e.n); out.push(e); G.n++; left -= cost(e); added = true;
      if (G.n === 1 && type === 'pull' && G.g === 'back') { // a pull day needs its row too, before the small muscles
        const row = pick(G.pool, x => comp(x) && /row|deadlift/i.test(x.n) && cost(x) <= left);
        if (row) { used.add(row.n); out.push(row); G.n++; left -= cost(row); }
      }
    }
  }
  return [...out.filter(comp), ...out.filter(e => !comp(e))].map(item);
}

// drop set or hard sets? Drop sets grow muscle about as well as normal sets in a third to half the time,
// but tire you more (Sødal 2023, Coleman 2022): so only on the last set, and only where the weight changes in
// seconds and failing is safe: pin machines, cables, dumbbell isolation. Barbell, Smith, plate-loaded,
// dumbbell compounds and body weight get straight hard sets (1–2 reps from failure). Cardio: neither.
const SLOW = new Set(['rack', 'smith', 'platform', 'bench', 'isorow', 'tbar', 'dyrow', 'isoincline', 'isoshoulder', 'pendulum', 'linearleg', 'vsquat', 'hack', 'booty']);
function setStyle(e) {
  if (!e || e.k === 'cardio') return null;
  if (e.k !== 'kg' || SLOW.has(e.eq) || (e.eq === 'db' && e.role === 'compound')) return 'hard';
  return 'drop';
}

// the whole recommendation for an exercise: a superset, a drop set or hard sets.
// Supersets (two exercises back to back, then one rest) grow muscle like normal sets in less time, and pairing
// opposite muscles even adds reps; pairing the same muscle loses work (Zhang 2025 meta-analysis). So isolation
// work is paired with the opposite or a non-competing muscle, at the same station when there is one.
const CLASS = e => /rear delt|face pull/i.test(e.n) ? 'rear' : primary(e) === 'deltoids' ? 'side' : primary(e);
const PARTNER = { triceps: ['biceps', 'forearm'], biceps: ['triceps'], forearm: ['triceps'], chest: ['rear'], rear: ['chest'], side: ['rear'],
  'upper-back': ['chest'], quadriceps: ['hamstring'], hamstring: ['quadriceps'], gluteal: ['adductors'], adductors: ['gluteal'],
  calves: ['abs'], abs: ['calves'], obliques: ['calves'] };
const CABLE = new Set(['pulley', 'pulley72']);
const near = (a, b) => a.eq === b.eq ? 0 : CABLE.has(a.eq) && CABLE.has(b.eq) ? 1 : (a.eq === 'db') === (b.eq === 'db') && !CABLE.has(a.eq) && !CABLE.has(b.eq) ? 2 : 3;
const pairable = e => e.role === 'isolation' && e.k === 'kg' && setStyle(e) === 'drop';
function setPlan(e, catalog) {
  const kind = setStyle(e);
  if (kind !== 'drop' || !pairable(e)) return { kind };
  const want = PARTNER[CLASS(e)] || [];
  const w = catalog.filter(x => x.n !== e.n && pairable(x) && want.includes(CLASS(x)))
    .map((x, i) => ({ x, r: near(e, x) * 1000 + i })).sort((a, b) => a.r - b.r).slice(0, 3).map(o => o.x.n); // the 3 nearest
  return w.length ? { kind: 'superset', with: w[0], options: w } : { kind };
}

// swap: the other exercises whose main muscle is the same (cardio swaps with cardio), like for like first
// (compound for compound), then the ones that load that muscle most. Picked from the whole catalog: you choose
// what's free at your gym.
function swaps(e, catalog) {
  const p = primary(e), cardio = e.k === 'cardio';
  return catalog.filter(x => x.n !== e.n && (x.k === 'cardio') === cardio && (cardio || primary(x) === p))
    .sort((a, b) => ((b.role === e.role) - (a.role === e.role)) || ((b.f[p] || 0) - (a.f[p] || 0)))
    .map(x => x.n);
}

// how to do it, step by step. Warm-ups: 1–2 sets, the last one heavy (~85% of the working weight, a few reps) matters most (Sousa 2024,
// Korakakis 2025); big lifts get two, isolation one light set. Working sets: the item's (compound 4 × 6–10,
// isolation 3 × 10–15), each 1–2 reps short of failure; a drop set takes ~25% off once, on the last set.
function howTo(e, catalog) {
  const p = setPlan(e, catalog); if (!p.kind) return null;
  const it = item(e), big = comp(e);
  return { ...p, warm: big ? [{ pct: 50, reps: 8 }, { pct: 85, reps: 3 }] : [{ pct: 50, reps: 10 }], sets: it.sets, reps: it.reps, ...(p.kind === 'drop' ? { drop: 25 } : {}) };
}

// a full-body day (Free → Generate): one big lift per pattern first (squat-type, chest press, back pull, hinge,
// shoulders), then arms, core, glutes and calves while time is left. Fewer sets per exercise than a split day
// (big 3, small 2): the week's sets per muscle come from more days.
const FB = [
  ['legs', 'quadriceps', true], ['push', 'chest', true], ['pull', 'upper-back', true], ['legs', 'hamstring', true], ['push', 'deltoids', true],
  ['pull', 'biceps', false], ['push', 'triceps', false], ['core', 'abs', false], ['legs', 'gluteal', false], ['legs', 'calves', false],
];
// upper body: chest and back twice, shoulders, then arms and side or rear delts
const UPPER = [
  ['push', 'chest', true], ['pull', 'upper-back', true], ['push', 'deltoids', true], ['push', 'chest', true], ['pull', 'upper-back', true],
  ['pull', 'biceps', false], ['push', 'triceps', false], ['push', 'deltoids', false], ['pull', 'deltoids', false],
];
// ⚡ Generate: full, upper, lower, push or pull
const quickDay = (kind, catalog, rand = Math.random, minutes = 60) => kind === 'full' ? fullBody(catalog, rand, minutes)
  : kind === 'upper' ? fullBody(catalog, rand, minutes, UPPER) : generateDay(kind === 'lower' ? 'legs' : kind, catalog, rand, { minutes });
function fullBody(catalog, rand = Math.random, minutes = 60, order = FB) {
  let left = minutes - WARMUP; const out = [];
  for (const [day, mus, big] of order) {
    const pool = catalog.filter(e => e.k !== 'cardio' && e.day === day && primary(e) === mus && !out.some(i => i.n === e.n));
    const fit = e => (comp(e) ? 3 * 3 : 2 * 2) <= left;
    const want = pool.filter(e => fit(e) && comp(e) === big), any = pool.filter(fit), xs = want.length ? want : any;
    if (!xs.length) continue;
    const e = xs[Math.floor(rand() * xs.length)], it = item(e), sets = comp(e) ? 3 : 2;
    out.push({ ...it, sets }); left -= sets * (comp(e) ? 3 : 2);
  }
  return out;
}

const api = { fullBody, quickDay, typed, loadStep, loadLabel, loadShow, LOAD_STEP, localDay, newId, fieldsFor, step, formatSet, summarize, generateDay, planMinutes, GROUPS, primary, item, setStyle, setPlan, howTo, swaps };
globalThis.Logic = api;
if (typeof module !== 'undefined') module.exports = api;
})();
