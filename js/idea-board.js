// idea-board.js: a live idea board and the pointers that work on it. The same on Today (a board beside the page, js/day-pointers.js)
// and in the box (tabs of boards, js/box-page.js). What's saved: js/board.js. How it looks: css/boards.css.
// The pointers: hold ⌥⌘ for the black one that takes text to the board, ⌥⌘ and ↑ ↓ for the others, or a letter:
//   S select  A the AI's short words  C circle  R rectangle  D dashed  O dotted  T make tasks  P pen  E eraser  H write and move
// A click where a pointer has nothing to do puts it away. settings (⌥,) can show them as buttons.
// Design: docs/superpowers/specs/2026-12-16-idea-boards-design.md

const ideaBoard = (() => {
const $ = (id) => document.getElementById(id);
const root = document.querySelector('main'), header = document.querySelector('header'), boxIcon = document.querySelector('header .box');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width: 700px)');
const make = (tag, className, more) => Object.assign(document.createElement(tag), { className }, more);

// What the page does itself (js/day-pointers.js and js/box-page.js fill these in)
const on = {
  live: () => true,          // the pointers work right now
  hold: () => null,          // ⌥⌘ went down: leave the line you type on. Gives back how to undo that
  tool: () => {},            // another pointer
  take: () => {},            // a pointer was picked: use it on the text that's selected on the day
  picked: () => '',          // the text selected on the day, without bullets
  range: () => null,         // where that is
  worksOn: () => false,      // a pencil or the AI does something with a click here
  tapped: () => false,       // a finger tapped here with the black pointer: select that line
  putAway: () => {},         // the pointer was put away by a click
  hosts: () => [],           // the day's lines, for a circle that moves
  hostOf: () => null,        // the day's line (or the loose circle) around this one
  others: () => [],          // what a loose circle on the day can line up with
  loose: null,               // the place for loose circles
  edit: () => null,          // change lines of the day
  towed: () => false, untowed: () => false, closed: () => false,   // the box does its own
  names: () => {}            // a name or the number of boards changed
};

// ===== Springs: one per thing that moves. Sent somewhere else halfway, it keeps its speed, so everything can be caught =====
const bodies = new Map();
const REST = { x: 0, y: 0, r: 0, s: 1, o: 1 };
function bodyOf(el) {
  if (!bodies.has(el)) bodies.set(el, { on: false, p: Object.fromEntries(Object.entries(REST).map(([k, v]) => [k, { v, to: v, vel: 0, k: 300, c: 28 }])) });
  return bodies.get(el);
}
function paint(el, p) {
  el.style.transform = `translate(${p.x.v}px,${p.y.v}px) rotate(${p.r.v}deg) scale(${Math.max(0, p.s.v)})`;
  el.style.opacity = Math.min(1, Math.max(0, p.o.v));
}
function put(el, at) { const b = bodyOf(el); for (const k in at) Object.assign(b.p[k], { v: at[k], to: at[k], vel: 0 }); paint(el, b.p); }
function go(el, to, { k = 300, c = 28, vel = {}, done } = {}) {
  if (calm.matches) { put(el, to); done?.(); return; }
  const b = bodyOf(el);
  for (const n in to) Object.assign(b.p[n], { to: to[n], k, c }, n in vel ? { vel: vel[n] } : {});
  b.done = done; b.on = true; wake();
}
let running = false, last = 0;
function wake() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); } }
function tick(now) {
  const dt = Math.min(0.04, Math.max(0, now - last) / 1000); last = now;
  for (const [el, b] of bodies) {
    if (!b.on) continue;
    let moving = false;
    for (const n in b.p) {
      const q = b.p[n];
      for (let t = dt; t > 0; t -= 0.004) { const h = Math.min(t, 0.004); q.vel += (-q.k * (q.v - q.to) - q.c * q.vel) * h; q.v += q.vel * h; }
      const small = n === 's' || n === 'o' ? 0.002 : 0.1;
      if (Math.abs(q.v - q.to) < small && Math.abs(q.vel) < small * 20) { q.v = q.to; q.vel = 0; } else moving = true;
    }
    paint(el, b.p);
    if (!moving) { b.on = false; const d = b.done; b.done = null; d?.(); }
  }
  for (const [el, b] of bodies) if (!el.isConnected && !b.on) bodies.delete(el);
  if ([...bodies.values()].some((b) => b.on)) requestAnimationFrame(tick); else running = false;
}
// Three ways to move. Firm: things answer at once and stop where they belong
const SNAP = { k: 620, c: 44 };   // going to a place: no wobble
const DROP = { k: 560, c: 34 };   // let go by hand: one small give
const HOP = { k: 620, c: 26 };    // "done": a short hop on the spot
const home = (el) => { const t = el.style.transform; el.style.transform = 'none'; const r = el.getBoundingClientRect(); el.style.transform = t; return r; };   // where it sits without its movement
const hop = (el) => go(el, { s: 1 }, { ...HOP, vel: { s: 1.6 } });
const noSelecting = (off) => { document.body.style.userSelect = document.body.style.webkitUserSelect = off ? 'none' : ''; };

// ===== The board on the page =====
root.insertAdjacentHTML('beforeend', `<section class="pane" id="board" aria-label="idea board">
  <div class="pane-bar"><input class="pane-name" id="board-name" aria-label="the board's name" spellcheck="false" autocomplete="off">
    <button id="board-others" aria-label="your other boards" aria-expanded="false">▾</button>
    <button class="as-list" id="board-list" aria-pressed="false">list</button>
    <button id="board-close">into the box</button></div>
  <div class="others" id="others" hidden></div>
  <div class="tools" role="group" aria-label="pointers"></div>
  <div class="plane" id="plane" data-tool="move"><svg class="drawing" aria-hidden="true"></svg><div id="slot"></div><p class="plane-hint">drag an idea here, or click and write</p></div>
</section>`);
const panel = $('board'), plane = $('plane'), slot = $('slot'), nameBox = $('board-name'), sheet = plane.querySelector('.drawing');
const ruler = make('div', 'plane ruler');
root.append(ruler);
const ROW = 44, SHAPES = ['circle', 'square', 'dashed', 'dotted'];
let board = null;       // the live one: { key, base: as last read or saved, name, look, pieces, ink }
let moved = false;      // the click that comes after a drag isn't a click
let redraw = false;     // a sync came in while your hands were busy
let stale = false;      // the saved board has more than what's drawn

// ===== Saving: after every change, by itself. ⌘Z puts back what it was =====
const undos = [];   // [[name, before, after], …] each: boards and days
const firstWords = (text) => { const words = plainMarks(text).trim().split('\n')[0].split(' '); let out = words.shift(); while (words.length && (out + ' ' + words[0]).length <= 28) out += ' ' + words.shift(); return out; };
const dayName = (key) => new Date(key.slice(6) + 'T00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }).toLowerCase();
const title = (b) => b.name || (b.key.startsWith('board:') ? dayName(b.key) : b.pieces.length ? firstWords(b.pieces[0].text) : 'new board');
const changedAt = (b) => stamps()['planner:' + b.key] || 0;   // js/backup.js
const allKeys = () => Object.keys(localStorage).filter((k) => /^planner:(ideas|board):/.test(k)).map((k) => k.slice(8)).filter((k) => { const b = readBoard(load(k)); return b.name || b.pieces.length || b.ink.length; });
const newKey = () => 'ideas:' + newId();
let ids = 0;
const newId = () => Date.now().toString(36) + (ids++ % 1296).toString(36);   // two in one moment are still two
const readIn = (b) => Object.assign(b, { base: load(b.key) }, readBoard(load(b.key)));
const loadBoard = (key) => readIn({ key });
const newBoard = () => loadBoard(newKey());
const isEmpty = (b) => !b.name && !b.pieces.length && !b.ink.length;
function keepBoard(joins) {   // joins: the same undo step as the last one (you're still writing)
  const b = board;
  if (!b) return;
  const before = load(b.key);
  let fresh = false;
  if (before !== b.base) {   // a sync or another tab saved meanwhile: theirs stays too
    const all = mergeBoard(b, readBoard(b.base), readBoard(before));
    Object.assign(b, all);
    fresh = stale = true;
  }
  // an old board you only looked at isn't written again in the new form
  if (writeBoard(b) !== writeBoard(readBoard(before))) {
    save(b.key, writeBoard(b));
    const step = undos[undos.length - 1];
    if (joins && !fresh && step?.joins === joins && step[0][0] === b.key) step[0][2] = load(b.key);
    else undos.push(Object.assign([[b.key, before, load(b.key)]], { joins }));
    if (undos.length > 60) undos.shift();
  }
  b.base = load(b.key);
  if (fresh) { redraw = true; setTimeout(free); }
  on.names();
}
const afterChange = () => setTimeout(() => { if (!busy()) keepBoard(); free(); });
function undo() {
  const step = undos.pop();
  if (!step || step.some(([name, , after]) => load(name) !== after)) return false;   // it changed since: leave it
  if (step.some(([name]) => !/^(ideas|board):/.test(name)) && !on.live()) return false;
  for (const [name, before] of step) save(name, before);
  refresh();
  window.render?.();
  return true;
}
// Something under your hands: a redraw waits until you're done (js/planner.js busyHands)
const busy = () => Boolean(hand || drag || tow || sizing || stroke || document.querySelector('.writing') || document.activeElement === nameBox);
window.boardBusy = () => { const b = busy() || Boolean(on.picked()); if (b) redraw = true; return b; };
let pressing = false;   // between press and click: what's under the mouse stays, or the click goes nowhere
addEventListener('pointerdown', () => { pressing = true; }, true);
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, () => setTimeout(() => { pressing = false; free(); }), true);
function free() { if (redraw && !pressing && !busy() && !on.picked() && !typingIn(document.activeElement)) { redraw = false; refresh(); window.render?.(); } }
function refresh() {   // what's saved changed somewhere else: show that
  if (!board || busy() || load(board.key) === board.base && !stale && !redrawn(board)) return;
  showBoard(readIn(board));
}
const redrawn = (b) => b.pieces.some((i) => !i.el?.isConnected);

