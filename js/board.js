// board.js: today's free board. Write line by line like in a terminal: Enter starts the next line right under it. Every line is
// a piece of its own: click anywhere to write there, drag a piece to move it, circle it (◯ ◎ ◌ □), or draw with the pen.
// The day's list beside it is the day's page, as always (js/planner.js). "sum up" reads the pieces it hasn't read yet
// and adds tasks (•), events (○) and notes (–) to the end of that list; the board stays as you left it.
// Saved apart from the list, one name a day, so old days never change and backup, autosave and sync carry it:
//   'planner:board:2026-12-15' = {"v":1,"pieces":[{ id, x, y, text, shape, summed }]}
//   summed: its words when it was summed up, so a piece you change counts as new
//   "ink":[{ id, d: [x, y, x, y, …] }]: the pen's lines, only there when you drew something. Sum up doesn't read them.
// Always saved with js/planner.js save(): that stamps it, and the newest board wins when syncing.
// Design: docs/superpowers/specs/2026-12-15-notebook-rebuild-design.md. Self-check: node js/board.test.js

const BOARD_SHAPES = ['circle', 'dashed', 'dotted', 'square'];

// The saved text → pieces (broken or empty: none)
function readBoard(text) {
  let pieces;
  try { pieces = JSON.parse(text).pieces; } catch (e) { return []; }
  if (!Array.isArray(pieces)) return [];
  const px = (n) => Math.max(0, Math.round(Number(n)) || 0);
  return pieces.filter((p) => p && p.id && typeof p.text === 'string' && p.text.trim()).map((p) => ({
    id: String(p.id), x: px(p.x), y: px(p.y), text: p.text,
    shape: BOARD_SHAPES.includes(p.shape) ? p.shape : '', summed: typeof p.summed === 'string' ? p.summed : ''
  }));
}
function writeBoard(pieces, ink = []) {
  const kept = pieces.filter((p) => p.text.trim()).map(({ id, x, y, text, shape, summed }) => ({ id, x, y, text, shape, summed }));
  return kept.length || ink.length ? JSON.stringify({ v: 1, pieces: kept, ...(ink.length ? { ink } : {}) }) : '';
}

// ===== The pen's lines =====
// shortcut: a drawing is saved with its day like text, so thousands of lines a day would fill the browser's storage; IndexedDB then.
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
const mergePieces = (mine, base, theirs) => mergeById(mine, base, theirs, (a, b) => writeBoard([a]) === writeBoard([b]));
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
const unsummed = (pieces) => pieces.filter((p) => p.text.trim() && p.text !== p.summed);

// ===== Sum up: pieces → lines for the list =====

const SUM_SYSTEM = 'Sort pieces from a messy personal board into a tidy day list.\n' +
  'For each piece: kind is "task" (something clear to do), "event" (at a set time, or meeting people) or "note" (an idea, a question, a feeling, a fact, a maybe).\n' +
  'Examples: "pay rent" is a task. "call mum 6pm" is an event. "song idea: sad but summery" is a note. "maybe kyoto in spring?" is a note.\n' +
  'text: the piece made short and clear, in the same language and the writer\'s own words. Never add anything they did not write. Keep times.\n' +
  'A piece with two things to do becomes two items. Every piece appears at least once. n is the number of the piece. Return JSON only.';
const SUM_SCHEMA = {
  type: 'object',
  properties: { items: { type: 'array', items: { type: 'object',
    properties: { n: { type: 'integer' }, kind: { type: 'string', enum: ['task', 'event', 'note'] }, text: { type: 'string' } },
    required: ['n', 'kind', 'text'] } } },
  required: ['items']
};
const SUM_BULLET = { task: '• ', event: '○ ', note: '– ' };

// Lines that are not on the day's list yet (done or not, however indented), each once
function newLines(lines, dayText) {
  const bare = (line) => {   // the words only: "× Pay rent" and "• pay rent!!" are the same thing
    const text = line.trim().replace(/^[•×○⊗–=›] /, '').toLowerCase();
    return text.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '') || text;
  };
  const have = new Set(dayText.split('\n').map(bare));
  return lines.filter((line) => { const b = bare(line); if (!b || have.has(b)) return false; have.add(b); return true; });
}
const ownBullet = (text) => /^\s*[•×○⊗–=] \S/.test(text);   // you said yourself what it is
const oneLineOf = (text) => text.replace(/\s+/g, ' ').trim();
// The AI's answer → lines, in the order of the pieces. A piece it left out is kept, as a note.
function sumLines(answer, pieces, dayText) {
  const items = Array.isArray(answer && answer.items) ? answer.items : [];
  return newLines(pieces.flatMap((p, i) => {
    if (ownBullet(p.text)) return [oneLineOf(p.text)];
    const its = items.filter((it) => it && it.n === i + 1 && SUM_BULLET[it.kind] && oneLineOf(String(it.text || '')));
    return its.length ? its.map((it) => SUM_BULLET[it.kind] + oneLineOf(it.text)) : ['– ' + oneLineOf(p.text)];
  }), dayText);
}
const plainLines = (pieces, dayText) => sumLines({}, pieces, dayText);   // no AI on this device: all of them as notes

