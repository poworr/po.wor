// The Today station's suggestions (js/today.js). Run: node js/today.test.js (no output = all pass)
const assert = require('assert');
const { suggest, goalsFrom } = require('./today.js');

assert.deepStrictEqual(goalsFrom('# Goals\n• learn C\n\n- read a book'), ['learn C', 'read a book']);

const data = {
  lessons: [{ id: 'c-1', lang: 'c', title: 'Say hello' }, { id: 'py-1', lang: 'python', title: 'Lists' }],
  ossu: [{ id: 'ossu-1', what: 'Intro to CS with Python', syntax: 'https://example.org/intro' }],
  solved: [], mastered: [],
};
const goals = ['learn C', 'make music', 'read a book', 'journal', 'OSSU intro'];

const ten = suggest(goals, 10, data);
const kinds = ten.map((p) => p.kind);
for (const k of ['code', 'music', 'reading', 'journal', 'cs']) assert.ok(kinds.includes(k), 'missing ' + k + ': ' + kinds);
const c = ten.find((p) => p.kind === 'code');
assert.ok(c.text.includes('Say hello'), c.text);
assert.strictEqual(c.link, 'study.html#programming/c');
assert.strictEqual(ten.find((p) => p.kind === 'reading').text, 'read 2 pages');   // 10 min shared by 5 goals
assert.strictEqual(suggest(['read a book'], 10, data)[0].text, 'read 10 pages');
assert.strictEqual(ten.find((p) => p.kind === 'cs').link, 'https://example.org/intro');

for (const m of [1, 10, 30, 60]) {
  const picks = suggest(goals, m, data);
  assert.ok(picks.length >= 1 && picks.length <= 5, m + ': ' + picks.length + ' picks');
  for (const p of picks) assert.ok(p.minutes >= 1 && p.minutes <= m, m + ': ' + JSON.stringify(p));
  assert.ok(picks.reduce((s, p) => s + p.minutes, 0) <= m, m + ': too long');
}
assert.strictEqual(suggest(goals, 1, data).length, 1);   // 1 minute: one thing
assert.strictEqual(suggest(goals, 1, data, 2)[0].text, 'read 1 page');   // start: which goal comes first (the day turns it)
assert.strictEqual(suggest(goals, 1, data, 7)[0].text, 'read 1 page');   // wraps round
assert.strictEqual(suggest(goals, 1, data, 3)[0].text, 'one line about today');

// everything done: it still suggests practice, no crash
const done = { ...data, solved: ['c-1', 'py-1'], mastered: ['ossu-1'] };
assert.match(suggest(['learn C'], 10, done)[0].text, /^practice C for \d+ min$/);
assert.match(suggest(['OSSU intro'], 10, done)[0].text, /^practice OSSU intro for \d+ min$/);
assert.strictEqual(suggest(['learn Python'], 10, data)[0].link, 'study.html#programming/python');

const other = suggest(['garden'], 10, data)[0];
assert.strictEqual(other.kind, 'other');
assert.strictEqual(other.text, 'work on garden for 10 min');

assert.deepStrictEqual(suggest([], 10, data), []);
