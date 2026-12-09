// note.js: the note view of .life (life.html#note): to take notes, remember things and study.
//
// A note is a page like a day: one line per row, and the line you're on is the text box (js/planner.js does the typing).
// It's saved like a day, as 'planner:note:mx44g8bx', so export, import and autosave already have it (js/backup.js).
// The first line is its name in the list.
//
// Blocks: a line that is just /cornell (or /cards, /map ...) starts a block, and every line under it,
// up to the next block, looks like that block. Type / at the start of a line to pick one from a list.
// option + ↑ ↓ on the /block line moves the whole block.
//
// Cards: every line of a cards, term and vocab block is a flash card. "review cards" asks the ones that are due.
// How well you knew each one is saved under 'cards' (and in the backup file).
//
// Japanese practice (js/japanese.js): "japanese practice" under the list shows a question (life.html#note/japanese).
// 答えを書く starts a note with its name and the question (> ...); a note with a question in it gets
// an お手本を見る button under it, for the model answer.
//
// Study: "study" under the list (s) shows the study app's languages (study/data/*.json, life.html#note/study).
// Click one to read it: "how it works" first (study/data/learn.json), then one section per topic,
// each a table: the syntax, what it does, and where it's used in a real project. Click a row for its example.
//
// Writings: the write view is gone; each writing it saved ('write') became a note with the same id, once.
// The old copy stays in 'write' (and in the backup file).
//
// It's all inside (() => { ... })() so its names stay apart from js/planner.js.
// It uses planner.js's page, current, at, span, shown, makeDoc, edit, saveDoc, show and element.

