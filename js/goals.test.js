// The rules of the goals page and of Today's next steps (js/goals.js). Run: node js/goals.test.js
const assert = require('assert');
const { goalsOf, stepWords, nextSteps, tickSame, addSteps, dropSteps, cleanSteps, goalsFromNotes, cleanPicks, untitled, withHeadings } = require('./goals.js');

const text = '# make music\nin my style\n• play C and G (5m)\n• record it (20m)\n\n# learn C\n× say hello (5m)\n• ~~skip~~ (5m)\n• use a loop';
const goals = goalsOf(text);
assert.deepStrictEqual(goals.map((g) => [g.words, g.detail, g.end]), [['make music', 'in my style', 4], ['learn C', '', 9]]);
assert.deepStrictEqual(goals[1].steps, [{ i: 6, words: 'say hello', minutes: 5, done: true }, { i: 8, words: 'use a loop', minutes: 10, done: false }]);
assert.deepStrictEqual(goalsOf('learn C\nmake music').map((g) => g.words), ['learn C', 'make music']);
assert.deepStrictEqual(goalsOf('• learn C\n• use a loop').map((g) => [g.words, g.steps.length]), [['learn C', 1]]);   // a bullet with nothing above it is the goal
assert.deepStrictEqual(goalsOf('learn C\n• loop\n---\nmusic').map((g) => [g.words, g.steps.length]), [['learn C', 1], ['music', 0]]);
assert.deepStrictEqual(goalsOf(''), []);
assert.deepStrictEqual(goalsOf('# '), []);   // only just begun

for (const l of ['• record it (20m)', '× 09:00-09:20 record it (20m)', '  • record it (20m) **', '• 18:00 record it', '• record it (20m) 18:00']) assert.strictEqual(stepWords(l), 'record it', l);

const none = { planned: new Set(), used: 0, count: 0 };
const words = (list) => list.map((s) => s.words);
assert.deepStrictEqual(words(nextSteps(goals, 60, none)), ['play C and G', 'use a loop', 'record it']);
assert.deepStrictEqual(words(nextSteps(goals, 60, none, 1)), ['use a loop', 'play C and G', 'record it']);   // the day turns who is first
assert.deepStrictEqual(words(nextSteps(goals, 10, none)), ['play C and G']);
assert.deepStrictEqual(words(nextSteps(goals, 1, none)), ['play C and G']);   // nothing fits: the shortest
assert.deepStrictEqual(words(nextSteps(goals, 60, { planned: new Set(['play C and G']), used: 5, count: 1 })), ['record it', 'use a loop']);
assert.deepStrictEqual(nextSteps(goals, 10, { planned: new Set(['play C and G']), used: 5, count: 1 }), []);   // the time is used
assert.deepStrictEqual(nextSteps(goals, 60, { ...none, count: 3 }), []);
assert.deepStrictEqual(nextSteps([], 60, none), []);

// done on the list is done on the path, also from an hour of the week; and back again
assert.match(tickSame(text, '• 09:00 record it (20m)', '× 09:00 record it (20m)'), /× record it \(20m\)/);
assert.match(tickSame(text, '× say hello (5m)', '• say hello (5m)'), /• say hello \(5m\)/);
assert.strictEqual(tickSame(text, '× say hello (5m)', ''), text);       // deleted from the list: still done
assert.strictEqual(tickSame(text, '', '• say hello (5m)'), text);       // put on a list again: still done
assert.strictEqual(tickSame(text, '• say hello', '› say hello'), text);   // moved to another day
assert.strictEqual(tickSame(text, '• buy milk', '× buy milk'), text);