// ===== An idea: how it's drawn, and how big it is =====
const round = (shape, size, text) => { const m = make('span', 'mk ' + shape, { textContent: text }); if (size && size !== 1) m.style.setProperty('--size', size); return m; };
function wordNodes(text, grips) {   // ◯⟦words⟧ → a circle
  const out = [];
  let at = 0;
  for (const m of text.matchAll(MARK)) {
    const el = round(SHAPE_OF[m[1]], Number(m[2]) || 1, m[3]);
    if (grips) el.append(make('i', 'sizer'));
    out.push(text.slice(at, m.index), el);
    at = m.index + m[0].length;
  }
  return [...out, text.slice(at)].filter((n) => n !== '');
}
const shapeIn = (el) => SHAPES.find((c) => el.classList.contains(c));
function textOf(node) {   // the other way: what's on the page → its text
  let out = '';
  for (const n of node.childNodes) {
    if (n.nodeType === 3) out += n.data;
    else if (n.nodeName === 'BR') out += '\n';
    else if (n.classList?.contains('mk')) {
      const words = n.textContent.replace(/[⟦⟧\n]/g, ' ');
      out += words.trim() ? markText({ shape: shapeIn(n), size: parseFloat(n.style.getPropertyValue('--size')) || 1, text: words }) : words;
    } else if (n.nodeType === 1 && !n.classList.contains('sizer')) out += textOf(n);
  }
  return out.replace(/\u00a0/g, ' ');
}
function fill(el, i, text = i.text) {   // the AI's short words on top when there are some, your own words always underneath
  const body = make('span', 'body');
  body.append(...wordNodes(text, true));
  el.replaceChildren(...(i.sum ? [make('b', 'sum', { textContent: i.sum })] : []), body, make('i', 'side'));
  el.classList.remove(...SHAPES, 'marked');
  if (i.shape) { el.classList.add(i.shape, 'marked'); el.append(make('i', 'sizer')); }
  el.style.width = i.wide ? i.wide + 'em' : '';   // dragged to a length
  el.style.maxWidth = i.wide ? 'none' : i.room ? i.room + 'em' : '';
  el.style.setProperty('--size', i.shape ? i.size || 1 : 1);
  el.classList.toggle('long', plainMarks(i.text).length > 60);
}
function measure(i, look, w) {   // how big an idea's whole text is in this look. Measured aside, so it's right before anything moves
  const key = [look, w, narrow.matches, document.documentElement.dataset.theme, i.text, i.sum, i.shape, i.size, i.wide, i.room].join('|');
  if (i.sizeKey !== key) {
    const el = make('div', 'thought');
    fill(el, i);
    ruler.dataset.look = look; ruler.style.width = w + 'px';
    ruler.replaceChildren(el);
    i.box = { w: el.offsetWidth, h: el.offsetHeight }; i.sizeKey = key;
  }
  return i.box;
}
const meet = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
function freePlaces(all, w) {   // everyone's own place. On a board too narrow for that they move in, and under each other where they'd overlap
  const boxes = all.filter((i) => i.x !== undefined).map((i) => ({ i, x: i.x, y: i.y, ...measure(i, 'free', w) }));
  if (w < 120 || boxes.every((b) => b.x + b.w + 4 <= w)) return boxes;
  const done = [];
  for (const b of boxes.sort((m, n) => m.y - n.y || m.x - n.x)) {
    b.x = Math.max(4, Math.min(b.x, w - b.w - 4));
    for (let hit; (hit = done.find((d) => meet(b, d)));) b.y = hit.y + hit.h + 6;
    done.push(b);
  }
  return done;
}
const byOrder = (all) => [...all].sort((a, b) => a.order - b.order);
const listTop = (n, all, w) => byOrder(all).slice(0, n).reduce((y, i) => y + Math.max(ROW, measure(i, 'list', w).h + 8), 2);
function listRow(y, rest) {   // which place in the list is at this height
  let n = 0;
  while (n < rest.length && y > (listTop(n, rest, plane.clientWidth) + listTop(n + 1, rest, plane.clientWidth)) / 2 - 10) n++;
  return n;
}
function places(look, w, all) {   // where every idea sits in this look
  const at = new Map();
  if (look === 'list') {
    let y = 2;
    for (const i of byOrder(all)) { at.set(i, { x: 4, y }); y += Math.max(ROW, measure(i, 'list', w).h + 8); }
    return at;
  }
  for (const i of byOrder(all)) if (i.x === undefined) Object.assign(i, openPlace(i, all, w));   // it was only ever in the list
  for (const { i, x, y } of freePlaces(all, w)) at.set(i, { x, y });
  return at;
}
const place = (i) => places(board.look, plane.clientWidth, board.pieces).get(i);
function openPlace(i, all = board.pieces, w = plane.clientWidth) {   // the first place with nothing on it
  const taken = freePlaces(all.filter((o) => o !== i && o.x !== undefined), w), me = measure(i, 'free', w);
  for (let y = 8; ; y += 20) for (let x = 8; x === 8 || x + me.w + 4 <= w; x += 150) if (!taken.some((b) => meet({ x, y, ...me }, b))) return { x, y };
}
function drawInto(el, b, w) {   // a board that only shows: every idea where it is. How wide and high that is
  const at = places(b.look, w, b.pieces);
  let wide = 0, high = 0;
  if (b.look === 'free' && b.ink.length) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'drawing');
    svg.append(...b.ink.map(inkLine));
    el.append(svg);
    [wide, high] = inkSize(b);
  }
  for (const i of b.pieces) {
    const { x, y } = at.get(i), size = measure(i, b.look, w), d = make('div', 'thought');
    d.style.transform = `translate(${x}px,${y}px)`;
    fill(d, i);
    el.append(d);
    wide = Math.max(wide, x + size.w); high = Math.max(high, y + size.h + 10);
  }
  return [wide, high];
}
function newIdea(text) {
  const i = { id: newId(), text, shape: '', sum: '' };
  board.pieces.push(i);
  plane.append(ideaEl(i));
  drawLook();
  return i;
}
function dropIdea(i) {   // off the board
  i.el?.remove();
  board.pieces = board.pieces.filter((o) => o !== i);
  inOrder(board.pieces);
  drawLook(); settle();
}
function ideaEl(i) {
  const el = make('div', 'thought', { tabIndex: 0 });
  el.setAttribute('role', 'group');
  el.setAttribute('aria-roledescription', 'idea');
  el.idea = i; i.el = el;
  fill(el, i);
  el.addEventListener('keydown', (e) => {
    if (el.classList.contains('writing') || e.metaKey || e.altKey || e.ctrlKey) return;
    const step = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key];
    if (e.key === 'Enter') { if (onBoard() === 'move') write(el); else useTool(el); }
    else if (e.key === 'Backspace' || e.key === 'Delete') { const next = el.nextElementSibling || el.previousElementSibling; dropIdea(i); next?.focus(); }
    else if (i.shape && board.look === 'free' && '+=-'.includes(e.key)) setSize(el, (i.size || 1) * (e.key === '-' ? 1 / 1.1 : 1.1));
    else if (step && board.look === 'free') { const at = place(i); landAt(i, at.x + step[0], at.y + step[1]); settle(); }
    else if (step && step[1]) {
      const all = byOrder(board.pieces), n = i.order + Math.sign(step[1]);
      if (all[n]) { all[n].order = i.order; i.order = n; settle(); }
    } else return;
    e.preventDefault(); e.stopPropagation();
    keepBoard();
  });
  return el;
}