(() => {

const $ = (id) => document.getElementById(id);

// The blocks: what each is for (shown in the / list). To add one: add a line here and a case in noteLook.
// key: / and this letter and space starts it.  start: the example lines it starts with (type over them).
// how: how to use it, shown under the note ("how to use" shows or hides it).
const BLOCKS = [
  { name: 'plain',   key: 'p', for: 'quick notes with • ○ – bullets',
    start: ['• a task', '– a note', '○ an event'],
    how: '. space = • task  ·  - space = – note  ·  o space = ○ event  ·  tab = a sub-point' },
  { name: 'cornell', key: 'c', for: 'a class: questions on the left, notes on the right',
    start: ['? a question from the class', 'the answer, in your own words', 'summary: the whole page in one line'],
    how: '? at the start = a question (left side)  ·  any other line = your notes (right side)  ·  summary: = the last line' },
  { name: 'outline', key: 'o', for: 'a textbook: headings and points under them',
    start: ['# a chapter', '  a point in it', '    a detail of that point'],
    how: '# = a heading  ·  tab = one step in  ·  shift+tab = one step out' },
  { name: 'cards',   key: 'f', for: 'flash cards to remember',
    start: ['a question :: its answer'],
    how: 'one card per line: front :: back  ·  "review cards" (r) asks them' },
  { name: 'map',     key: 'm', for: 'mind map: one idea, branching out',
    start: ['your main idea', '  first branch', '    a detail', '  second branch'],
    how: 'first line = the main idea  ·  tab = a branch under the line above  ·  shift+tab = back out' },
  { name: 'code',    key: 'k', for: 'programming: code as you type it',
    start: ['// your code here'],
    how: 'type code as it is: spaces and symbols stay the same' },
  { name: 'vocab',   key: 'v', for: 'words of a language',
    start: ['word | reading | meaning | example'],
    how: 'one word per line, parts split by " | "  ·  each line is also a flash card' },
  { name: 'term',    key: 't', for: 'words and what they mean',
    start: ['word: what it means'],
    how: 'word: meaning  ·  one per line  ·  each line is also a flash card' },
  { name: 'quote',   key: 'q', for: 'a quote and who said it',
    start: ['the words of the quote', '— who said it, where'],
    how: 'the quote on the first lines  ·  -- space = — who said it' },
  { name: 'book',    key: 'b', for: 'reading a book: what it is, then the ideas',
    start: ['title: the book', 'author: who wrote it', 'chapter: 1', '• an idea from it'],
    how: 'title: author: chapter: on top  ·  then one idea per line' },
  { name: 'song',    key: 's', for: 'music: parts, chords over the words',
    start: ['[verse]', 'C        G', 'the words of the song', '[chorus]'],
    how: '[verse] [chorus] = a part  ·  a line of only chords (C G Am) goes over the words' },
  { name: 'details', key: 'd', for: 'facts about one thing',
    start: ['name: value'],
    how: 'key: value  ·  one fact per line' },
  { name: 'compare', key: 'x', for: 'side by side',
    start: ['what | A | B', 'price | 10 | 12'],
    how: 'cells split by " | "  ·  the first line is the top row' },
  { name: 'explain', key: 'e', for: 'say it simply, mark where you got stuck',
    start: ['in simple words: …', '? the part I got stuck on'],
    how: 'write it like you teach a friend  ·  ? at the start = where you got stuck' }
];

// ===== Notes =====

const isNote = (doc) => String(doc.date).startsWith('note:');
let openId = '';       // the note on screen
let reviewing = null;  // the cards being reviewed: { queue, showing }
let practicing = false;   // japanese practice is on screen
let studying = false;    // study is on screen (the languages, or one language)
let studyLang = '';      // the language being read

function noteIds() {
  return Object.keys(localStorage).filter((n) => n.startsWith('planner:note:')).map((n) => n.slice('planner:note:'.length));
}
function textOf(id) {
  return localStorage.getItem('planner:note:' + id) || '';
}
// Its name: the first line that isn't a /block, without # or a bullet
function nameOf(id) {
  const line = textOf(id).split('\n').find((l) => l.trim() && !labelOf(l));
  return line ? line.trim().replace(/^(#{1,6}|>|[•×○⊗–=])\s+/, '') : 'untitled';
}
// Newest changed on top
function sortedIds() {
  const times = stamps();
  return noteIds().sort((a, b) => (times['planner:note:' + b] || 0) - (times['planner:note:' + a] || 0));
}

function drawList() {
  const ids = sortedIds();
  if (openId && !ids.includes(openId)) ids.unshift(openId);   // a new note, nothing typed yet
  $('note-list').innerHTML = '';
  for (const id of ids) {
    const li = document.createElement('li');
    li.textContent = id === openId && !textOf(id).trim() ? 'untitled' : nameOf(id);
    li.classList.toggle('on', id === openId);
    li.addEventListener('click', () => openNote(id));
    $('note-list').appendChild(li);
  }
}

// What's on the right: the note ('doc'), the cards ('review') or japanese practice ('japanese')
function showPart(part) {
  reviewing = part === 'review' ? reviewing : null;
  practicing = part === 'japanese';
  studying = part === 'study';
  $('note-doc').hidden = part !== 'doc';
  $('note-card').hidden = part !== 'review';
  $('japanese-view').hidden = part !== 'japanese';
  $('note-study-list').hidden = part !== 'study';
  $('note-model').hidden = true;
  $('note-how').hidden = part !== 'doc';
  $('note-japanese').classList.toggle('on', practicing);
  $('note-study').classList.toggle('on', studying);
}

function openNote(id, writing) {
  showPart('doc');
  openId = id;
  history.replaceState(null, '', '#note/' + id);
  page.blur();
  shown = [];
  current = null;
  at = -1;
  makeDoc($('note-doc'), 'note:' + id, '# a name, then / for a block…');
  drawList();
  drawModel();
  drawHow();
  const doc = shown[0];
  if (writing) edit(doc, doc.lines.length - 1, doc.lines[doc.lines.length - 1].length);
}

function newNote() {
  openNote(Date.now().toString(36), true);
}

// The other notes, one step up or down the list
function stepNote(n) {
  const all = sortedIds();
  if (openId && !all.includes(openId)) all.unshift(openId);
  const i = all.indexOf(openId);
  const next = all[Math.max(0, Math.min(all.length - 1, i + n))];
  if (next && next !== openId) openNote(next);
}

$('note-new').addEventListener('click', newNote);
$('note-japanese').addEventListener('click', openJapanese);
$('note-study').addEventListener('click', () => openStudy());

// ===== Japanese practice (js/japanese.js) =====

function openJapanese() {
  page.blur();
  showPart('japanese');
  history.replaceState(null, '', '#note/japanese');
  for (const li of $('note-list').children) li.classList.remove('on');
}

// 答えを書く: a new note with the question's name and the question, and you write the answer under it
$('jp-answer').addEventListener('click', () => {
  const s = window.japaneseNow();
  const id = Date.now().toString(36);
  localStorage.setItem('planner:note:' + id, '# ' + s.title + '\n> ' + s.question_ja + '\n');
  stamp('planner:note:' + id);
  autosave();
  openNote(id, true);
});

// The sample whose question is in the open note (a line "> question"), or null
function sampleIn(id) {
  const lines = textOf(id).split('\n');
  return SAMPLES.find((s) => lines.includes('> ' + s.question_ja)) || null;
}
function drawModel() {
  const s = sampleIn(openId);
  $('note-model').hidden = !s;
  $('note-model-card').hidden = true;
  $('note-model-show').textContent = 'お手本を見る';
  $('note-model-show').setAttribute('aria-expanded', 'false');
}
$('note-model-show').addEventListener('click', () => {
  const box = $('note-model-card');
  box.hidden = !box.hidden;
  box.replaceChildren(...(box.hidden ? [] : [window.japaneseCard(sampleIn(openId))]));
  $('note-model-show').textContent = box.hidden ? 'お手本を見る' : 'お手本を閉じる';
  $('note-model-show').setAttribute('aria-expanded', !box.hidden);
});

// ===== The writings from the old write view become notes (once each) =====

function moveWritings() {
  let writings, moved;
  try { writings = JSON.parse(localStorage.getItem('write')) || []; } catch (e) { writings = []; }
  try { moved = JSON.parse(localStorage.getItem('write-moved')) || []; } catch (e) { moved = []; }
  const before = moved.length;
  let any = false;
  for (const w of writings) {
    if (moved.includes(w.id)) continue;
    const name = 'planner:note:' + w.id;
    if (!localStorage.getItem(name) && (w.title.trim() || w.text.trim())) {
      localStorage.setItem(name, (w.title.trim() ? '# ' + w.title.trim() + '\n' : '') + w.text);
      stamp(name);
      any = true;
    }
    moved.push(w.id);
  }
  if (moved.length !== before) localStorage.setItem('write-moved', JSON.stringify(moved));
  if (any) autosave();
}

// js/planner.js calls this when you pick note (and after an import or the autosave file brings changes)
window.showNotes = () => {
  if (document.activeElement === page && current && isNote(current)) return;   // never while you're typing
  moveWritings();
  if (location.hash === '#note/japanese') { drawList(); openJapanese(); return; }
  if (location.hash.startsWith('#note/study')) { drawList(); openStudy(location.hash.split('/')[2]); return; }
  const id = location.hash.startsWith('#note/') ? location.hash.slice('#note/'.length) : '';
  const pick = id || openId || sortedIds()[0];
  if (pick) openNote(pick);
  else newNote();   // no notes yet: start one
};

// The list's names change as you type the first line (and "how to use" as you add blocks)
page.addEventListener('input', () => { if (current && isNote(current)) { drawList(); drawHow(); } });

// ===== Blocks: how each line looks =====

// A block's first line: /map, or /map 40 120 320 200 once you've moved it (where it is on the board: x y width height)
function labelOf(line) {
  const m = line.match(/^\/([a-z]+)(?:\s+\d+){0,4}\s*$/);
  return m && BLOCKS.some((b) => b.name === m[1]) ? m[1] : null;
}
function placeOf(line) {
  const n = line.trim().split(/\s+/).slice(1).map(Number);
  return n.length === 4 ? { x: n[0], y: n[1], w: n[2], h: n[3] } : null;   // h 0: as tall as its lines
}
// The block line i is in: { name, start } (start: its /block line, -1 when it's above every block)
function blockAt(lines, i) {
  for (let j = i; j >= 0; j--) {
    const name = labelOf(lines[j]);
    if (name) return { name, start: j };
  }
  return { name: 'plain', start: -1 };
}
function blockEnd(lines, start) {
  let end = start + 1;
  while (end < lines.length && !labelOf(lines[end])) end++;
  return end;
}

const div = (className, ...children) => {
  const el = document.createElement('div');
  el.className = className;
  el.append(...children);
  return el;
};
const indentOf = (line) => line.match(/^ */)[0].length;
const keyValue = (line) => line.match(/^\s*([^\s:•×○⊗–=#>][^:]{0,40}):\s+(.+)$/);   // key: value (not http://)
const CHORD = /^[A-G][#b]?(m|maj|min|sus|dim|aug|add)?\d*(\/[A-G][#b]?)?$/;

// Line i of a note, drawn the way its block draws it (null: like any line, js/planner.js show)
window.noteLook = (doc, i) => {
  if (!isNote(doc)) return null;
  const lines = doc.lines;
  const line = lines[i];
  const label = labelOf(line);
  if (label) return div('note-label', label);
  if (!line.trim()) return null;
  const { name, start } = blockAt(lines, i);
  let m;

  switch (name) {
    case 'cornell': {
      if ((m = line.match(/^\s*summary:\s*(.*)$/i))) return div('note-summary', div('note-muted', 'summary'), element('div', m[1]));
      if ((m = line.match(/^\s*\? ?(.*)$/))) return div('note-cornell', element('div', m[1]), div(''));
      return div('note-cornell', div(''), div('', show(line)));   // a div around it: a sub-point's indent stays right of the line
    }
    case 'cards':
      if ((m = line.match(/^\s*(.+?)\s+::\s+(.*)$/))) return div('note-pair', element('div', m[1]), element('div', m[2]));
      return null;
    case 'term':
    case 'details':
    case 'book':
      if ((m = keyValue(line))) return div('note-pair note-' + name, element('div', m[1]), element('div', m[2]));
      return null;
    case 'vocab':
    case 'compare': {
      const cells = line.split(' | ');
      if (cells.length < 2) return null;
      const row = div('note-table' + (name === 'compare' && i === start + 1 ? ' note-head' : ''), ...cells.map((c) => element('div', c.trim())));
      row.style.gridTemplateColumns = 'repeat(' + cells.length + ', minmax(0, 1fr))';
      return row;
    }
    case 'map': {
      const depth = Math.floor(indentOf(line) / 2);
      const text = show(line.trim());
      if (!depth) return div('note-map', text);
      const end = blockEnd(lines, start);
      // does the line at j have a line under it at the same depth (before going back out)?
      const more = (j, d) => {
        for (let k = j + 1; k < end; k++) {
          if (!lines[k].trim()) continue;
          const dk = Math.floor(indentOf(lines[k]) / 2);
          if (dk < d) return false;
          if (dk === d) return true;
        }
        return false;
      };
      let tree = '';
      for (let d = 1; d < depth; d++) {   // the lines above: │ where a branch goes on
        let j = i;
        while (j > start && (Math.floor(indentOf(lines[j]) / 2) !== d || !lines[j].trim())) j--;
        tree += more(j, d) ? '│ ' : '  ';
      }
      tree += more(i, depth) ? '├ ' : '└ ';
      const tip = Object.assign(document.createElement('span'), { className: 'note-tree', textContent: tree });
      const el = div('note-map', tip);
      el.append(...text.childNodes);
      return el;
    }
    case 'code':
      return Object.assign(document.createElement('div'), { className: 'note-code', textContent: line });
    case 'quote':
      if (/^\s*(—|--) /.test(line)) return div('note-muted', line.trim().replace(/^-- /, '— '));
      return div('note-quote', element('div', line.trim()));
    case 'song':
      if (/^\s*\[.+\]\s*$/.test(line)) return div('note-muted', line.trim());
      if (line.trim().split(/\s+/).every((w) => CHORD.test(w))) return Object.assign(document.createElement('div'), { className: 'note-chords', textContent: line });
      return null;
    case 'explain':
      if ((m = line.match(/^\s*\? ?(.*)$/))) return div('note-stuck', element('div', '? ' + m[1]));
      return null;
  }
  return null;
};

// ===== The board: each block is a box you can drag (its name on top) and resize (the ◢ corner) =====
// Where you put it is saved in its first line (/map 40 120 320 200), so export, import and autosave keep it.
// A block you haven't moved goes under the boxes above it, as wide as the page. Phones: one under another.

const GRID = 20;   // boxes snap to it
const snap = (n) => Math.max(0, Math.round(n / GRID) * GRID);

window.noteHome = (doc) => {
  if (!isNote(doc) || !doc.lines.some(labelOf)) return null;
  const boxes = [];
  let board = null;
  let box = null;
  return {
    // where line i goes: above the first block on the page, then in its block's box
    box(i) {
      if (labelOf(doc.lines[i])) {
        if (!board) board = doc.el.appendChild(div('note-board'));
        box = board.appendChild(div('note-box'));
        boxes.push({ el: box, start: i });
      }
      return box || doc.el;
    },
    done() {
      let bottom = 0;
      for (const { el, start } of boxes) {
        const place = placeOf(doc.lines[start]);
        el.style.left = (place ? place.x : 0) + 'px';
        el.style.top = (place ? place.y : bottom + (bottom ? GRID : 0)) + 'px';
        el.style.width = place ? Math.min(place.w, board.clientWidth) + 'px' : '100%';
        if (place && place.h) el.style.height = place.h + 'px';
        bottom = Math.max(bottom, el.offsetTop + el.offsetHeight);
        handles(doc, el, start, board);
      }
      board.style.height = bottom + GRID + 'px';
      board.onclick = (event) => {   // click an empty spot: keep writing at the end
        const last = doc.lines.length - 1;
        if (event.target === board && !String(getSelection())) edit(doc, last, doc.lines[last].length);
      };
    }
  };
};

// Drag the name to move the box, drag ◢ to resize it. A click on the name (no drag) still edits that line.
function handles(doc, el, start, board) {
  const top = el.firstChild;
  if (!top || top.contains(page)) return;
  top.classList.add('note-box-top');
  const corner = el.appendChild(div('note-resize'));
  let dragged = false;

  const follow = (event, resizing, move) => {
    event.preventDefault();
    const x0 = event.clientX, y0 = event.clientY;
    const was = { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight };
    const onMove = (e) => {
      const dx = e.clientX - x0, dy = e.clientY - y0;
      if (!dragged && Math.hypot(dx, dy) < 4) return;
      dragged = true;
      move(was, dx, dy);
      board.style.height = Math.max(board.offsetHeight, el.offsetTop + el.offsetHeight + GRID) + 'px';
    };
    const onUp = () => {
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerup', onUp);
      if (!dragged) return;
      dragged = false;
      // the click that ends a drag doesn't start typing
      const swallow = (e) => { e.stopPropagation(); e.preventDefault(); };
      addEventListener('click', swallow, { capture: true, once: true });
      setTimeout(() => removeEventListener('click', swallow, { capture: true }));
      doc.lines[start] = '/' + labelOf(doc.lines[start]) + ' ' +
        [el.offsetLeft, el.offsetTop, Math.min(el.offsetWidth, board.clientWidth), el.style.height ? el.offsetHeight : 0].join(' ');
      saveDoc(doc);
      autosave();
    };
    addEventListener('pointermove', onMove);
    addEventListener('pointerup', onUp);
  };
  top.addEventListener('pointerdown', (event) => {
    if (event.button) return;
    follow(event, false, (was, dx, dy) => {
      const left = Math.min(snap(was.x + dx), board.clientWidth - 160);
      el.style.left = left + 'px';
      el.style.top = snap(was.y + dy) + 'px';
      el.style.width = Math.min(was.w, board.clientWidth - left) + 'px';   // moved right: narrower, so it still fits
    });
  });
  corner.addEventListener('pointerdown', (event) => {
    if (event.button) return;
    event.stopPropagation();
    follow(event, true, (was, dx, dy) => {
      el.style.width = Math.min(Math.max(160, snap(was.w + dx)), board.clientWidth - el.offsetLeft) + 'px';
      el.style.height = Math.max(60, snap(was.h + dy)) + 'px';
    });
  });
}

// ===== How to use: under the note, how to use each block in it (show or hide it, it stays as you left it) =====

function drawHow() {
  const box = $('note-how');
  box.innerHTML = '';
  if (!openId) return;
  const lines = current && current.date === 'note:' + openId ? current.lines : textOf(openId).split('\n');
  const used = [...new Set(lines.map(labelOf).filter(Boolean))].map((name) => BLOCKS.find((b) => b.name === name));
  if (!used.length) return;
  const hidden = localStorage.getItem('note-how') === 'hidden';
  const toggle = document.createElement('button');
  toggle.textContent = (hidden ? '▸' : '▾') + ' how to use';
  toggle.setAttribute('aria-expanded', !hidden);
  toggle.addEventListener('mousedown', (event) => event.preventDefault());   // keep typing where you were
  toggle.addEventListener('click', () => { localStorage.setItem('note-how', hidden ? '' : 'hidden'); drawHow(); });
  box.append(toggle);
  if (hidden) return;
  for (const b of used) box.append(div('note-how-line', div('note-label', '/' + b.name), div('', b.how)));
}

// ===== The / list: start a block =====

const menu = $('note-menu');
let picks = [];
let picked = 0;

function slashWord() {
  if (!current || !isNote(current) || span > 1) return null;
  const m = page.value.match(/^\/([a-z]*)$/);
  return m && page.selectionStart === page.value.length ? m[1] : null;
}

page.addEventListener('input', () => {
  const letter = current && isNote(current) && span === 1 && page.value.match(/^\/([a-z]) $/);   // /m and space: mind map
  const quick = letter && BLOCKS.find((b) => b.key === letter[1]);
  if (quick) { useBlock(quick); return; }
  const word = slashWord();
  picks = word === null ? [] : BLOCKS.filter((b) => b.key === word).concat(BLOCKS.filter((b) => b.key !== word && b.name.startsWith(word)));   // its letter first
  menu.hidden = !picks.length;
  if (!picks.length) return;
  $('suggest').hidden = true;   // not the h1 / bold list
  picked = 0;
  menu.innerHTML = '';
  for (const b of picks) {
    const li = document.createElement('li');
    li.textContent = '/' + b.key + '  ' + b.name.padEnd(9) + b.for;
    li.addEventListener('mousedown', (event) => { event.preventDefault(); useBlock(b); });
    menu.appendChild(li);
  }
  showPicked();
  const spot = page.getBoundingClientRect();
  const where = menu.parentElement.getBoundingClientRect();
  menu.style.left = (spot.left - where.left) + 'px';
  menu.style.top = (spot.bottom - where.top) + 'px';
});
page.addEventListener('blur', () => { menu.hidden = true; });

function showPicked() {
  [...menu.children].forEach((li, i) => li.setAttribute('aria-selected', i === picked));
}

// The line becomes /cornell (or ...) with its example lines under it; the first one is selected, so you type over it
function useBlock(b) {
  menu.hidden = true;
  current.lines[at] = '/' + b.name;
  current.lines.splice(at + 1, 0, ...b.start);
  saveDoc(current);
  edit(current, at + 1, 0);
  page.setSelectionRange(page.value.match(/^\s*(?:[?#•–○—] )?/)[0].length, page.value.length);   // keep ? # • — in front
  drawHow();
}

// ===== Keys =====
// capture: before js/planner.js uses them on the line

document.addEventListener('keydown', (event) => {
  if (view !== 'note') return;

  // the / list
  if (!menu.hidden) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      picked = (picked + (event.key === 'ArrowDown' ? 1 : -1) + picks.length) % picks.length;
      showPicked();
    } else if (event.key === 'Enter' || event.key === 'Tab') {
      useBlock(picks[picked]);
    } else if (event.key === 'Escape') {
      menu.hidden = true;
    } else {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    return;
  }

  // cmd + b (like VS Code's sidebar) or option + s: show or hide the list of notes
  const cmdB = event.metaKey && event.code === 'KeyB' && !event.altKey && !event.ctrlKey && !event.shiftKey;
  const optS = event.altKey && event.code === 'KeyS' && !event.ctrlKey && !event.metaKey;
  if (cmdB || optS) {
    event.preventDefault();
    toggleSide();
    return;
  }

  // option + ↑ ↓ on a /block line: the whole block moves past the block above or below
  if (event.target === page && event.altKey && !event.shiftKey && !event.metaKey && span === 1 &&
      (event.key === 'ArrowUp' || event.key === 'ArrowDown') && current && isNote(current) && labelOf(current.lines[at])) {
    event.preventDefault();
    event.stopPropagation();
    const lines = current.lines;
    const chunks = [];   // [start, end) of each block (and the lines above the first one)
    let s = 0;
    for (let i = 1; i <= lines.length; i++) {
      if (i === lines.length || labelOf(lines[i])) { chunks.push(lines.slice(s, i)); s = i; }
    }
    const k = chunks.findIndex((c, n) => chunks.slice(0, n).reduce((sum, x) => sum + x.length, 0) === at);
    const other = k + (event.key === 'ArrowUp' ? -1 : 1);
    if (k < 0 || other < 0 || other >= chunks.length) return;
    [chunks[k], chunks[other]] = [chunks[other], chunks[k]];
    const caret = page.selectionStart;
    current.lines = chunks.flat();
    saveDoc(current);
    edit(current, chunks.slice(0, other).reduce((sum, x) => sum + x.length, 0), caret);
    return;
  }

  // reviewing cards
  if (reviewing) { reviewKeys(event); return; }

  // japanese practice or the study list: esc goes back to the note
  if ((practicing || studying) && event.key === 'Escape' && !event.target.matches('input, textarea')) {
    event.preventDefault();
    event.stopPropagation();
    if (studying && studyLang) openStudy();   // a language: back to the list of languages
    else if (openId) openNote(openId);
    else { history.replaceState(null, '', '#note'); showNotes(); }   // no note open yet: the newest one
    return;
  }

  // keys when you're not typing (not while reading study: enter opens a row there)
  if (studying) return;
  if (event.ctrlKey || event.metaKey || event.altKey || event.target.matches('input, textarea, select')) return;
  if (event.key === 'Enter' && event.target.closest('button, a')) return;
  const keys = {
    n: newNote,
    r: startReview,
    p: openJapanese,
    s: () => openStudy(),
    j: () => stepNote(1),
    k: () => stepNote(-1),
    ArrowDown: () => stepNote(1),
    ArrowUp: () => stepNote(-1),
    Enter: () => openNote(openId, true)
  };
  if (!keys[event.key]) return;
  event.preventDefault();
  keys[event.key]();
}, true);

// The list of notes on the left: ‹ (or cmd + b, option + s) hides it, › shows it again. It stays as you left it.
// Phones: "notes ▾" opens the list on top of the note, and it closes again once you pick something.
// What you do on a phone isn't remembered, so the computer keeps its own choice.
const small = () => matchMedia('(max-width: 700px)').matches;
function setSide(hide) {
  $('note-layout').classList.toggle('no-side', hide);
  $('note-side-toggle').textContent = small() ? (hide ? 'notes ▾' : 'notes ▴') : (hide ? '›' : '‹');
  $('note-side-toggle').title = (hide ? 'show' : 'hide') + ' the list (⌘b)';
  $('note-side-toggle').setAttribute('aria-label', (hide ? 'show' : 'hide') + ' the list');
  if (!small()) localStorage.setItem('note-side', hide ? 'hidden' : '');
}
function toggleSide() {
  setSide(!$('note-layout').classList.contains('no-side'));
}
$('note-side-toggle').addEventListener('click', toggleSide);
setSide(small() || localStorage.getItem('note-side') === 'hidden');
document.querySelector('.note-side').addEventListener('click', (event) => {   // phones: picked a note (or + new ...): close the list
  if (small() && event.target.closest('li, button')) setSide(true);
});

// ===== Cards =====
// Every 'front :: back' (cards), 'word: meaning' (term) and 'word | reading | meaning' (vocab) line of every note.
// Each card waits a few days after you know it: again (today, once more), hard, good, easy (longer and longer).

function today() {
  const now = new Date();
  return now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
}
function loadCards() {
  try { return JSON.parse(localStorage.getItem('cards')) || {}; } catch (e) { return {}; }
}

function allCards() {
  const cards = [];
  for (const id of noteIds()) {
    const lines = textOf(id).split('\n');
    lines.forEach((line, i) => {
      const { name } = blockAt(lines, i);
      let m;
      if (name === 'cards' && (m = line.match(/^\s*(.+?)\s+::\s+(.*)$/))) cards.push({ front: m[1], back: m[2] });
      if (name === 'term' && (m = keyValue(line))) cards.push({ front: m[1], back: m[2] });
      if (name === 'vocab' && line.includes(' | ')) {
        const [front, ...rest] = line.split(' | ').map((c) => c.trim());
        cards.push({ front, back: rest.join('  ·  ') });
      }
    });
  }
  return cards;
}
function dueCards() {
  const saved = loadCards();
  return allCards().filter((c) => !saved[c.front] || saved[c.front].due <= today());
}

function startReview() {
  page.blur();
  reviewing = { queue: dueCards(), showing: false };
  showPart('review');
  drawCard();
}
function stopReview() {
  showPart('doc');
  drawList();
  drawModel();
}

function drawCard() {
  const card = reviewing.queue[0];
  const box = $('note-card');
  box.innerHTML = '';
  if (!card) {
    box.append(div('note-card-front', 'nothing to review right now'), div('note-muted', 'esc  back to the note'));
    return;
  }
  box.append(element('div', card.front));
  box.firstChild.className = 'note-card-front';
  if (reviewing.showing) {
    box.append(element('div', card.back));
    box.lastChild.className = 'note-card-back';
    box.append(div('note-muted', '1 again    2 hard    3 good    4 easy'));
  } else {
    box.append(div('note-muted', 'space  show the answer'));
  }
  box.append(div('note-muted note-card-left', reviewing.queue.length + ' left    esc  stop'));
}

function reviewKeys(event) {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const card = reviewing.queue[0];
  if (event.key === 'Escape') stopReview();
  else if (event.key === ' ' && card) { reviewing.showing = true; drawCard(); }
  else if (/^[1-4]$/.test(event.key) && card && reviewing.showing) rate(card, Number(event.key));
  else return;
  event.preventDefault();
  event.stopPropagation();
}

function rate(card, how) {
  const saved = loadCards();
  const gap = saved[card.front]?.gap || 0;
  const next = [0, Math.max(1, Math.round(gap * 1.2)), gap ? Math.round(gap * 2.5) : 1, gap ? Math.round(gap * 4) : 4][how - 1];
  const due = new Date();
  due.setDate(due.getDate() + next);
  saved[card.front] = { gap: next, due: due.getFullYear() + '-' + String(due.getMonth() + 1).padStart(2, '0') + '-' + String(due.getDate()).padStart(2, '0') };
  localStorage.setItem('cards', JSON.stringify(saved));
  stamp('cards');   // when it changed, so the newest wins when syncing (js/backup.js)
  autosave();
  reviewing.queue.shift();
  if (how === 1) reviewing.queue.push(card);   // again: once more at the end
  reviewing.showing = false;
  drawCard();
}

// ===== Study: the cards of the study app (study/data/*.json) =====

const STUDY = [
  ['html', 'HTML'], ['css', 'CSS'], ['javascript', 'JavaScript'], ['node', 'Node.js'], ['python', 'Python'],
  ['c', 'C'], ['cpp', 'C++'], ['swift', 'Swift'], ['terminal', 'Mac Terminal'], ['homebrew', 'Homebrew'],
  ['git', 'Git'], ['hardware', 'Hardware'], ['arduino', 'Arduino'], ['shortcuts', 'Shortcuts']
];
const START = ['programming', 'web', 'map', 'clean'];   // learn.json pages about programming itself
const loaded = {};   // a file of study/data, once loaded
const getData = (name) => loaded[name] || (loaded[name] = fetch('study/data/' + name + '.json').then((r) => r.json()));

const cell = (tag, className, text) => Object.assign(document.createElement(tag), { className, textContent: text || '' });

// The dictionary: search every language, the languages, "I want to make…", start here. lang given: one language to read.
function openStudy(lang) {
  page.blur();
  showPart('study');
  for (const li of $('note-list').children) li.classList.remove('on');
  if (lang && (STUDY.some(([id]) => id === lang) || START.includes(lang))) { openLanguage(lang); return; }
  studyLang = '';
  history.replaceState(null, '', '#note/study');
  const box = $('note-study-list');
  box.innerHTML = '';
  const top = box.appendChild(div('note-study-top'));
  top.append(cell('h2', 'note-study-title', 'programming'));
  const search = top.appendChild(cell('input', 'note-study-search'));
  search.placeholder = 'search every language…';
  const body = box.appendChild(div('note-study-body'));
  const home = body.appendChild(div());

  home.append(cell('h3', 'note-study-head', 'languages'));
  const langs = home.appendChild(div('note-study-cards'));
  const cards = {};
  for (const [id, name] of STUDY) {
    const card = cards[id] = langs.appendChild(document.createElement('button'));
    card.append(div('note-study-card-top', cell('span', 'note-study-card-name', name), cell('span', 'note-muted', '')), cell('span', 'note-muted note-study-best', ''));
    card.addEventListener('click', () => openLanguage(id));
    getData(id).then((list) => { card.firstChild.lastChild.textContent = list.length; }).catch(() => {});
  }
  getData('langs').then((list) => {   // under each name: what it is best for
    for (const l of list) if (cards[l.id] && l.best) cards[l.id].lastChild.textContent = l.best;
  }).catch(() => {});

  const guide = home.appendChild(div());
  getData('guide').then((goals) => guide.append(cell('h3', 'note-study-head', 'I want to make…'), guideList(goals))).catch(() => {});

  const start = home.appendChild(div());
  getData('learn').then((pages) => {
    const links = div('note-study-links');
    for (const id of START) {
      const learn = pages.find((p) => p.id === id);
      if (!learn) continue;
      const link = links.appendChild(cell('button', '', learn.title));
      link.addEventListener('click', () => openLanguage(id));
    }
    start.append(cell('h3', 'note-study-head', 'start here: how programming works'), links);
  });

  // flashcards: the cards of every note's /cards blocks (or r when not typing)
  const due = dueCards().length;
  const review = cell('button', '', 'review cards');
  review.title = 'review the cards of every note (r)';
  review.addEventListener('click', startReview);
  home.append(cell('h3', 'note-study-head', 'flashcards'), div('note-study-links', review, cell('span', 'note-muted', due ? due + ' due' : 'nothing due')));

  search.addEventListener('input', async () => {   // every language at once, a table per language
    const words = search.value.trim().toLowerCase();
    if (!words) { body.replaceChildren(home); return; }
    const decks = await Promise.all(STUDY.map(([id]) => getData(id).catch(() => [])));
    if (search.value.trim().toLowerCase() !== words) return;   // typed on meanwhile
    const found = div();
    STUDY.forEach(([id, name], i) => {
      const hits = decks[i].filter((c) => matches(c, words));
      if (hits.length) found.append(cell('h3', 'note-study-head', name + '  ·  ' + hits.length), syntaxTable(hits));
    });
    if (!found.children.length) found.append(cell('p', 'note-muted', 'nothing found'));
    body.replaceChildren(found);
  });
  search.addEventListener('keydown', (event) => { if (event.key === 'Escape') search.blur(); });
  langs.firstChild.focus();
}
const matches = (c, words) => [c.what, c.syntax, c.explain, c.use, c.example, c.category].join(' ').toLowerCase().includes(words);

// I want to make…: one line each (goal, then the languages, main pick first). Click the goal: why, and best for.
function guideList(goals) {
  const list = div('note-study-goals');
  for (const g of goals) {
    const item = list.appendChild(div('note-study-goal'));
    const line = item.appendChild(div('note-study-goal-line'));
    const goal = line.appendChild(cell('button', 'note-study-goal-name', g.goal));
    const use = line.appendChild(div('note-study-goal-langs'));
    g.langs.forEach((id, i) => {
      const button = use.appendChild(cell('button', i ? 'note-muted' : '', (STUDY.find(([s]) => s === id) || [id, id])[1]));
      button.addEventListener('click', () => openLanguage(id));
    });
    goal.addEventListener('click', () => {
      if (item.children.length > 1) { item.lastChild.remove(); item.classList.remove('open'); return; }
      item.classList.add('open');
      item.append(div('note-study-goal-more',
        div('note-study-pair', cell('span', 'note-muted', 'why'), cell('span', '', g.why)),
        div('note-study-pair', cell('span', 'note-muted', 'best for'), cell('span', '', g.best))));
    });
  }
  return list;
}

// One language: best for / pick it when / not for on top; the groups down the left; every syntax on the right,
// a heading and a table per group. Click a group to jump to it. "how it works" and A–Z are their own pages.
async function openLanguage(lang, section) {
  studyLang = lang;
  history.replaceState(null, '', '#note/study/' + lang);
  const name = (STUDY.find(([id]) => id === lang) || [lang, ''])[1];
  const [pages, cards, langs] = await Promise.all([getData('learn'), name ? getData(lang) : [], getData('langs').catch(() => [])]);
  const learn = pages.find((p) => p.id === lang);
  const about = langs.find((l) => l.id === lang) || {};
  const groups = [...new Set(cards.map((c) => c.category || 'other'))];
  section = section || (cards.length ? 'all' : 'how it works');

  const box = $('note-study-list');
  box.innerHTML = '';
  const top = box.appendChild(div('note-study-top'));
  const back = top.appendChild(cell('button', '', '‹ programming'));
  back.addEventListener('click', () => openStudy());
  top.append(cell('h2', 'note-study-title', name || (learn && learn.title) || lang));
  const search = top.appendChild(cell('input', 'note-study-search'));
  search.placeholder = 'search ' + (name || '') + '…';
  search.hidden = !cards.length;
  if (about.best || about.pick || about.not) {   // best for / pick it when / not for
    const sum = box.appendChild(div('note-study-about'));
    for (const [label, text] of [['best for', about.best], ['pick it when', about.pick], ['not for', about.not]]) {
      if (text) sum.append(div('note-study-pair', cell('span', 'note-muted', label), cell('span', '', text.replace(new RegExp('^' + label + '\\s*', 'i'), ''))));
    }
  }

  const page2 = box.appendChild(div(cards.length ? 'note-study-page' : ''));
  const side = page2.appendChild(div('note-study-side'));
  const main = page2.appendChild(div('note-study-main'));
  if (!cards.length) side.remove();
  const tools = main.appendChild(div('note-study-tools'));
  const body = main.appendChild(div('note-study-body'));

  const sideButton = (text, onClick, className) => {
    const button = side.appendChild(cell('button', className || '', text));
    button.addEventListener('click', onClick);
    return button;
  };
  const mark = (button) => { for (const b of side.children) b.classList.toggle('on', b === button); };
  const heads = {};
  const drawAll = () => {   // every group, one after another
    body.replaceChildren();
    for (const g of groups) {
      const list = cards.filter((c) => (c.category || 'other') === g);
      heads[g] = body.appendChild(cell('h3', 'note-study-head', g + '  ·  ' + list.length));
      body.append(syntaxTable(list));
    }
  };
  if (learn) sideButton('how it works', (e) => { mark(e.currentTarget); tools.hidden = true; body.replaceChildren(learnPage(learn)); });
  if (cards.length) {
    const all = sideButton('all syntax  ·  ' + cards.length, (e) => { mark(e.currentTarget); tools.hidden = false; drawAll(); scrollTo({ top: 0 }); });
    for (const g of groups) {
      sideButton(g, (e) => {
        if (!heads[g] || !heads[g].isConnected) { all.click(); }
        mark(e.currentTarget);
        heads[g].scrollIntoView({ block: 'start', behavior: 'smooth' });
      }, 'note-study-group-link');
    }
    sideButton('A–Z', (e) => {
      mark(e.currentTarget);
      tools.hidden = false;
      body.replaceChildren(syntaxTable(cards.slice().sort((a, b) => headword(a).toLowerCase().localeCompare(headword(b).toLowerCase()))));
    });
    // open every row at once, or close them all
    const openAll = tools.appendChild(cell('button', '', 'open all'));
    openAll.addEventListener('click', () => {
      const opening = openAll.textContent === 'open all';
      for (const row of body.querySelectorAll('.note-study-row')) {
        const isOpen = row.nextSibling && row.nextSibling.classList.contains('note-study-more');
        if (isOpen !== opening) row.click();
      }
      openAll.textContent = opening ? 'close all' : 'open all';
    });
  }
  const first = [...side.children].find((b) => b.textContent.startsWith(section === 'how it works' ? 'how it works' : 'all syntax'));
  if (first) first.click(); else body.append(learnPage(learn));

  search.addEventListener('input', () => {   // search every group of this language
    const words = search.value.trim().toLowerCase();
    side.hidden = Boolean(words);
    if (words) body.replaceChildren(syntaxTable(cards.filter((c) => matches(c, words))));
    else (side.querySelector('.on') || side.firstChild).click();
  });
  search.addEventListener('keydown', (event) => { if (event.key === 'Escape') search.blur(); });
}

// A Learn page: headings, paragraphs, code, and messy vs clean examples
function learnPage(learn) {
  const el = div('note-learn');
  if (!learn) return el;
  if (START.includes(learn.id)) el.append(cell('h3', '', learn.title));
  for (const s of learn.sections) {
    el.append(cell('h3', '', s.h));
    for (const p of s.p || []) el.append(cell('p', '', p));
    if (s.code) el.append(cell('pre', 'note-study-code', s.code));
    if (s.bad) el.append(cell('p', 'note-muted', 'messy'), cell('pre', 'note-study-code', s.bad));
    if (s.good) el.append(cell('p', 'note-muted', 'clean'), cell('pre', 'note-study-code', s.good));
    if (s.why) el.append(cell('p', '', s.why));
    if (s.img) el.append(Object.assign(document.createElement('img'), { src: 'study/public/' + s.img, alt: s.alt || '', className: 'note-learn-img' }));
  }
  return el;
}

// The headword: "filter: keep only some items" → filter. No name: its first pieces of syntax.
function headword(c) {
  if (c.what && c.what.includes(': ')) return c.what.slice(0, c.what.indexOf(': '));
  return c.parts && c.parts.length ? c.parts.slice(0, 3).map(([piece]) => piece).join('  ·  ') : c.syntax.split('\n')[0];
}

// The table: syntax | what it does | best for. Click a row: its code, what you get, each piece, a real project.
function syntaxTable(cards) {
  const table = cell('table', 'note-study-table');
  if (!cards.length) { table.append(cell('caption', 'note-muted', 'nothing found')); return table; }
  const head = table.createTHead().insertRow();
  for (const h of ['syntax', 'what it does', 'best for']) head.append(cell('th', '', h));
  const rows = table.createTBody();
  for (const c of cards) {
    const named = c.what && c.what.includes(': ');
    const name = headword(c);
    const meaning = named ? c.what.slice(c.what.indexOf(': ') + 2) : c.what || c.explain || '';
    const row = rows.insertRow();
    row.className = 'note-study-row';
    row.tabIndex = 0;
    const first = named && c.parts && c.parts.length ? c.parts[0][0] : '';   // a real piece of code under the name
    const syntax = cell('td', 'note-study-name', name);
    if (first && first !== name) syntax.append(cell('code', 'note-study-piece', first));
    row.append(syntax, cell('td', '', meaning), cell('td', 'note-muted', c.use || ''));
    const open = () => {
      if (row.nextSibling && row.nextSibling.classList.contains('note-study-more')) { row.nextSibling.remove(); return; }
      const more = cell('td');
      more.colSpan = 3;
      more.append(cell('pre', 'note-study-code', c.syntax));
      if (c.result) more.append(div('note-study-pair', cell('span', 'note-muted', 'you get'), cell('span', '', c.result)));
      for (const [piece, said] of c.parts || []) more.append(div('note-study-pair', cell('code', '', piece), cell('span', '', said)));
      if (c.example) more.append(div('note-study-pair', cell('span', 'note-muted', 'in a real project'), cell('span', '', c.example)));
      if (c.remember) more.append(div('note-study-pair', cell('span', 'note-muted', 'remember'), cell('span', '', c.remember)));
      const tr = document.createElement('tr');
      tr.className = 'note-study-more';
      tr.append(more);
      row.after(tr);
    };
    row.addEventListener('click', open);
    row.addEventListener('keydown', (event) => { if (event.key === 'Enter') { event.preventDefault(); open(); } });
  }
  return table;
}

// ===== Hold control to see the keys (js/planner.js puts these on top of its own) =====

window.NOTE_KEYS =
  'note\n/ at the start of a line  start a block (↑ ↓ enter)     ⌥↑ ⌥↓ on a /block line  move the whole block' +
  '\n⌘b or ⌥s  show or hide the list of notes     the first line is the note\'s name     empty a note to delete it' +
  '\nnot typing:  n  new note    j k  or  ↑ ↓  the next note    enter  write    r  review cards    p  japanese practice    s  programming' +
  '\nreviewing:  space  show the answer    1 again  2 hard  3 good  4 easy    esc  stop' +
  '\nprogramming:  search every language, or "I want to make…" for which language    a language: every syntax by group (click a group on the left to jump), A–Z, open all    click a row for its example    esc  back' +
  '\njapanese practice:  答えを書く  a note for your answer, with an お手本を見る button under it    esc  back to the note' +
  '\n\nblocks\n' + BLOCKS.map((b) => '/' + b.name.padEnd(9) + b.for).join('\n');

if (view === 'note') showNotes();   // the page opened on the note view (life.html#note)

})();
