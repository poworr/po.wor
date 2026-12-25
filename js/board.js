// board.js: what an idea board is when it's saved, and circles inside a line of text. Only text in, text out: the page part is
// js/idea-board.js. Self-check: node js/board.test.js. Design: docs/superpowers/specs/2026-12-16-idea-boards-design.md
//
// One name a board, so backup, autosave and sync carry it, and the newest wins when syncing:
//   'planner:ideas:mx44g8bx'    a board you made
//   'planner:board:2026-12-15'  a day's board from before the idea boards: same form, it shows in the box by its date
//   'planner:float:2026-12-16'  circled words you put on an empty place of that day
//   = {"v":1,"name","look":"free" or "list","pieces":[…],"ink":[{ id, d: [x, y, x, y, …] }]}    ink: the pen's lines
//   a piece: { id, x, y, text, shape, size, wide, room, sum, order }
//     x, y: its own place (none yet: it was only ever in the list). order: its place in the list
//     size: 1.4 times as big. wide, room: how long its lines are, in em. sum: the AI's short words
//
// Circled words in a line, on a day and on a board, are plain text:  • call ◯⟦mum⟧ back    (with a size: ◯1.4⟦mum⟧)

const SHAPE_OF = { '◯': 'circle', '◎': 'dashed', '◌': 'dotted', '□': 'square' };
const SIGN_OF = Object.fromEntries(Object.entries(SHAPE_OF).map(([sign, shape]) => [shape, sign]));
const MARK = /([◯◎◌□])(\d+(?:\.\d+)?)?⟦([^⟦⟧\n]+)⟧/gu;

// The saved text → a board (broken or empty: one with nothing on it)
function readBoard(text) {
  let all;
  try { all = JSON.parse(text) || {}; } catch (e) { all = {}; }
  const px = (n) => (n === null || n === undefined ? undefined : Math.max(0, Math.round(Number(n)) || 0));
  const num = (n, least, most) => (Number.isFinite(n) ? Math.min(most, Math.max(least, n)) : undefined);
  const pieces = (Array.isArray(all.pieces) ? all.pieces : []).filter((p) => p && p.id && typeof p.text === 'string' && p.text.trim()).map((p) => ({
    id: String(p.id), x: px(p.x), y: px(p.y), text: p.text, shape: SIGN_OF[p.shape] ? p.shape : '',
    size: num(p.size, 0.6, 4), wide: num(p.wide, 4, 200), room: num(p.room, 4, 200), sum: typeof p.sum === 'string' ? p.sum : '', order: num(p.order, 0, 1e6)
  }));
  for (const p of pieces) if (p.x === undefined || p.y === undefined) p.x = p.y = undefined;
  inOrder(pieces);
  return { name: typeof all.name === 'string' ? all.name : '', look: all.look === 'list' ? 'list' : 'free', pieces, ink: readInk(text) };
}
// The list's order, 0 1 2 …  One without a place in it yet goes by where it is on the board, top to bottom
function inOrder(pieces) {
  const last = (p) => p.order ?? 1e7;
  [...pieces].sort((a, b) => last(a) - last(b) || (a.y ?? 0) - (b.y ?? 0) || (a.x ?? 0) - (b.x ?? 0)).forEach((p, n) => { p.order = n; });
}
const tidyPiece = ({ id, x, y, text, shape, size, wide, room, sum, order }) => ({
  id, x: x === undefined ? undefined : Math.round(x), y: y === undefined ? undefined : Math.round(y), text, shape: shape || undefined,
  size: size && size !== 1 ? Math.round(size * 100) / 100 : undefined, wide: wide ? Math.round(wide * 10) / 10 : undefined, room: room ? Math.round(room * 10) / 10 : undefined, sum: sum || undefined, order
});
// Nothing on it and no name: '' (so it isn't kept)
function writeBoard({ name = '', look = 'free', pieces = [], ink = [] }) {
  const kept = pieces.filter((p) => p.text.trim()).map(tidyPiece);
  return kept.length || ink.length || name.trim() ? JSON.stringify({ v: 1, name, look, pieces: kept, ...(ink.length ? { ink } : {}) }) : '';
}

// A note from the old notes page -> a list board with the same name: one piece a line, in order.
// Its name line, empty lines, /block lines and --- don't become pieces
function noteToBoard(text, id, name) {
  const block = (l) => /^\/(plain|cornell|outline|cards|map|code|vocab|term|quote|book|song|details|compare|explain)(\s+\d+){0,4}\s*$/.test(l);   // the old notes' blocks
  const lines = text.split('\n'), first = lines.findIndex((l) => l.trim() && !block(l));
  const pieces = lines.filter((l, n) => n !== first && l.trim() && !block(l) && !/^\s*(---|<hr\s*\/?>)\s*$/.test(l))
    .map((l, n) => ({ id: id + '-' + n, text: l.trimEnd(), order: n }));   // the indent stays (code)
  return writeBoard({ name, look: 'list', pieces });
}