// ===== Writing on the board: click an empty place, or click an idea to go on with it =====
function caretFrom(x, y) {   // the place in the text under the mouse
  if (document.caretRangeFromPoint) return document.caretRangeFromPoint(x, y);
  const at = document.caretPositionFromPoint?.(x, y);   // Firefox
  if (!at) return null;
  const range = document.createRange();
  range.setStart(at.offsetNode, at.offset);
  return range;
}
function write(el, x, y) {
  const i = el.idea;
  if (!board.pieces.includes(i)) return free();   // deleted on another device just now
  if (stale) fill(el, i);                         // or changed: write in the new words
  const body = el.querySelector('.body'), was = i.text;
  el.classList.add('writing');
  try { body.contentEditable = 'plaintext-only'; } catch { body.contentEditable = 'true'; }   // an older browser doesn't know it
  body.spellcheck = false;
  body.setAttribute('role', 'textbox'); body.setAttribute('aria-multiline', 'true'); body.setAttribute('aria-label', 'idea');
  body.focus({ preventScroll: true });
  const spot = x === undefined ? null : caretFrom(x, y), sel = getSelection();
  if (spot && body.contains(spot.startContainer)) { sel.removeAllRanges(); sel.addRange(spot); }
  else { sel.selectAllChildren(body); sel.collapseToEnd(); }
  body.oninput = () => {   // saved as you type. Nothing else moves until you're done
    i.text = textOf(body).replace(/\s+$/, '');
    if (i.text !== was) i.sum = '';   // the AI's short words were about the old text
    keepBoard(body);
    sayName();
  };
  body.onkeydown = (e) => {
    e.stopPropagation();   // the notebook's own keys are for when you're not typing
    if (e.isComposing) return;   // the Japanese keyboard picks words with Enter
    if (e.key === 'Escape') { body.blur(); el.focus({ preventScroll: true }); }
    else if (e.key === 'Enter' && !e.shiftKey && board.look === 'list') {   // a list: Enter starts the next line
      e.preventDefault();
      const next = i.order + 1, more = textOf(body).trim();
      body.blur();
      if (more) startAt(4, listTop(next, board.pieces, plane.clientWidth));
    }
  };
  body.onblur = () => {
    if (!document.hasFocus()) return;   // another window: you come back to it
    body.onblur = body.oninput = null;
    i.text = textOf(body).replace(/\s+$/, '');
    el.classList.remove('writing');
    if (!i.text.trim()) dropIdea(i); else { fill(el, i); drawLook(); settle(); }
    keepBoard(body);
    free();
  };
  setTimeout(() => { if (el.isConnected) el.scrollIntoView({ block: 'nearest' }); }, narrow.matches ? 300 : 0);   // the phone's keyboard is up by then
}
function startAt(x, y, exact) {   // a new idea where you clicked, ready to type in. exact: ⌥ was held
  const i = newIdea('');
  i.room = Math.max(10, Math.min(32, (plane.clientWidth - x - 16) / parseFloat(getComputedStyle(plane).fontSize)));
  if (board.look === 'free' && !exact) {   // close to a tidy place: there
    const p = plane.getBoundingClientRect(), s = tidySpot({ x: p.left + x, y: p.top + y - plane.scrollTop, ...measure(i, 'free', plane.clientWidth) }, otherIdeas(i.el), plane);
    if (s?.take) { x = s.x - p.left; y = s.y - p.top + plane.scrollTop; }
  }
  landAt(i, x, y, false);
  put(i.el, { ...place(i), r: 0, s: 1, o: 1 });
  settle(i);
  fill(i.el, i);
  write(i.el);
}
let wasWriting = false;
addEventListener('pointerdown', () => { wasWriting = Boolean(document.querySelector('.thought.writing')); moved = false; }, true);
addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') moved = false; }, true);   // a key presses a button too, also right after a drag
plane.addEventListener('click', (e) => {
  if (onBoard() !== 'move' || moved || e.target.closest('.sizer, .side')) return;
  const el = e.target.closest('.thought'), p = plane.getBoundingClientRect();
  if (el) { if (!el.classList.contains('writing')) write(el, e.clientX, e.clientY); }
  else if (!wasWriting) startAt(e.clientX - p.left - 14, e.clientY - p.top - 17 + plane.scrollTop, e.altKey);   // a click away from an idea you're writing only ends it
});

// ===== Show a board, as it is or as a list =====
function showBoard(b) {   // with no movement
  board = b;
  stale = false;
  plane.querySelectorAll('.thought').forEach((e) => e.remove());
  panel.style.display = 'flex';
  nameBox.value = b.name;
  drawInk();
  drawLook();
  for (const i of b.pieces) plane.append(ideaEl(i));
  const at = places(b.look, plane.clientWidth, b.pieces);
  for (const i of b.pieces) put(i.el, { ...at.get(i), r: 0, s: 1, o: 1 });
}
const sayName = () => { nameBox.placeholder = isEmpty(board) ? 'new idea board' : title({ ...board, name: '' }); };
function drawLook() {
  plane.dataset.look = board.look;
  $('board-list').setAttribute('aria-pressed', board.look === 'list');
  plane.querySelector('.plane-hint').hidden = board.pieces.length > 0 || board.ink.length > 0;
  sayName();
  showTool();
  on.names();
}
function settle(but) {
  if (!board) return;
  const at = places(board.look, plane.clientWidth, board.pieces);
  for (const i of board.pieces) if (i !== but && i.el) go(i.el, { ...at.get(i), r: 0, s: 1 }, SNAP);
}
$('board-list').addEventListener('click', () => { board.look = board.look === 'list' ? 'free' : 'list'; drawLook(); settle(); keepBoard(); });
nameBox.addEventListener('input', () => { board.name = nameBox.value.trim() ? nameBox.value : ''; keepBoard(nameBox); });
nameBox.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); nameBox.blur(); } });
nameBox.addEventListener('blur', () => setTimeout(free));

// ▾: your other boards, so ideas from different days can go on one
const others = $('others');
function showOthers(open) {
  others.hidden = !open;
  $('board-others').setAttribute('aria-expanded', open);
  if (!open) return;
  const row = (text, click) => { const b = make('button', '', { type: 'button', textContent: text }); b.addEventListener('click', () => { showOthers(false); click(); }); return b; };
  const swap = (b) => { keepBoard(); showBoard(b); };
  others.replaceChildren(...(isEmpty(board) ? [] : [row('+ new board', () => swap(newBoard()))]),
    ...allKeys().filter((k) => k !== board.key).map(loadBoard).sort((a, b) => changedAt(b) - changedAt(a)).map((b) => row(title(b), () => swap(b))));
  if (!others.firstChild) others.append(make('p', '', { textContent: 'no other boards yet' }));
}
$('board-others').addEventListener('click', () => showOthers(others.hidden));
document.addEventListener('pointerdown', (e) => { if (!others.hidden && !e.target.closest('#others, #board-others')) showOthers(false); });

function openBoard() {   // beside the day
  if (board) return;
  document.body.classList.add('gathering');
  showBoard(newBoard());
  put(panel, narrow.matches ? { x: 0, y: 80, s: 1, o: 0, r: 0 } : { x: 60, y: 0, s: 1, o: 0, r: 0 });
  go(panel, { x: 0, y: 0, o: 1 }, SNAP);
}

