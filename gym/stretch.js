// The stretching routine: the same 17 stretches in the same order every time (~17 min, after the workout),
// and a timer that holds each one, gives a short "next" gap, then moves on by itself.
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
  };
}

const api = { ROUTINE, steps, totalSeconds, createPlayer, GAP };
globalThis.Stretch = api;
if (typeof module !== 'undefined') module.exports = api;
})();