const added = addSteps(text, 0, '# make music', [{ text: 'share it', minutes: 5 }]);
assert.strictEqual(added.text.split('\n')[4], '• share it (5m)');
assert.strictEqual(dropSteps(added.text, 0, '# make music', added.added), text);
assert.strictEqual(addSteps('new line\n' + text, 0, '# make music', [{ text: 'share it', minutes: 5 }]).text.split('\n')[5], '• share it (5m)');
assert.strictEqual(addSteps(text, 0, '# gone', [{ text: 'x', minutes: 5 }]), null);
assert.strictEqual(dropSteps(added.text.replace('share it', 'share it today'), 0, '# make music', added.added), added.text.replace('share it', 'share it today'));   // you edited it: it stays
assert.strictEqual(dropSteps('# trip\n• buy boxes (5m)\n# move\n• buy boxes (5m)\n• pack (5m)', 0, '# trip', ['• buy boxes (5m)']), '# trip\n# move\n• buy boxes (5m)\n• pack (5m)');   // only under its own goal
assert.strictEqual(addSteps('# a\n# a', 1, '# a', [{ text: 'x', minutes: 5 }]).text, '# a\n# a\n• x (5m)');

assert.deepStrictEqual(cleanSteps({ steps: [{ text: ' • Open it, 5 minutes', minutes: 9 }, { text: 'Record it', minutes: 40 }, { text: '', minutes: 5 }, null] }, []),
  [{ text: 'Open it', minutes: 5 }, { text: 'Record it', minutes: 25 }]);
assert.deepStrictEqual(cleanSteps({ steps: [{ text: '1. Open\nit (10 min).', minutes: 0 }] }, ['x']), [{ text: 'Open it', minutes: 1 }]);
assert.deepStrictEqual(cleanSteps({ steps: [{ text: 'Practice for 5 minutes', minutes: 5 }] }, []), [{ text: 'Practice for 5 minutes', minutes: 5 }]);   // part of the sentence
assert.deepStrictEqual(cleanSteps({ steps: [{ text: 'Record it', minutes: 12 }] }, ['record it']), []);   // already there, any case
assert.strictEqual(cleanSteps({ steps: Array.from({ length: 12 }, (_, n) => ({ text: 'step ' + n, minutes: 5 })) }, []).length, 8);
assert.deepStrictEqual(cleanSteps(null, []), []);

assert.strictEqual(goalsFromNotes(['# Goals\n\n', '# Goals\nlearn C\n• make music\n']), '# learn C\n\n# make music');
assert.strictEqual(goalsFromNotes(['# Goals\n']), '');

// the AI's answer to Make tasks, checked (js/ideas.js)
assert.deepStrictEqual(cleanPicks({ picks: [{ text: ' tidy desk ', minutes: 99, kind: 'weird' }, { text: '', minutes: 5, kind: 'code' }, null, { text: 'C: pointers', minutes: 0, kind: 'code' }] }, 10),
  [{ text: 'tidy desk', minutes: 10, kind: 'other' }, { text: 'C: pointers', minutes: 1, kind: 'code' }]);
assert.strictEqual(cleanPicks({ picks: Array(9).fill({ text: 'x', minutes: 5, kind: 'music' }) }, 60, 6).length, 6);
assert.deepStrictEqual(cleanPicks({}, 10), []);
assert.deepStrictEqual(cleanPicks(null, 10), []);
console.log('goals: ok');

// sum up with AI: only sentences without a heading get one; the sentence stays as the detail
const free = 'learn C\nI want to get fit enough to run five kilometres without stopping\n# music\nwrite songs that sound like the old records I love';
assert.deepStrictEqual(untitled(free).map((g) => g.i), [1]);
const named = withHeadings(free, [{ i: 1, title: 'run 5 km' }]);
assert.deepStrictEqual(goalsOf(named).map((g) => [g.words, g.detail]), [['learn C', ''], ['run 5 km', 'I want to get fit enough to run five kilometres without stopping'], ['music', 'write songs that sound like the old records I love']]);
const mixed = 'I want to get fit enough to run five kilometres without stopping\nlearn C\nmake music';
assert.deepStrictEqual(goalsOf(withHeadings(mixed, [{ i: 0, title: 'run 5 km' }])).map((g) => [g.words, g.detail]), [['run 5 km', 'I want to get fit enough to run five kilometres without stopping'], ['learn C', ''], ['make music', '']]);   // the later goals stay goals
console.log('goals sum: ok');