if (typeof module !== 'undefined') module.exports = { readBoard, writeBoard, unsummed, sumLines, plainLines, mergePieces, readInk, mergeInk, thin, inkPath };   // node js/board.test.js

// ===== The board on the page =====
if (typeof document !== 'undefined') (() => {
  const board = $('board');   // js/planner.js $
  const plane = $('board-plane');
  const today = $('today-page');
  let key = '';          // the day on screen: 'board:2026-12-15'
  let pieces = [];
  let ink = [];          // the pen's lines
  let base = '';         // the board's text as it was last read or saved here
  let chosen = null;     // the piece you clicked: circle it, move it with the arrows, delete it
  let typing = null;     // { piece, el, box, fresh }: the piece you're writing in
  let drag = null;       // the piece under your finger
  let redraw = false;    // a sync came in while you were busy: draw when you're done
  const undos = [];      // [key, what it was]: a piece before a move, a delete or a circle, or a line you drew or rubbed out
  let pen = '';          // 'draw' or 'erase' while the pen is out
  let stroke = null;     // the line under your finger: { id, d, path } (or { id } while rubbing out)

  const find = (id) => pieces.find((p) => p.id === id);
  const elOf = (piece) => plane.querySelector('.piece[data-id="' + CSS.escape(piece.id) + '"]');
  const keep = () => {
    if (load(key) !== base) {   // a sync or another tab saved meanwhile: their pieces stay too
      pieces = mergePieces(pieces, readBoard(base), readBoard(load(key)));
      ink = mergeInk(ink, readInk(base), readInk(load(key)));
      redraw = true;
      setTimeout(free);
    }
    save(key, writeBoard(pieces, ink));   // js/planner.js: stamps and syncs
    base = load(key);
    buttons();
  };
  const remember = (was) => { undos.push([key, { ...was }]); if (undos.length > 50) undos.shift(); };
  const bar = () => window.placeIdeaBar?.();   // ◯ ◎ ◌ □ (js/ideas.js)

  // js/planner.js: a sync, another tab or the autosave file must not redraw under your hands
  window.boardBusy = () => { const busy = Boolean(typing || drag || stroke); if (busy) redraw = true; return busy; };
  const free = () => { if (redraw && !typing && !drag && !stroke) { redraw = false; render(); } };

  window.drawBoard = (date) => {   // js/planner.js renderDay
    const name = 'board:' + keyOf(date);
    if (typing) stopTyping();
    if (name !== key) { chosen = null; if (pen) setPen(''); }
    key = name;
    base = load(key);
    pieces = readBoard(base);
    ink = readInk(base);
    chosen = chosen && find(chosen.id) || null;
    sheet.replaceChildren(...ink.map(drawInk));
    plane.replaceChildren(sheet, ...pieces.map(drawPiece));
    size();
    buttons();
    bar();
  };

  function drawPiece(piece) {
    const el = document.createElement('div');
    el.className = 'piece';
    el.tabIndex = 0;
    el.setAttribute('role', 'button');   // Enter opens it to write
    el.dataset.id = piece.id;
    el.style.left = piece.x + 'px';
    el.style.top = piece.y + 'px';
    el.classList.toggle('chosen', piece === chosen);
    const text = Object.assign(document.createElement('span'), { className: 'piece-text', textContent: piece.text });
    el.append(text);
    if (piece.shape) el.append(ideaMark(piece.shape));   // js/ideas.js: the same outlines as everywhere
    return el;
  }
  // As big as the window, or bigger when a piece is further out (then you scroll to it)
  function size() {
    plane.style.width = plane.style.height = '';
    let w = plane.scrollWidth, h = plane.scrollHeight;
    for (const { d } of ink) for (let i = 0; i < d.length; i += 2) { w = Math.max(w, d[i]); h = Math.max(h, d[i + 1]); }
    if (w > board.clientWidth) plane.style.width = w + 24 + 'px';
    if (h > board.clientHeight) plane.style.height = h + 24 + 'px';
  }
  function choose(piece) {
    chosen = piece;
    for (const el of plane.querySelectorAll('.piece')) el.classList.toggle('chosen', Boolean(piece) && el.dataset.id === piece.id);
    bar();
  }

  // ===== Writing =====
  function write(piece, caret = piece.text.length) {
    if (typing?.piece === piece) return;
    if (typing) stopTyping(true);   // only to the next line: a sync that waits keeps waiting, or it would swap the pieces under this one
    choose(piece);
    const el = elOf(piece);
    const box = Object.assign(document.createElement('textarea'), { className: 'piece-box', value: piece.text, rows: 1, spellcheck: false });
    box.setAttribute('aria-label', 'a piece of the board');
    // the box lies over the words, and the words give it its size (css .piece)
    const words = el.querySelector('.piece-text');
    const fit = () => { words.textContent = box.value + (/\n$|^$/.test(box.value) ? '​' : ''); };
    typing = { piece, el, box, fresh: Boolean(piece.text) };
    el.classList.add('typing');
    el.removeAttribute('role');   // a text box inside a button is hidden from screen readers
    el.append(box);
    fit();
    box.addEventListener('input', () => {
      const bullet = BULLETS.find((b) => box.value.startsWith(b.type + ' '));   // ". " → "• ", like on the list (js/planner.js)
      if (bullet) {
        const at = box.selectionStart;
        box.value = bullet.symbol + box.value.slice(1);
        box.setSelectionRange(at, at);
      }
      typing.fresh = false;
      const under = column(piece), tall = el.offsetHeight;
      piece.text = box.value;
      fit();
      shift(under, el.offsetHeight - tall);   // it wrapped: the lines under it make room
      keep();
      bar();
    });
    box.addEventListener('paste', (event) => {   // several lines: a piece each
      const text = event.clipboardData.getData('text').replace(/\r/g, '').replace(/\n+$/, '');
      if (!text.includes('\n')) return;
      event.preventDefault();
      nextLine(box, text.split('\n'));
    });
    box.addEventListener('keydown', (event) => {
      event.stopPropagation();   // the notebook's own keys are for when you're not typing
      if (event.isComposing) return;   // the Japanese keyboard picks words with Enter and the arrows
      if (event.key === 'Escape') { event.preventDefault(); stopTyping(); elOf(piece)?.focus({ preventScroll: true }); return; }
      const start = box.selectionStart, plain = start === box.selectionEnd && !event.metaKey && !event.altKey && !event.ctrlKey && !event.shiftKey;
      const oneRow = el.offsetHeight < parseFloat(getComputedStyle(box).lineHeight) * 1.9;
      if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); nextLine(box, ['', '']); return; }   // shift + Enter: a new line in this piece
      if (event.key === 'Backspace' && plain && !start && joinUp(box)) { event.preventDefault(); return; }
      const to = plain && (event.key === 'ArrowUp' && (oneRow || !start) ? near(piece, -1) : event.key === 'ArrowDown' && (oneRow || start === box.value.length) ? near(piece, 1) : null);
      if (to) { event.preventDefault(); write(to, Math.min(start, to.text.length)); return; }
      const shape = window.ideaShapeKey?.(event);
      if (shape) { event.preventDefault(); circle(shape); }
    });
    box.addEventListener('blur', () => { if (document.hasFocus()) stopTyping(); });
    box.focus({ preventScroll: true });
    box.setSelectionRange(caret, caret);
    show(el);
    bar();
  }
  // ===== Lines: pieces right under each other, in one column =====
  const tallOf = (p) => elOf(p)?.offsetHeight || 0;
  const sameColumn = (a, b) => a !== b && Math.abs(a.x - b.x) <= 3;
  function column(piece) {   // the lines that follow it without a gap
    const out = [];
    for (let y = piece.y + tallOf(piece), next; (next = pieces.find((p) => sameColumn(p, piece) && !out.includes(p) && Math.abs(p.y - y) <= 3)); y = next.y + tallOf(next)) out.push(next);
    return out;
  }
  function near(piece, way) {   // the next one up (-1) or down (1) in its column
    return pieces.filter((p) => sameColumn(p, piece) && (p.y - piece.y) * way > 0).sort((a, b) => (a.y - b.y) * way)[0];
  }
  function shift(list, by) {
    if (by) for (const p of list) { p.y = Math.max(0, p.y + by); elOf(p).style.top = p.y + 'px'; }
  }
  // Split the line at the cursor and put parts in between: ['', ''] is Enter, more is a paste. Each part is a line of its own.
  function nextLine(box, parts) {
    const { piece, el } = typing;
    const [s, e] = [box.selectionStart, box.selectionEnd], rest = box.value.slice(e);
    const under = column(piece);
    const bottom = () => last.y + tallOf(last);
    let last = piece;
    const was = piece.y + el.offsetHeight;
    piece.text = box.value.slice(0, s) + parts[0];
    el.querySelector('.piece-text').textContent = piece.text || '\u200b';
    parts.slice(1).forEach((part, i) => {
      const line = { id: newId(), x: piece.x, y: bottom(), text: part + (i === parts.length - 2 ? rest : ''), shape: '', summed: '' };
      pieces.push(line);
      plane.append(drawPiece(line));
      last = line;
    });
    if (!last.text) elOf(last).querySelector('.piece-text').textContent = '\u200b';   // as tall as a line, before you type
    shift(under, bottom() - was);
    write(last, last.text.length - rest.length);
    keep();
    size();
  }
  // Backspace at the start: this line joins the one above it; an empty one just goes
  function joinUp(box) {
    const { piece, el } = typing;
    const up = near(piece, -1);
    const touching = up && Math.abs(up.y + tallOf(up) - piece.y) <= 3;
    if (!up || (!touching && box.value)) return false;
    const under = column(piece), caret = up.text.length, bottom = piece.y + el.offsetHeight;
    up.text += box.value;
    piece.text = '';
    write(up, caret);   // leaves this one, and empty it goes
    if (touching) shift(under, up.y + tallOf(up) - bottom);
    keep();
    size();
    return true;
  }

  function stopTyping(going) {
    if (!typing) return;
    const { piece, el, box } = typing;
    typing = null;
    box.remove();
    if (!piece.text.trim()) {   // left empty: it goes
      pieces = pieces.filter((p) => p !== piece);
      if (chosen === piece) chosen = null;
      el.remove();
      buttons();   // nothing to save: emptying it by typing was saved already, and a new one never was
    } else el.replaceWith(drawPiece(piece));
    size();
    bar();
    if (!going) free();
  }
  // Scroll the board so the piece you write in is in sight (a phone's keyboard covers half of it)
  function show(el) {
    const view = window.visualViewport;
    const b = board.getBoundingClientRect(), r = el.getBoundingClientRect();
    const low = Math.min(b.bottom, view ? view.offsetTop + view.height : innerHeight) - 60;   // 60: the bar over the keyboard
    if (r.bottom > low) {
      const room = board.scrollHeight - board.clientHeight - board.scrollTop;
      const by = Math.min(r.bottom - low, r.top - b.top);
      board.scrollTop += by;
      if (by > room) scrollBy(0, by - room);
    }
    if (r.right > b.right) board.scrollLeft += Math.min(r.right - b.right + 12, r.left - b.left);
    if (r.left < b.left) board.scrollLeft -= b.left - r.left + 12;
  }
  window.visualViewport?.addEventListener('resize', () => { if (typing) show(typing.el); });

  let ids = 0;
  const newId = () => Date.now().toString(36) + (ids++ % 1296).toString(36);   // two in one moment (a paste) are still two
  function add(x, y) {
    // close to the start of a line, or right under one: in line with it
    const beside = pieces.find((p) => Math.abs(p.x - x) < 14);
    if (beside) x = beside.x;
    const over = beside && pieces.find((p) => p.x === x && Math.abs(p.y + tallOf(p) - y) < 12);
    if (over) y = over.y + tallOf(over);
    const piece = { id: newId(), x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)), text: '', shape: '', summed: '' };
    pieces.push(piece);
    plane.append(drawPiece(piece));
    write(piece);
  }
  function remove(piece) {
    remember({ ...piece, deleted: true });
    pieces = pieces.filter((p) => p !== piece);
    elOf(piece)?.remove();
    choose(null);
    keep();
    size();
    board.focus({ preventScroll: true });   // so ⌘Z can bring it back
  }

  // ===== The pen =====
  // While it's out, every press on the board draws (or rubs out), also over the pieces; "done" puts it away.
  const SVG = 'http://www.w3.org/2000/svg';
  const sheet = document.createElementNS(SVG, 'svg');
  sheet.setAttribute('class', 'ink');
  sheet.setAttribute('aria-hidden', 'true');
  function drawInk(line) {
    const path = document.createElementNS(SVG, 'path');
    path.dataset.id = line.id;
    path.setAttribute('d', inkPath(line.d));
    return path;
  }
  function setPen(mode) {
    if (typing) stopTyping();
    if (mode && chosen) choose(null);
    pen = mode;
    board.dataset.pen = mode;
    $('today-acts').classList.toggle('drawing', Boolean(mode));
    $('pen-draw').setAttribute('aria-pressed', mode === 'draw');
    $('pen-erase').setAttribute('aria-pressed', mode === 'erase');
    buttons();
  }
  const spot = (event) => { const b = plane.getBoundingClientRect(); const px = (n) => Math.max(0, Math.round(n * 10) / 10); return [px(event.clientX - b.left), px(event.clientY - b.top)]; };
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
    const gone = ink.filter(near);
    if (!gone.length) return;
    for (const line of gone) { remember({ line, drawn: false }); sheet.querySelector('[data-id="' + CSS.escape(line.id) + '"]')?.remove(); }
    ink = ink.filter((l) => !gone.includes(l));
    keep();
  }
  board.addEventListener('pointerdown', (event) => {
    if (!pen) return;
    event.stopImmediatePropagation();   // not a press on a piece
    if (event.button || event.ctrlKey || stroke || !event.target.closest('.board-plane')) return;
    event.preventDefault();
    board.focus({ preventScroll: true });   // so ⌘Z works
    try { board.setPointerCapture(event.pointerId); } catch (e) {}
    const at = spot(event);
    stroke = { pointer: event.pointerId };
    if (pen === 'erase') { rub(at); return; }
    stroke.line = { id: newId(), d: at };
    stroke.path = drawInk(stroke.line);
    sheet.append(stroke.path);
  }, true);
  board.addEventListener('pointermove', (event) => {
    if (!stroke || event.pointerId !== stroke.pointer) return;
    if (event.pointerType === 'mouse' && !event.buttons) { endStroke(); return; }   // let go outside the window
    const points = event.getCoalescedEvents?.() || [];   // every point, also between two frames
    for (const e of points.length ? points : [event]) {
      const at = spot(e);
      if (!stroke.line) { rub(at); continue; }
      const d = stroke.line.d;
      if (Math.hypot(at[0] - d[d.length - 2], at[1] - d[d.length - 1]) >= 2) d.push(...at);
    }
    stroke.path?.setAttribute('d', inkPath(stroke.line.d));
  });
  function endStroke() {
    if (!stroke) return;
    const { line, path } = stroke;
    stroke = null;
    if (line) {
      line.d = thin(line.d);
      path.setAttribute('d', inkPath(line.d));
      ink.push(line);
      remember({ line, drawn: true });
      keep();
      size();
    }
    free();
  }
  for (const name of ['pointerup', 'pointercancel']) board.addEventListener(name, (event) => { if (event.pointerId === stroke?.pointer) endStroke(); });
  $('pen').addEventListener('click', () => setPen('draw'));
  $('pen-draw').addEventListener('click', () => setPen('draw'));
  $('pen-erase').addEventListener('click', () => setPen('erase'));
  $('pen-undo').addEventListener('click', () => undo());
  $('pen-done').addEventListener('click', () => setPen(''));

  // ⌘Z: the last thing you did to this board goes back, whatever you wrote since
  function undo() {
    const last = undos.findLastIndex(([name]) => name === key);
    if (last < 0) return;
    const [[, was]] = undos.splice(last, 1);
    if (was.line) ink = was.drawn ? ink.filter((l) => l.id !== was.line.id) : [...ink, was.line];
    else {
      const now = find(was.id);
      if (now) Object.assign(now, { x: was.x, y: was.y, shape: was.shape });
      else if (was.deleted) pieces.push({ ...was, deleted: undefined });   // joined to another line meanwhile: it's not lost, so it doesn't come back twice
    }
    keep();
    drawBoard(day);
    board.focus({ preventScroll: true });
  }

  // ===== A press: on a piece it writes, or moves it once you drag; on empty space it starts a new piece =====
  // A finger scrolls the board; hold a piece for a moment and it comes loose.
  const LOOSE = 4, HOLD = 300;
  board.addEventListener('pointerdown', (event) => {
    if (event.button || event.ctrlKey || event.target.closest('textarea') || drag) return;   // ctrl + click: the Mac's right click
    const el = event.target.closest('.piece');
    if (!el) return;
    const piece = find(el.dataset.id);
    if (!piece) return;
    drag = { piece, el, id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, dy: 0, moving: false, touch: event.pointerType === 'touch' };
    if (drag.touch) drag.hold = setTimeout(() => loose(), HOLD);
  });
  function loose() {
    if (!drag || drag.moving) return;
    clearTimeout(drag.hold);
    if (typing) { const { piece } = drag; stopTyping(); drag.el = elOf(piece); }
    if (!drag.el) { drag = null; return; }
    drag.moving = true;
    try { drag.el.setPointerCapture(drag.id); } catch (e) {}   // the finger is already up
    drag.el.classList.add('moving');
    choose(drag.piece);
  }
  board.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    if (!drag.touch && !event.buttons) { endDrag(drag.moving); return; }   // let go outside the window: it stays where it got to
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (!drag.moving) {
      if (Math.hypot(dx, dy) < LOOSE) return;
      if (drag.touch) { if (Math.hypot(dx, dy) > 10) endDrag(); return; }   // a finger on its way to scroll
      loose();
      if (!drag) return;
    }
    drag.dx = Math.max(-drag.piece.x, dx);   // never off the left or the top
    drag.dy = Math.max(-drag.piece.y, dy);
    drag.el.style.translate = drag.dx + 'px ' + drag.dy + 'px';   // not transform: scale (css .moving) would stretch the distance too
  });
  board.addEventListener('touchmove', (event) => { if (drag?.moving) event.preventDefault(); }, { passive: false });   // no scrolling while you move one
  function endDrag(drop) {
    if (!drag) return;
    const { piece, el, moving, dx, dy } = drag;
    clearTimeout(drag.hold);
    drag = null;
    if (moving) {
      el.classList.remove('moving');
      el.style.translate = '';
      if (drop && (dx || dy)) {
        remember(piece);
        piece.x = Math.round(piece.x + dx);
        piece.y = Math.round(piece.y + dy);
        el.style.left = piece.x + 'px';
        el.style.top = piece.y + 'px';
        keep();
        size();
      }
      el.focus({ preventScroll: true });
      bar();
    }
    free();
    return moving;
  }
  let moved = false;   // the click that comes after a drag isn't a click
  board.addEventListener('pointerup', (event) => {
    if (drag && event.pointerId === drag.id) moved = endDrag(true);
    else moved = false;
  });
  board.addEventListener('pointercancel', () => endDrag());
  board.addEventListener('contextmenu', (event) => { if (drag?.touch) event.preventDefault(); });
  let wasTyping = false;   // a click on empty space first leaves the piece you're writing in
  board.addEventListener('pointerdown', () => { wasTyping = Boolean(typing); }, true);
  board.addEventListener('click', (event) => {
    if (pen) return;
    if (moved) { moved = false; return; }
    if (event.target.closest('textarea')) return;
    const el = event.target.closest('.piece');
    if (el) { const piece = find(el.dataset.id); if (piece) write(piece); return; }
    if (wasTyping || chosen) { stopTyping(); choose(null); return; }
    const b = plane.getBoundingClientRect();
    const x = event.clientX - b.left - 8, y = event.clientY - b.top - 13;   // the cursor lands where you clicked
    if (!pieces.length && x < 180 && y < 60) add(16, 16); else add(x, y);   // on "start writing…": right there
  });
  document.addEventListener('pointerdown', (event) => {   // anywhere else: nothing is chosen any more
    if (!chosen || board.contains(event.target) || event.target.closest('.idea-bar')) return;
    stopTyping();
    choose(null);
  });
  board.addEventListener('scroll', bar);

  // ===== Keys on a chosen piece =====
  board.addEventListener('keydown', (event) => {
    if (event.target.closest('textarea')) return;
    if (event.metaKey && !event.shiftKey && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      event.stopPropagation();
      undo();
      return;
    }
    const piece = find(event.target.dataset.id);
    const step = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[event.key];
    const shape = window.ideaShapeKey?.(event);
    if (pen) { if (event.key !== 'Escape') return; setPen(''); }
    else if (!piece) {
      if (event.key !== 'Enter' || event.target !== board) return;
      add(16, pieces.length ? Math.max(...pieces.map((p) => elOf(p).offsetTop + elOf(p).offsetHeight)) : 16);
    } else if (event.altKey || (event.metaKey && !shape) || event.ctrlKey) return;
    else if (shape) circle(shape);
    else if (event.key === 'Enter') write(piece);
    else if (event.key === 'Escape') { choose(null); board.focus({ preventScroll: true }); }
    else if (event.key === 'Backspace' || event.key === 'Delete') remove(piece);
    else if (step) {
      remember(piece);
      piece.x = Math.max(0, piece.x + step[0]);
      piece.y = Math.max(0, piece.y + step[1]);
      event.target.style.left = piece.x + 'px';
      event.target.style.top = piece.y + 'px';
      choose(piece);
      keep();
      size();
    } else return;
    event.preventDefault();
    event.stopPropagation();
  });
  plane.addEventListener('focusin', (event) => {   // tab to a piece: it's the chosen one
    const piece = find(event.target.dataset.id);
    if (piece && piece !== chosen && !drag) choose(piece);
  });

  // ===== Circle (the bar is js/ideas.js) =====
  // What the bar is for: a chosen piece, or words you selected in it. Not while you're writing.
  window.boardChosen = () => {
    if (view !== 'day' || !chosen || drag?.moving) return null;
    if (typing && !typing.fresh && typing.box.selectionStart === typing.box.selectionEnd) return null;
    const el = elOf(chosen);
    return el && el.offsetParent ? { row: el, shape: chosen.shape } : null;
  };
  function circle(shape) {
    if (!chosen || !BOARD_SHAPES.includes(shape)) return;
    remember(chosen);
    chosen.shape = chosen.shape === shape ? '' : shape;
    const el = elOf(chosen);
    el.querySelector('.idea-mark')?.remove();
    if (chosen.shape) el.append(ideaMark(chosen.shape));
    keep();
    bar();
  }
  window.boardShape = circle;
  window.boardDelete = () => { const id = view === 'day' && chosen?.id; if (typing) stopTyping(); const piece = id && find(id); if (piece) remove(piece); };

  // ===== Sum up =====
  let busy = false;
  let added = null;   // { key, lines, was: Map(piece id → summed before) }: what the last sum up put on the list

  function buttons() {
    $('sum-up').disabled = busy || !unsummed(pieces).length;
    $('sum-up').textContent = busy ? 'summing up…' : 'sum up';
    $('board-hint').hidden = Boolean(pieces.length || ink.length || pen);
    $('pen-undo').disabled = !undos.some(([name]) => name === key);
  }
  const listOf = (name) => shown.find((d) => typeof d.date !== 'string' && keyOf(d.date) === name);   // the list, when that day is on screen

  // Change a day's list, also while you're typing on it
  function changeList(name, how) {
    const doc = listOf(name);
    if (!doc) { save(name, how(load(name).split('\n')).join('\n')); return; }
    if (doc === current && document.activeElement !== page) { current = null; at = -1; span = 1; }   // just left it (js/planner.js blur)
    const here = doc === current;   // js/planner.js: you're typing in it
    if (here && span > 1) oneLine();
    const line = here ? doc.lines[at] : null;
    const lines = how(doc.lines.slice());
    if (here) {
      const i = lines[at] === line ? at : lines.indexOf(line);
      if (i < 0) { current = null; at = -1; } else at = i;
    }
    doc.lines = lines.length ? lines : [''];
    saveDoc(doc);
    if (doc === current) redrawKeep(); else draw(doc);
    markNew();
  }
  function put(name, lines, its) {
    const was = new Map(its.map((p) => [p.id, p.summed]));
    changeList(name, (old) => {
      const typed = listOf(name) && listOf(name) === current ? at : -1;   // never the line you're on
      while (old.length - 1 > typed && !old[old.length - 1].trim()) old.pop();
      return [...old, ...lines];
    });
    settle(name, (p) => { const it = its.find((q) => q.id === p.id); if (it) p.summed = it.text; });
    added = lines.length ? { key: name, lines, was } : null;
    markNew();
    if (!lines.length) showNote('it was all on the list already');
    else if (view !== 'day' || name !== keyOf(day)) showNote('added to the list of ' + format(new Date(name + 'T00:00'), { day: 'numeric', month: 'long' }));
    else if (phoneSize.matches) { if (today.dataset.show !== 'list' && !typing) turn('list'); }   // go and see them
    else if (today.dataset.show === 'board') showNote(lines.length + ' added to the list');
  }
  // Change the saved pieces of a day, on screen or not
  function settle(name, how) {
    if ('board:' + name === key && view === 'day') { pieces.forEach(how); keep(); return; }
    const text = load('board:' + name);
    const theirs = readBoard(text);
    theirs.forEach(how);
    save('board:' + name, writeBoard(theirs, readInk(text)));
  }
  $('sum-up').addEventListener('click', async () => {
    if (busy) return;
    if (typing) stopTyping();
    const name = keyOf(day);   // the day you asked for, wherever you are when the answer comes
    const its = unsummed(pieces).map((p) => ({ ...p }));
    if (!its.length) return;
    busy = true;
    $('sum-offer').hidden = true;
    buttons();
    try {
      const ask = its.some((p) => !ownBullet(p.text));   // all of them have a bullet already: nothing to sort
      if (ask && !(await aiHere())) throw new Error('there is no AI on this device');   // js/today.js
      const user = its.map((p, i) => (i + 1) + ': ' + oneLineOf(p.text)).join('\n');
      const answer = !ask ? {} : JSON.parse((await askAI(SUM_SYSTEM, user, SUM_SCHEMA, (m) => { $('sum-up').textContent = m; })).replace(/^```(json)?|```$/g, '').trim());
      put(name, sumLines(answer, its, dayText(name)), its);
    } catch (e) {   // nothing is lost: the pieces are still there, and can go over as notes
      $('sum-why').textContent = 'couldn’t sum up: ' + (e instanceof SyntaxError ? 'the AI’s answer wasn’t readable' : e.message) + '.';
      $('sum-notes').onclick = () => { $('sum-offer').hidden = true; put(name, plainLines(its, dayText(name)), its); };
      $('sum-offer').hidden = false;
    }
    busy = false;
    buttons();
  });
  const dayText = (name) => (listOf(name) ? listOf(name).lines.join('\n') : load(name));
  $('sum-close').addEventListener('click', () => { $('sum-offer').hidden = true; });

  // The new lines: a small word to change what each is, and one undo for all of them
  const KINDS = [['• ', 'task'], ['○ ', 'event'], ['– ', 'note']];
  function markNew() {
    const on = added && listOf(added.key);
    $('sum-undo').hidden = !on;
    if (!on) return;
    const doc = listOf(added.key);
    $('sum-count').textContent = added.lines.length + (added.lines.length === 1 ? ' line added' : ' lines added');
    for (const row of doc.el.querySelectorAll('.row')) {
      row.querySelector('.kind')?.remove();
      const line = doc.lines[row.dataset.i];
      const n = added.lines.indexOf(line);
      const k = KINDS.findIndex(([b]) => line?.startsWith(b));
      if (n < 0 || k < 0 || row.contains(page)) continue;
      const b = Object.assign(document.createElement('button'), { type: 'button', className: 'kind', textContent: KINDS[k][1] });
      b.title = 'make it a ' + KINDS[(k + 1) % 3][1];
      b.addEventListener('click', (event) => {
        event.stopPropagation();
        const next = KINDS[(k + 1) % 3][0] + line.slice(2);
        added.lines[n] = next;
        changeList(added.key, (old) => { const i = old.lastIndexOf(line); if (i >= 0) old[i] = next; return old; });
      });
      row.append(b);
    }
  }
  window.boardMarkNew = markNew;   // js/planner.js draws the list again after every change
  $('sum-undo-button').addEventListener('click', () => {
    const { key: name, lines, was } = added;
    added = null;
    changeList(name, (old) => { for (const line of lines) { const i = old.lastIndexOf(line); if (i >= 0) old.splice(i, 1); } return old; });
    settle(name, (p) => { if (was.has(p.id)) p.summed = was.get(p.id); });
    markNew();
  });
  $('sum-done').addEventListener('click', () => { added = null; $('sum-undo').hidden = true; for (const b of document.querySelectorAll('.kind')) b.remove(); });

  // ===== Board and list side by side, or only the board. A phone shows one of them: tap its name, or swipe =====
  const phoneSize = matchMedia('(max-width: 700px)');
  const part = (name) => {
    today.dataset.show = name;
    $('pen').hidden = phoneSize.matches && name === 'list';   // nothing to draw on
    $('show-board').setAttribute('aria-pressed', name !== 'list');
    $('show-list').setAttribute('aria-pressed', name === 'list');
    $('hide-list').textContent = name === 'board' ? 'show list' : 'hide list';
    size();
    bar();
  };
  const saved = () => (localStorage.getItem('po.wor:board-only') ? 'board' : 'both');   // this device only
  part(saved());
  phoneSize.addEventListener('change', () => part(saved()));
  $('hide-list').addEventListener('click', () => {
    const hide = today.dataset.show !== 'board';
    if (hide) localStorage.setItem('po.wor:board-only', '1'); else localStorage.removeItem('po.wor:board-only');
    smooth(() => part(hide ? 'board' : 'both'));   // js/planner.js
  });
  const turn = (name) => { if (typing) stopTyping(); page.blur(); smooth(() => part(name)); };
  $('show-board').addEventListener('click', () => turn('board'));
  $('show-list').addEventListener('click', () => turn('list'));
  let swipe = null;
  today.addEventListener('touchstart', (event) => {
    moved = false;
    const t = event.touches[0];
    swipe = event.touches.length === 1 && phoneSize.matches && !pen && !event.target.closest('textarea, input')
      ? { x: t.clientX, y: t.clientY, end: board.scrollLeft + board.clientWidth >= board.scrollWidth - 2 } : null;
  }, { passive: true });
  today.addEventListener('touchend', (event) => {
    if (!swipe || drag?.moving || moved) { swipe = null; return; }
    const t = event.changedTouches[0];
    const dx = t.clientX - swipe.x, dy = t.clientY - swipe.y;
    const list = today.dataset.show === 'list';
    const far = Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy);
    if (far && dx < 0 && !list && swipe.end) turn('list');   // only from the board's right edge: otherwise you're looking around on it
    if (far && dx > 0 && list) turn('board');
    swipe = null;
  }, { passive: true });
  addEventListener('resize', () => { if (view === 'day') size(); });
})();