// ===== The dashed box: a tidy place beside, under or over what's near, or the board's top left corner, in the size of what you hold =====
// Let go close to it (it turns dark) and it clicks in. Anywhere else, thrown, or with ⌥ held: it stays where you put it
const SHOW = 90, TAKE = 28, SPACE = 6;
const spotEl = make('div', '', { id: 'spot' });
const seen = (el) => { const b = el.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; };
function tidySpot(me, near, host) {   // the nearest free one, on the screen
  const space = host.getBoundingClientRect(), far = (s) => Math.hypot(s.x - me.x, s.y - me.y);
  const corner = host === plane ? [{ x: space.left + 8, y: space.top + 8 - plane.scrollTop }] : [];   // where the first idea goes (openPlace)
  return corner.concat(near.flatMap((o) => {
    const y = Math.abs(o.h - me.h) < 10 ? o.y + (o.h - me.h) / 2 : o.y;   // one line beside one line: on the same line
    return [{ x: o.x, y: o.y + o.h + SPACE }, { x: o.x, y: o.y - me.h - SPACE }, { x: o.x + o.w + SPACE, y }, { x: o.x - me.w - SPACE, y }];
  })).filter((s) => far(s) <= SHOW && s.x >= space.left && s.y >= space.top && s.x + me.w <= space.right && s.y + me.h <= space.bottom && !near.some((o) => meet({ ...s, w: me.w, h: me.h }, o)))
    .sort((a, b) => far(a) - far(b)).map((s) => ({ ...s, take: far(s) <= TAKE }))[0] || null;
}
function showSpot(s, el, host) {
  spotEl.classList.toggle('on', Boolean(s));
  spotEl.classList.toggle('take', Boolean(s?.take));
  if (!s) return;
  if (spotEl.parentElement !== host) host.prepend(spotEl);
  const r = host.getBoundingClientRect();
  Object.assign(spotEl.style, { width: el.offsetWidth + 'px', height: el.offsetHeight + 'px', borderRadius: getComputedStyle(el).borderRadius, transform: `translate(${s.x - r.left}px,${s.y - r.top + host.scrollTop}px)` });
}
const otherIdeas = (but) => [...plane.querySelectorAll('.thought')].filter((el) => el !== but).map(seen);
function landAt(i, x, y, arranged = true) {   // an idea let go at x, y, in the look on screen. The other look keeps its own place for it
  if (board.look === 'free') {
    if (arranged) for (const b of freePlaces(board.pieces, plane.clientWidth)) { b.i.x = b.x; b.i.y = b.y; }   // moved in for a narrow board: now that you arrange it here, this is their place
    const { w, h } = measure(i, 'free', plane.clientWidth);
    i.x = Math.max(4, Math.min(x, plane.clientWidth - w - 4)); i.y = Math.max(4, Math.min(y, plane.clientHeight + plane.scrollTop - h - 4));
    if (i.order === undefined) inOrder(board.pieces);
  } else reorder(i, y);
}
function reorder(i, y) {
  const rest = byOrder(board.pieces.filter((o) => o !== i));
  rest.splice(listRow(y, rest), 0, i);
  rest.forEach((o, n) => { o.order = n; });
}

// Without dragging (a phone, the keyboard): the selected words fly over
function addPicked() {
  const text = on.picked();
  if (!text) return;
  const from = on.range().getBoundingClientRect();
  openBoard();
  const p = home(plane), i = newIdea(text);
  inOrder(board.pieces);
  if (board.look === 'free') Object.assign(i, openPlace(i));
  plane.style.overflow = panel.style.overflow = 'visible';
  put(i.el, { x: from.left - p.left, y: from.top - p.top + plane.scrollTop, r: -6, s: 1, o: 1 });
  go(i.el, { ...place(i), r: 0 }, { k: 170, c: 19, vel: { y: -500 }, done: () => { plane.style.overflow = panel.style.overflow = ''; i.el.scrollIntoView({ block: 'nearest' }); } });
  getSelection().removeAllRanges();
  keepBoard();
}

// ===== The pointers =====
const svgOf = (inner) => `<svg viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`;
const TOOLS = [   // name, its key, what it says, its picture. The pen and the eraser only work on a board
  ['select', 's', 'drag to the board: select any text', svgOf('<path d="M6 3v16l4-3.6 2.6 5.6 2.8-1.3-2.6-5.5H18z" fill="currentColor"/>')],
  ['sum', 'a', 'AI: sum up the text', svgOf('<circle cx="12" cy="12" r="10" fill="currentColor"/><text x="12" y="16" text-anchor="middle" font-size="10" font-weight="700" stroke="none" style="fill:var(--bg)">AI</text>')],
  ['circle', 'c', 'circle', svgOf('<rect x="2" y="6" width="20" height="12" rx="6"/>')],
  ['square', 'r', 'rectangle', svgOf('<rect x="2" y="6" width="20" height="12" rx="1"/>')],
  ['dashed', 'd', 'dashed circle', svgOf('<rect x="2" y="6" width="20" height="12" rx="6" stroke-dasharray="4 3"/>')],
  ['dotted', 'o', 'dotted circle', svgOf('<rect x="2" y="6" width="20" height="12" rx="6" stroke-dasharray=".1 3.4" stroke-width="2.2" stroke-linecap="round"/>')],
  ['tasks', 't', 'AI: make tasks from the text', svgOf('<path d="M3 6.5l2 2 3.500-4M3 16.500l2 2 3.500-4M12 7h9M12 17h9"/>')],
  ['draw', 'p', 'pen: draw on the board', svgOf('<path d="M4 20l1.2-4.6L16.6 4a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 1 0 2.8L8.6 18.8z"/>')],
  ['erase', 'e', 'eraser: touch a line and it goes', svgOf('<path d="M8 19l-4.5-4.500 9.500-9.500 7 7-7 7zM8.500 9.500l7 7M8 19h12"/>')],
  ['move', 'h', 'write and move: the hand', svgOf('<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>')]
];
const PEN = ['draw', 'erase'], DAY = ['select', 'tasks'];   // DAY: only for the day's lines, the board keeps the hand
const usable = (name) => (board || !PEN.includes(name)) && (name !== 'tasks' || window.tasksFrom);   // js/ideas.js, not in the box
const toolsIn = (row, forBoard) => { row.innerHTML = TOOLS.filter(([name]) => !forBoard || !DAY.includes(name)).map(([name, key, says, pic]) => `<button type="button" data-tool-pick="${name}" aria-label="${says}" title="${says} (${key.toUpperCase()})">${pic}</button>`).join(''); };
toolsIn(panel.querySelector('.tools'), true);
// The buttons: off on a computer (the keys do it), on where there's no mouse. Settings (js/settings.js) or the box page
const buttonsOn = () => { const set = localStorage.getItem('po.wor:pointer-buttons'); return set ? set === 'on' : matchMedia('(hover: none)').matches; };
const showButtons = (set) => { if (set !== undefined) localStorage.setItem('po.wor:pointer-buttons', set ? 'on' : 'off'); document.body.classList.toggle('show-tools', buttonsOn()); };
showButtons();
addEventListener('storage', () => showButtons());

let tool = 'move';
const onBoard = () => plane.dataset.tool;   // with select on, the board keeps the hand, so you can drag over and move in one go
function showTool() {
  plane.dataset.tool = DAY.includes(tool) ? 'move' : tool;
  for (const b of document.querySelectorAll('[data-tool-pick]')) b.setAttribute('aria-pressed', b.dataset.toolPick === (panel.contains(b) ? onBoard() : tool));
  document.body.classList.toggle('pointing', tool !== 'move');   // the pointer is the only sign of what's on
  document.body.style.setProperty('--pointer', CURSORS[tool] || 'auto');
  window.pywebview?.api?.show_pointer?.();   // the Mac app hides the mouse at every key, until it moves (app/powor.py)
}
function setTool(t) {
  tool = t;
  showTool();
  on.tool(t);
}
function take(t) {   // a pointer picked by click or key. Text that is already selected gets it at once
  if (t !== 'move') on.hold();
  setTool(t);
  if (t !== 'move') on.take(t);
}
document.addEventListener('mousedown', (e) => { if (e.target.closest('[data-tool-pick]')) e.preventDefault(); });   // keeps the selection
document.addEventListener('click', (e) => { const b = e.target.closest('[data-tool-pick]'); if (b) take(b.dataset.toolPick); });

