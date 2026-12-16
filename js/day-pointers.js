// day-pointers.js: the pointers on the day's lines (js/idea-board.js has the pointers and the board, js/planner.js the lines).
// A circle in a line is plain text: ◯⟦words⟧ (js/board.js). One you put on an empty place of the day is saved apart,
// as 'planner:float:2026-12-16', in a board's form. Your lines stay where they are: the board gets a copy.

(() => {

const { on, make, hop, round, root, narrow, calm, settle } = ideaBoard;
const floats = $('floats'), add = $('add-picked');
const doc = () => shown.find((d) => d.el === $('doc'));   // js/planner.js
const name = () => keyOf(day), floatName = () => 'float:' + name();
const rows = () => [...$('doc').querySelectorAll('.row')].filter((r) => !r.contains(page));
const rowAt = (i) => $('doc').querySelector('.row[data-i="' + i + '"]');
const lineOf = (row) => doc().lines[row.dataset.i] ?? '';
const bare = (t) => t.replace(/^\s*[•×○⊗–=›]\s+/, '').trim();
const isIdea = (line) => ideaOf(line.trim());   // a whole-line idea, js/ideas.js
const canCircle = (line) => !/^\s*(<|---\s*$)/.test(line) && Boolean(bare(line));

ideaBoard.toolsIn($('day-tools'));

// ===== The selected text on the day: which lines, from where to where =====
function chosen() {
  const sel = getSelection(), d = doc();
  if (!d || sel.isCollapsed || !sel.rangeCount) return null;
  const range = sel.getRangeAt(0), hit = rows().filter((r) => range.intersectsNode(r) && lineOf(r));
  // a triple click ends right before the next line: that line isn't selected
  const end = hit[hit.length - 1];
  if (hit.length > 1 && end.contains(range.endContainer) && !ideaBoard.offsetIn(end, range.endContainer, range.endOffset)) hit.pop();
  if (!hit.length) return null;
  const first = hit[0], last = hit[hit.length - 1];
  const from = first.contains(range.startContainer) ? ideaBoard.offsetIn(first, range.startContainer, range.startOffset) : 0;
  const to = last.contains(range.endContainer) ? ideaBoard.offsetIn(last, range.endContainer, range.endOffset) : last.textContent.length;
  return { range, hit, first, last, from, to };
}
on.live = () => view === 'day';
on.picked = () => {
  if (ideaBoard.tool !== 'select' || view !== 'day') return '';
  const c = chosen();
  if (!c) return '';
  return c.hit.map((r) => isIdea(lineOf(r))?.keywords ?? bare(r.textContent.slice(r === c.first ? c.from : 0, r === c.last ? c.to : undefined))).filter(Boolean).join('\n');
};
on.range = () => chosen()?.range;
on.tapped = (el) => {
  const row = el.closest('#doc .row');
  if (!row || row.contains(page) || !lineOf(row).trim()) return false;
  getSelection().selectAllChildren(row);
  return true;
};

// ===== Select: the board comes once the selecting is done =====
let mouseDown = false, restTimer;
const offerAdd = () => { add.hidden = !on.picked(); add.textContent = narrow.matches ? 'add' : 'add selected'; };
const rested = () => {
  if (mouseDown || ideaBoard.drag || ideaBoard.holding() || !on.picked()) return;
  const opening = !ideaBoard.board;
  ideaBoard.openBoard();
  if (opening && narrow.matches) scrollBy({ top: on.range().getBoundingClientRect().top - 72, behavior: calm.matches ? 'instant' : 'smooth' });   // a phone's board takes the lower half: what you picked goes above it
};
document.addEventListener('selectionchange', () => {
  if (view !== 'day') return;
  offerAdd();
  clearTimeout(restTimer);
  restTimer = setTimeout(() => { rested(); ideaBoard.free(); }, 250);
});
addEventListener('pointerdown', (e) => { mouseDown = e.pointerType === 'mouse'; });
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, () => { mouseDown = false; setTimeout(rested); });
add.addEventListener('mousedown', (e) => e.preventDefault());
add.addEventListener('click', () => ideaBoard.addPicked());
on.tool = offerAdd;
window.handsOff = () => view === 'day' && (ideaBoard.tool !== 'move' || ideaBoard.moved);   // js/planner.js: a click here isn't for typing

// ===== Leaving the line you type on: it shows its result, with the same text selected =====
function letterAt(el, n) {
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let node = walk.nextNode();
  while (node && n > node.length) { n -= node.length; const next = walk.nextNode(); if (!next) return [node, node.length]; node = next; }
  return node ? [node, n] : [el, 0];
}
let wrote = null;   // the line you were last on
on.hold = () => {
  const d = doc();
  if (document.activeElement !== page || current !== d || !d) return null;
  const s = page.selectionStart, e = page.selectionEnd, text = page.value, a = at, n = span;
  const spot = (i) => { const before = text.slice(0, i).split('\n'); return [a + before.length - 1, before[before.length - 1].length]; };
  const [la, ca] = spot(s), [lb, cb] = spot(e);
  current = null; at = -1; span = 1;
  draw(d);
  wrote = { day: name(), i: lb };
  if (s !== e && rowAt(la) && rowAt(lb)) {
    const ra = rowAt(la), rb = rowAt(lb);
    getSelection().setBaseAndExtent(...letterAt(ra, shownAt(d.lines[la], ra.textContent, ca)), ...letterAt(rb, shownAt(d.lines[lb], rb.textContent, cb)));
  }
  return () => {   // it was another shortcut: back to typing as it was
    if (doc() !== d || d.lines.slice(a, a + n).join('\n') !== text) return;
    if (n === 1) { typeOn(d, a, e); page.setSelectionRange(s, e); } else { selectLines(d, a, a + n - 1, 0, 0); page.setSelectionRange(s, e); }
  };
};
on.putAway = (e) => {   // the pointer is put away: you write again, there or where you were
  const row = e?.target.closest('#doc .row'), d = doc();
  if (e && !e.target.closest('#doc')) return;
  if (row) {
    const spot = ideaBoard.caretFrom(e.clientX, e.clientY), line = lineOf(row);
    const c = spot && row.contains(spot.startContainer) && line ? sourceAt(line, row.textContent, ideaBoard.offsetIn(row, spot.startContainer, spot.startOffset)) : line.length;
    edit(d, Number(row.dataset.i), c);
  } else if (e) writeAtEnd(d);
  else if (wrote?.day === name() && wrote.i < d.lines.length && !narrow.matches) edit(d, wrote.i, d.lines[wrote.i].length);
};

// ===== Changing the day: saved like typing, and ⌘Z knows how it was =====
function change(how, loose) {
  const d = doc(), names = [name(), floatName()], before = names.map(load);
  if (current === d) { current = null; at = -1; span = 1; }   // the line you typed on is saved. Its number may not be right after this
  how?.(d.lines);
  if (!d.lines.length) d.lines.push('');
  if (d.lines.join('\n') !== before[0]) saveDoc(d);
  if (loose) save(names[1], writeBoard({ pieces: loose }));
  const step = names.map((n, k) => [n, before[k], load(n)]).filter(([, was, now]) => was !== now);
  if (step.length) ideaBoard.undos.push(step);
  draw(d);
  drawFloats();
}
const loosePieces = () => readBoard(load(floatName())).pieces;
function drawFloats() {
  floats.replaceChildren(...loosePieces().map((p) => {
    const el = round(p.shape || 'circle', p.size, p.text);
    el.piece = p;
    el.tabIndex = 0;
    el.addEventListener('keydown', (e) => {
      if (e.key !== 'Backspace' && e.key !== 'Delete') return;
      e.preventDefault(); e.stopPropagation();
      change(null, loosePieces().filter((o) => o.id !== p.id));
    });
    return el;
  }));
  for (const el of floats.children) {   // never off the edge on a narrower screen
    el.style.left = Math.max(0, Math.min(el.piece.x, floats.clientWidth - el.offsetWidth)) + 'px';
    el.style.top = el.piece.y + 'px';
  }
}
addEventListener('resize', () => { if (view === 'day' && !ideaBoard.busy()) drawFloats(); });
window.drawPointers = () => {   // js/planner.js render
  if (view === 'day') { drawFloats(); offerAdd(); ideaBoard.refresh(); return; }   // the open board too: a sync may have changed it
  if (ideaBoard.board) ideaBoard.closeBoard();
  ideaBoard.setTool('move');
};

// ===== The pencils and the AI on the day's lines =====
const pencil = (t) => ['circle', 'square', 'dashed', 'dotted'].includes(t), ai = (t) => t === 'sum' || t === 'tasks';
on.worksOn = (el) => {
  const t = ideaBoard.tool, row = el.closest('#doc .row');
  if (el.closest('#floats .mk')) return pencil(t);
  return Boolean(row) && (pencil(t) || !isIdea(lineOf(row))) && canCircle(lineOf(row));
};
let used = null;
addEventListener('pointerdown', (e) => {
  const t = ideaBoard.tool;
  used = !e.button && (ai(t) || pencil(t)) && e.target.closest('.day-lines') ? { el: e.target } : null;
});
addEventListener('pointerup', () => { const u = used; used = null; if (u) setTimeout(() => useHere(u.el)); });
on.take = (t) => { if (t === 'select') rested(); else if ((ai(t) || pencil(t)) && view === 'day' && chosen()) useHere(null); };
function useHere(el) {   // el: what was clicked. Selected words go first
  const t = ideaBoard.tool, c = chosen(), d = doc();
  if (!d || view !== 'day' || t === 'move') return;
  const loose = el?.closest('#floats .mk');
  if (loose && pencil(t)) return change(null, loosePieces().map((p) => (p.id === loose.piece.id ? { ...p, shape: t } : p)));
  if (c) {
    const a = Number(c.first.dataset.i), b = Number(c.last.dataset.i), value = d.lines.slice(a, b + 1).join('\n');
    const s = sourceAt(d.lines[a], c.first.textContent, c.from);
    const e = value.length - d.lines[b].length + sourceAt(d.lines[b], c.last.textContent, c.to, true);
    getSelection().removeAllRanges();
    if (e <= s) return;
    if (ai(t)) {
      const last = value.length - d.lines[b].length, start = wholeMarks(d.lines[a], s, a === b ? e : d.lines[a].length)[0], end = last + wholeMarks(d.lines[b], a === b ? s : 0, e - last)[1];
      return ask(t, a, b, value, start, end);
    }
    change((lines) => {
      const out = wrapLines(value, s, e, t).split('\n');
      for (let i = a; i <= b; i++) if (canCircle(lines[i]) && !isIdea(lines[i])) lines[i] = out[i - a];
    });
    c.hit.forEach((r) => bounce(Number(r.dataset.i)));
    return;
  }
  const row = el?.closest('#doc .row');
  if (!row || !canCircle(lineOf(row))) return;
  const i = Number(row.dataset.i), line = d.lines[i], idea = isIdea(line);
  if (ai(t)) { if (!idea) { const p = parts(line); ask(t, i, i, line, (p.indent + p.block + p.bullet).length, line.length - p.stars.length); } return; }
  change((lines) => { lines[i] = idea ? line.match(/^ */)[0] + ideaLine({ ...idea, shape: idea.shape === t ? 'bullet' : t }) : markAll(line, t); });
  bounce(i);
}
function bounce(i) { const el = rowAt(i)?.firstElementChild; if (el && !calm.matches) ideaBoard.go(el, { y: 0 }, { ...ideaBoard.HOP, vel: { y: -120 }, done: () => { el.style.transform = el.style.opacity = ''; } }); }
async function ask(t, a, b, value, s, e) {   // sum: short words on top, yours underneath, an idea line. tasks: small tasks to pick (js/ideas.js)
  const text = plainMarks(value.slice(s, e));
  if (!text.trim()) return;
  if (t === 'tasks') return window.tasksFrom({ name: name(), a, b, value, s, e, text });
  for (let i = a; i <= b; i++) rowAt(i)?.classList.add('busy');
  await window.ideaFrom({ name: name(), a, b, value, s, e, text, quiet: true }, 'bullet', false);
  for (const r of rows()) r.classList.remove('busy');
}

// ===== Circled words that move (js/idea-board.js holds them) =====
const hostFor = (row) => ({ row: Number(row.dataset.i), text: lineOf(row), get el() { return row.firstElementChild; }, show: (text) => row.replaceChildren(show(text)) });
on.hosts = () => rows().filter((r) => canCircle(lineOf(r)) && !isIdea(lineOf(r))).map(hostFor);
on.hostOf = (el) => {
  if (el.piece) return { el, loose: el.piece, text: '', show() {} };
  const row = el.closest('#doc .row');
  return row ? hostFor(row) : null;
};
on.loose = floats;
on.others = (but) => {
  const range = document.createRange();
  return [...rows().filter((r) => lineOf(r).trim()).map((r) => { range.selectNodeContents(r); return range; }), ...floats.children].filter((o) => o !== but)
    .map((o) => { const b = o.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; });
};
on.edit = (changes, put) => {
  const gone = changes.find(([, text]) => text === null && changes.length)?.[0], first = changes[0]?.[0];
  let pieces = null;
  const id = put?.id || changes.find(([h]) => h.loose)?.[0].loose.id;
  if (put || id) {
    pieces = loosePieces().filter((p) => p.id !== id);
    if (put) pieces.push({ id: put.id || Date.now().toString(36), x: Math.max(0, put.x), y: Math.max(0, put.y), text: put.text, shape: put.shape, size: put.size });
  }
  change((lines) => {
    for (const [h, text] of changes) if (!h.loose && text !== null) lines[h.row] = text;
    if (gone && !gone.loose) lines.splice(gone.row, 1);
  }, pieces);
  if (put) return floats.lastElementChild;
  return first && !first.loose && first !== gone ? rowAt(first.row - (gone && !gone.loose && gone.row < first.row ? 1 : 0)) : null;
};

window.drawPointers();   // the page was drawn before this file loaded

})();
