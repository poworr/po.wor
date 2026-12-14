// scan.js: the ideas, in the same place as the notes (• menu → notes, then the board or index tab; ⌥i opens the board;
// notebook.html#ideas). Ideas are lines of notes and days: js/ideas.js.
//
// On top, on all three tabs (notes, board, index): how many ideas you captured and how many you used, and once a week a card with
// 3 circle ideas you haven't touched for 30+ days: make one something to build (◌), mark it used, or archive it.
// The notes tab is js/note.js (its home); this file draws the other two:
//   board  every idea as a post-it, in a column for its theme (one paper colour a theme), newest first.
//          "sort into themes": your AI (js/ai.js themeIdeas) puts the ideas without a theme in one, reusing the themes there.
//          Drag a post-it to another column, or tap it: its full text, a link to its page, and a theme picker.
//          Tap a theme's name to rename it. A shape chip makes the others dim (nothing is hidden).
//          The theme is saved in the idea's line (js/ideas.js). Sorting or moving doesn't count as touching the idea.
//   index  every ◯ and ◌, by the week you wrote it, titled by keywords. "export .md" saves it for Obsidian.
// Archived ideas stay in the note's text but leave the view, until "show archived".

(() => {

const $ = (id) => document.getElementById(id);
const SHAPES = [['circle', '◯'], ['dashed', '◎'], ['dotted', '◌'], ['square', '□'], ['bullet', '·']];
const SYMBOL = Object.fromEntries(SHAPES);
const DAY = 86400000;
let tab = 'board';
let only = null;          // the shape that stands out (null: all the same)
let openId = null;        // the idea showing its full text
let archived = false;     // show archived ideas too
let dragged = null;       // the post-it being dragged
let sorting = false;      // the AI is sorting

const make = (tag, className, text) => Object.assign(document.createElement(tag), { className: className || '', textContent: text || '' });
const button = (className, text) => Object.assign(make('button', className, text), { type: 'button' });

// Every idea of every note and day (archived too), newest first:
// { ...idea, page: 'note:mx44g8bx' or '2026-12-14', noteName: the note's name or the day, like 'mon 14 dec' }
function everyIdea() {
  const pages = allNotes().map((note) => ({ page: 'note:' + note.id, noteId: note.id, name: note.name, text: note.text }));   // js/links.js
  for (const key of Object.keys(localStorage)) {
    const m = key.match(/^planner:(\d{4}-\d\d-\d\d)$/);
    if (m) pages.push({ page: m[1], noteId: null, name: format(new Date(m[1] + 'T00:00'), { weekday: 'short', day: 'numeric', month: 'short' }), text: localStorage.getItem(key) || '' });
  }
  const list = [];
  for (const p of pages) {
    for (const line of p.text.split('\n')) {
      const idea = ideaOf(line.trim(), p.noteId);   // js/ideas.js
      if (idea) list.push({ ...idea, page: p.page, noteName: p.name });
    }
  }
  return list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}
const shownIdeas = (ideas) => ideas.filter((i) => archived || i.status !== 'archived');

// Change an idea inside its note's text, and save the note
function updateIdea(idea, how) {
  const lines = load(idea.page).split('\n');   // js/planner.js
  const j = lines.findIndex((l) => ideaOf(l.trim())?.id === idea.id);
  if (j < 0) return;
  const it = ideaOf(lines[j].trim());
  how(it);
  it.lastTouchedAt = Date.now();
  lines[j] = lines[j].match(/^ */)[0] + ideaLine(it);
  save(idea.page, lines.join('\n'));
}

// An idea's shape and keywords, drawn like in the note
function words(idea) {
  const el = make('span', 'idea-words');
  el.append(make('span', 'idea-kw', idea.keywords));
  if (idea.shape !== 'bullet') el.append(ideaMark(idea.shape, idea.id || idea.keywords));   // js/ideas.js
  return el;
}

// Open its note or day and point at the idea in it
function goToIdea(idea) {
  if (idea.noteId) {
    history.replaceState(null, '', '#note/' + idea.noteId);
    view = 'note';   // js/planner.js
  } else {
    history.replaceState(null, '', location.pathname);
    day = new Date(idea.page + 'T00:00');
    view = 'day';
  }
  render();
  const el = idea.id && document.querySelector((idea.noteId ? '#note-doc' : '#doc') + ' .idea[data-id="' + idea.id + '"]');
  if (!el) return;
  el.scrollIntoView({ block: 'center' });
  el.classList.add('flash');
  setTimeout(() => el.classList.remove('flash'), 2000);
}
function backLink(idea) {
  const a = make('a', 'postit-back', '‹ ' + idea.noteName);
  a.href = idea.noteId ? '#note/' + idea.noteId : '#';
  a.addEventListener('click', (event) => { event.preventDefault(); goToIdea(idea); });
  return a;
}

// ===== The stat =====

function drawStat(ideas) {
  const used = ideas.filter((i) => i.status === 'used').length;
  $('ideas-stat').textContent = ideas.length + ' captured · ' + used + ' used';
}

// ===== Once a week: 3 circle ideas untouched for 30+ days =====
// The week's 3 are kept in this browser (po.wor:resurface), so they stay the same all week;
// one you act on leaves the card, × closes it until next week.

function mondayOf(time) {
  const d = new Date(time);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}
function keptWeek() {
  try { return JSON.parse(localStorage.getItem('po.wor:resurface')); } catch (e) { return null; }
}
function weekPicks(ideas) {
  const week = keyOf(mondayOf(Date.now()));   // js/planner.js
  let kept = keptWeek();
  if (!kept || kept.week !== week) {
    const untouched = (i) => i.lastTouchedAt || i.createdAt;
    const old = ideas.filter((i) => i.shape === 'circle' && i.status === 'open' && i.id && Date.now() - untouched(i) > 30 * DAY)
      .sort((a, b) => untouched(a) - untouched(b));   // the longest untouched first
    kept = { week, ids: old.slice(0, 3).map((i) => i.id), closed: false };
    localStorage.setItem('po.wor:resurface', JSON.stringify(kept));
  }
  if (kept.closed) return [];
  return kept.ids.map((id) => ideas.find((i) => i.id === id)).filter((i) => i && i.shape === 'circle' && i.status === 'open');
}
function drawResurface(ideas) {
  const card = $('ideas-resurface');
  const picks = weekPicks(ideas);
  card.hidden = !picks.length;
  if (!picks.length) { card.replaceChildren(); return; }
  const close = button('resurface-close', '×');
  close.title = 'not this week';
  close.setAttribute('aria-label', 'close until next week');
  close.addEventListener('click', () => {
    localStorage.setItem('po.wor:resurface', JSON.stringify({ ...keptWeek(), closed: true }));
    card.hidden = true;
  });
  const head = make('div', 'resurface-head');
  head.append(make('span', 'note-muted', 'from a while ago: still worth it?'), close);
  card.replaceChildren(head, ...picks.map((idea) => {
    const item = make('div', 'resurface-item');
    item.append(words(idea));
    if (idea.fullText) item.append(make('div', 'idea-full', idea.fullText));
    const acts = make('div', 'resurface-acts');
    for (const [act, label, how] of [
      ['dotted', '→ ◌ build it', (it) => { it.shape = 'dotted'; }],
      ['used', 'used', (it) => { it.status = 'used'; }],
      ['archived', 'archive', (it) => { it.status = 'archived'; }]
    ]) {
      const b = button('', label);
      b.dataset.act = act;
      b.addEventListener('click', () => { updateIdea(idea, how); draw(); });
      acts.append(b);
    }
    acts.append(backLink(idea));
    item.append(acts);
    return item;
  }));
}

// ===== Board: post-its by theme =====

const PAPERS = 6;   // paper colours (css/style.css .board-col[data-paper])
const hash = (text) => { let h = 7; for (const c of text) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return Math.abs(h); };
const tiltOf = (idea) => ((hash(idea.id || idea.keywords) % 50) / 10 - 2.5).toFixed(1) + 'deg';   // the same tilt every time
// A paper colour for each theme: its own (from its name) unless another theme has it, then the next free one.
// Themes go in a-z order, so a theme keeps its colour while the board's themes stay the same.
function papers(themes) {
  const taken = new Map(), out = new Map();
  for (const theme of [...themes].sort()) {
    let n = hash(theme) % PAPERS;
    for (let k = 0; k < PAPERS && taken.has(n); k++) n = (n + 1) % PAPERS;
    taken.set(n, theme);
    out.set(theme, n);
  }
  return out;
}
const themeName = (text) => text.toLowerCase().replace(/[^\p{L}\p{N} -]/gu, '').replace(/\s+/g, ' ').trim();

// [theme, ideas] by theme, the biggest first, the ideas without a theme last
function columns(ideas) {
  const map = new Map();
  for (const idea of ideas) {
    const t = idea.theme || '';
    if (!map.has(t)) map.set(t, []);
    map.get(t).push(idea);
  }
  return [...map].sort(([a, x], [b, y]) => (a === '') - (b === '') || y.length - x.length || a.localeCompare(b));
}

// Map(id → theme) into the ideas' lines, page by page
function setThemes(themes) {
  const pages = new Set(everyIdea().filter((i) => themes.has(i.id)).map((i) => i.page));
  for (const page of pages) {
    const lines = load(page).split('\n');   // js/planner.js
    lines.forEach((line, j) => {
      const it = ideaOf(line.trim());
      if (!it?.id || !themes.has(it.id)) return;
      it.theme = themes.get(it.id);
      lines[j] = line.match(/^ */)[0] + ideaLine(it);
    });
    save(page, lines.join('\n'));
  }
}
const moveTo = (idea, theme) => { setThemes(new Map([[idea.id, theme]])); draw(); };

async function sortNew() {
  const all = everyIdea();
  const todo = all.filter((i) => !i.theme && i.id && i.status !== 'archived');
  const known = [...new Set(all.map((i) => i.theme).filter(Boolean))];
  sorting = true;
  draw();
  try {
    setThemes(await themeIdeas(todo, known, (message) => { $('ideas-sort').textContent = message; }));   // js/ai.js
  } catch (e) {
    showNote('sort into themes: ' + e.message + ' (nothing changed)');
  } finally {
    sorting = false;
    draw();
  }
}

// Tap a theme's name: type a new one (Enter or clicking away keeps it, Esc doesn't). Every idea in it moves.
function rename(name, theme) {
  const input = Object.assign(make('input', 'board-rename'), { value: theme, spellcheck: false });
  input.setAttribute('aria-label', 'theme name');
  let done = false;
  const finish = (keep) => {
    if (done) return;
    done = true;
    const now = themeName(input.value);
    if (keep && now && now !== theme) setThemes(new Map(everyIdea().filter((i) => i.theme === theme && i.id).map((i) => [i.id, now])));
    draw();
  };
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') { event.preventDefault(); finish(true); }
    else if (event.key === 'Escape') { event.preventDefault(); finish(false); }
  });
  input.addEventListener('blur', () => finish(true));
  name.replaceWith(input);
  input.focus();
  input.select();
}