// ===== Hold ⌥⌘ and you have the main pointer: select, and drag to the board. ↑ ↓ change it. Nothing else shows =====
// It always counts from the main one, so the same number of presses is always the same pointer. Not ← →: Chrome keeps ⌥⌘← → for switching tabs
let before = null;   // while ⌥⌘ is held: the pointer from before it and how to go back, in case it was the start of another shortcut
let chose = false;   // an arrow was used
const undoHold = () => { if (before) { setTool(before.tool); before.back?.(); } before = null; };
const holding = () => Boolean(before);
addEventListener('blur', () => { undoHold(); chose = false; });
addEventListener('pointerdown', () => { before = null; chose = false; }, true);   // already using it
addEventListener('keyup', (e) => {
  if (e.key !== 'Alt' && e.key !== 'Meta') return;
  const held = before, apply = chose;
  before = null; chose = false;
  if (held || apply) on.take(tool);
}, true);
let typedAt = 0;
const typingIn = (el) => Boolean(el && (el.isContentEditable || el.matches('input, textarea, select')));
addEventListener('keydown', (e) => {
  if (e.isComposing || !on.live() || document.querySelector('dialog[open]')) return;
  const eat = () => { e.preventDefault(); e.stopPropagation(); };
  if (e.key === 'Alt' || e.key === 'Meta') {
    if (e.altKey && e.metaKey && !e.repeat && !e.ctrlKey && !e.shiftKey && !before) { e.stopPropagation(); before = { tool, back: on.hold() }; setTool('select'); }   // stop: the line you typed on is gone now
    return;
  }
  const step = { ArrowUp: -1, ArrowDown: 1 }[e.key];
  if (step && e.altKey && e.metaKey) {
    eat();
    before = null; chose = true;
    const all = TOOLS.map(([name]) => name).filter(usable);
    return setTool(all[(all.indexOf(tool) + step + all.length) % all.length]);
  }
  undoHold();   // ⌥⌘ was the start of another shortcut
  const typing = typingIn(document.activeElement);
  if (typing) typedAt = e.key === 'Escape' ? 0 : Date.now();
  const plain = !e.metaKey && !e.ctrlKey && !e.altKey && !typing && Date.now() - typedAt > 1000;   // on a phone the new line takes a moment after enter: those letters are words, not pointers
  const t = plain && TOOLS.find(([name, key]) => e.key.toLowerCase() === key && usable(name));
  if (t) { eat(); take(t[0]); }
  else if (plain && e.key === 'Enter' && on.picked()) { eat(); addPicked(); }
  else if (e.metaKey && !e.shiftKey && !e.altKey && !e.ctrlKey && !typing && e.key.toLowerCase() === 'z' && undos.length) { if (undo()) eat(); }
  else if (plain && e.key === 'Escape' && !others.hidden) { eat(); showOthers(false); }
  else if (plain && e.key === 'Escape' && tool !== 'move') { eat(); setTool('move'); getSelection().removeAllRanges(); on.putAway(null); }
}, true);
const svgCursor = (body, x, y) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32">${body}</svg>`)}") ${x} ${y}, auto`;
const pencil = (shape) => svgCursor(`<path d="M2 2 L5 11 L15 21 L21 15 L11 5 Z" fill="white" stroke="black" stroke-width="1.6" stroke-linejoin="round"/><path d="M2 2 L3.4 6.4 L6.4 3.4 Z"/><g fill="none" stroke="white" stroke-width="4">${shape.replace(/stroke-dasharray="[^"]*"/, '')}</g><g fill="none" stroke="black" stroke-width="1.7">${shape}</g>`, 2, 2);
const CURSORS = {
  select: svgCursor('<path d="M3 2 L3 23 L8.5 18 L12 26 L16 24.2 L12.5 16.5 L20 16.5 Z" fill="black" stroke="white" stroke-width="1.5"/>', 3, 2),
  sum: svgCursor('<path d="M2 2 L13 6 L6 13 Z" stroke="white" stroke-width="1.2"/><circle cx="18" cy="18" r="11" stroke="white" stroke-width="1.2"/><text x="18" y="22.2" fill="white" font-family="Menlo,monospace" font-weight="700" font-size="12" text-anchor="middle">AI</text>', 2, 2),
  circle: pencil('<rect x="15" y="21" width="15" height="9" rx="4.5"/>'),
  square: pencil('<rect x="15" y="21" width="15" height="9"/>'),
  dashed: pencil('<rect x="15" y="21" width="15" height="9" rx="4.5" stroke-dasharray="3.5 2.5"/>'),
  dotted: pencil('<rect x="15" y="21" width="15" height="9" rx="4.5" stroke-dasharray="1.6 2"/>'),
  tasks: svgCursor('<path d="M2 2 L13 6 L6 13 Z" stroke="white" stroke-width="1.2"/><rect x="8" y="8" width="22" height="20" rx="4" stroke="white" stroke-width="1.2"/><path d="M11.5 14l1.8 1.8 3-3.600M11.5 22l1.8 1.800 3-3.600M19 14.500h7.500M19 22.500h7.500" fill="none" stroke="white" stroke-width="1.7"/>', 2, 2),
  draw: pencil(''),
  erase: svgCursor('<circle cx="12" cy="12" r="9" fill="white" fill-opacity=".5" stroke="white" stroke-width="3.5"/><circle cx="12" cy="12" r="9" fill="none" stroke="black" stroke-width="1.5"/>', 12, 12)
};
let usedOn = null;
plane.addEventListener('pointerdown', (e) => { usedOn = onBoard() === 'move' || PEN.includes(onBoard()) || e.target.closest('.sizer, .side') ? null : e.target.closest('.thought'); });
addEventListener('pointerup', () => { if (usedOn) setTimeout(useTool, 0, usedOn); usedOn = null; });
const offsetIn = (el, node, at) => { const r = document.createRange(); r.selectNodeContents(el); r.setEnd(node, at); return r.toString().length; };
async function useTool(el) {
  const i = el.idea, body = el.querySelector('.body'), sel = getSelection();
  const range = !sel.isCollapsed && body.contains(sel.anchorNode) && body.contains(sel.focusNode) ? sel.getRangeAt(0) : null;
  if (tool === 'sum') {
    if (i.busy) return;
    const text = range ? sel.toString() : plainMarks(i.text), was = i.text, b = board;
    sel.removeAllRanges();
    i.busy = true;
    el.classList.add('busy');
    try {
      const short = await summarizeToIdea(text, (m) => showNote(m));   // js/ai.js
      if (board !== b || i.text !== was || !b.pieces.includes(i)) showNote('that idea changed while the AI was reading it: try again');
      else { i.sum = short; fill(i.el, i); hop(i.el); settle(i); keepBoard(); }
    } catch (e) { showNote('AI: ' + e.message + ' (your text is unchanged)'); }
    i.busy = false;
    i.el?.classList.remove('busy');
    return;
  }
  if (range) {   // some words: the shape goes round just those
    const shown = body.textContent, s = offsetIn(body, range.startContainer, range.startOffset), e = offsetIn(body, range.endContainer, range.endOffset);
    i.text = wrapLines(i.text, sourceAt(i.text, shown, s), sourceAt(i.text, shown, e, true), tool);
  } else i.shape = i.shape === tool ? '' : tool;   // a click: round the whole idea. The same shape again takes it off
  sel.removeAllRanges();
  fill(el, i); hop(el); settle(i);
  keepBoard();
}

// ===== The pen: while it's on, every press on the board draws, or rubs out =====
let stroke = null;   // the line under your finger
const inkLine = (line) => { const path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); path.dataset.id = line.id; path.setAttribute('d', inkPath(line.d)); return path; };
const inkSize = (b) => { let w = 0, h = 0; for (const { d } of b.ink) for (let i = 0; i < d.length; i += 2) { w = Math.max(w, d[i] + 4); h = Math.max(h, d[i + 1] + 4); } return [w, h]; };
function drawInk() {
  sheet.replaceChildren(...board.ink.map(inkLine));
  sizeInk();
}
function sizeInk() {   // a drawing wider than the board: you can scroll to it
  const [w, h] = inkSize(board);
  sheet.style.width = w + 'px'; sheet.style.height = h + 'px';
  plane.classList.toggle('wide', w > plane.clientWidth);
}
const inPlane = (e) => { const r = plane.getBoundingClientRect(), px = (n) => Math.max(0, Math.round(n * 10) / 10); return [px(e.clientX - r.left + plane.scrollLeft), px(e.clientY - r.top + plane.scrollTop)]; };
function rub([x, y]) {   // a line goes whole, when you touch it
  const near = ({ d }) => {
    for (let i = 0; i < d.length; i += 2) {
      const [ax, ay, bx, by] = [d[i], d[i + 1], d[i + 2] ?? d[i], d[i + 3] ?? d[i + 1]];
      const long = (bx - ax) ** 2 + (by - ay) ** 2;
      const t = long ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / long)) : 0;
      if (Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)) < 10) return true;
    }
    return false;
  };
  const left = board.ink.filter((l) => !near(l));
  if (left.length !== board.ink.length) { board.ink = left; drawInk(); drawLook(); }
}
plane.addEventListener('pointerdown', (e) => {
  if (!PEN.includes(onBoard()) || e.button || stroke) return;
  e.preventDefault();
  if (board.look === 'list') { board.look = 'free'; drawLook(); settle(); }   // a list has nothing to draw on
  try { plane.setPointerCapture(e.pointerId); } catch (x) {}
  stroke = { id: e.pointerId };
  if (onBoard() === 'erase') return rub(inPlane(e));
  stroke.line = { id: newId(), d: inPlane(e) };
  stroke.path = inkLine(stroke.line);
  sheet.append(stroke.path);
});
plane.addEventListener('pointermove', (e) => {
  if (!stroke || e.pointerId !== stroke.id) return;
  const points = e.getCoalescedEvents?.() || [];   // every point, also between two frames
  for (const p of points.length ? points : [e]) {
    const at = inPlane(p);
    if (!stroke.line) { rub(at); continue; }
    const d = stroke.line.d;
    if (Math.hypot(at[0] - d[d.length - 2], at[1] - d[d.length - 1]) >= 2) d.push(...at);
  }
  stroke.path?.setAttribute('d', inkPath(stroke.line.d));
});
function endStroke(e) {
  if (!stroke || e.pointerId !== stroke.id) return;
  const { line } = stroke;
  stroke = null;
  if (line) { line.d = thin(line.d); board.ink.push(line); drawInk(); drawLook(); }
}
addEventListener('pointerup', endStroke);
addEventListener('pointercancel', endStroke);

