// habits.js: the habit tracker's logic for the month (js/month.js draws it).
// A habit's name says its kind, by its words (kindOf): code, cs, music, journal, reading.
// A day's square is done by itself when that day's page has a done task (a × line) of that kind, or a done step of a goal of that kind (js/goals.js); a habit of
// another kind (gym) is only done when you tap it. The journal is the day's page itself: anything written there does it.
// The streak counts done days in a row back from today.
// Design: docs/superpowers/specs/2026-12-15-habit-tracker-design.md. Self-check: node js/habits.test.js

// What kind of habit, goal or task a line is
function kindOf(name) {
  if (/\bc\b|python|code|program/i.test(name)) return 'code';
  if (/ossu|\bcs\b|computer science|lecture|problem set|finger exercise/i.test(name)) return 'cs';   // also the course's steps (js/course.js)
  if (/music|beat|song|melody|loop|track/i.test(name)) return 'music';
  if (/journal|diary|about today|write a page/i.test(name)) return 'journal';
  if (/read|book/i.test(name)) return 'reading';
  return 'other';
}

// What on this page does the habit: its first done task (without the ×), or for the journal the first line with writing; or ''
// kindOfStep(line): the kind of the goal it's a step of, which counts before its own words (js/goals.js stepKind)
function autoDone(habitName, pageText, kindOfStep = () => 'other') {
  const kind = kindOf(habitName);
  if (kind === 'other') return '';
  if (kind === 'journal')   // a letter, number or emoji: an empty bullet, --- or <hr> isn't writing
    return pageText.split('\n').map((l) => l.replace(/<[^>]*>/g, '').trim()).find((l) => /[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(l)) || '';
  const kindOfLine = (l) => { const step = kindOfStep(l); return step === 'other' ? kindOf(l.slice(2)) : step; };
  const line = pageText.split('\n').map((l) => l.trim()).find((l) => /^× /.test(l) && kindOfLine(l) === kind);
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

if (typeof module !== 'undefined') module.exports = { autoDone, streak, kindOf };   // node js/habits.test.js
