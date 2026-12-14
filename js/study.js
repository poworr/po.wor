// study.js: the study page (study.html): japanese practice, programming and flashcards.
// They used to live in the note view of notebook; notebook keeps the notes, this page keeps the studying.
//   #programming            the syntax dictionary (study/data/*.json): languages, "I want to make…", search
//   #programming/javascript one language: every syntax by group, A–Z, how it works
//   #flashcards             review the cards from your notes (every /cards, /term and /vocab line of every note)
//   #japanese               a writing question (js/japanese.js); 答えを書く opens a box for your answer under it
// How well you know each card is saved under 'cards', your japanese answers under 'japanese-answers'.
// Both have a time (js/backup.js stamp), so autosave, the sync file and auto sync carry them to your other devices.

(() => {

const $ = (id) => document.getElementById(id);
const div = (className, ...children) => {
  const el = document.createElement('div');
  el.className = className;
  el.append(...children);
  return el;
};

// ===== The cards in your notes =====
// The block names (js/blocks.js): a line that is just /cards (or /cards 40 120 320 200) starts a block.
const NAMES = BLOCKS.map((b) => b.name);
function labelOf(line) {
  const m = line.match(/^\/([a-z]+)(?:\s+\d+){0,4}\s*$/);
  return m && NAMES.includes(m[1]) ? m[1] : null;
}
function blockAt(lines, i) {
  for (let j = i; j >= 0; j--) {
    const name = labelOf(lines[j]);
    if (name) return { name, start: j };
  }
  return { name: 'plain', start: -1 };
}
const keyValue = (line) => line.match(/^\s*([^\s:•×○⊗–=#>][^:]{0,40}):\s+(.+)$/);   // key: value (not http://)
const noteIds = () => Object.keys(localStorage).filter((n) => n.startsWith('planner:note:')).map((n) => n.slice('planner:note:'.length));
const textOf = (id) => localStorage.getItem('planner:note:' + id) || '';

// ===== Which part is on screen =====
let reviewing = null;   // the cards being reviewed: { queue, showing }
let studyLang = '';     // the language being read
function showPart(part) {
  if (part !== 'flashcards') reviewing = null;
  $('note-study-list').hidden = part !== 'programming';
  $('note-card').hidden = part !== 'flashcards';
  $('japanese-view').hidden = part !== 'japanese';
  $('courses-view').hidden = part !== 'courses';
  for (const button of document.querySelectorAll('[data-part]')) button.classList.toggle('on', button.dataset.part === part);
}
for (const button of document.querySelectorAll('[data-part]')) {
  button.addEventListener('click', () => open(button.dataset.part));
}
// a new part or language is a step in the browser's history, so the back button returns to the one before
const go = (hash) => { if (location.hash !== hash) history.pushState(null, '', hash); };
function open(part, more) {
  if (part === 'flashcards') return startReview();
  if (part === 'japanese') { showPart('japanese'); go('#japanese'); drawAnswer(); return; }
  if (part === 'courses') { showPart('courses'); go('#courses'); window.drawCourse(); return; }   // js/course.js
  openStudy(more);
}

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
  reviewing = { queue: dueCards(), showing: false };
  showPart('flashcards');
  go('#flashcards');
  drawCard();
}
// esc: stop, and show how many are due with a button to start again
function stopReview() {
  reviewing = null;
  const box = $('note-card');
  const again = cell('button', '', 'review cards');
  again.addEventListener('click', startReview);
  const due = dueCards().length;
  box.replaceChildren(div('note-card-front', due ? due + ' cards due' : 'nothing due right now'), again);
}

function drawCard() {
  const card = reviewing.queue[0];
  const box = $('note-card');
  box.innerHTML = '';
  if (!card) {
    box.append(div('note-card-front', 'nothing to review right now'), div('note-muted', 'add cards in notebook: a /cards, /term or /vocab block in any note'));
    return;
  }
  box.append(div('note-card-front', card.front));
  if (reviewing.showing) {
    box.append(div('note-card-back', card.back));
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
  showPart('programming');
  if (lang && (STUDY.some(([id]) => id === lang) || START.includes(lang))) { openLanguage(lang); return; }
  studyLang = '';
  go('#programming');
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

  // flashcards: the cards of every note's /cards blocks
  const due = dueCards().length;
  const review = cell('button', '', 'review cards');
  review.title = 'review the cards of every note';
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
  go('#programming/' + lang);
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

// ===== Japanese practice: your answer, right under the question =====
// One answer per question, saved as you type: { "<question>": "your answer" }
function answers() {
  try { return JSON.parse(localStorage.getItem('japanese-answers')) || {}; } catch (e) { return {}; }
}
function drawAnswer() {
  const s = window.japaneseNow();
  const mine = s ? answers()[s.question_ja] || '' : '';
  $('jp-mine').value = mine;
  $('jp-mine').hidden = !mine;   // an answer you wrote shows; otherwise 答えを書く opens the box
}
$('jp-answer').addEventListener('click', () => {
  $('jp-mine').hidden = false;
  $('jp-mine').focus();
});
$('jp-next').addEventListener('click', () => setTimeout(drawAnswer));   // after js/japanese.js shows the next question
$('jp-mine').addEventListener('input', () => {
  const s = window.japaneseNow();
  if (!s) return;
  const all = answers();
  if ($('jp-mine').value.trim()) all[s.question_ja] = $('jp-mine').value;
  else delete all[s.question_ja];
  localStorage.setItem('japanese-answers', JSON.stringify(all));
  stamp('japanese-answers');   // the newest wins when syncing (js/backup.js)
  autosave();
});

// ===== Keys =====
document.addEventListener('keydown', (event) => {
  if (reviewing) { reviewKeys(event); return; }
  if (event.key === 'Escape' && studyLang && !event.target.matches('input, textarea')) {   // a language: back to the list
    event.preventDefault();
    studyLang = '';
    openStudy();
  }
});

// ===== Start: the part the address names (programming when it names none) =====
// autosave in Chrome and the Mac app works on this page too, and reads the file first (js/backup.js),
// so what another device wrote comes in before you study
loadAutosave(() => readAutosave());
addEventListener('focus', () => readAutosave());
function route() {
  const [part, more] = location.hash.slice(1).split('/');
  open(['flashcards', 'japanese', 'courses'].includes(part) ? part : 'programming', more);
}
route();
addEventListener('popstate', route);   // back, forward, or a link to another part of this page (only the # changes)

})();
