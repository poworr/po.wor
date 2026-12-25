// What a day shows in the month's calendar (js/month.js). Run: node js/month.test.js
const assert = require('assert');
const { monthDay } = require('./month.js');

const d = monthDay('# a title\n○ lunch\n○ dinner 19:00-20:00\n⊗ 9:30 run\n• buy strings\n  • a sub-task\n× done\n• ~~let go~~\n› moved\n– a note');
assert.deepStrictEqual(d.events, [
  { words: 'lunch', time: '', done: false },            // no time: on top, like the week
  { words: 'run', time: '09:30', done: true },
  { words: 'dinner', time: '19:00', done: false }]);
assert.deepStrictEqual([d.tasks, d.left], [3, 2]);      // crossed out and moved aren't tasks to do
assert.deepStrictEqual(monthDay('○ d̶i̶n̶').events, []);    // cancelled
assert.deepStrictEqual(monthDay('○ ~~dinner~~').events, []);               // let go in the week
assert.deepStrictEqual(monthDay('○ see ◯⟦mum⟧ 18:00').events, [{ words: 'see mum', time: '18:00', done: false }]);
assert.deepStrictEqual(monthDay('○ **call** [[mum]] *').events.map((e) => e.words), ['call mum']);
assert.deepStrictEqual(monthDay('○ '), { events: [], tasks: 0, left: 0, words: [] });   // only just begun
assert.deepStrictEqual(monthDay(''), { events: [], tasks: 0, left: 0, words: [] });
// the list's words: in order, no bullets, nothing crossed out, no rule, no /block name
assert.deepStrictEqual(monthDay('# a title\n---\n/cards\n○ dinner 19:00\n• ~~let go~~\n<h2>hi</h2>\n◯ see ◯⟦mum⟧\n= good *').words, ['a title', 'dinner 19:00', 'hi', 'see mum', 'good']);
assert.deepStrictEqual(monthDay('I ~~hate~~ love this').words, ['I love this']);   // only the crossed-out part goes
console.log('month: ok');
