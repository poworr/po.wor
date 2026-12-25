// node js/board.test.js: the board's saved form, and circled words in a line (js/board.js)
const assert = require('assert');
const { noteToBoard, readBoard, writeBoard, mergePieces, mergeBoard, readInk, mergeInk, thin, inkPath, plainMarks, sourceAt, shownAt, wholeMarks, wrapMark, wrapLines, markAll, cutMark, putMark } = require('./board.js');

const blank = { shape: '', size: undefined, wide: undefined, room: undefined, sum: '' };
const p = { id: 'a1', x: 40, y: 80, text: 'pay rent', ...blank, order: 0 };
const full = { name: 'trip', look: 'list', pieces: [{ ...p, shape: 'dashed', size: 1.4, wide: 12.5, room: 20, sum: 'rent' }, { ...p, id: 'b', x: undefined, y: undefined, order: 1 }], ink: [] };
assert.deepStrictEqual(readBoard(writeBoard(full)), full);
assert.strictEqual(writeBoard({}), '');
assert.strictEqual(writeBoard({ pieces: [{ ...p, text: '  ' }] }), '');   // an empty piece is not kept
assert.deepStrictEqual(readBoard(writeBoard({ name: 'trip' })).name, 'trip');   // you gave it a name: it stays
for (const broken of ['', 'not json', 'null', '[]', '{"pieces":3}']) assert.deepStrictEqual(readBoard(broken), { name: '', look: 'free', pieces: [], ink: [] });
assert.deepStrictEqual(readBoard('{"pieces":[{"id":"a1","x":-5,"y":"7","text":"hi","shape":"star","size":"big"},null,{"id":"b"}]}').pieces,
  [{ ...p, x: 0, y: 7, text: 'hi' }]);   // repaired, not dropped
// a day's board from before: every piece where it was, and the list goes top to bottom
const old = readBoard('{"v":1,"pieces":[{"id":"a","x":10,"y":90,"text":"two","shape":"circle","summed":""},{"id":"b","x":10,"y":20,"text":"one","shape":"","summed":"one"}],"ink":[{"id":"l","d":[1,2,3,4]}]}');
assert.deepStrictEqual(old.pieces.map((x) => [x.id, x.x, x.y, x.shape, x.order]), [['a', 10, 90, 'circle', 1], ['b', 10, 20, '', 0]]);
assert.strictEqual(old.ink.length, 1);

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

const B = (name, look, ...pieces) => ({ name, look, pieces, ink: [] });
const both = mergeBoard(B('mine', 'free', P('a', 'one'), P('m', 'mine', { order: 1 })), B('', 'free', P('a', 'one')), B('', 'list', P('a', 'one'), P('t', 'theirs', { order: 1 })));
assert.deepStrictEqual([both.name, both.look, ids(both.pieces)], ['mine', 'list', 'a:one m:mine t:theirs']);
assert.deepStrictEqual(both.pieces.map((x) => x.order).sort(), [0, 1, 2]);   // no two on one place in the list

// the pen's lines: saved with the pieces, and pieces without any save as before
const line = { id: 'l1', d: [1, 2, 3, 4] };
assert.deepStrictEqual(readInk(writeBoard({ pieces: [p], ink: [line] })), [line]);
assert.deepStrictEqual(readBoard(writeBoard({ pieces: [p], ink: [line] })).pieces, [p]);
assert.deepStrictEqual(readInk(writeBoard({ ink: [line] })), [line]);   // a drawing with no words is kept
assert.deepStrictEqual(readInk(writeBoard({ pieces: [p] })), []);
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

