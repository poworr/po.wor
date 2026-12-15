// habits.js: the habit tracker's logic for the month (js/month.js draws it).
// A habit's name says its kind, with the Today station's keywords (js/today.js kindOf): code, cs, music, journal, reading.
// A day's square is done by itself when that day's page has a done task (a × line) of that kind; a habit of
// another kind (gym) is only done when you tap it. The streak counts done days in a row back from today.
// Design: docs/superpowers/specs/2026-12-15-habit-tracker-design.md. Self-check: node js/habits.test.js

const kindOfHabit = (name) => (typeof kindOf === 'function' ? kindOf : require('./today.js').kindOf)(name);

// The first done task on this page that matches the habit (its text without the ×), or ''
function autoDone(habitName, pageText) {
  const kind = kindOfHabit(habitName);
  if (kind === 'other') return '';
  const line = pageText.split('\n').map((l) => l.trim()).find((l) => /^× /.test(l) && kindOfHabit(l.slice(2)) === kind);
  return line ? line.slice(2) : '';
}

// Done days in a row, back from today. stateOf(date) → 'done' | 'skip' | ''.
// Today not done yet doesn't break it (the day isn't over); a skip neither breaks it nor counts.
function streak(stateOf, today, most = 365) {
  let count = 0;
  for (let back = 0; back < most; back++) {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back);
    const state = stateOf(date);
    if (state === 'done') count++;
    else if (state === 'skip') continue;
    else if (back === 0) continue;
    else break;
  }
  return count;
}

if (typeof module !== 'undefined') module.exports = { autoDone, streak, kindOfHabit };   // node js/habits.test.js
