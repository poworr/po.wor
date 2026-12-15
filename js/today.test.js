// The Today station's suggestions (js/today.js). Run: node js/today.test.js (no output = all pass)
const assert = require('assert');
const { suggestTasks, goalsFrom } = require('./today.js');

assert.deepStrictEqual(goalsFrom('# Goals\n• learn C\n\n- read a book'), ['learn C', 'read a book']);

const data = {
  lessons: [{ id: 'c-1', lang: 'c', title: 'Say hello' }, { id: 'py-1', lang: 'python', title: 'Lists' }],
  ossu: [{ id: 'ossu-1', what: 'Intro to CS with Python', syntax: 'https://example.org/intro' }],
  solved: [], mastered: [],
};
const goals = ['learn C', 'make music', 'read a book', 'journal', 'OSSU intro'];

const ten = suggestTasks(goals, 10, data);
const kinds = ten.map((p) => p.kind);
for (const k of ['code', 'music', 'reading', 'journal', 'cs']) assert.ok(kinds.includes(k), 'missing ' + k + ': ' + kinds);
const c = ten.find((p) => p.kind === 'code');
assert.ok(c.text.includes('Say hello'), c.text);
assert.strictEqual(c.link, 'study.html#programming/c');
assert.strictEqual(ten.find((p) => p.kind === 'reading').text, 'read 2 pages');   // 10 min shared by 5 goals
assert.strictEqual(suggestTasks(['read a book'], 10, data)[0].text, 'read 10 pages');
assert.strictEqual(ten.find((p) => p.kind === 'cs').link, 'https://example.org/intro');

for (const m of [1, 10, 30, 60]) {
  const picks = suggestTasks(goals, m, data);
  assert.ok(picks.length >= 1 && picks.length <= 5, m + ': ' + picks.length + ' picks');
  for (const p of picks) assert.ok(p.minutes >= 1 && p.minutes <= m, m + ': ' + JSON.stringify(p));
  assert.ok(picks.reduce((s, p) => s + p.minutes, 0) <= m, m + ': too long');
}
assert.strictEqual(suggestTasks(goals, 1, data).length, 1);   // 1 minute: one thing
assert.strictEqual(suggestTasks(goals, 1, data, 2)[0].text, 'read 1 page');   // start: which goal comes first (the day turns it)
assert.strictEqual(suggestTasks(goals, 1, data, 7)[0].text, 'read 1 page');   // wraps round
assert.strictEqual(suggestTasks(goals, 1, data, 3)[0].text, 'one line about today');

// everything done: it still suggests practice, no crash
const done = { ...data, solved: ['c-1', 'py-1'], mastered: ['ossu-1'] };
assert.match(suggestTasks(['learn C'], 10, done)[0].text, /^practice C for \d+ min$/);
assert.match(suggestTasks(['OSSU intro'], 10, done)[0].text, /^practice OSSU intro for \d+ min$/);
assert.strictEqual(suggestTasks(['learn Python'], 10, data)[0].link, 'study.html#programming/python');

const other = suggestTasks(['garden'], 10, data)[0];
assert.strictEqual(other.kind, 'other');
assert.strictEqual(other.text, 'work on garden for 10 min');

assert.deepStrictEqual(suggestTasks([], 10, data), []);

// A CS goal with a course: the next course step, sized to the time, linked to the course page
const course = require('../study/data/courses/intro-cs.json');
const withCourse = { ...data, course, courseProgress: null };
const cs10 = suggestTasks(['OSSU intro CS'], 10, withCourse)[0];
assert.strictEqual(cs10.text, 'read problem set 0');
assert.strictEqual(cs10.minutes, 10);
assert.strictEqual(cs10.link, 'study.html#courses');
assert.match(suggestTasks(['OSSU intro CS'], 1, withCourse)[0].text, /^1-min check: /);
assert.strictEqual(suggestTasks(['OSSU intro CS'], 60, { ...withCourse, courseProgress: { done: ['P0-read'] } })[0].text, 'work on problem set 0');
// no course data: still the OSSU course
assert.strictEqual(suggestTasks(['OSSU intro'], 10, data)[0].link, 'https://example.org/intro');

// The AI's answer, checked (Today's "ask AI" and "Make tasks" in js/ideas.js)
const { cleanPicks } = require('./today.js');
assert.deepStrictEqual(cleanPicks({ picks: [{ text: ' tidy desk ', minutes: 99, kind: 'weird' }, { text: '', minutes: 5, kind: 'code' }, null, { text: 'C: pointers', minutes: 0, kind: 'code' }] }, 10),
  [{ text: 'tidy desk', minutes: 10, kind: 'other' }, { text: 'C: pointers', minutes: 1, kind: 'code' }]);
assert.strictEqual(cleanPicks({ picks: Array(9).fill({ text: 'x', minutes: 5, kind: 'music' }) }, 60, 6).length, 6);
assert.deepStrictEqual(cleanPicks({}, 10), []);
assert.deepStrictEqual(cleanPicks(null, 10), []);