// ===== The pen's lines =====
// shortcut: a drawing is saved with its board like text, so thousands of lines would fill the browser's storage; IndexedDB then.
function readInk(text) {
  let ink;
  try { ink = JSON.parse(text).ink; } catch (e) { return []; }
  if (!Array.isArray(ink)) return [];
  return ink.filter((l) => l && l.id && Array.isArray(l.d) && l.d.length > 1 && l.d.length % 2 === 0 && l.d.every(Number.isFinite)).map((l) => ({ id: String(l.id), d: l.d }));
}
// Fewer points, the same line: one goes when it's less than 0.4px off the straight line between its neighbours (Douglas-Peucker)
function thin(d) {
  const last = d.length - 2;
  if (last < 4) return d;
  const [ax, ay] = d, w = d[last] - ax, h = d[last + 1] - ay;
  let far = 0, at = 0;
  for (let i = 2; i < last; i += 2) {
    const x = d[i] - ax, y = d[i + 1] - ay;
    const t = Math.min(1, Math.max(0, (x * w + y * h) / (w * w + h * h) || 0));   // the nearest spot between the two ends, not past them
    const off = Math.hypot(x - t * w, y - t * h);
    if (off > far) { far = off; at = i; }
  }
  if (far < 0.4) return [...d.slice(0, 2), ...d.slice(last)];
  return [...thin(d.slice(0, at + 2)), ...thin(d.slice(at)).slice(2)];
}
// The points → a smooth line: curves that meet halfway between them
function inkPath(d) {
  if (d.length < 4) return 'M' + d[0] + ' ' + d[1] + 'l0 0';   // a dot (round ends draw it)
  let path = 'M' + d[0] + ' ' + d[1];
  for (let i = 2; i < d.length - 2; i += 2) path += 'Q' + d[i] + ' ' + d[i + 1] + ' ' + (d[i] + d[i + 2]) / 2 + ' ' + (d[i + 1] + d[i + 3]) / 2;
  return path + 'L' + d[d.length - 2] + ' ' + d[d.length - 1];
}
// Another device's or tab's board came in while you were on this one. base: what both started from.
// Each piece goes the way of the side that changed it; changed on both: yours. Deleted goes, unless the other side was changing it.
const mergePieces = (mine, base, theirs) => mergeById(mine, base, theirs, (a, b) => JSON.stringify(tidyPiece(a)) === JSON.stringify(tidyPiece(b)));
const mergeInk = (mine, base, theirs) => mergeById(mine, base, theirs, () => true);   // a line never changes: it's there or rubbed out
function mergeById(mine, base, theirs, same) {
  const was = new Map(base.map((p) => [p.id, p])), there = new Map(theirs.map((p) => [p.id, p])), here = new Set(mine.map((p) => p.id));
  const kept = mine.flatMap((p) => {
    const b = was.get(p.id), t = there.get(p.id);
    if (!b || !same(p, b)) return [p];   // new, or changed here
    if (!t) return [];                   // they deleted it
    return [same(t, b) ? p : Object.assign(p, t)];
  });
  return [...kept, ...theirs.filter((t) => !here.has(t.id) && !(was.has(t.id) && same(t, was.get(t.id))))];
}
function mergeBoard(mine, base, theirs) {
  const pick = (part) => (mine[part] === base[part] ? theirs[part] : mine[part]);
  const pieces = mergePieces(mine.pieces, base.pieces, theirs.pieces);
  inOrder(pieces);
  return { name: pick('name'), look: pick('look'), pieces, ink: mergeInk(mine.ink, base.ink, theirs.ink) };
}