// ===== What's circled can be picked up and put somewhere else =====
// By words it clicks in between them, with a space on both sides. On an empty place it stays right there.
// With ⌥ held it goes exactly where you let go, words or not.
// A host is where a circle is or can go: { el, text, show(text), idea or row or loose }
let hand = null;
const nib = make('div', '', { id: 'nib', hidden: true });
root.append(nib);
const BULLET = /^[•×○⊗–=›]$/;
function gapsIn(host) {   // every place between two words, with where it is on the screen
  const out = [], range = document.createRange(), base = document.createRange();
  const at = (node, n) => { base.selectNodeContents(host.el); base.setEnd(node, n); return base.toString().length; };
  const add = (x, b, node, n, end) => out.push({ x, y: (b.top + b.bottom) / 2, h: b.height, at: at(node, n), end, host });
  const walk = document.createTreeWalker(host.el, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, (n) => {
    const circle = n.parentElement.closest('.mk');
    return circle && host.el.contains(circle) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
  });
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (n.nodeType === 3) for (const w of n.data.matchAll(/\S+/g)) {
      range.setStart(n, w.index); range.setEnd(n, w.index + w[0].length);
      const all = range.getClientRects();
      if (!all.length) continue;
      if (!BULLET.test(w[0])) add(all[0].left, all[0], n, w.index, false);
      add(all[all.length - 1].right, all[all.length - 1], n, w.index + w[0].length, true);
    } else if (n.classList.contains('mk')) {
      const all = n.getClientRects(), k = [...n.parentNode.childNodes].indexOf(n);
      if (all.length) { add(all[0].left, all[0], n.parentNode, k, false); add(all[all.length - 1].right, all[all.length - 1], n.parentNode, k + 1, true); }
    }
  }
  return out;
}
const ideaHost = (el) => ({ idea: el.idea, text: el.idea.text, get el() { return el.querySelector('.body'); }, show: (text) => el.querySelector('.body').replaceChildren(...wordNodes(text, true)) });
function pickUp() {
  const { el } = hand, box = el.getBoundingClientRect(), style = getComputedStyle(el);
  const idea = el.closest('.thought');
  hand.idea = idea?.idea || null;
  const host = hand.host = idea ? ideaHost(idea) : on.hostOf(el);
  const cut = host.loose ? { line: '', mark: host.loose } : cutMark(host.text, [...host.el.querySelectorAll('.mk')].indexOf(el));
  if (!cut) { hand = null; return; }
  hand.mark = cut.mark; hand.rest = cut.line;
  hand.gone = /^\s*(?:[•×○⊗–=›]|#{1,6}|>)?\s*$/.test(cut.line);   // nothing else on that line
  hand.show = round(cut.mark.shape, cut.mark.size, cut.mark.text);
  hand.show.classList.add('in-hand');
  hand.show.style.fontSize = `calc(${getComputedStyle(el.parentElement).fontSize} * var(--size, 1))`;
  hand.show.style.lineHeight = style.lineHeight;
  root.append(hand.show);
  hand.ox = hand.sx - box.left; hand.oy = hand.sy - box.top + (hand.show.offsetHeight - box.height) / 2;   // in the hand it's a little higher than in its line
  getSelection().removeAllRanges();
  noSelecting(true);
  const all = hand.idea ? [...plane.querySelectorAll('.thought')].map(ideaHost).map((h) => h.idea === hand.idea ? host : h) : on.hosts().map((h) => h.row !== undefined && h.row === host.row ? host : h);
  if (hand.gone) { host.el.style.opacity = 0.25; hand.old = { x: box.left, y: (box.top + box.bottom) / 2, h: box.height, back: true }; }
  else { host.text = cut.line; host.show(cut.line); }   // the words close up at once
  hand.gaps = all.filter((h) => !(hand.gone && h === host)).flatMap(gapsIn);
  if (hand.old && !host.loose) hand.gaps.push(hand.old);   // and back where it was
  hand.on = moved = true;
}
function aimHand(e) {
  put(hand.show, { x: e.clientX - hand.ox, y: e.clientY - hand.oy });
  const r = hand.show.getBoundingClientRect(), p = board && panel.getBoundingClientRect();
  hand.overBoard = Boolean(p && e.clientX > p.left && e.clientX < p.right && e.clientY > p.top && e.clientY < p.bottom);
  const reach = (g) => Math.abs(g.y - e.clientY) < g.h * 0.8 ? Math.min(Math.abs(g.x - r.left), Math.abs(g.x - e.clientX)) : Infinity;
  const near = !e.altKey && hand.overBoard === Boolean(hand.idea) ? hand.gaps.reduce((m, g) => reach(g) < (m ? reach(m) : 46) ? g : m, null) : null;
  hand.gap = near;
  nib.hidden = !near;
  if (near) Object.assign(nib.style, { left: near.x + (near.back ? 0 : 2) + 'px', top: near.y - 10 + 'px' });
  const host = hand.overBoard ? plane : on.loose;
  hand.spot = !near && !e.altKey && host && !(hand.overBoard && board.look === 'list') ? tidySpot(seen(hand.show), hand.overBoard ? otherIdeas() : on.others(hand.el), host) : null;
  showSpot(hand.spot, hand.show, host);
}
addEventListener('pointerdown', (e) => {
  const el = on.live() && e.target.closest?.('.mk');
  if (e.button || e.ctrlKey || hand || !el || e.target.closest('.sizer')) return;
  const idea = el.closest('#plane .thought');
  if (idea ? onBoard() !== 'move' || idea.classList.contains('writing') || textOf(idea.querySelector('.body')).trim() === textOf(el.parentElement).trim() && !textOf(el.parentElement).replace(MARK, '').trim()   // an idea that is all circle moves as an idea
    : tool !== 'move' || !on.hostOf(el)) return;
  hand = { el, id: e.pointerId, sx: e.clientX, sy: e.clientY, touch: e.pointerType === 'touch' };
}, true);
addEventListener('mousedown', (e) => { if (hand && !hand.el.closest('.thought')) e.preventDefault(); });   // press and drag moves it; a click still writes there
addEventListener('pointermove', (e) => {
  if (!hand || e.pointerId !== hand.id) return;
  if (!hand.on) { if (Math.hypot(e.clientX - hand.sx, e.clientY - hand.sy) < 5) return; pickUp(); if (!hand) return; }
  aimHand(e);
});
function letGo(e, cancel) {
  if (!hand || e.pointerId !== hand.id) return;
  const h = hand;
  if (h.on && !cancel) aimHand(e);
  hand = null; nib.hidden = true; showSpot(null);
  if (!h.on) return;
  noSelecting(false);
  if (h.spot?.take && !cancel) put(h.show, { x: h.spot.x, y: h.spot.y });
  const from = h.show.getBoundingClientRect(), p = plane.getBoundingClientRect();
  const back = () => { h.host.el.style.opacity = ''; if (h.idea) fill(h.idea.el, h.idea); else on.edit([]); };
  const inIdea = (i, text) => { i.sum = ''; i.text = text.replace(/ {2,}/g, ' ').trim(); if (i.text) fill(i.el, i); else dropIdea(i); };
  const onto = (i) => { landAt(i, from.left - p.left - 8, from.top - p.top - 6 + plane.scrollTop); settle(); put(i.el, { ...place(i), s: 1, o: 1, r: 0 }); return i.el; };
  let end = null;   // where it ends up, for the last bit of the way
  const circles = (el) => [...el.querySelectorAll('.mk')].filter((m) => m.textContent === h.mark.text).sort((a, b) => Math.hypot(a.getBoundingClientRect().left - from.left, a.getBoundingClientRect().top - from.top) - Math.hypot(b.getBoundingClientRect().left - from.left, b.getBoundingClientRect().top - from.top))[0];
  if (cancel || h.gap?.back) { back(); end = h.idea ? circles(h.idea.el) : null; }
  else if (h.gap) {
    const to = h.gap.host, text = putMark(to.text, sourceAt(to.text, to.el.textContent, h.gap.at, h.gap.end), h.mark);
    if (h.idea) { if (to.idea !== h.idea) inIdea(h.idea, h.gone ? '' : h.rest); inIdea(to.idea, text); drawLook(); settle(); end = circles(to.idea.el); }
    else { const el = on.edit([[to, text], ...(to === h.host ? [] : [[h.host, h.gone ? null : h.rest]])]); end = el && circles(el); }
  } else if (h.overBoard && !h.idea) {   // from the day to the board: the words stay on the day, and the board gets them plain
    back();
    end = onto(newIdea(h.mark.text));
  } else if (h.idea && h.overBoard) {   // an empty place on the board: an idea of its own, still circled
    const i = newIdea(h.mark.text);
    Object.assign(i, { shape: h.mark.shape, size: h.mark.size });
    fill(i.el, i);
    end = onto(i);
    inIdea(h.idea, h.gone ? '' : h.rest);
    drawLook(); settle(i);
  } else if (h.idea) { back(); end = circles(h.idea.el); }
  else {   // an empty place on the day
    const r = on.loose.getBoundingClientRect();
    end = on.edit(h.host.loose ? [] : [[h.host, h.gone ? null : h.rest]], { ...h.mark, id: h.host.loose?.id, x: from.left - r.left, y: from.top - r.top });
  }
  if (!end) { h.show.remove(); return; }
  const to = end.getBoundingClientRect();   // the one in your hand clicks onto its new place
  end.style.visibility = 'hidden';
  go(h.show, { x: to.left, y: to.top }, { ...SNAP, done: () => { h.show.remove(); end.style.visibility = ''; } });
}
addEventListener('pointerup', (e) => letGo(e));
addEventListener('pointercancel', (e) => letGo(e, true));
addEventListener('touchmove', (e) => { if (hand?.on || drag?.on || tow?.on || sizing) e.preventDefault(); }, { passive: false });   // no scrolling while you hold something

// ===== Bigger, smaller, longer: the round grip and the side =====
let drag = null, sizing = null;
const gripFar = (e) => Math.max(1, Math.hypot(e.clientX - sizing.left, e.clientY - sizing.top));   // how far the grip is from the top left corner, which stays put
function setSize(el, size) {
  size = Math.max(0.6, Math.min(4, size));
  el.style.setProperty('--size', size);
  const idea = el.closest('.thought');
  if (el === idea) idea.idea.size = size; else idea.idea.text = textOf(idea.querySelector('.body'));
}
addEventListener('pointermove', (e) => {
  if (!sizing || e.pointerId !== sizing.id) return;
  if (!sizing.side) return setSize(sizing.el, sizing.was * gripFar(e) / sizing.far);
  const i = sizing.el.idea;   // the side: longer or shorter lines, the letters keep their size
  i.wide = Math.max(4, (e.clientX + sizing.off - sizing.left) / sizing.em);
  Object.assign(sizing.el.style, { width: i.wide + 'em', maxWidth: 'none' });
});
function endSize(e) {
  if (!sizing || e.pointerId !== sizing.id) return;
  const { el, side } = sizing;
  sizing = null; moved = true;
  el.classList.remove('sizing');
  if (!side) setSize(el, parseFloat(el.style.getPropertyValue('--size')) || 1);
  go(el.closest('.thought'), { s: 1 }, { ...HOP, vel: { s: 0.6 } });
}
addEventListener('pointerup', endSize);
addEventListener('pointercancel', endSize);

// ===== Dragging: text from the day, or an idea on the board. Under the finger it is the finger; let go, the spring takes over =====
const inSelection = (x, y) => on.picked() && [...on.range().getClientRects()].some((r) => x >= r.left && x <= r.right && y >= r.top - 4 && y <= r.bottom + 4);
addEventListener('pointerdown', (e) => {
  if (e.button || e.ctrlKey || drag || sizing || hand) return;
  const grip = e.target.closest('#plane .sizer, #plane .side');
  if (grip && onBoard() === 'move' || grip?.className === 'sizer' && !PEN.includes(onBoard())) {
    const el = grip.parentElement, box = el.getBoundingClientRect();
    sizing = { el, id: e.pointerId, left: box.left, top: box.top, was: parseFloat(el.style.getPropertyValue('--size')) || 1 };
    if (grip.className === 'side') Object.assign(sizing, { side: true, off: box.right - e.clientX, em: parseFloat(getComputedStyle(el).fontSize) });
    sizing.far = gripFar(e);
    el.classList.add('sizing');
    return;
  }
  const idea = onBoard() === 'move' && e.target.closest('#plane .thought');
  if (e.pointerType === 'mouse' && inSelection(e.clientX, e.clientY)) drag = { line: on.picked(), src: on.range() };
  else if (idea && !idea.classList.contains('writing')) drag = { el: idea, idea: idea.idea };
  else return;
  Object.assign(drag, { id: e.pointerId, sx: e.clientX, sy: e.clientY, px: e.clientX, py: e.clientY, t: e.timeStamp, vx: 0, vy: 0 });
});
addEventListener('mousedown', (e) => { if (drag?.line || sizing) e.preventDefault(); });   // or the browser drops the selection
addEventListener('dragstart', (e) => { if (hand || drag || tow || sizing) e.preventDefault(); });   // not the browser's own dragging of text and links
const speed = (d, e) => {   // how fast the hand goes, a little smoothed
  const dt = Math.max(1, e.timeStamp - d.t) / 1000;
  d.vx = d.vx * 0.7 + (e.clientX - d.px) / dt * 0.3; d.vy = d.vy * 0.7 + (e.clientY - d.py) / dt * 0.3;
  d.px = e.clientX; d.py = e.clientY; d.t = e.timeStamp;
};
const flung = (d, e) => { const most = (v) => e.timeStamp - d.t > 80 ? 0 : Math.max(-2500, Math.min(2500, v)); return { x: most(d.vx), y: most(d.vy) }; };
addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.on) {
    if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6) return;
    lift();
  }
  speed(drag, e);
  const x = e.clientX - drag.ox, y = e.clientY - drag.oy;
  drag.spot = null;
  if (over() && board.look === 'free' && !e.altKey) {
    const r = plane.getBoundingClientRect(), [ox, oy] = drag.line ? [0, 0] : [r.left, r.top - plane.scrollTop];   // an idea counts from its board, a picked text from the screen
    const s = tidySpot({ x: ox + x, y: oy + y, w: drag.el.offsetWidth, h: drag.el.offsetHeight }, otherIdeas(drag.el), plane);
    if (s) drag.spot = { ...s, px: s.x - r.left, py: s.y - r.top + plane.scrollTop };
  }
  showSpot(drag.spot, drag.el, plane);
  put(drag.el, { x, y });
  go(drag.el, { r: Math.max(-5, Math.min(5, drag.vx * 0.005)), s: 1.03 }, SNAP);
  aim();
});
function lift() {
  if (drag.line) {   // a copy; the words stay on the day
    openBoard();
    const r = drag.src.getBoundingClientRect();
    drag.el = make('div', 'thought flying held' + (drag.line.length > 60 ? ' long' : ''), { textContent: drag.line });
    root.append(drag.el);
    drag.ox = Math.min(drag.sx - r.left, drag.el.offsetWidth - 16); drag.oy = Math.min(drag.sy - r.top, drag.el.offsetHeight - 8);
  } else {
    const p = bodyOf(drag.el).p;
    drag.ox = drag.sx - p.x.v; drag.oy = drag.sy - p.y.v;   // caught wherever it is, also halfway
    for (const n of ['x', 'y']) { p[n].vel = 0; p[n].to = p[n].v; }
    drag.el.classList.add('held');
  }
  drag.on = true;
}
const over = () => { if (!board) return false; const r = plane.getBoundingClientRect(); return drag.px > r.left && drag.px < r.right && drag.py > r.top && drag.py < r.bottom; };
function heldAt() { const p = bodyOf(drag.el).p; if (!drag.line) return { x: p.x.v, y: p.y.v }; const r = plane.getBoundingClientRect(); return { x: p.x.v - r.left, y: p.y.v - r.top + plane.scrollTop }; }
function aim() {   // a list shows where it will land
  if (!over() || board.look === 'free') { slot.style.opacity = 0; return; }
  const at = heldAt();
  if (drag.idea) { reorder(drag.idea, at.y); settle(drag.idea); return; }   // the others make room
  slot.style.transform = `translate(4px,${listTop(listRow(at.y, byOrder(board.pieces)), board.pieces, plane.clientWidth) - 2}px)`;
  slot.style.opacity = 1;
}
function drop(e, cancel) {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag;
  slot.style.opacity = 0; showSpot(null);
  if (!d.on) { drag = null; if (d.line) getSelection().removeAllRanges(); return; }
  const at = heldAt(), inside = over() && !cancel, vel = flung(d, e), thrown = Math.hypot(vel.x, vel.y) > 700;
  const to = d.spot?.take && !e.altKey && !thrown ? { x: d.spot.px, y: d.spot.py } : { x: at.x + vel.x * 0.1, y: at.y + vel.y * 0.1 };   // into the dashed box, or on a little the way the hand sent it
  drag = null;
  moved = true;
  if (d.line) {
    if (!inside) { const r = d.src.getBoundingClientRect(); go(d.el, { x: r.left, y: r.top, r: 0, s: 1, o: 0 }, { ...SNAP, vel, done: () => d.el.remove() }); return; }
    const i = newIdea(d.line), tilt = bodyOf(d.el).p.r.v;
    put(i.el, { ...at, r: tilt, s: 1.03, o: 1 });
    d.el.remove();
    landAt(i, to.x, to.y);
    settle(i);
    go(i.el, { ...place(i), r: 0, s: 1 }, { ...DROP, vel });   // clicks into place
    getSelection().removeAllRanges();
  } else {
    d.el.classList.remove('held');
    if (inside || board.look === 'free') landAt(d.idea, to.x, to.y);
    settle(d.idea);
    go(d.el, { ...place(d.idea), r: 0, s: 1 }, { ...DROP, vel });
  }
}
addEventListener('pointerup', (e) => drop(e));
addEventListener('pointercancel', (e) => drop(e, true));