// An opened post-it: its full text, the way back to its page, and which theme it's in
function opened(idea, themes) {
  const box = make('div', 'postit-open');
  if (idea.fullText) box.append(make('div', 'idea-full', idea.fullText));
  const row = make('div', 'postit-row');
  row.append(backLink(idea));
  if (idea.id) {
    const pick = make('select', 'postit-theme');
    pick.setAttribute('aria-label', 'theme');
    for (const [value, label] of [...themes.map((t) => [t, t]), ['', 'unsorted'], ['+', '+ new theme…']]) {
      pick.append(Object.assign(make('option', '', label), { value, selected: value === (idea.theme || '') }));
    }
    pick.addEventListener('change', () => {
      if (pick.value !== '+') { moveTo(idea, pick.value); return; }
      const input = Object.assign(make('input', 'board-rename'), { placeholder: 'new theme', spellcheck: false });
      input.setAttribute('aria-label', 'new theme');
      input.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') { event.preventDefault(); if (themeName(input.value)) moveTo(idea, themeName(input.value)); }
        else if (event.key === 'Escape') { event.preventDefault(); draw(); }
      });
      pick.replaceWith(input);
      input.focus();
    });
    row.append(pick);
  }
  box.append(row);
  box.addEventListener('click', (event) => event.stopPropagation());   // clicks in here don't close it
  return box;
}