// ===== Circled words in a line =====
const plainMarks = (text) => text.replace(MARK, '$3');
const START = /^( *(?:(?:#{1,6}|>) )?(?:[•×○⊗–=›] )?)(.*?)(\s\*{1,3})?$/s;   // what a line starts with, its words, its priority stars
// The parts of a line that belong together, like js/planner.js element() reads them. solid: a circle can't go inside
const solid = (token) => !/^[*~=]/.test(token);
function tokensOf(line) {
  const all = new RegExp('https?://\\S+|\\*{3}[^*]+\\*{3}|\\*\\*[^*]+\\*\\*|\\*[^*\\s][^*]*\\*|~~[^~]+~~|==[^=]+==|`[^`]+`|\\[\\[[^[\\]\\n]+?\\]\\]|' + MARK.source, 'gu');
  return [...line.matchAll(all)].map((m) => ({ from: m.index, to: m.index + m[0].length, text: m[0], edge: m[0].match(/^[*~=]*/)[0].length }));
}
// On the screen the line has no ** or ◯⟦ ⟧. Where each letter that's shown is in the line itself
function lettersOf(line, shown) {
  const hidden = new Set(), hide = (from, n) => { for (let i = 0; i < n; i++) hidden.add(from + i); };
  for (const m of line.matchAll(MARK)) { hide(m.index, 2 + (m[2] || '').length); hide(m.index + m[0].length - 1, 1); }
  const start = line.match(/^ *(?:(?:#{1,6}|>) )?/)[0];
  if (!shown.startsWith(start)) hide(0, start.length);   // a board shows it, a day doesn't
  const where = [];
  for (let i = 0; i < line.length && where.length < shown.length; i++) if (!hidden.has(i) && line[i] === shown[where.length]) where.push(i);
  return where;
}
// at: a place in what's shown → the place in the line. end: just after the letter before it (the end of a selection),
// otherwise just before the letter after it
function sourceAt(line, shown, at, end = false) {
  const where = lettersOf(line, shown);
  if ((end && at > 0) || at >= where.length) return where.length ? where[Math.min(at, where.length) - 1] + 1 : line.length;
  return where[at];
}
const shownAt = (line, shown, at) => lettersOf(line, shown).filter((i) => i < at).length;   // and back
// Circle the words from s to e. Half of something bold, or of a link or another circle: all of it, so the line stays whole
// From s to e, but never half of a circle: for taking those words out of the line
function wholeMarks(line, s, e) {
  for (const t of tokensOf(line)) {
    if (solid(t.text) ? s < t.to && e > t.from : s > t.from && e < t.to && s <= t.from + t.edge && e >= t.to - t.edge) { s = Math.min(s, t.from); e = Math.max(e, t.to); }
  }
  return [s, e];
}
function wrapMark(line, s, e, shape) {
  const [, start, words] = line.match(START);
  s = Math.max(s, start.length); e = Math.min(e, start.length + words.length);
  for (const t of tokensOf(line)) {
    const in1 = s > t.from && s < t.to, in2 = e > t.from && e < t.to;
    if (in1 && (!in2 || solid(t.text))) s = t.from;
    if (in2 && (!in1 || solid(t.text))) e = t.to;
  }
  while (s < e && line[s] === ' ') s++;
  while (e > s && line[e - 1] === ' ') e--;
  const text = plainMarks(line.slice(s, e)).replace(/[⟦⟧]/g, '');
  return text ? line.slice(0, s) + SIGN_OF[shape] + '⟦' + text + '⟧' + line.slice(e) : line;
}
// The same over several lines: each line's part gets a circle of its own
function wrapLines(text, s, e, shape) {
  let next = 0;
  return text.split('\n').map((line) => {
    const from = next, to = from + line.length;
    next = to + 1;
    return s < to && e > from ? wrapMark(line, Math.max(s, from) - from, Math.min(e, to) - from, shape) : line;
  }).join('\n');
}
// The whole line: round all its words. The same shape again takes it off
function markAll(line, shape) {
  const [, start, words, stars = ''] = line.match(START);
  const all = [...words.matchAll(MARK)][0];
  if (!all || all[0] !== words) return wrapMark(line, 0, line.length, shape);
  return start + (SHAPE_OF[all[1]] === shape ? all[3] : SIGN_OF[shape] + '⟦' + all[3] + '⟧') + stars;
}
// Take the nth circle out: what it leaves behind has one space there, not two
function cutMark(line, n) {
  const m = [...line.matchAll(MARK)][n];
  if (!m) return null;
  const before = line.slice(0, m.index), after = line.slice(m.index + m[0].length);
  const left = /(^|\s)$/.test(before) ? before + after.replace(/^\s/, '') : before + after;
  return { line: /^\s*\S\s$/.test(left) ? left : left.replace(/\s+$/, ''), mark: { shape: SHAPE_OF[m[1]], size: m[2] ? Number(m[2]) : undefined, text: m[3] } };
}
const markText = ({ shape, size, text }) => SIGN_OF[shape] + (size && size !== 1 ? Math.round(size * 100) / 100 : '') + '⟦' + text + '⟧';
// Put a circle between two words, with a space on both sides
function putMark(line, at, mark) {
  for (const t of tokensOf(line)) {
    if (at <= t.from || at >= t.to) continue;
    const left = at - t.from, right = t.to - at;
    if (solid(t.text) || left <= t.edge || right <= t.edge) at = left < right ? t.from : t.to;
    break;
  }
  const before = line.slice(0, at), after = line.slice(at);
  return before + (before && !/\s$/.test(before) ? ' ' : '') + markText(mark) + (after && !/^\s/.test(after) ? ' ' : '') + after;
}

if (typeof module !== 'undefined') module.exports = { noteToBoard, readBoard, writeBoard, inOrder, mergePieces, mergeBoard, readInk, mergeInk, thin, inkPath, plainMarks, sourceAt, shownAt, wholeMarks, wrapMark, wrapLines, markAll, cutMark, putMark };   // node js/board.test.js
