// node js/board.test.js: the board's saved form, and what sum up puts on the list (js/board.js)
const assert = require('assert');
const { readBoard, writeBoard, unsummed, sumLines, plainLines, mergePieces, readInk, mergeInk, thin, inkPath } = require('./board.js');

const p = { id: 'a1', x: 40, y: 80, text: 'pay rent', shape: '', summed: '' };
assert.deepStrictEqual(readBoard(writeBoard([p])), [p]);
assert.strictEqual(writeBoard([]), '');
assert.strictEqual(writeBoard([{ ...p, text: '  ' }]), '');   // an empty piece is not kept
assert.deepStrictEqual(readBoard(''), []);
assert.deepStrictEqual(readBoard('not json'), []);
assert.deepStrictEqual(readBoard('{"pieces":[{"id":"a1","x":-5,"y":"7","text":"hi","shape":"star"},null,{"id":"b"}]}'),
  [{ id: 'a1', x: 0, y: 7, text: 'hi', shape: '', summed: '' }]);   // repaired, not dropped
assert.deepStrictEqual(unsummed([p, { ...p, id: 'b', summed: 'pay rent' }, { ...p, id: 'c', summed: 'old' }]).map((x) => x.id), ['a1', 'c']);

// a sync brought another board while you were on this one: both sides' work stays
const P = (id, text, more) => ({ ...p, id, text, ...more });
const ids = (list) => list.map((x) => x.id + ':' + x.text).join(' ');
const base = [P('a', 'one'), P('b', 'two')];
assert.strictEqual(ids(mergePieces([...base, P('m', 'mine')], base, [...base, P('t', 'theirs')])), 'a:one b:two m:mine t:theirs');
assert.strictEqual(ids(mergePieces([P('a', 'mine'), P('b', 'two')], base, [P('a', 'old'), P('b', 'theirs')])), 'a:mine b:theirs');   // each side's own change
assert.strictEqual(ids(mergePieces([base[1]], base, base)), 'b:two');                  // I deleted a
assert.strictEqual(ids(mergePieces(base, base, [base[1]])), 'b:two');                  // they deleted a
assert.strictEqual(ids(mergePieces([P('a', 'changed'), base[1]], base, [base[1]])), 'a:changed b:two');   // they deleted what I was changing: it stays
const held = P('a', 'mine');
assert.strictEqual(mergePieces([held], [P('a', 'one')], [P('a', 'one')])[0], held);    // the piece you hold stays the same object

// the pen's lines: saved with the pieces, and pieces without any save as before
const line = { id: 'l1', d: [1, 2, 3, 4] };
assert.deepStrictEqual(readInk(writeBoard([p], [line])), [line]);
assert.deepStrictEqual(readBoard(writeBoard([p], [line])), [p]);
assert.deepStrictEqual(readInk(writeBoard([], [line])), [line]);   // a drawing with no words is kept
assert.deepStrictEqual(readInk(writeBoard([p])), []);
assert.deepStrictEqual(readInk('oops'), []);
assert.deepStrictEqual(readInk('{"ink":[{"id":"a","d":[1,"x"]},{"id":"b","d":[1]},{"id":"c","d":[5,6]},null]}'), [{ id: 'c', d: [5, 6] }]);
const I = (...names) => names.map((id) => ({ id, d: [0, 0] }));
assert.deepStrictEqual(mergeInk(I('a', 'mine'), I('a', 'b'), I('a', 'b', 'theirs')).map((x) => x.id), ['a', 'mine', 'theirs']);   // I rubbed out b
assert.deepStrictEqual(mergeInk(I('a', 'b'), I('a', 'b'), I('b')).map((x) => x.id), ['b']);   // they rubbed out a
assert.deepStrictEqual(thin([0, 0, 5, 0, 10, 0, 20, 0]), [0, 0, 20, 0]);   // points on a straight line go
assert.deepStrictEqual(thin([0, 0, 10, 10, 20, 0]), [0, 0, 10, 10, 20, 0]);   // a corner stays
assert.deepStrictEqual(thin([7, 7]), [7, 7]);
assert.deepStrictEqual(thin([0, 0, 50, 0, 100, 0, 10, 0]), [0, 0, 100, 0, 10, 0]);   // out and back over itself: the far end stays
assert.strictEqual(inkPath([3, 4]), 'M3 4l0 0');   // a dot
assert.strictEqual(inkPath([0, 0, 10, 0, 20, 10]), 'M0 0Q10 0 15 5L20 10');

const pieces = [{ ...p, text: 'pay rent!!' }, { ...p, id: 'b', text: 'call mum 6pm' }, { ...p, id: 'c', text: 'muddy bass' }];
const items = [{ n: 1, kind: 'task', text: 'pay rent' }, { n: 2, kind: 'event', text: 'call mum 6pm' }];
assert.deepStrictEqual(sumLines({ items }, pieces, ''), ['• pay rent', '○ call mum 6pm', '– muddy bass']);   // a piece the AI forgot is kept as a note
assert.deepStrictEqual(sumLines({ items }, pieces, '× pay rent\n  ○ Call mum 6pm'), ['– muddy bass']);   // already on the list, done or not
assert.deepStrictEqual(sumLines({ items: [{ n: 9, kind: 'task', text: 'made up' }] }, pieces.slice(0, 1), ''), ['– pay rent!!']);
assert.deepStrictEqual(sumLines({}, pieces.slice(2), ''), ['– muddy bass']);
assert.deepStrictEqual(sumLines({ items: [items[1], items[0], items[0]] }, pieces.slice(0, 2), ''), ['• pay rent', '○ call mum 6pm']);   // in order, once
assert.deepStrictEqual(sumLines({}, pieces.slice(0, 1), '× Pay rent'), []);   // "pay rent!!" is already there
assert.deepStrictEqual(sumLines({}, [{ ...p, text: '!!!' }], ''), ['– !!!']);
// a line you already gave a bullet keeps it, whatever the AI says
const own = [{ ...p, text: '○ call 6pm' }, { ...p, id: 'b', text: '× rent' }, { ...p, id: 'c', text: 'bass' }];
assert.deepStrictEqual(sumLines({ items: [{ n: 1, kind: 'note', text: 'x' }, { n: 3, kind: 'task', text: 'fix bass' }] }, own, ''), ['○ call 6pm', '× rent', '• fix bass']);
assert.deepStrictEqual(plainLines(own, ''), ['○ call 6pm', '× rent', '– bass']);
assert.deepStrictEqual(plainLines([{ ...p, text: 'two\nlines' }], ''), ['– two lines']);
console.log('board: ok');
