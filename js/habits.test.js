// The habit tracker's logic (js/habits.js). Run: node js/habits.test.js (no output = all pass)
const assert = require('assert');
const { autoDone, streak, kindOf } = require('./habits.js');

// a habit's kind comes from its name
assert.strictEqual(kindOf('code'), 'code');
assert.strictEqual(kindOf('C and Python'), 'code');
assert.strictEqual(kindOf('reading'), 'reading');
assert.strictEqual(kindOf('gym'), 'other');

// auto-tick: a done task (×) of the same kind; planned tasks (•) and other kinds don't count
const page = '• read 2 pages (2m)\n× C lesson: a pointer (5m)\n× one line about today (1m)\n– a note about python';
assert.strictEqual(autoDone('code', page), 'C lesson: a pointer (5m)');
assert.strictEqual(autoDone('reading', page), '');   // only planned
assert.strictEqual(autoDone('gym', '× gym 30 min'), '');   // 'other' habits are tap-only
assert.strictEqual(autoDone('code', ''), '');

// journal: anything written on the day's page, whatever the line starts with; empty bullets, lines and tags aren't writing
for (const [text, from] of [['• buy milk', '• buy milk'], ['\n  Today was good', 'Today was good'], ['= 🙂', '= 🙂'], ['– วันนี้ดี', '– วันนี้ดี'], ['<h2>hello</h2>', 'hello']])
  assert.strictEqual(autoDone('journal', text), from);
for (const text of ['', ' \n', '• ', '---', '<hr>', '• \n---\n– ']) assert.strictEqual(autoDone('journal', text), '', JSON.stringify(text));
assert.strictEqual(autoDone('reading', 'Today was good'), '');   // only the journal

// streak: days in a row back from today; today not done yet doesn't break it; a skip neither breaks nor adds
const day = (s) => new Date(s + 'T00:00');
const states = (map) => (date) => map[date.toLocaleDateString('sv')] || '';
const today = day('2026-12-15');
assert.strictEqual(streak(states({ '2026-12-15': 'done', '2026-12-14': 'done', '2026-12-13': 'done' }), today), 3);
assert.strictEqual(streak(states({ '2026-12-14': 'done', '2026-12-13': 'done' }), today), 2);   // today not over yet
assert.strictEqual(streak(states({ '2026-12-15': 'done', '2026-12-14': 'skip', '2026-12-13': 'done', '2026-12-11': 'done' }), today), 2);
assert.strictEqual(streak(states({ '2026-12-13': 'done' }), today), 0);   // yesterday missed: broken
assert.strictEqual(streak(states({ '2026-12-01': 'done', '2026-11-30': 'done', '2026-11-29': 'done' }), day('2026-12-01')), 3);   // across months
assert.strictEqual(streak(() => 'done', today, 365), 365);   // looks back at most a year
assert.strictEqual(streak(() => 'skip', today), 0);

// tasks the old Today box put on past days still tick their habit
for (const [habit, task] of [['music', 'hum a melody idea'], ['music', 'make a 4-bar loop'], ['journal', 'write a page'], ['reading', 'read 5 pages'], ['code', 'C lesson: a pointer']])
  assert.ok(autoDone(habit, '× ' + task + ' (5m)'), habit + ' ← ' + task);
for (const task of ['read problem set 0', 'watch lecture 1 part 1 (0:00–25:00)', 'lecture 1 finger exercises'])
  assert.ok(autoDone('CS', '× ' + task + ' (10m)'), 'cs ← ' + task);
assert.strictEqual(autoDone('code', '› C lesson 3'), '');   // moved to another day isn't done (js/week.js)
assert.strictEqual(autoDone('reading', '× read problem set 0 (10m)'), '');   // a course step, not reading

// a done step of a goal does the habit of that goal, whatever its own words
const ofGoal = (line) => (line.includes('play C and G') ? 'music' : 'other');
assert.strictEqual(autoDone('music', '× play C and G (5m)'), '');
assert.strictEqual(autoDone('music', '× play C and G (5m)', ofGoal), 'play C and G (5m)');
assert.strictEqual(autoDone('music', '• play C and G (5m)', ofGoal), '');
assert.strictEqual(autoDone('reading', '× play C and G from the book', ofGoal), '');   // the goal's kind counts first