function postit(idea, themes) {
  const note = make('div', 'postit' + (only && idea.shape !== only ? ' dim' : '') + (idea.status !== 'open' ? ' ' + idea.status : '') + (idea.id === openId ? ' open' : ''));
  note.dataset.shape = idea.shape;
  if (idea.id) note.dataset.id = idea.id;
  note.style.setProperty('--tilt', tiltOf(idea));
  note.tabIndex = 0;
  note.setAttribute('role', 'button');
  note.setAttribute('aria-expanded', idea.id === openId);
  note.append(words(idea));
  if (idea.id === openId) note.append(opened(idea, themes));
  const toggle = () => { openId = openId === idea.id ? null : idea.id; draw(); };
  note.addEventListener('click', toggle);
  note.addEventListener('keydown', (event) => {
    if ((event.key === 'Enter' || event.key === ' ') && event.target === note) { event.preventDefault(); toggle(); }
  });
  if (idea.id) {
    note.draggable = true;
    note.addEventListener('dragstart', (event) => {
      dragged = idea;
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', idea.keywords);
    });
    note.addEventListener('dragend', () => { dragged = null; });
  }
  return note;
}

function drawBoard(ideas) {
  // the shape chips, in front of the sort button
  for (const chip of $('ideas-filter').querySelectorAll('[data-shape]')) chip.remove();
  $('ideas-filter').prepend(...SHAPES.map(([shape, symbol]) => {
    const chip = button('', symbol + ' ' + shape);
    chip.dataset.shape = shape;
    chip.setAttribute('aria-pressed', only === shape);
    chip.addEventListener('click', () => { only = only === shape ? null : shape; draw(); });
    return chip;
  }));
  const unsorted = ideas.filter((i) => !i.theme && i.id && i.status !== 'archived').length;
  const sort = $('ideas-sort');
  sort.hidden = !unsorted && !sorting;
  sort.disabled = sorting;
  sort.textContent = sorting ? 'sorting…' : ideas.some((i) => i.theme) ? 'sort ' + unsorted + ' new into themes' : 'sort into themes';

  const board = $('ideas-columns');
  if (!ideas.length) {
    board.replaceChildren(make('p', 'note-muted', 'no ideas yet: select some text on a day or in a note and press Sum to idea, or stand on a line and press ⌘1'));
    return;
  }
  const cols = columns(ideas);
  const themes = cols.map(([t]) => t).filter(Boolean);
  const paper = papers(themes);
  board.replaceChildren(...cols.map(([theme, list]) => {
    const col = make('div', 'board-col');
    if (theme) {
      col.dataset.theme = theme;
      col.dataset.paper = paper.get(theme);
    }
    const head = make('div', 'board-head');
    const name = theme ? button('board-name', theme) : make('span', 'board-name', 'unsorted');
    if (theme) {
      name.title = 'rename';
      name.addEventListener('click', () => rename(name, theme));
    }
    head.append(name, make('span', 'note-muted', String(list.length)));
    const notes = make('div', 'board-notes');
    notes.append(...list.map((idea) => postit(idea, themes)));
    col.append(head, notes);
    // drop a post-it here: it moves to this theme
    col.addEventListener('dragover', (event) => {
      if (!dragged) return;
      event.preventDefault();
      col.classList.add('drop');
    });
    col.addEventListener('dragleave', (event) => { if (!col.contains(event.relatedTarget)) col.classList.remove('drop'); });
    col.addEventListener('drop', (event) => {
      event.preventDefault();
      const idea = dragged;
      dragged = null;
      if (idea && (idea.theme || '') !== theme) moveTo(idea, theme);
      else draw();
    });
    return col;
  }));
}

