// note.js: the notes view of notebook (notebook.html#note): to take notes and remember things.
//
// A note is a page like a day: one line per row, and the line you're on is the text box (js/planner.js does the typing).
// It's saved like a day, as 'planner:note:mx44g8bx', so export, import and autosave already have it (js/backup.js).
// The first line is its name. [[name]] on any line links to it, #word tags it (js/links.js).
// #note is the home: the dot graph (js/graph.js), search, tags and every page.
//
// Blocks: a line that is just /cornell (or /cards, /map ...) starts a block, and every line under it,
// up to the next block, looks like that block. Type / at the start of a line to pick one from a list.
// option + ↑ ↓ on the /block line moves the whole block.
//
// Cards: every line of a cards, term and vocab block is a flash card. They're reviewed on the study page
// (study.html#flashcards, js/study.js), with japanese practice and programming.
//
// Writings: the write view is gone; each writing it saved ('write') became a note with the same id, once.
// The old copy stays in 'write' (and in the backup file).
//
// It's all inside (() => { ... })() so its names stay apart from js/planner.js.
// It uses planner.js's page, current, at, span, shown, makeDoc, edit, saveDoc, show and element.

(() => {

// Old addresses: japanese practice and programming moved to the study page (study.html, js/study.js)
if (location.hash.startsWith('#note/study')) location.replace('study.html#programming' + location.hash.slice('#note/study'.length));
if (location.hash === '#note/japanese') location.replace('study.html#japanese');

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
let openId = '';       // the page on screen ('' on the home)
let openName = '';     // its name when it opened: a new name updates every [[link]] to it

function textOf(id) {
  return localStorage.getItem('planner:note:' + id) || '';
}
const nameOf = (id) => noteName(textOf(id));   // js/links.js
const DAY = /^planner:(\d{4}-\d{2}-\d{2})$/;   // a day's save name

// One page
function openNote(id, writing) {
  leaveNote();
  openId = id;
  openName = nameOf(id);
  history.replaceState(null, '', '#note/' + id);
  window.stopGraph?.();
  $('note-home').hidden = true;
  $('note-one').hidden = false;
  closeMore();
  page.blur();
  shown = [];
  current = null;
  at = -1;
  makeDoc($('note-doc'), 'note:' + id, '# a name, then / for a block…');
  drawHow();
  drawUnder();
  const doc = shown[0];
  if (writing) edit(doc, doc.lines.length - 1, doc.lines[doc.lines.length - 1].length);
}

function newNote() {
  openNote(Date.now().toString(36), true);
}

// You renamed the page (its first line): every [[old name]] in every note and day becomes [[new name]]
function leaveNote(force) {
  if (!openId || (!force && document.activeElement === page && current && isNote(current))) return;   // still writing
  const now = textOf(openId).trim() ? nameOf(openId) : '';
  if (openName && openName !== 'untitled' && now && now !== 'untitled' && now.toLowerCase() !== openName.toLowerCase() &&
      !findNote(openName) && !findNote(now, openId)) {
    // the old [[links]] were this page's (no other page has the old name) and no other page has the new one
    renameLinks(openName, now);
  }
  openName = now;
}
// The page goes away (reload, close, another page, the phone puts it away): a new name counts too
addEventListener('pagehide', () => leaveNote(true));
document.addEventListener('visibilitychange', () => { if (document.hidden) leaveNote(true); });
function renameLinks(from, to) {
  const old = new RegExp('\\[\\[\\s*' + from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\]\\]', 'gi');
  for (const key of Object.keys(localStorage)) {
    if (!key.startsWith('planner:note:') && !DAY.test(key)) continue;
    const text = localStorage.getItem(key);
    const changed = text.replace(old, () => '[[' + to + ']]');   // a function: a $ in the name stays a $
    if (changed !== text) save(key.slice('planner:'.length), changed);
  }
  for (const doc of shown) doc.lines = load(doc.date).split('\n');   // what's on screen gets the new text too
}
// planner.js draws again (another view, an import): check for a new name first
window.leaveNote = leaveNote;

// ⋯ → delete page (it asks first)
function closeMore() {
  $('note-more-menu').hidden = true;
  $('note-more').setAttribute('aria-expanded', false);
  $('note-delete').hidden = false;      // next time: "delete page" again, not the question
  $('note-delete-ask').hidden = true;
}
$('note-more').addEventListener('click', () => {
  if (!$('note-more-menu').hidden) return closeMore();
  closeMore();
  $('note-more-menu').hidden = false;
  $('note-more').setAttribute('aria-expanded', true);
});
$('note-delete').addEventListener('click', () => {   // ask right here in the menu (a pop-up can be cancelled by the app)
  $('note-delete-q').textContent = 'delete "' + nameOf(openId) + '"?';
  $('note-delete').hidden = true;
  $('note-delete-ask').hidden = false;
});
$('note-delete-no').addEventListener('click', closeMore);
$('note-delete-yes').addEventListener('click', () => {
  closeMore();
  page.blur();
  save('note:' + openId, '');   // an empty note is gone (and gone on your other devices too)
  openId = '';
  openName = '';
  showHome();
});
document.addEventListener('click', (event) => {
  if (!event.target.closest('.note-more')) closeMore();   // a tap anywhere else: keep the page
});
$('note-back').addEventListener('click', () => showHome());

// ===== Under a page: linked from, and add #tag? =====

function drawUnder() {
  const box = $('note-under');
  box.innerHTML = '';
  if (!openId) return;
  const name = (current && current.date === 'note:' + openId ? noteName(current.lines.join('\n')) : nameOf(openId)).toLowerCase();
  const text = current && current.date === 'note:' + openId ? current.lines.join('\n') : textOf(openId);

  // every note and day with [[this name]]
  const from = [];
  if (name !== 'untitled') {
    for (const n of allNotes()) {
      if (n.id !== openId && linksIn(n.text).some((l) => l.toLowerCase() === name)) from.push(button(n.name, () => openNote(n.id)));
    }
    for (const key of Object.keys(localStorage).filter((k) => DAY.test(k)).sort().reverse()) {
      if (!linksIn(localStorage.getItem(key)).some((l) => l.toLowerCase() === name)) continue;
      const date = new Date(key.match(DAY)[1] + 'T00:00');
      from.push(button(format(date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }), () => {
        day = date;
        goTo('day');
      }));
    }
  }
  if (from.length) box.append(div('note-under-line', div('note-label', 'linked from'), div('note-under-list', ...from)));

  // tags you already use somewhere, whose word is on this page
  const mine = tagsIn(text);
  const words = text.replace(/(^|\s)#[\p{L}\p{N}_-]+/gu, ' ');
  const add = allTags().filter((t) => !mine.includes(t) &&
    new RegExp('(^|[^\\p{L}\\p{N}_])' + t + '($|[^\\p{L}\\p{N}_])', 'iu').test(words)).slice(0, 5);
  if (add.length) box.append(div('note-under-line', div('note-label', 'add a tag?'),
    div('note-under-list', ...add.map((t) => button('#' + t, () => addTag(t))))));
}
function button(text, onClick) {
  const b = Object.assign(document.createElement('button'), { textContent: text });
  b.addEventListener('mousedown', (event) => event.preventDefault());   // keep typing where you were
  b.addEventListener('click', onClick);
  return b;
}
function allTags() {
  const all = new Set();
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith('planner:note:') || DAY.test(key)) for (const t of tagsIn(localStorage.getItem(key))) all.add(t);
  }
  return [...all];
}
// The tags line is the last line, when it has only tags; else a new last line
function addTag(tag) {
  const doc = shown.find((d) => d.date === 'note:' + openId);
  if (!doc) return;
  page.blur();
  const lines = doc.lines;
  while (lines.length > 1 && !lines[lines.length - 1].trim()) lines.pop();
  const last = lines.length - 1;
  if (/^\s*(#[\p{L}\p{N}_-]+\s*)+$/u.test(lines[last])) lines[last] = lines[last].trimEnd() + ' #' + tag;
  else lines.push('#' + tag);
  saveDoc(doc);
  draw(doc);
  drawUnder();
}

// ===== The home: the graph, search, tags and every page =====

function showHome(query) {
  leaveNote();
  page.blur();
  openId = '';
  openName = '';
  shown = [];
  current = null;
  history.replaceState(null, '', '#note');
  $('note-one').hidden = true;
  $('note-home').hidden = false;
  if (query !== undefined) $('note-search').value = query;
  drawHome();
}
window.showHome = showHome;

function drawHome() {
  const notes = allNotes().filter((n) => n.text.trim());
  const q = $('note-search').value.trim().toLowerCase();
  const tagged = q.startsWith('#') ? q.slice(1) : '';
  const fits = (n) => !q || (tagged ? tagsIn(n.text).includes(tagged) : n.text.toLowerCase().includes(q));

  // the tags, most used first
  const count = {};
  for (const n of notes) for (const t of tagsIn(n.text)) count[t] = (count[t] || 0) + 1;
  $('note-tags').innerHTML = '';
  for (const t of Object.keys(count).sort((a, b) => count[b] - count[a] || a.localeCompare(b))) {
    const b = button('#' + t + ' ' + count[t], () => { $('note-search').value = tagged === t ? '' : '#' + t; drawHome(); });
    b.classList.toggle('on', tagged === t);
    $('note-tags').append(b);
  }

  // every page (newest changed first)
  $('note-pages').innerHTML = '';
  const named = (n) => Boolean(q) && !tagged && n.name.toLowerCase().includes(q);
  for (const n of notes.filter(fits).sort((a, b) => named(b) - named(a))) {   // a name that matches comes first
    const li = document.createElement('li');
    li.append(div('note-page-name', n.name), div('note-page-tags', tagsIn(n.text).map((t) => '#' + t).join(' ')));
    li.addEventListener('click', () => openNote(n.id));
    $('note-pages').append(li);
  }
  if (!$('note-pages').children.length) $('note-pages').append(div('note-muted', notes.length ? 'nothing found' : 'no pages yet: + new page, or [[a name]] on any line'));

  // the dot graph (js/graph.js): every page, a line for each [[link]] and each shared tag
  const ids = {};
  for (const n of [...notes].reverse()) ids[n.name.toLowerCase()] = n.id;   // two with one name: the newest
  window.drawGraph?.($('note-graph'), notes.map((n) => ({
    id: n.id,
    name: n.name,
    links: linksIn(n.text).map((l) => ids[l.toLowerCase()]).filter((id) => id && id !== n.id),
    tags: tagsIn(n.text)
  })), openNote);
}
$('note-search').addEventListener('input', drawHome);
$('note-new').addEventListener('click', newNote);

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

// js/planner.js calls this when you pick notes (and after an import or the autosave file brings changes)
window.showNotes = () => {
  if (document.activeElement === page && current && isNote(current)) return;   // never while you're typing
  moveWritings();
  const id = location.hash.startsWith('#note/') ? location.hash.slice('#note/'.length) : '';
  if (id) openNote(id);
  else showHome();
};

// What's under the page follows what you type (a moment after you stop)
let underSoon;
page.addEventListener('input', () => {
  if (!current || !isNote(current)) return;
  drawHow();
  clearTimeout(underSoon);
  underSoon = setTimeout(drawUnder, 300);
});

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

  // keys when you're not typing
  if (event.ctrlKey || event.metaKey || event.altKey || event.target.matches('input, textarea, select')) return;
  if (event.key === 'Enter' && event.target.closest('button, a')) return;
  const keys = {
    n: newNote,
    Enter: () => openId && openNote(openId, true)
  };
  if (!keys[event.key]) return;
  event.preventDefault();
  keys[event.key]();
}, true);

// ===== Hold control to see the keys (js/planner.js puts these on top of its own) =====

window.NOTE_KEYS =
  'note\n/ at the start of a line  start a block (↑ ↓ enter)     ⌥↑ ⌥↓ on a /block line  move the whole block' +
  '\n[[name]]  a link to a page (made when it isn\'t there)     #word  a tag     the first line is the page\'s name (rename it there)' +
  '\nnot typing:  n  new page    enter  write    ⋯  delete page' +
  '\n\nblocks\n' + BLOCKS.map((b) => '/' + b.name.padEnd(9) + b.for).join('\n');

if (view === 'note') showNotes();   // the page opened on the note view (notebook.html#note)

})();