// ===== Done with a pointer: click anywhere there's nothing for it to do, and you're writing again =====
let downX = 0, downY = 0, finger = false;
addEventListener('pointerdown', (e) => { downX = e.clientX; downY = e.clientY; finger = e.pointerType === 'touch'; }, true);
document.addEventListener('click', (e) => {
  if (tool === 'move' || moved || !on.live() || Math.hypot(e.clientX - downX, e.clientY - downY) > 5 || e.target.closest('button, input, label, dialog, a, .sizer, .side')) return;
  if (PEN.includes(tool) ? e.target.closest('#plane') : tool !== 'select' && (e.target.closest('#plane .thought') && onBoard() === tool || on.worksOn(e.target))) return;
  if (tool === 'select' && finger && on.tapped(e.target)) return;   // a finger can't drag over words: a tap takes the whole line
  setTool('move');
  on.putAway(e);
});

// ===== Drag the board away: by its top, or any empty place on it. Far enough or fast enough and it goes, else it comes back =====
let tow = null;
panel.addEventListener('pointerdown', (e) => {
  if (e.button || tow || !board || e.target.closest('button, .thought, .others') || (e.target === nameBox && document.activeElement === nameBox)) return;
  if (plane.contains(e.target) && (panel.classList.contains('full') || e.pointerType === 'touch' || onBoard() !== 'move')) return;   // a finger there scrolls, a pencil may be starting a selection
  const p = bodyOf(panel).p;
  tow = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: e.clientX - p.x.v, oy: e.clientY - p.y.v, px: e.clientX, py: e.clientY, t: e.timeStamp, vx: 0, vy: 0 };
});
nameBox.addEventListener('mousedown', (e) => { if (document.activeElement !== nameBox) e.preventDefault(); });   // press and drag moves the board,
nameBox.addEventListener('click', () => { if (!moved) nameBox.focus(); });                                       // a click writes the name
const gone = () => { const p = bodyOf(panel).p; return Math.hypot(p.x.v, p.y.v); };   // how far from its place
const farEnough = () => gone() > 140;
const openLid = (open) => { boxIcon?.classList.toggle('open', open); header?.classList.toggle('show', open); };   // the notebook hides its header: the box has to be there
addEventListener('pointermove', (e) => {
  if (!tow || e.pointerId !== tow.id) return;
  if (!tow.on) {
    if (Math.hypot(e.clientX - tow.sx, e.clientY - tow.sy) < 6) return;
    tow.on = true;
    const p = bodyOf(panel).p;   // from where it is now, so it doesn't jump, also when caught halfway
    tow.ox = e.clientX - p.x.v; tow.oy = e.clientY - p.y.v;
    document.activeElement?.blur();
    noSelecting(true);
    panel.classList.add('towed');
  }
  speed(tow, e);
  put(panel, { x: e.clientX - tow.ox, y: e.clientY - tow.oy });
  if (!on.towed(e, tow)) openLid(farEnough() && !isEmpty(board));   // the box opens: let go and it goes in
});
function untow(e, cancel) {
  if (!tow || e.pointerId !== tow.id) return;
  const t = tow, vel = flung(t, e);
  tow = null;
  if (!t.on) return;
  moved = true;
  noSelecting(false);
  panel.classList.remove('towed');
  openLid(false);
  if (on.untowed(t, vel, cancel)) return;
  if (!cancel && (farEnough() || (gone() > 60 && Math.hypot(vel.x, vel.y) > 700))) closeBoard(vel);
  else go(panel, { x: 0, y: 0 }, { ...DROP, vel });
}
addEventListener('pointerup', (e) => untow(e));
addEventListener('pointercancel', (e) => untow(e, true));
// Every change a hand makes ends with letting go: then it's saved
addEventListener('pointerup', afterChange);
addEventListener('pointercancel', afterChange);

