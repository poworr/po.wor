// scan.js: the ideas view (• menu → ideas, ⌥i, notebook.html#ideas). Ideas are lines of notes: js/ideas.js.
//
// On top: how many ideas you captured and how many you used, and once a week a card with
// 3 circle ideas you haven't touched for 30+ days: make one something to build (◌), mark it used, or archive it.
// Two tabs:
//   scan   every idea of every note in one dense grid, only shape and keywords, newest first.
//          A shape chip makes the others dim (nothing is hidden). Tap an idea: its full text and a link to its note.
//   index  every ◯ and ◌, by the week you wrote it, titled by keywords. "export .md" saves it for Obsidian.
// Archived ideas stay in the note's text but leave the view, until "show archived".

(() => {

const $ = (id) => document.getElementById(id);
const SHAPES = [['circle', '◯'], ['square', '□'], ['dotted', '◌'], ['bullet', '·']];
const SYMBOL = Object.fromEntries(SHAPES);
const DAY = 86400000;
let tab = 'scan';
let only = null;          // the shape that stands out (null: all the same)
let openId = null;        // the idea showing its full text
let archived = false;     // show archived ideas too

const make = (tag, className, text) => Object.assign(document.createElement(tag), { className: className || '', textContent: text || '' });
const button = (className, text) => Object.assign(make('button', className, text), { type: 'button' });

// Every idea of every note (archived too): { ...idea, noteName }, newest first
function everyIdea() {
  const list = [];
  for (const note of allNotes()) {   // js/links.js
    for (const line of note.text.split('\n')) {
      const idea = ideaOf(line, note.id);   // js/ideas.js
      if (idea) list.push({ ...idea, noteName: note.name });
    }
  }
  return list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}
const shownIdeas = (ideas) => ideas.filter((i) => archived || i.status !== 'archived');

// Change an idea inside its note's text, and save the note
function updateIdea(idea, how) {
  const name = 'note:' + idea.noteId;
  const lines = load(name).split('\n');   // js/planner.js
  const j = lines.findIndex((l) => ideaOf(l)?.id === idea.id);
  if (j < 0) return;
  const it = ideaOf(lines[j]);
  how(it);
  it.lastTouchedAt = Date.now();
  lines[j] = ideaLine(it);
  save(name, lines.join('\n'));
}

// An idea's shape and keywords, drawn like in the note
function words(idea) {
  const el = make('span', 'idea-words');
  el.append(make('span', 'idea-kw', idea.keywords));
  if (idea.shape !== 'bullet') el.append(ideaMark(idea.shape, idea.id || idea.keywords));   // js/ideas.js
  return el;
}

// Open the note and point at the idea in it
function goToIdea(idea) {
  history.replaceState(null, '', '#note/' + idea.noteId);
  view = 'note';   // js/planner.js
  render();
  const el = idea.id && document.querySelector('#note-doc .idea[data-id="' + idea.id + '"]');
  if (!el) return;
  el.scrollIntoView({ block: 'center' });
  el.classList.add('flash');
  setTimeout(() => el.classList.remove('flash'), 2000);
}
function backLink(idea) {
  const a = make('a', '', '‹ ' + idea.noteName);
  a.href = '#note/' + idea.noteId;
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

// ===== Scan =====

function drawScan(ideas) {
  $('ideas-filter').replaceChildren(...SHAPES.map(([shape, symbol]) => {
    const chip = button('', symbol + ' ' + shape);
    chip.dataset.shape = shape;
    chip.setAttribute('aria-pressed', only === shape);
    chip.addEventListener('click', () => { only = only === shape ? null : shape; draw(); });
    return chip;
  }));
  const grid = $('ideas-grid');
  if (!ideas.length) {
    grid.replaceChildren(make('p', 'note-muted', 'no ideas yet: in a note, select some text and press Sum to idea, or write a line and press ⌘1'));
    return;
  }
  grid.replaceChildren();
  for (const idea of ideas) {
    const item = button('scan-item' + (only && idea.shape !== only ? ' dim' : '') + (idea.status !== 'open' ? ' ' + idea.status : ''));
    item.dataset.shape = idea.shape;
    item.setAttribute('aria-expanded', idea.id === openId);
    item.append(words(idea));
    item.addEventListener('click', () => { openId = openId === idea.id ? null : idea.id; draw(); });
    grid.append(item);
    if (idea.id === openId) {   // its full text, across the whole row under it
      const open = make('div', 'scan-open');
      if (idea.fullText) open.append(make('div', 'idea-full', idea.fullText));
      open.append(backLink(idea));
      grid.append(open);
    }
  }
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

function draw() {
  const all = everyIdea();
  const ideas = shownIdeas(all);
  drawStat(all);
  drawResurface(all);
  for (const b of $('ideas-tabs').querySelectorAll('[data-tab]')) b.setAttribute('aria-pressed', b.dataset.tab === tab);
  $('ideas-archived').setAttribute('aria-pressed', archived);
  $('ideas-export').hidden = tab !== 'index';
  $('ideas-scan').hidden = tab !== 'scan';
  $('ideas-index').hidden = tab !== 'index';
  if (tab === 'scan') drawScan(ideas);
  else drawIndex(ideas);
}

for (const b of $('ideas-tabs').querySelectorAll('[data-tab]')) b.addEventListener('click', () => { tab = b.dataset.tab; draw(); });
$('ideas-archived').addEventListener('click', () => { archived = !archived; draw(); });
$('ideas-export').addEventListener('click', exportMarkdown);

window.showIdeas = () => {   // each time you open it: all shapes the same, nothing open
  only = null;
  openId = null;
  draw();
};
if (view === 'ideas') window.showIdeas();   // the page opened on the ideas view (notebook.html#ideas): it drew before this file was here

})();
