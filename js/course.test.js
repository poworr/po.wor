// The course page's steps (js/course.js). Run: node js/course.test.js (no output = all pass)
const assert = require('assert');
const { stepsOf, nextStep } = require('./course.js');
const course = require('../study/data/courses/intro-cs.json');

const steps = stepsOf(course);
assert.strictEqual(steps.length, 26 * 5 + 6 * 2);
assert.strictEqual(new Set(steps.map((s) => s.id)).size, steps.length, 'ids are unique');
assert.strictEqual(steps[0].id, 'P0-read');
assert.strictEqual(steps[1].id, 'P0-work');
assert.strictEqual(steps[2].id, 'L1-watch1');
const at = (id) => steps.findIndex((s) => s.id === id);
assert.strictEqual(at('P1-work') + 1, at('L9-watch1'), 'pset 1 is due before lecture 9');
assert.strictEqual(at('P5-work') + 1, at('L25-watch1'));
assert.ok(steps.find((s) => s.id === 'L3-watch2').link.endsWith('/pages/lecture-3-iteration/'));
assert.strictEqual(steps.find((s) => s.id === 'L3-check').minutes, 1);

for (const l of course.lectures) {
  assert.strictEqual(l.check.choices.length, 3, 'lecture ' + l.n);
  assert.ok([0, 1, 2].includes(l.check.answer), 'lecture ' + l.n);
}

const empty = { done: [], sessions: {} };
assert.strictEqual(nextStep(course, empty).id, 'P0-read');
assert.strictEqual(nextStep(course, { done: ['P0-read'], sessions: {} }).id, 'P0-work');
assert.strictEqual(nextStep(course, empty, 1).id, 'L1-check');   // 1 minute: the next check
assert.strictEqual(nextStep(course, empty, 10).id, 'P0-read');   // 10 min fits reading a problem set
assert.strictEqual(nextStep(course, { done: ['P0-read'] }, 10).id, 'L1-check');   // a missing sessions list is fine
assert.strictEqual(nextStep(course, { done: steps.map((s) => s.id), sessions: {} }), null);   // the course is finished
assert.strictEqual(nextStep(course, null).id, 'P0-read');   // no progress saved yet