// ===== circled words in a line =====
const shape = (line, words, how = 'circle') => { const s = line.indexOf(words); return wrapMark(line, s, s + words.length, how); };
assert.strictEqual(shape('• call mum back', 'mum'), '• call ◯⟦mum⟧ back');
assert.strictEqual(shape('• call mum back', ' mum ', 'square'), '• call □⟦mum⟧ back');   // not the spaces
assert.strictEqual(wrapMark('• call mum **', 0, 13, 'dashed'), '• ◎⟦call mum⟧ **');        // not the bullet, not the stars
assert.strictEqual(wrapMark('a **bold one** c', 9, 16, 'circle'), 'a ◯⟦**bold one** c⟧');  // half of the bold: all of it
assert.strictEqual(wrapMark('a **bold one** c', 4, 8, 'circle'), 'a **◯⟦bold⟧ one** c');
assert.strictEqual(wrapMark('see [[my trip]] now', 6, 8, 'circle'), 'see ◯⟦[[my trip]]⟧ now');
assert.strictEqual(wrapMark('a ◯⟦b c⟧ d', 4, 10, 'dotted'), 'a ◌⟦b c d⟧');                 // never one in another
assert.strictEqual(wrapMark('•  ', 0, 3, 'circle'), '•  ');                                  // nothing to circle
assert.strictEqual(wrapLines('• one two\n\n• three four', 6, 18, 'circle'), '• one ◯⟦two⟧\n\n• ◯⟦three⟧ four');   // a shape for each line
assert.strictEqual(plainMarks('• ◯⟦call⟧ □1.4⟦mum⟧'), '• call mum');
assert.strictEqual(markAll('  • call mum *', 'circle'), '  • ◯⟦call mum⟧ *');
assert.strictEqual(markAll('  • ◯⟦call mum⟧ *', 'circle'), '  • call mum *');             // again: off
assert.strictEqual(markAll('• ◯⟦call mum⟧', 'square'), '• □⟦call mum⟧');
assert.strictEqual(markAll('◯⟦call⟧ mum', 'circle'), '◯⟦call mum⟧');
// what you see → the line
const at = (line, shown, words) => { const s = shown.indexOf(words); return line.slice(sourceAt(line, shown, s), sourceAt(line, shown, s + words.length, true)); };
assert.strictEqual(at('• call **mum** now', '• call mum now', 'mum'), 'mum');
assert.strictEqual(at('  ○ a ◯1.4⟦1 bag⟧ 1', '○ a 1 bag 1', '1 bag'), '1 bag');         // its size isn't what you see
assert.strictEqual(at('## #tag here', '#tag here', '#tag'), '#tag');
assert.strictEqual(at('2 * 3 **six**', '2 * 3 six', '* 3 six'), '* 3 **six');
assert.strictEqual(at('# a ◯⟦b⟧', '# a b', '# a b'), '# a ◯⟦b');   // a board shows the #
assert.strictEqual(sourceAt('', ' ', 0), 0);
assert.strictEqual(shownAt('• call **mum** now', '• call mum now', 9), 7);
// taking words out never leaves half a sign behind
assert.deepStrictEqual(wholeMarks('• call ◯⟦mum⟧ back', 9, 12), [7, 13]);
assert.deepStrictEqual(wholeMarks('• call ◯⟦mum⟧ back', 2, 11), [2, 13]);
assert.deepStrictEqual(wholeMarks('• call **mum** back', 9, 12), [7, 14]);
assert.deepStrictEqual(wholeMarks('• call mum back', 7, 10), [7, 10]);
// out of one place, into another: one space on both sides
const cut = cutMark('• call ◎1.5⟦mum⟧ back', 0);
assert.deepStrictEqual(cut, { line: '• call back', mark: { shape: 'dashed', size: 1.5, text: 'mum' } });
assert.strictEqual(putMark('• call back', 6, cut.mark), '• call ◎1.5⟦mum⟧ back');
assert.strictEqual(putMark('• call back', 7, cut.mark), '• call ◎1.5⟦mum⟧ back');
assert.strictEqual(putMark('• call back', 11, { shape: 'circle', text: 'x' }), '• call back ◯⟦x⟧');
assert.strictEqual(putMark('a **bold one** c', 4, { shape: 'circle', text: 'x' }), 'a ◯⟦x⟧ **bold one** c');
assert.strictEqual(putMark('a **bold one** c', 8, { shape: 'circle', text: 'x' }), 'a **bold ◯⟦x⟧ one** c');
assert.strictEqual(putMark('', 0, { shape: 'circle', text: 'x' }), '◯⟦x⟧');
assert.strictEqual(cutMark('• ◯⟦mum⟧', 0).line, '• ');
assert.strictEqual(cutMark('call ◯⟦mum⟧', 0).line, 'call');
assert.strictEqual(cutMark('no circle', 0), null);
console.log('board: ok');

// a note from the old notes page becomes a list board
const nb = readBoard(noteToBoard('# trip\n/cornell\n• pack\n\n---\nbook the train #travel', 'mxa', 'trip'));
assert.deepStrictEqual([nb.name, nb.look, nb.pieces.map((p) => [p.id, p.text, p.order])], ['trip', 'list', [['mxa-0', '• pack', 0], ['mxa-1', 'book the train #travel', 1]]]);
assert.strictEqual(readBoard(noteToBoard('# only a name', 'mxb', 'only a name')).name, 'only a name');   // a name alone is still kept
assert.deepStrictEqual(readBoard(noteToBoard('# py\n/code\ndef f():\n    return 1\n/tmp is full', 'mxc', 'py')).pieces.map((p) => p.text), ['def f():', '    return 1', '/tmp is full']);   // indent kept, only real block lines go
console.log('note to board: ok');
