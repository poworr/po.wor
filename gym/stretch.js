// Stretching: a library of stretches; you choose which ones and in what order (saved on the device).
// ROUTINE is the default 17 when nothing is chosen yet. A timer holds each one, gives a short "next"
// gap, then moves on by itself.
(function () {
const GAP = 5;
const S = (n, secs, sides, f, pole) => ({ n, secs, sides, f, ...(pole ? { pole: true } : {}) });
const ROUTINE = [
  // on the stretching pole (ストレッチポール), lying along it
  S('Pole chest opener', 45, 1, { chest: 1, deltoids: 0.5 }, true),
  S('Pole snow angels', 45, 1, { chest: 0.8, deltoids: 1, 'upper-back': 0.4 }, true),
  S('Pole side rocking', 45, 1, { 'upper-back': 1, 'lower-back': 0.6 }, true),
  S('Pole upper-back extension', 45, 1, { 'upper-back': 1, abs: 0.4 }, true),
  // top to bottom, 30 s each side
  S('Neck side stretch', 30, 2, { neck: 1, trapezius: 0.8 }),
  S('Cross-body shoulder stretch', 30, 2, { deltoids: 1, 'upper-back': 0.4 }),
  S('Overhead triceps stretch', 30, 2, { triceps: 1, 'upper-back': 0.3 }),
  S('Kneeling lat reach', 30, 2, { 'upper-back': 1, obliques: 0.6 }),
  S('Lying spinal twist', 30, 2, { 'lower-back': 1, obliques: 0.8, gluteal: 0.4 }),
  S('Kneeling hip flexor stretch', 30, 2, { quadriceps: 1, abs: 0.3 }),
  S('Figure-4 glute stretch', 30, 2, { gluteal: 1, 'lower-back': 0.3 }),
  S('Seated hamstring stretch', 30, 2, { hamstring: 1, calves: 0.4 }),
  S('Standing quad stretch', 30, 2, { quadriceps: 1 }),
  S('Wall calf stretch', 30, 2, { calves: 1, hamstring: 0.2 }),
  S('Cat-cow', 45, 1, { 'lower-back': 1, 'upper-back': 0.6, abs: 0.4 }),
  S('Butterfly stretch', 45, 1, { adductors: 1 }),
  S('Wrist and forearm stretch', 30, 1, { forearm: 1 }),
];
// more to choose from (not in the default routine)
const MORE = [
  S("Child's pose", 45, 1, { 'upper-back': 1, 'lower-back': 0.8, gluteal: 0.3, deltoids: 0.3 }),
  S('Cobra', 30, 1, { abs: 1, chest: 0.3, quadriceps: 0.3 }),
  S('Standing side bend', 30, 2, { obliques: 1, 'upper-back': 0.6 }),
  S('Standing forward fold', 45, 1, { hamstring: 1, 'lower-back': 0.6, calves: 0.4 }),
  S('Knees to chest', 45, 1, { 'lower-back': 1, gluteal: 0.6 }),
  S('Seated straddle', 45, 1, { adductors: 1, hamstring: 0.6, 'lower-back': 0.3 }),
  S('Doorway chest stretch', 30, 1, { chest: 1, deltoids: 0.6 }),
  S('Biceps wall stretch', 30, 2, { biceps: 1, chest: 0.4, deltoids: 0.3 }),
  S('Upper-back hug', 30, 1, { 'upper-back': 1, trapezius: 0.6, deltoids: 0.4 }),
  // more glute stretches
  S('Seated twist', 30, 2, { gluteal: 1, obliques: 0.8, 'lower-back': 0.6 }),
  S('Pigeon pose', 45, 2, { gluteal: 1, quadriceps: 0.4, 'lower-back': 0.3 }),
  S('Knee to opposite shoulder', 30, 2, { gluteal: 1, 'lower-back': 0.4 }),
  S('90/90 hip stretch', 30, 2, { gluteal: 1, adductors: 0.5 }),
  // daily mobility: ankles, feet and hips (8 slow reps ≈ 30 s a side)
  S('Ankle sits', 30, 1, { quadriceps: 0.6, calves: 0.4 }),
  S('Plantar stretch sits', 30, 1, { calves: 1 }),
  S('Dynamic hip/hamstring stretch', 30, 2, { hamstring: 1, quadriceps: 0.5, gluteal: 0.3 }),
  S("World's greatest stretch", 30, 2, { quadriceps: 0.8, gluteal: 0.6, hamstring: 0.5, 'upper-back': 0.6, obliques: 0.5 }),
];
const LIBRARY = [...ROUTINE, ...MORE];
const byName = Object.fromEntries(LIBRARY.map(r => [r.n, r]));
// the daily mobility four, added to every routine once (v48)
const ADDED = ['Ankle sits', 'Plantar stretch sits', 'Dynamic hip/hamstring stretch', "World's greatest stretch"];
const withAdded = names => [...names, ...ADDED.filter(n => !names.includes(n))];
// my routine from saved names, in my order; nothing saved yet → the default 17 + the mobility four
const pick = names => (Array.isArray(names) ? names : withAdded(ROUTINE.map(r => r.n))).map(n => byName[n]).filter(Boolean);
// how much each body part gets stretched, added up over the routine; the most-stretched part is 1
function heat(list) {
  const sum = {};
  for (const r of list) for (const [m, w] of Object.entries(r.f)) sum[m] = (sum[m] || 0) + w * r.sides;
  const max = Math.max(0, ...Object.values(sum));
  return Object.fromEntries(Object.entries(sum).map(([m, w]) => [m, w / max]));
}

function steps(routine) {
  return routine.flatMap((r, idx) => (r.sides === 2 ? ['LEFT', 'RIGHT'] : [null]).map(side => ({ n: r.n, side, secs: r.secs, idx })));
}
const totalSeconds = routine => { const s = steps(routine); return s.reduce((t, x) => t + x.secs, 0) + GAP * (s.length - 1); };

// tick(seconds) is fed real elapsed time, so a locked phone catches up when it wakes.
function createPlayer(list, { onChange = () => {} } = {}) {
  let i = 0, phase = 'hold', left = list[0].secs, paused = true;
  const state = () => ({ i, phase, left, paused });
  const go = (ni, ph) => { i = ni; phase = ph; left = ph === 'hold' ? list[i].secs : ph === 'gap' ? GAP : 0; onChange(state()); };
  function tick(sec) {
    if (paused) return;
    while (sec > 0 && phase !== 'done') {
      if (sec < left) { left -= sec; return; }
      sec -= left;
      if (phase === 'hold') go(i, i === list.length - 1 ? 'done' : 'gap');
      else go(i + 1, 'hold');
    }
  }
  return {
    state, tick,
    pause() { paused = true; },
    resume() { paused = false; },
    skip() { if (phase !== 'done') go(i === list.length - 1 ? i : i + 1, i === list.length - 1 ? 'done' : 'hold'); },
    back() { go(phase === 'hold' && list[i].secs - left < 2 && i > 0 ? i - 1 : i, 'hold'); }, // restart this one, or the one before if it just began
    restart() { paused = true; go(0, 'hold'); },
    jump(ni) { if (ni >= 0 && ni < list.length) go(ni, 'hold'); }, // tap a stretch to start there
  };
}

// the list for today: a new day starts from my default (if I saved one); a change made today lasts only today
const forToday = (saved, savedOn, mine, today) => (mine && savedOn !== today ? mine : saved);
const api = { ROUTINE, LIBRARY, ADDED, withAdded, pick, forToday, heat, steps, totalSeconds, createPlayer, GAP };
globalThis.Stretch = api;
if (typeof module !== 'undefined') module.exports = api;
})();