// ===== Into the box =====
let lidTimer;
function lid(ms) { openLid(true); clearTimeout(lidTimer); lidTimer = setTimeout(() => openLid(false), ms); }
function closeBoard(vel) {   // vel: it was dragged away, and goes on at that speed
  if (!board) return;
  if (panel.contains(document.activeElement)) document.activeElement.blur();
  keepBoard();
  showOthers(false);
  if (on.closed(vel)) return;
  const b = board;
  board = null;
  document.body.classList.remove('gathering');
  setTool('move');
  if (!isEmpty(b)) return toss(vel);
  const p = bodyOf(panel).p;   // nothing on it: it just goes
  go(panel, { x: p.x.v + (vel ? vel.x * 0.2 : 40), y: p.y.v + (vel ? vel.y * 0.2 : 0), o: 0 }, { vel, done: () => { if (!board) panel.style.display = 'none'; } });
}
function toss(vel) {
  // a copy is tossed, so the real page is free again at once
  const r = panel.getBoundingClientRect(), icon = boxIcon?.getBoundingClientRect(), hidden = header && getComputedStyle(header).position === 'fixed' ? header.getBoundingClientRect().top : 0;
  const to = icon?.width ? { x: icon.left + icon.width / 2, y: icon.top - hidden + icon.height / 2 } : { x: innerWidth - 30, y: 10 };   // the home screen app has no header: up and away
  const copy = panel.cloneNode(true);
  copy.inert = true;
  copy.classList.add('tossed');
  for (const el of [copy, ...copy.querySelectorAll('[id]')]) el.removeAttribute('id');
  Object.assign(copy.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', display: 'flex', transform: '' });
  root.append(copy);
  panel.style.display = 'none';
  put(copy, REST);
  lid(650);
  const end = { x: to.x - (r.left + r.width / 2), y: to.y - (r.top + r.height / 2) };
  const land = () => { copy.remove(); if (icon?.width) go(boxIcon, { y: 0 }, { ...HOP, vel: { y: 200 } }); };
  if (calm.matches) return land();
  go(copy, { x: end.x, r: 200 }, { k: 130, c: 19, vel: { r: -120, x: vel?.x || 0 } });   // wind up a little, then over
  go(copy, { y: end.y - 46 }, { k: 170, c: 21, vel: { y: vel ? vel.y : -300 } });
  go(copy, { s: 0.22 }, { k: 300, c: 32 });
  setTimeout(() => go(copy, { y: end.y, s: 0.02 }, { k: 260, c: 26 }), 320);
  setTimeout(land, 470);
}
$('board-close').addEventListener('click', () => closeBoard());
// The notebook's own one-letter keys (t, ← →, enter) are for the day, not for what's on the board
panel.addEventListener('keydown', (e) => { if (e.key !== 'Escape' && !e.altKey && !e.metaKey && !e.ctrlKey) e.stopPropagation(); });
// A phone: the board stays above the keyboard
const aboveKeys = () => {
  const v = visualViewport, keys = innerHeight - v.height - v.offsetTop, up = narrow.matches && keys > 80 && panel.contains(document.activeElement);
  panel.style.setProperty('--keys', (up ? keys : 0) + 'px');
  panel.style.maxHeight = up ? v.height - 16 + 'px' : '';
};
for (const type of ['resize', 'scroll']) window.visualViewport?.addEventListener(type, aboveKeys);
addEventListener('resize', () => { if (board && !busy()) { sizeInk(); settle(); } });

return {
  on, make, put, go, home, hop, REST, SNAP, DROP, HOP, calm, narrow, root, panel, plane, boxIcon, round, seen, toolsIn, buttonsOn, showButtons,
  title, changedAt, allKeys, loadBoard, newBoard, readIn, isEmpty, drawInto, showBoard, openBoard, closeBoard, keepBoard, addPicked, refresh, toss, lid, settle, sizeInk,
  setTool, take, undos, free, busy, noSelecting, gone, caretFrom, offsetIn, holding,
  get board() { return board; }, set board(b) { board = b; }, get tool() { return tool; }, get moved() { return moved; }, set moved(m) { moved = m; }, get drag() { return drag; }, get tow() { return tow; }
};
})();