// ===== Index: ◯ and ◌ by the week you wrote them =====

function byWeek(ideas) {
  const weeks = new Map();   // newest week first, because the ideas are newest first
  for (const idea of ideas.filter((i) => i.shape === 'circle' || i.shape === 'dotted')) {
    const key = idea.createdAt ? keyOf(mondayOf(idea.createdAt)) : 'undated';
    if (!weeks.has(key)) weeks.set(key, []);
    weeks.get(key).push(idea);
  }
  return weeks;
}
const weekDate = (key) => new Date(key + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

function drawIndex(ideas) {
  const index = $('ideas-index');
  const weeks = byWeek(ideas);
  if (!weeks.size) {
    index.replaceChildren(make('p', 'note-muted', 'no ◯ or ◌ ideas yet'));
    return;
  }
  index.replaceChildren();
  for (const [key, list] of weeks) {
    index.append(make('h3', 'note-study-head', key === 'undated' ? 'undated' : 'week of ' + weekDate(key).toLowerCase()));
    for (const idea of list) {
      const item = button('index-item' + (idea.status !== 'open' ? ' ' + idea.status : ''));
      item.dataset.shape = idea.shape;
      item.append(words(idea), make('span', 'note-muted', idea.noteName));
      item.addEventListener('click', () => goToIdea(idea));
      index.append(item);
    }
  }
}

// The index as one Markdown file, for an Obsidian vault
function exportMarkdown() {
  const all = everyIdea();
  const today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  let md = '# Ideas\n\nexported from po.wor on ' + today + ' · ' + all.length + ' captured · ' + all.filter((i) => i.status === 'used').length + ' used\n';
  for (const [key, list] of byWeek(shownIdeas(all))) {
    md += '\n## ' + (key === 'undated' ? 'Undated' : 'Week of ' + weekDate(key)) + '\n\n';
    for (const idea of list) {
      md += '- ' + SYMBOL[idea.shape] + ' **' + idea.keywords + '** (from: ' + idea.noteName + ')' + (idea.status !== 'open' ? ' — ' + idea.status : '') + '\n';
      if (idea.fullText) md += idea.fullText.split('\n').map((l) => '  > ' + l).join('\n') + '\n';
    }
  }
  const a = make('a');
  a.href = URL.createObjectURL(new Blob([md], { type: 'text/markdown' }));
  a.download = 'po.wor-ideas.md';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ===== The view =====

// On the notes tab (js/note.js home) only the top is drawn: the count and the weekly card.
function draw() {
  const all = everyIdea();
  drawStat(all);
  drawResurface(all);
  const onIdeas = view === 'ideas';   // js/planner.js
  $('notes-tab').setAttribute('aria-pressed', !onIdeas);
  for (const b of $('ideas-tabs').querySelectorAll('[data-tab]')) b.setAttribute('aria-pressed', onIdeas && b.dataset.tab === tab);
  $('ideas-archived').hidden = !onIdeas;
  $('ideas-export').hidden = !onIdeas || tab !== 'index';
  if (!onIdeas) return;
  const ideas = shownIdeas(all);
  $('ideas-archived').setAttribute('aria-pressed', archived);
  $('ideas-board').hidden = tab !== 'board';
  $('ideas-index').hidden = tab !== 'index';
  if (tab === 'board') drawBoard(ideas);
  else drawIndex(ideas);
}

// The tabs: notes goes to the notes home, board and index to this view (the same place: they share the top)
for (const b of $('ideas-tabs').querySelectorAll('[data-tab]')) b.addEventListener('click', () => {
  tab = b.dataset.tab;
  if (view === 'ideas') draw(); else goTo('ideas');   // js/planner.js
});
$('notes-tab').addEventListener('click', () => { if (view !== 'note') goTo('note'); });
window.ideasTab = (name) => { tab = name; };   // ⌥i opens the board (js/planner.js)
window.ideasTop = draw;   // the notes home draws the top too (js/note.js)
$('ideas-archived').addEventListener('click', () => { archived = !archived; draw(); });
$('ideas-export').addEventListener('click', exportMarkdown);
$('ideas-sort').addEventListener('click', sortNew);

window.showIdeas = () => {   // each time you open it: all shapes the same, nothing open
  only = null;
  openId = null;
  draw();
};
if (view === 'ideas') window.showIdeas();   // the page opened on the ideas view (notebook.html#ideas): it drew before this file was here
else if (view === 'note' && !$('notes-top').hidden) draw();   // or on the notes home: draw its top

})();
